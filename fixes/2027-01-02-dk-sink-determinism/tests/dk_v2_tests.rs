use crate::consensus::test_consensus::TestConsensus;
use kaspa_consensus_core::{
    api::ConsensusApi,
    block::Block,
    blockhash,
    coinbase::MinerData,
    config::{
        Config, ConfigBuilder,
        params::{DEVNET_PARAMS, ForkActivation, TESTNET13_PARAMS},
    },
    tx::{ScriptPublicKey, ScriptVec},
};
use kaspa_hashes::Hash;
use rand::{Rng, SeedableRng, rngs::StdRng, seq::SliceRandom};
use std::collections::{BTreeSet, HashSet};

fn test_miner_data() -> MinerData {
    MinerData::new(ScriptPublicKey::new(0, ScriptVec::from_slice(&[])), vec![])
}

fn devnet_dk_config(mergeset_limit: Option<u64>) -> Config {
    ConfigBuilder::new(DEVNET_PARAMS)
        .skip_proof_of_work()
        .edit_consensus_params(|p| {
            p.dagknight_activation = ForkActivation::always();
            if let Some(m) = mergeset_limit {
                p.mergeset_size_limit = m;
            }
        })
        .build()
}

fn testnet13_dk_config() -> Config {
    ConfigBuilder::new(TESTNET13_PARAMS)
        .skip_proof_of_work()
        .edit_consensus_params(|p| {
            p.crescendo_activation = ForkActivation::always();
            p.dagknight_activation = ForkActivation::always();
        })
        .build()
}

fn assert_v2_mode() -> bool {
    std::env::var("DK_V2_ASSERT").map(|v| v == "1").unwrap_or(false)
}

/// 1. Hash-order bias check on a 32-tip flat antichain (Q2 grindability check)
///    Measures how many of the 15 non-sink virtual parents fall in the top-15 highest hashes
///    among the 31 non-sink tips, plus sink determinism and VP-set diversity.
#[tokio::test]
async fn v2_01_hash_order_bias_and_diversity_32_antichain() {
    let config = devnet_dk_config(None);
    let builder = TestConsensus::new(&config);
    let handles = builder.init();
    let miner = test_miner_data();
    let genesis = config.genesis.hash;
    let step = config.params.target_time_per_block();
    let mut ts = config.genesis.timestamp;

    let mut blocks = Vec::with_capacity(32);
    for i in 1..=32u64 {
        ts += step;
        let mut mb = builder.build_utxo_valid_block_with_parents(blockhash::NONE, vec![genesis], miner.clone(), vec![]);
        mb.header.timestamp = ts;
        mb.header.nonce = i;
        mb.header.finalize();
        let b = mb.to_immutable();
        builder.validate_and_insert_block(b.clone()).virtual_state_task.await.unwrap();
        blocks.push(b);
    }
    builder.shutdown(handles);

    let mut sinks = BTreeSet::new();
    let mut vp_sets = BTreeSet::new();
    let mut top15_counts = Vec::new();
    let n_inst = 30usize;

    for inst in 0..n_inst {
        let mut ord = blocks.clone();
        if inst >= n_inst / 2 {
            let mut rng = StdRng::seed_from_u64(5000 + inst as u64);
            ord.shuffle(&mut rng);
        }
        let consensus = TestConsensus::new(&config);
        let h = consensus.init();
        for b in &ord {
            let st = consensus.validate_and_insert_block(b.clone()).virtual_state_task.await.unwrap();
            assert!(st.has_block_body());
        }
        let sink = consensus.get_sink();
        let mut vp: Vec<Hash> = consensus.get_virtual_parents().into_iter().collect();
        vp.sort();
        sinks.insert(sink);
        vp_sets.insert(vp.clone());

        let mut non_sink_tips: Vec<Hash> = blocks.iter().map(|b| b.header.hash).filter(|&x| x != sink).collect();
        non_sink_tips.sort();
        let top15: HashSet<Hash> = non_sink_tips[non_sink_tips.len() - 15..].iter().copied().collect();
        let in_top15 = vp.iter().filter(|&&p| p != sink && top15.contains(&p)).count();
        top15_counts.push(in_top15);
        consensus.shutdown(h);
    }

    let min_t15 = *top15_counts.iter().min().unwrap();
    let max_t15 = *top15_counts.iter().max().unwrap();
    let avg_t15 = top15_counts.iter().sum::<usize>() as f64 / top15_counts.len() as f64;
    println!(
        "[V2-BIAS] 32-antichain | n={} | distinct_sinks={} | distinct_vp_sets={} | top15_hash_count min={} max={} avg={:.2}",
        n_inst,
        sinks.len(),
        vp_sets.len(),
        min_t15,
        max_t15,
        avg_t15
    );

    if assert_v2_mode() {
        assert_eq!(sinks.len(), 1, "sink must be deterministic");
        assert!(vp_sets.len() > 1, "post-sink VP diversity must be restored (got {})", vp_sets.len());
        assert!(min_t15 < 15, "v2 must not deterministically lock all 15 slots to the 15 highest hashes");
    }
}

