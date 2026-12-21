// Auswahl der Gewichtsart (E-101, E-155): vier Arten mit kurzer Erklärung; „ohne“ ist der Schalter „Mit Gewichten“.
// Übungsarten für „Nutzbar als“ in drei Gruppen, damit man schnell findet (E-164).
import { LOAD_KINDS, type LoadKind } from '../core/equipment/location';
import type { Equipment } from '../core/library/exercise';
import { LOAD_KIND_HINT, LOAD_KIND_LABEL } from '../i18n/de';

export const KINDS = LOAD_KINDS.filter((k) => k !== 'none').map((k) => ({ id: k, name: LOAD_KIND_LABEL[k], sub: LOAD_KIND_HINT[k] }));
export const isKind = (v: string): v is LoadKind => (LOAD_KINDS as readonly string[]).includes(v);

export const EQUIPMENT_GROUPS = [
  { id: 'weights', items: ['kettlebell', 'dumbbell', 'barbell', 'sandbag', 'wallBall', 'medBall'] },
  { id: 'body', items: ['pullupBar', 'rings', 'dipBar', 'parallettes', 'ghd', 'climbingRope', 'box', 'jumpRope'] },
  { id: 'cardio', items: ['rower', 'airbike', 'skiErg', 'bikeErg', 'run'] },
] as const satisfies readonly { id: string; items: readonly Equipment[] }[];
