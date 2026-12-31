/** Letzter Stand, der die App geändert hat; `vite.config.ts` liest ihn beim Bauen aus Git (E-331). */
export interface Version {
  /** Nummer der Änderung auf GitHub; fehlt bei einem Stand, der noch nicht gemerged ist. */
  readonly pr?: string | undefined;
  readonly commit: string;
  /** Zeitpunkt als ISO-Text. */
  readonly at: string;
}
declare const __VERSION__: Version;

export const VERSION: Version = __VERSION__;
