// YouTube-Video einer Übung (E-305). Gespeichert wird nur die Kennung und wo es beginnt, nie der eingefügte Link: So kommt in
// die Adresse des Players nichts Fremdes.
import * as z from '../schema';

export const VideoSchema = z.object({
  id: z.string().check(z.refine((s) => /^[\w-]{11}$/.test(s), 'Keine Kennung eines YouTube-Videos.')),
  /** Beginnt hier, in Sekunden; fehlt = von vorn. */
  start: z.exactOptional(z.number().check(z.int(), z.gte(1), z.lte(86_400))),
});
export type Video = z.Infer<typeof VideoSchema>;

const LINK =
  /^(?:https?:\/\/)?(?:(?:www|m|music)\.)?(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:\S*&)?v=|(?:shorts|embed|live)\/))([\w-]{11})(?:[?&#/]\S*)?$/i;
/** „t=90“, „t=90s“, „t=1m30s“, beim Einbetten „start=90“. */
const START = /[?&#](?:t|start)=(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?(?=[&#]|$)/i;

/** Video aus einem eingefügten Link, wie ihn YouTube beim Teilen oder in der Adresszeile gibt; sonst nichts. */
export function videoFrom(text: string): Video | undefined {
  const link = text.trim();
  const id = LINK.exec(link)?.[1];
  if (!id) return undefined;
  const [h = 0, m = 0, s = 0] = (START.exec(link) ?? []).slice(1).map((n) => Number(n ?? 0));
  const start = h * 3600 + m * 60 + s;
  return start > 0 && start <= 86_400 ? { id, start } : { id };
}

export const videoLink = ({ id, start }: Video): string => `https://youtu.be/${id}${start ? `?t=${start}` : ''}`;
