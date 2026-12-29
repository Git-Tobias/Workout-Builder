// Welche Zahlen über den Balken eines Diagramms Platz haben (B-328). Früher blendete eine einzige breite Zahl alle anderen aus.

export interface BarLabel {
  readonly text: string;
  /** Höhe des Balkens darunter in px. */
  readonly height: number;
}

interface Room {
  /** So viele Zeichen sind höchstens so breit wie eine Spalte. */
  readonly digits: number;
  /** Höhe einer Zahl in px. */
  readonly line: number;
}

/**
 * Von der höchsten zur niedrigsten, die gewählte Spalte `first` zuerst: Eine breite Zahl ragt in beide Nachbarspalten, sie passt also
 * nur über niedrigere Balken, und auf ihrer Höhe steht daneben keine andere. Die erste Zahl der Reihe steht immer da.
 */
export function fitting(labels: readonly BarLabel[], { digits, line }: Room, first?: number): boolean[] {
  const isWide = (l: BarLabel) => l.text.length > digits;
  const shown = labels.map(() => false);
  const order = labels
    .map((label, i) => ({ label, i }))
    .filter(({ label }) => label.text)
    .sort((a, b) => Number(b.i === first) - Number(a.i === first) || b.label.height - a.label.height || b.i - a.i);
  for (const [rank, { label, i }] of order.entries())
    shown[i] =
      !rank ||
      [i - 1, i + 1].every((k) => {
        const next = labels[k];
        if (!next) return true;
        const behind = isWide(label) && next.height > label.height;
        const beside = shown[k] && (isWide(label) || isWide(next)) && Math.abs(next.height - label.height) < line;
        return !behind && !beside;
      });
  return shown;
}
