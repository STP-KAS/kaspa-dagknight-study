use crate::consensus::test_consensus::TestConsensus;
use kaspa_consensus_core::{
    BlockHashSet,
    api::ConsensusApi,
    block::Block,
    blockhash,
    coinbase::MinerData,
    config::{
        Config, ConfigBuilder,
        params::{DEVNET_PARAMS, ForkActivation},
    },
    tx::{ScriptPublicKey, ScriptVec},
};
use kaspa_hashes::Hash;
use rand::{Rng, SeedableRng, rngs::StdRng, seq::SliceRandom};
use std::collections::{BTreeSet, HashSet};

fn make_config_mergeset(dk_active: bool, mergeset_limit: u64) -> Config {
    ConfigBuilder::new(DEVNET_PARAMS)
        .skip_proof_of_work()
        .edit_consensus_params(|p| {
            p.dagknight_activation = if dk_active { ForkActivation::always() } else { ForkActivation::never() };
            p.mergeset_size_limit = mergeset_limit;
        })
        .build()
}

fn make_config(dk_active: bool) -> Config {
    ConfigBuilder::new(DEVNET_PARAMS)
        .skip_proof_of_work()
        .edit_consensus_params(|p| {
            p.dagknight_activation = if dk_active { ForkActivation::always() } else { ForkActivation::never() };
        })
        .build()
}

fn test_miner_data() -> MinerData {
    MinerData::new(ScriptPublicKey::new(0, ScriptVec::from_slice(&[])), vec![])
}

fn assert_det_mode() -> bool {
    std::env::var("DK_AUDIT_ASSERT_DET").map(|v| v == "1").unwrap_or(false)
}

struct GeneratedDag {
    name: String,
    blocks: Vec<Block>,
    /// Parent indices for each block (index into blocks; empty = genesis parent only)
    parent_indices: Vec<Vec<usize>>,
    tips: BlockHashSet,
}

/// Produce a random valid topological order of a GeneratedDag via randomized Kahn's algorithm.
fn random_topo_order(dag: &GeneratedDag, seed: u64) -> Vec<Block> {
    let n = dag.blocks.len();
    let mut indeg = vec![0usize; n];
    let mut children = vec![Vec::<usize>::new(); n];
    for (i, ps) in dag.parent_indices.iter().enumerate() {
        indeg[i] = ps.len();
        for &p in ps {
            children[p].push(i);
        }
    }
    let mut ready: Vec<usize> = (0..n).filter(|&i| indeg[i] == 0).collect();
    let mut rng = StdRng::seed_from_u64(seed);
    let mut out = Vec::with_capacity(n);
    while !ready.is_empty() {
        let pick_pos = rng.gen_range(0..ready.len());
        let u = ready.swap_remove(pick_pos);
        out.push(dag.blocks[u].clone());
        for &v in &children[u] {
            indeg[v] -= 1;
            if indeg[v] == 0 {
                ready.push(v);
            }
        }
    }
    assert_eq!(out.len(), n, "topo sort did not visit all blocks");
    out
}

/// Helper to build a DAG from a list of (parent_indices_into_prior_blocks) where empty means [genesis].
async fn materialize_dag(config: &Config, name: &str, spec: Vec<Vec<usize>>) -> GeneratedDag {
    let builder = TestConsensus::new(config);
    let handles = builder.init();
    let miner = test_miner_data();
    let genesis = config.genesis.hash;
    let step = config.params.target_time_per_block();
    let mut ts = config.genesis.timestamp;
    let mut nonce: u64 = 1;

    let mut blocks: Vec<Block> = Vec::with_capacity(spec.len());
    let mut hashes: Vec<Hash> = Vec::with_capacity(spec.len());

    for ps in &spec {
        ts += step;
        let parent_hashes: Vec<Hash> = if ps.is_empty() {
            vec![genesis]
        } else {
            ps.iter().map(|&idx| hashes[idx]).collect()
        };
        let mut mb = builder.build_utxo_valid_block_with_parents(blockhash::NONE, parent_hashes, miner.clone(), vec![]);
        mb.header.timestamp = ts;
        mb.header.nonce = nonce;
        nonce += 1;
        mb.header.finalize();
        let b = mb.to_immutable();
        let h = b.header.hash;
        let status = builder.validate_and_insert_block(b.clone()).virtual_state_task.await.unwrap();
        assert!(status.has_block_body(), "materialize_dag({}) block insert failed: {:?}", name, status);
        blocks.push(b);
        hashes.push(h);
    }

    let tips: BlockHashSet = builder.get_tips().into_iter().collect();
    builder.shutdown(handles);

    GeneratedDag { name: name.to_string(), blocks, parent_indices: spec, tips }
}

