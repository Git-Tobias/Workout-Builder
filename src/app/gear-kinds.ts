// Auswahl der Gewichtsart (E-101): vier Arten in einer Reihe; „ohne“ ist ein eigener Schalter, fünf passen nicht (P-12).
import { LOAD_KINDS } from '../core/equipment/location';
import { LOAD_KIND_LABEL } from '../i18n/de';

export const KINDS = LOAD_KINDS.filter((k) => k !== 'none').map((k) => ({ value: k, label: LOAD_KIND_LABEL[k] }));
