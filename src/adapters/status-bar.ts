// Farbe der Statusleiste in der installierten App (E-341). Ohne Angabe wieder das Blau aus index.html.
const meta = () => document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
let usual: string | undefined;

export function setStatusBar(color?: string): void {
  const m = meta();
  if (!m) return;
  usual ??= m.content;
  m.content = color || usual;
}