struct AuditStats {
    distinct_sinks: usize,
    distinct_vp_sets: usize,
    distinct_daa: usize,
    sink_flips: usize,
    sample_sink: Hash,
    sample_vp: Vec<Hash>,
}

async fn evaluate_dag(
    config: &Config,
    dag: &GeneratedDag,
    n_same: usize,
    n_perm: usize,
    n_resolve: usize,
    tag: &str,
) -> AuditStats {
    let mut sinks = BTreeSet::<Hash>::new();
    let mut vps = BTreeSet::<Vec<Hash>>::new();
    let mut daas = BTreeSet::<u64>::new();
    let mut sample_sink = blockhash::NONE;
    let mut sample_vp = Vec::new();

    // Multi-instance same order
    for _ in 0..n_same {
        let c = TestConsensus::new(config);
        let h = c.init();
        for b in &dag.blocks {
            let st = c.validate_and_insert_block(b.clone()).virtual_state_task.await.unwrap();
            assert!(st.has_block_body());
        }
        let got_tips: BlockHashSet = c.get_tips().into_iter().collect();
        assert_eq!(got_tips, dag.tips, "{}: tips mismatch (same)", dag.name);
        let s = c.get_sink();
        let mut vp: Vec<Hash> = c.get_virtual_parents().into_iter().collect();
        vp.sort();
        let daa = c.get_virtual_daa_score();
        sinks.insert(s);
        vps.insert(vp.clone());
        daas.insert(daa);
        sample_sink = s;
        sample_vp = vp;
        c.shutdown(h);
    }

    // Multi-instance permuted topological order
    for i in 0..n_perm {
        let ord = random_topo_order(dag, 9000 + i as u64);
        let c = TestConsensus::new(config);
        let h = c.init();
        for b in &ord {
            let st = c.validate_and_insert_block(b.clone()).virtual_state_task.await.unwrap();
            assert!(st.has_block_body());
        }
        let got_tips: BlockHashSet = c.get_tips().into_iter().collect();
        assert_eq!(got_tips, dag.tips, "{}: tips mismatch (perm)", dag.name);
        let s = c.get_sink();
        let mut vp: Vec<Hash> = c.get_virtual_parents().into_iter().collect();
        vp.sort();
        let daa = c.get_virtual_daa_score();
        sinks.insert(s);
        vps.insert(vp);
        daas.insert(daa);
        c.shutdown(h);
    }

    // Single-instance repeated resolve_virtual
    let mut sink_flips = 0usize;
    let mut rv_sinks = BTreeSet::<Hash>::new();
    let mut rv_daas = BTreeSet::<u64>::new();
    let mut rv_vps = BTreeSet::<Vec<Hash>>::new();
    {
        let c = TestConsensus::new(config);
        let h = c.init();
        for b in &dag.blocks {
            let st = c.validate_and_insert_block(b.clone()).virtual_state_task.await.unwrap();
            assert!(st.has_block_body());
        }
        let mut prev: Option<Hash> = None;
        for _ in 0..n_resolve {
            c.virtual_processor().resolve_virtual();
            let s = c.get_sink();
            if let Some(p) = prev {
                if p != s {
                    sink_flips += 1;
                }
            }
            prev = Some(s);
            let mut vp: Vec<Hash> = c.get_virtual_parents().into_iter().collect();
            vp.sort();
            let daa = c.get_virtual_daa_score();
            rv_sinks.insert(s);
            rv_daas.insert(daa);
            rv_vps.insert(vp);
            sinks.insert(s);
            daas.insert(daa);
        }
        c.shutdown(h);
    }

    println!(
        "[AUDIT] {} | {} | blocks={} | tips={} | inst(same={},perm={}) | rv={} | distinct_sinks={} | distinct_vp_sets={} | rv_vp_sets={} | distinct_daa={} | rv_sinks={} | rv_flips={}",
        tag,
        dag.name,
        dag.blocks.len(),
        dag.tips.len(),
        n_same,
        n_perm,
        n_resolve,
        sinks.len(),
        vps.len(),
        rv_vps.len(),
        daas.len(),
        rv_sinks.len(),
        sink_flips
    );

    if assert_det_mode() {
        assert_eq!(sinks.len(), 1, "{}: expected 1 distinct sink, got {}", dag.name, sinks.len());
        assert_eq!(daas.len(), 1, "{}: expected 1 distinct virtual DAA, got {}", dag.name, daas.len());
        assert_eq!(sink_flips, 0, "{}: expected 0 resolve_virtual flips, got {}", dag.name, sink_flips);
    }

    AuditStats {
        distinct_sinks: sinks.len(),
        distinct_vp_sets: vps.len(),
        distinct_daa: daas.len(),
        sink_flips,
        sample_sink,
        sample_vp,
    }
}