/// 2. UTXO-invalid winning tip rejection in sink_search_algorithm_v2
///    Builds 24 valid tips on genesis + 1 deeper chain whose tip has a corrupted utxo_commitment
///    (so DK selects the invalid chain tip first, UTXO validation rejects it, and sink search
///    falls back to a valid block while keeping sink determinism and VP diversity).
#[tokio::test]
async fn v2_02_utxo_invalid_candidate_rejection() {
    let config = devnet_dk_config(None);
    let builder = TestConsensus::new(&config);
    let handles = builder.init();
    let miner = test_miner_data();
    let genesis = config.genesis.hash;
    let step = config.params.target_time_per_block();
    let mut ts = config.genesis.timestamp;
    let mut nonce = 1u64;

    let mut valid_blocks = Vec::new();
    // 24 valid tips directly on genesis
    for _ in 0..24 {
        ts += step;
        let mut mb = builder.build_utxo_valid_block_with_parents(blockhash::NONE, vec![genesis], miner.clone(), vec![]);
        mb.header.timestamp = ts;
        mb.header.nonce = nonce;
        nonce += 1;
        mb.header.finalize();
        let b = mb.to_immutable();
        builder.validate_and_insert_block(b.clone()).virtual_state_task.await.unwrap();
        valid_blocks.push(b);
    }

    // Build a 3-block chain whose tip has a corrupted utxo_commitment (UTXO-invalid)
    let mut prev = genesis;
    for _ in 0..2 {
        ts += step;
        let mut mb = builder.build_utxo_valid_block_with_parents(blockhash::NONE, vec![prev], miner.clone(), vec![]);
        mb.header.timestamp = ts;
        mb.header.nonce = nonce;
        nonce += 1;
        mb.header.finalize();
        let b = mb.to_immutable();
        builder.validate_and_insert_block(b.clone()).virtual_state_task.await.unwrap();
        prev = b.header.hash;
        valid_blocks.push(b);
    }

    // Corrupted tip on top of the 2-block chain
    ts += step;
    let mut bad_mb = builder.build_utxo_valid_block_with_parents(blockhash::NONE, vec![prev], miner.clone(), vec![]);
    bad_mb.header.timestamp = ts;
    bad_mb.header.nonce = nonce;
    let mut bad_commit = bad_mb.header.utxo_commitment.as_bytes();
    bad_commit[0] ^= 0xff;
    bad_mb.header.utxo_commitment = Hash::from_bytes(bad_commit);
    bad_mb.header.finalize();
    let bad_tip = bad_mb.to_immutable();
    let bad_hash = bad_tip.header.hash;
    builder.shutdown(handles);

    let mut all_blocks = valid_blocks;
    all_blocks.push(bad_tip);

    let mut sinks = BTreeSet::new();
    let mut vp_sets = BTreeSet::new();
    for inst in 0..20usize {
        let consensus = TestConsensus::new(&config);
        let h = consensus.init();
        // Keep the 3-block chain in order while shuffling the 24 genesis tips for inst >= 10
        let mut ord = all_blocks.clone();
        if inst >= 10 {
            let mut rng = StdRng::seed_from_u64(7000 + inst as u64);
            ord[0..24].shuffle(&mut rng);
        }
        for b in &ord {
            let st = consensus.validate_and_insert_block(b.clone()).virtual_state_task.await.unwrap();
            assert!(st.has_block_body(), "expected block body accepted (UTXO check is deferred to virtual): {:?}", st);
        }
        let sink = consensus.get_sink();
        assert_ne!(sink, bad_hash, "UTXO-invalid tip must never be selected as sink");
        let mut vp: Vec<Hash> = consensus.get_virtual_parents().into_iter().collect();
        vp.sort();
        sinks.insert(sink);
        vp_sets.insert(vp);
        consensus.shutdown(h);
    }

    // Repeated resolve_virtual on one instance
    let consensus = TestConsensus::new(&config);
    let h = consensus.init();
    for b in &all_blocks {
        consensus.validate_and_insert_block(b.clone()).virtual_state_task.await.unwrap();
    }
    let mut flips = 0usize;
    let mut prev_s: Option<Hash> = None;
    let mut rep_vps = BTreeSet::new();
    for _ in 0..30 {
        consensus.virtual_processor().resolve_virtual();
        let s = consensus.get_sink();
        assert_ne!(s, bad_hash);
        if let Some(p) = prev_s {
            if p != s { flips += 1; }
        }
        prev_s = Some(s);
        let mut vp: Vec<Hash> = consensus.get_virtual_parents().into_iter().collect();
        vp.sort();
        rep_vps.insert(vp);
    }
    consensus.shutdown(h);

    println!(
        "[V2-UTXO-INVALID] n=20+30 | distinct_sinks={} | flips={} | inst_vp_sets={} | rep_vp_sets={}",
        sinks.len(),
        flips,
        vp_sets.len(),
        rep_vps.len()
    );

    if assert_v2_mode() {
        assert_eq!(sinks.len(), 1);
        assert_eq!(flips, 0);
        assert!(vp_sets.len() > 1, "expected VP diversity after rejecting UTXO-invalid tip");
    }
}

