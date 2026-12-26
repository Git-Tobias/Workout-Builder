import { isName } from '../core/equipment/location';
import { EQ } from '../i18n/de';

/** Name von Ort, Satz oder Equipment fürs Eingabeblatt. */
export const readName = (text: string) => (isName(text) ? { ok: true as const } : { ok: false as const, error: EQ.nameInvalid });