/// 1. Wide antichains above max_block_parents (32 tips and 60 tips) + hash-ordering bias check
#[tokio::test]
async fn audit_01_wide_antichain_above_max_parents() {
    let config = make_config(true);

    // A1: 32 parallel tips directly on genesis
    let spec32: Vec<Vec<usize>> = (0..32).map(|_| vec![]).collect();
    let dag32 = materialize_dag(&config, "wide-antichain-32", spec32).await;
    let st32 = evaluate_dag(&config, &dag32, 15, 15, 40, "DK").await;

    // Check hash-ordering bias on A1: sort all non-sink tips descending by Hash
    let mut non_sink_tips: Vec<Hash> = dag32.tips.iter().copied().filter(|&h| h != st32.sample_sink).collect();
    non_sink_tips.sort();
    non_sink_tips.reverse(); // descending Hash order
    let vp_set: HashSet<Hash> = st32.sample_vp.iter().copied().collect();
    let top15_matches = non_sink_tips.iter().take(15).filter(|h| vp_set.contains(h)).count();
    let bottom16_matches = non_sink_tips.iter().skip(15).filter(|h| vp_set.contains(h)).count();
    println!(
        "[HASH_BIAS] wide-antichain-32 | vp_len={} | top15_desc_hash_included={}/15 | bottom16_desc_hash_included={}/16",
        st32.sample_vp.len(),
        top15_matches,
        bottom16_matches
    );

    // A2: 60 parallel tips directly on genesis (> max_candidates = 48)
    let spec60: Vec<Vec<usize>> = (0..60).map(|_| vec![]).collect();
    let dag60 = materialize_dag(&config, "wide-antichain-60", spec60).await;
    evaluate_dag(&config, &dag60, 15, 15, 40, "DK").await;
}

/// 2. Wide antichain BELOW max_block_parents (12 tips <= 16) with disjoint pasts triggering mergeset_size_limit (48)
#[tokio::test]
async fn audit_02_antichain_below_max_parents_mergeset_overflow() {
    let config = make_config_mergeset(true, 48);
    // 12 disjoint chains of length 8 each -> 96 blocks, 12 tips <= 16, total past 96 > 48
    let mut spec = Vec::new();
    for _branch in 0..12 {
        let mut prev: Option<usize> = None;
        for _step in 0..8 {
            let idx = spec.len();
            match prev {
                None => spec.push(vec![]),
                Some(p) => spec.push(vec![p]),
            }
            prev = Some(idx);
        }
    }
    let dag = materialize_dag(&config, "12-tips-disjoint-8-mslimit48", spec).await;
    evaluate_dag(&config, &dag, 10, 10, 30, "DK").await;
}