/// 3. Non-DEVNET parameter set (TESTNET13_PARAMS, the DAGKnight testnet params)
///    Tests both a 36-tip wide antichain and a 64-block cross-linked DAG.
#[tokio::test]
async fn v2_03_testnet13_params_determinism_and_diversity() {
    let config = testnet13_dk_config();
    println!(
        "[V2-TN13-CONFIG] max_block_parents={} | mergeset_size_limit={}",
        config.params.max_block_parents(),
        config.params.mergeset_size_limit()
    );

    // Shape A: 36-tip antichain on TESTNET13_PARAMS
    let builder = TestConsensus::new(&config);
    let handles = builder.init();
    let miner = test_miner_data();
    let genesis = config.genesis.hash;
    let step = config.params.target_time_per_block();
    let mut ts = config.genesis.timestamp;
    let mut blocks = Vec::with_capacity(36);
    for i in 1..=36u64 {
        ts += step;
        let mut mb = builder.build_utxo_valid_block_with_parents(blockhash::NONE, vec![genesis], miner.clone(), vec![]);
        mb.header.timestamp = ts;
        mb.header.nonce = i;
        mb.header.finalize();
        let b = mb.to_immutable();
        builder.validate_and_insert_block(b.clone()).virtual_state_task.await.unwrap();
        blocks.push(b);
    }
    builder.shutdown(handles);

    let mut sinks = BTreeSet::new();
    let mut vp_sets = BTreeSet::new();
    for inst in 0..20usize {
        let mut ord = blocks.clone();
        if inst >= 10 {
            let mut rng = StdRng::seed_from_u64(8000 + inst as u64);
            ord.shuffle(&mut rng);
        }
        let consensus = TestConsensus::new(&config);
        let h = consensus.init();
        for b in &ord {
            let st = consensus.validate_and_insert_block(b.clone()).virtual_state_task.await.unwrap();
            assert!(st.has_block_body());
        }
        sinks.insert(consensus.get_sink());
        let mut vp: Vec<Hash> = consensus.get_virtual_parents().into_iter().collect();
        vp.sort();
        vp_sets.insert(vp);
        consensus.shutdown(h);
    }

    let consensus = TestConsensus::new(&config);
    let h = consensus.init();
    for b in &blocks {
        consensus.validate_and_insert_block(b.clone()).virtual_state_task.await.unwrap();
    }
    let mut flips = 0usize;
    let mut prev_s: Option<Hash> = None;
    let mut rep_vps = BTreeSet::new();
    for _ in 0..30 {
        consensus.virtual_processor().resolve_virtual();
        let s = consensus.get_sink();
        if let Some(p) = prev_s {
            if p != s { flips += 1; }
        }
        prev_s = Some(s);
        let mut vp: Vec<Hash> = consensus.get_virtual_parents().into_iter().collect();
        vp.sort();
        rep_vps.insert(vp);
    }
    consensus.shutdown(h);

    println!(
        "[V2-TN13-36] n=20+30 | distinct_sinks={} | flips={} | inst_vp_sets={} | rep_vp_sets={}",
        sinks.len(),
        flips,
        vp_sets.len(),
        rep_vps.len()
    );

    if assert_v2_mode() {
        assert_eq!(sinks.len(), 1);
        assert_eq!(flips, 0);
        assert!(vp_sets.len() > 1, "expected VP diversity on TESTNET13_PARAMS");
        assert!(rep_vps.len() > 1, "expected repeated resolve_virtual VP diversity on TESTNET13_PARAMS");
    }
}

