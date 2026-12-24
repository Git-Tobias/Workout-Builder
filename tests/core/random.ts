/**
 * Zufall mit festem Startwert (mulberry32), damit ein Fehler wiederholbar ist. Rechnet in 32 Bit: Ein Generator, dessen
 * Zwischenwerte über 2^53 gehen, verliert Stellen und wiederholt sich nach kurzer Zeit (B-145).
 */
export function random(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}
