/**
 * Ordnet neue Zeilen den bisherigen zu, sodass möglichst wenige als geändert, eingefügt oder gelöscht gelten
 * (Editierabstand). `distance`: 0 = gleich, 1 = geändert, ab 2 gelten die beiden eher als gelöscht und neu. Ergebnis je neuer Zeile: die bisherige, auch wenn sie geändert ist, oder undefined, wenn sie neu ist.
 */
export function align<T>(before: readonly T[], now: readonly T[], distance: (a: T, b: T) => number): (T | undefined)[] {
  // cost(i, j) = Abstand zwischen den ersten i bisherigen und den ersten j neuen Zeilen.
  const width = now.length + 1;
  const table: number[] = [];
  const cost = (i: number, j: number) => table[i * width + j] ?? 0;
  const change = (i: number, j: number) => cost(i - 1, j - 1) + distance(before[i - 1] as T, now[j - 1] as T);
  for (let i = 0; i <= before.length; i++)
    for (let j = 0; j < width; j++) table.push(i === 0 || j === 0 ? i + j : Math.min(change(i, j), cost(i - 1, j) + 1, cost(i, j - 1) + 1));
  const out: (T | undefined)[] = now.map(() => undefined);
  let i = before.length;
  let j = now.length;
  while (i > 0 && j > 0) {
    if (cost(i, j) === change(i, j)) {
      i--;
      j--;
      out[j] = before[i];
    } else if (cost(i, j) === cost(i - 1, j) + 1) i--;
    else j--;
  }
  return out;
}
