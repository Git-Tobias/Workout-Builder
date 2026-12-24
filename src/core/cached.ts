/** Merkt sich je Objekt das Ergebnis, solange es das Objekt gibt; für teure Rechnungen über unveränderliche Daten. */
export function cached<K extends object, V>(make: (k: K) => V): (k: K) => V {
  const cache = new WeakMap<K, { readonly v: V }>();
  return (k) => {
    const hit = cache.get(k) ?? { v: make(k) };
    cache.set(k, hit);
    return hit.v;
  };
}