/// 3. Randomized cross-linked non-tree DAGs across 3 seeds
#[tokio::test]
async fn audit_03_cross_linked_non_tree_dags() {
    let config = make_config(true);
    for seed in [101u64, 202u64, 303u64] {
        let mut rng = StdRng::seed_from_u64(seed);
        let mut spec: Vec<Vec<usize>> = Vec::new();
        // Build 4 layers of 15 blocks each with 1..=3 cross-linked parents from previous layer(s),
        // then a final fanout of 28 tips with 1..=2 parents from layer 3 (guaranteeing 28 tips > 16).
        let mut layers: Vec<Vec<usize>> = Vec::new();
        for layer in 0..4 {
            let mut cur_layer = Vec::new();
            for _ in 0..15 {
                let idx = spec.len();
                if layer == 0 {
                    spec.push(vec![]);
                } else {
                    let prev_layer = &layers[layer - 1];
                    let k = rng.gen_range(1..=3).min(prev_layer.len());
                    let mut chosen: Vec<usize> = prev_layer.choose_multiple(&mut rng, k).copied().collect();
                    chosen.sort_unstable();
                    spec.push(chosen);
                }
                cur_layer.push(idx);
            }
            layers.push(cur_layer);
        }
        // Final layer: 28 tips referencing 1..=3 parents from layer 3 (so all 28 are an antichain of tips)
        let last_inner = &layers[3];
        for _ in 0..28 {
            let k = rng.gen_range(1..=3).min(last_inner.len());
            let mut chosen: Vec<usize> = last_inner.choose_multiple(&mut rng, k).copied().collect();
            chosen.sort_unstable();
            spec.push(chosen);
        }
        let dag = materialize_dag(&config, &format!("cross-linked-seed-{}", seed), spec).await;
        evaluate_dag(&config, &dag, 10, 10, 30, "DK").await;
    }
}

/// 4. Deep competing forks beyond mergeset_size_limit (48): 2 forks of length 55 + 10 tips each (130 blocks, 20 tips)
#[tokio::test]
async fn audit_04_deep_forks_beyond_mergeset_limit() {
    let config = make_config_mergeset(true, 48);
    let mut spec = Vec::new();
    for _fork in 0..2 {
        let mut prev: Option<usize> = None;
        for _step in 0..55 {
            let idx = spec.len();
            match prev {
                None => spec.push(vec![]),
                Some(p) => spec.push(vec![p]),
            }
            prev = Some(idx);
        }
        let fork_tip = prev.unwrap();
        for _t in 0..10 {
            spec.push(vec![fork_tip]);
        }
    }
    let dag = materialize_dag(&config, "deep-forks-2x55-20tips-mslimit48", spec).await;
    evaluate_dag(&config, &dag, 8, 8, 30, "DK").await;
}

/// 5. Equal-work symmetric ties (<= 16 tips and > 16 tips)
#[tokio::test]
async fn audit_05_equal_work_ties() {
    let config = make_config(true);

    // E1: 3 symmetric branches of depth 10, 4 tips each (12 tips <= 16)
    let mut spec_e1 = Vec::new();
    for _b in 0..3 {
        let mut prev: Option<usize> = None;
        for _s in 0..10 {
            let idx = spec_e1.len();
            match prev {
                None => spec_e1.push(vec![]),
                Some(p) => spec_e1.push(vec![p]),
            }
            prev = Some(idx);
        }
        let tip = prev.unwrap();
        for _t in 0..4 {
            spec_e1.push(vec![tip]);
        }
    }
    let dag_e1 = materialize_dag(&config, "equal-work-3way-12tips", spec_e1).await;
    evaluate_dag(&config, &dag_e1, 15, 15, 40, "DK").await;

    // E2: 3 symmetric branches of depth 8, 10 tips each (30 tips > 16)
    let mut spec_e2 = Vec::new();
    for _b in 0..3 {
        let mut prev: Option<usize> = None;
        for _s in 0..8 {
            let idx = spec_e2.len();
            match prev {
                None => spec_e2.push(vec![]),
                Some(p) => spec_e2.push(vec![p]),
            }
            prev = Some(idx);
        }
        let tip = prev.unwrap();
        for _t in 0..10 {
            spec_e2.push(vec![tip]);
        }
    }
    let dag_e2 = materialize_dag(&config, "equal-work-3way-30tips", spec_e2).await;
    evaluate_dag(&config, &dag_e2, 15, 15, 40, "DK").await;
}

/// 6. GD control comparison for parent-set diversity (Q1 evidence)
#[tokio::test]
async fn audit_06_gd_control_diversity() {
    let config = make_config(false);
    let spec32: Vec<Vec<usize>> = (0..32).map(|_| vec![]).collect();
    let dag32 = materialize_dag(&config, "wide-antichain-32", spec32).await;
    evaluate_dag(&config, &dag32, 15, 15, 40, "GD").await;
}
