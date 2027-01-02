// Amendment 30 relay decoder (DRAFT). Passive, read-only decoding of the Kaspa P2P byte stream that
// passes through the delay proxy, used to timestamp relayed blocks.
//
// The P2P transport is gRPC over HTTP/2 (tonic). Each direction of a connection carries:
//   HTTP/2 frames -> DATA frames of one stream -> gRPC length-prefixed messages -> protobuf KaspadMessage.
// This module never modifies bytes; it only observes copies. Block hashes are computed in memory
// (keyed BLAKE2b "BlockHash", as in rusty-kaspa consensus/core/src/hashing/header.rs) and are written
// out only as trial-local integer labels by the harness.
//
// Limitations (reported, not hidden):
// - Only connections that start while recording is on are decoded. A connection already open keeps
//   an "undecoded" status, and its chunks are still counted.
// - h2 connections are assumed not to reprioritize DATA across streams; each stream is reassembled separately.
import zlib from "node:zlib";
import { blake2b256Keyed } from "./blake2b.mjs";

const PREFACE = Buffer.from("PRI * HTTP/2.0\r\n\r\nSM\r\n\r\n", "latin1");

// ---------------------------------------------------------------- protobuf
function readVarint(buf, pos) {
  let shift = 0n, result = 0n;
  for (;;) {
    if (pos >= buf.length) throw new Error("varint truncated");
    const b = buf[pos++];
    result |= BigInt(b & 0x7f) << shift;
    if ((b & 0x80) === 0) break;
    shift += 7n;
    if (shift > 70n) throw new Error("varint too long");
  }
  return [result, pos];
}

// returns array of {field, wire, value} ; value is bigint or Buffer
export function pbFields(buf) {
  const out = [];
  let pos = 0;
  while (pos < buf.length) {
    let key;
    [key, pos] = readVarint(buf, pos);
    const field = Number(key >> 3n), wire = Number(key & 7n);
    if (wire === 0) { let v; [v, pos] = readVarint(buf, pos); out.push({ field, wire, value: v }); }
    else if (wire === 1) { out.push({ field, wire, value: buf.subarray(pos, pos + 8) }); pos += 8; }
    else if (wire === 2) { let len; [len, pos] = readVarint(buf, pos); const n = Number(len); out.push({ field, wire, value: buf.subarray(pos, pos + n) }); pos += n; }
    else if (wire === 5) { out.push({ field, wire, value: buf.subarray(pos, pos + 4) }); pos += 4; }
    else throw new Error("unsupported wire type " + wire);
  }
  return out;
}

const hashBytes = (b) => {
  const f = pbFields(b).find((x) => x.field === 1 && x.wire === 2);
  return f ? Buffer.from(f.value) : Buffer.alloc(32);
};
const u64le = (v) => { const b = Buffer.alloc(8); b.writeBigUInt64LE(BigInt.asUintN(64, v ?? 0n)); return b; };

// Kaspa block hash from a p2p BlockHeader message (see header hashing in rusty-kaspa).
export function blockHashFromP2pHeader(headerBuf) {
  const f = pbFields(headerBuf);
  const get = (n) => f.find((x) => x.field === n);
  const version = get(1)?.value ?? 0n;
  // compressed parents: repeated BlockLevelParents { repeated Hash parentHashes = 1; uint32 cumulativeLevel = 2 }
  const runs = f.filter((x) => x.field === 12 && x.wire === 2).map((x) => {
    const pf = pbFields(x.value);
    return {
      parents: pf.filter((y) => y.field === 1 && y.wire === 2).map((y) => hashBytes(y.value)),
      cum: Number(pf.find((y) => y.field === 2)?.value ?? 0n),
    };
  });
  const expandedLen = runs.length ? runs[runs.length - 1].cum : 0;
  const vbuf = Buffer.alloc(2); vbuf.writeUInt16LE(Number(version));
  const parts = [vbuf, u64le(BigInt(expandedLen))];
  let prev = 0;
  for (const r of runs) {
    const count = r.cum - prev;
    prev = r.cum;
    for (let i = 0; i < count; i++) {
      parts.push(u64le(BigInt(r.parents.length)));
      for (const p of r.parents) parts.push(p);
    }
  }
  const h = (n) => { const x = get(n); return x && x.wire === 2 ? hashBytes(x.value) : Buffer.alloc(32); };
  parts.push(h(3), h(4), h(5));
  parts.push(u64le(get(6)?.value ?? 0n)); // timestamp
  const bits = Buffer.alloc(4); bits.writeUInt32LE(Number(get(7)?.value ?? 0n)); parts.push(bits);
  parts.push(u64le(get(8)?.value ?? 0n)); // nonce
  parts.push(u64le(get(9)?.value ?? 0n)); // daa score
  parts.push(u64le(get(13)?.value ?? 0n)); // blue score
  let bw = get(10)?.wire === 2 ? Buffer.from(get(10).value) : Buffer.alloc(0);
  let s = 0; while (s < bw.length && bw[s] === 0) s++;
  bw = bw.subarray(s);
  parts.push(u64le(BigInt(bw.length)), bw);
  parts.push(h(14)); // pruning point
  return blake2b256Keyed("BlockHash", Buffer.concat(parts)).toString("hex");
}

