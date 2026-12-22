/**
 * Ordnet neue Zeilen den bisherigen zu, sodass möglichst wenige als geändert, eingefügt oder gelöscht gelten
 * (Editierabstand). Ergebnis je neuer Zeile: die bisherige, auch wenn sie geändert ist, oder undefined, wenn sie neu ist.
 */
export function align<T>(before: readonly T[], now: readonly T[], same: (a: T, b: T) => boolean): (T | undefined)[] {
  // cost(i, j) = Abstand zwischen den ersten i bisherigen und den ersten j neuen Zeilen.
  const width = now.length + 1;
  const table: number[] = [];
  const cost = (i: number, j: number) => table[i * width + j] ?? 0;
  const change = (i: number, j: number) => cost(i - 1, j - 1) + (same(before[i - 1] as T, now[j - 1] as T) ? 0 : 1);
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