/// 4. Heavy mergeset-pressure retry convergence test (termination / cycle-guard check)
///    30 tips on 10 disjoint chains of length 6 with mergeset_size_limit = 24, forcing
///    mergeset_increase_v2 ancestor replacement and multiple sink-search retries.
#[tokio::test]
async fn v2_04_mergeset_pressure_retry_convergence() {
    let config = devnet_dk_config(Some(24));
    let builder = TestConsensus::new(&config);
    let handles = builder.init();
    let miner = test_miner_data();
    let genesis = config.genesis.hash;
    let step = config.params.target_time_per_block();
    let mut ts = config.genesis.timestamp;
    let mut nonce = 1u64;
    let mut blocks: Vec<Block> = Vec::new();
    let mut parent_indices: Vec<Vec<usize>> = Vec::new();

    for _chain in 0..10 {
        let mut prev_idx: Option<usize> = None;
        for _step in 0..5 {
            ts += step;
            let parent_hash = prev_idx.map(|i| blocks[i].header.hash).unwrap_or(genesis);
            let mut mb = builder.build_utxo_valid_block_with_parents(blockhash::NONE, vec![parent_hash], miner.clone(), vec![]);
            mb.header.timestamp = ts;
            mb.header.nonce = nonce;
            nonce += 1;
            mb.header.finalize();
            let b = mb.to_immutable();
            builder.validate_and_insert_block(b.clone()).virtual_state_task.await.unwrap();
            let idx = blocks.len();
            blocks.push(b);
            parent_indices.push(prev_idx.into_iter().collect());
            prev_idx = Some(idx);
        }
        let tip_parent_idx = prev_idx.unwrap();
        let tip_parent_hash = blocks[tip_parent_idx].header.hash;
        for _t in 0..3 {
            ts += step;
            let mut mb = builder.build_utxo_valid_block_with_parents(blockhash::NONE, vec![tip_parent_hash], miner.clone(), vec![]);
            mb.header.timestamp = ts;
            mb.header.nonce = nonce;
            nonce += 1;
            mb.header.finalize();
            let b = mb.to_immutable();
            builder.validate_and_insert_block(b.clone()).virtual_state_task.await.unwrap();
            blocks.push(b);
            parent_indices.push(vec![tip_parent_idx]);
        }
    }
    builder.shutdown(handles);

    let mut sinks = BTreeSet::new();
    let mut vp_sets = BTreeSet::new();
    for inst in 0..16usize {
        let ord = if inst < 8 {
            blocks.clone()
        } else {
            // Randomized Kahn topological sort
            let n = blocks.len();
            let mut indeg = vec![0usize; n];
            let mut children = vec![Vec::<usize>::new(); n];
            for (i, ps) in parent_indices.iter().enumerate() {
                indeg[i] = ps.len();
                for &p in ps {
                    children[p].push(i);
                }
            }
            let mut ready: Vec<usize> = (0..n).filter(|&i| indeg[i] == 0).collect();
            let mut rng = StdRng::seed_from_u64(9000 + inst as u64);
            let mut out = Vec::with_capacity(n);
            while !ready.is_empty() {
                let pick = rng.gen_range(0..ready.len());
                let u = ready.swap_remove(pick);
                out.push(blocks[u].clone());
                for &v in &children[u] {
                    indeg[v] -= 1;
                    if indeg[v] == 0 {
                        ready.push(v);
                    }
                }
            }
            out
        };
        let consensus = TestConsensus::new(&config);
        let h = consensus.init();
        for b in &ord {
            let st = consensus.validate_and_insert_block(b.clone()).virtual_state_task.await.unwrap();
            assert!(st.has_block_body());
        }
        sinks.insert(consensus.get_sink());
        let mut vp: Vec<Hash> = consensus.get_virtual_parents().into_iter().collect();
        vp.sort();
        vp_sets.insert(vp);
        consensus.shutdown(h);
    }

    let consensus = TestConsensus::new(&config);
    let h = consensus.init();
    for b in &blocks {
        consensus.validate_and_insert_block(b.clone()).virtual_state_task.await.unwrap();
    }
    let mut flips = 0usize;
    let mut prev_s: Option<Hash> = None;
    for _ in 0..30 {
        consensus.virtual_processor().resolve_virtual();
        let s = consensus.get_sink();
        if let Some(p) = prev_s {
            if p != s { flips += 1; }
        }
        prev_s = Some(s);
    }
    consensus.shutdown(h);

    println!(
        "[V2-MERGESET-PRESSURE] blocks={} | n=16+30 | distinct_sinks={} | flips={} | inst_vp_sets={}",
        blocks.len(),
        sinks.len(),
        flips,
        vp_sets.len()
    );

    if assert_v2_mode() {
        assert_eq!(sinks.len(), 1);
        assert_eq!(flips, 0);
    }
}