const PAYLOAD_NAMES = {
  2: "block", 10: "requestRelayBlocks", 13: "ibdBlock", 14: "invRelayBlock", 16: "ping", 17: "pong",
  20: "version", 36: "blockWithTrustedData", 51: "blockWithTrustedDataV4", 57: "blockBody",
};

// Decode one KaspadMessage. Returns {type, blocks:[hex...]} where blocks are hashes carried in full.
export function decodeKaspadMessage(buf) {
  const f = pbFields(buf);
  const p = f.find((x) => x.wire === 2 && PAYLOAD_NAMES[x.field] !== undefined) || f.find((x) => x.wire === 2 && x.field < 100);
  if (!p) return { type: "none", blocks: [] };
  const type = PAYLOAD_NAMES[p.field] || ("field" + p.field);
  const blocks = [];
  if (p.field === 2 || p.field === 13) {
    const hdr = pbFields(p.value).find((x) => x.field === 1 && x.wire === 2);
    if (hdr) blocks.push(blockHashFromP2pHeader(hdr.value));
  }
  return { type, blocks };
}

// ---------------------------------------------------------------- HTTP/2 + gRPC per direction
export class DirectionDecoder {
  constructor(onMessage) {
    this.onMessage = onMessage; // ({type, blocks, gzip})
    this.buf = Buffer.alloc(0);
    this.state = "start"; // start -> frames | undecoded
    this.streams = new Map();
    this.messages = 0;
    this.blocks = 0;
    this.errors = 0;
    this.gzipMessages = 0;
  }

  feed(chunk) {
    if (this.state === "undecoded") return;
    this.buf = this.buf.length ? Buffer.concat([this.buf, chunk]) : Buffer.from(chunk);
    try {
      if (this.state === "start") {
        if (this.buf.length < PREFACE.length) {
          if (!PREFACE.subarray(0, this.buf.length).equals(this.buf)) this.state = "undecoded";
          return;
        }
        if (!this.buf.subarray(0, PREFACE.length).equals(PREFACE)) {
          // Server side of a connection starts with SETTINGS, not the preface; only the side that
          // opened the connection sends the preface. The other direction is decoded by its own decoder,
          // which also sees the preface only if it is the client. Mark non-preface starts as frames
          // if they look like a SETTINGS frame.
          this.state = "frames";
        } else {
          this.buf = this.buf.subarray(PREFACE.length);
          this.state = "frames";
        }
      }
      this.parseFrames();
    } catch (e) {
      this.lastError = String(e && e.stack || e);
      this.lastError = String(e && e.stack || e);
      this.errors++;
      this.state = "undecoded";
    }
  }

  parseFrames() {
    for (;;) {
      if (this.buf.length < 9) return;
      const len = (this.buf[0] << 16) | (this.buf[1] << 8) | this.buf[2];
      if (this.buf.length < 9 + len) return;
      const type = this.buf[3], flags = this.buf[4];
      const stream = this.buf.readUInt32BE(5) & 0x7fffffff;
      let payload = this.buf.subarray(9, 9 + len);
      this.buf = this.buf.subarray(9 + len);
      if (type === 0) { // DATA
        if (flags & 0x08) { const pad = payload[0]; payload = payload.subarray(1, payload.length - pad); }
        this.onData(stream, payload);
      }
    }
  }

  onData(stream, payload) {
    let s = this.streams.get(stream);
    if (!s) { s = { buf: Buffer.alloc(0) }; this.streams.set(stream, s); }
    s.buf = s.buf.length ? Buffer.concat([s.buf, payload]) : Buffer.from(payload);
    for (;;) {
      if (s.buf.length < 5) return;
      const gz = s.buf[0] === 1;
      const len = s.buf.readUInt32BE(1);
      if (s.buf.length < 5 + len) return;
      let msg = s.buf.subarray(5, 5 + len);
      s.buf = s.buf.subarray(5 + len);
      if (gz) { msg = zlib.gunzipSync(msg); this.gzipMessages++; }
      const d = decodeKaspadMessage(msg);
      this.messages++;
      this.blocks += d.blocks.length;
      this.onMessage({ ...d, gzip: gz });
    }
  }
}
