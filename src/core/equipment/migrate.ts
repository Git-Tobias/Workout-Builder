// Übernahme älterer Ausstattung in Orte mit eigenem Equipment (E-154). Zwei Vorstufen:
// v1 = Orte mit eigenen Geräten und einer Scheibenliste (bis E-150), v2 = Orte mit Verweisen auf den Katalog (E-151).
import * as z from 'zod/mini';
import { EQUIPMENT } from '../library/exercise';
import { parseWith } from '../parse';
import { builtinGear } from './catalog';
import {
  BUILTIN,
  type Builtin,
  count,
  DIRECTIONS,
  GEAR_TYPES,
  type Gear,
  ICONS,
  type Icon,
  LOAD_KINDS,
  type Load,
  LoadSchema,
  type Location,
  loadFor,
  type Rounding,
  STANDARD_SET,
  type WeightCount,
} from './location';

const id = z.string().check(z.minLength(1));
/** Bis E-155 gab es „nächstes“ statt „aufrunden“. */
const legacyRounding = z.enum(['down', 'nearest', 'up']);
const asRounding = (r: z.infer<typeof legacyRounding>): Rounding => (r === 'down' ? 'down' : 'up');
const weightList = z.array(z.object({ kg: z.number().check(z.gt(0), z.lte(500)), count })).check(z.maxLength(60));
const bodyweight = z.optional(z.object({ share: z.number().check(z.int(), z.gte(5), z.lte(100)), direction: z.enum(DIRECTIONS) }));

const V1Gear = z.object({
  id,
  type: z.enum(GEAR_TYPES),
  also: z.optional(z.array(z.enum(EQUIPMENT))),
  name: z.optional(z.string().check(z.minLength(1), z.maxLength(40))),
  count,
  load: LoadSchema,
  rounding: legacyRounding,
  portable: z.boolean(),
  bodyweight,
});
const V1 = z.object({ id, name: z.string(), plates: weightList, gear: z.array(V1Gear), v: z.literal(1) });
const V2 = z.object({
  id,
  name: z.string(),
  gear: z.array(z.object({ gear: id, count, load: LoadSchema })),
  rules: z.array(z.array(id)),
  v: z.literal(2),
});
const Def = z.object({
  id,
  builtin: z.optional(z.string()),
  type: z.enum(GEAR_TYPES),
  also: z.optional(z.array(z.enum(EQUIPMENT))),
  name: z.optional(z.string().check(z.minLength(1), z.maxLength(40))),
  icon: z.optional(z.string()),
  kind: z.enum(LOAD_KINDS),
  rounding: legacyRounding,
  portable: z.boolean(),
  bodyweight,
});
type Def = z.infer<typeof Def>;

const asBuiltin = (x: string | undefined): Builtin | undefined =>
  (BUILTIN as readonly string[]).find((b) => b === x) as Builtin | undefined;
const asIcon = (x: string | undefined): Icon => ((ICONS as readonly string[]).includes(x ?? '') ? (x as Icon) : 'generic');
const plateSet = (items: readonly WeightCount[], newId: () => string) => ({ id: newId(), name: STANDARD_SET, items: [...items] });

/** Eingebautes Equipment, das in v2 nur gespeichert war, wenn es geändert wurde. */
function virtualDef(defId: string): Def | undefined {
  const key = defId.startsWith('eq-') ? defId.slice(3) : '';
  if (key === 'plates') return { id: defId, type: 'plates', kind: 'fixed', rounding: 'down', portable: false };
  const b = asBuiltin(key);
  if (!b) return undefined;
  const g = builtinGear(b);
  return {
    id: g.id,
    builtin: b,
    type: g.type,
    kind: g.load.kind,
    rounding: g.rounding,
    portable: g.portable,
    ...(g.bodyweight ? { bodyweight: g.bodyweight } : {}),
  };
}

function fromV1(o: z.infer<typeof V1>, newId: () => string): Location {
  const gear: Gear[] = o.gear.map((g) => {
    const b = g.name ? undefined : asBuiltin(g.type);
    return { ...g, rounding: asRounding(g.rounding), icon: asIcon(g.type), ...(b ? { builtin: b } : {}) };
  });
  return { id: o.id, name: o.name, sets: o.plates.length ? [plateSet(o.plates, newId)] : [], gear, rules: [], v: 3 };
}

function fromV2(o: z.infer<typeof V2>, defs: ReadonlyMap<string, Def>, newId: () => string): Location {
  const sets: Location['sets'] = [];
  const gear: Gear[] = [];
  for (const pg of o.gear) {
    const d = defs.get(pg.gear) ?? virtualDef(pg.gear);
    if (!d) continue;
    const load: Load = pg.load.kind === d.kind ? pg.load : loadFor(d.kind, d.type);
    if (d.type === 'plates') {
      if (load.kind === 'fixed' && !sets.length) sets.push(plateSet(load.items, newId));
      continue;
    }
    const b = asBuiltin(d.builtin);
    gear.push({
      id: d.id,
      type: d.type,
      ...(d.also?.length ? { also: d.also } : {}),
      ...(b ? { builtin: b } : {}),
      icon: asIcon(d.icon ?? b),
      ...(d.name ? { name: d.name } : {}),
      count: pg.count,
      load,
      rounding: asRounding(d.rounding),
      portable: d.portable,
      ...(d.bodyweight ? { bodyweight: d.bodyweight } : {}),
    });
  }
  const have = new Set(gear.map((g) => g.id));
  const rules = o.rules.map((r) => r.filter((x) => have.has(x))).filter((r) => r.length >= 2);
  return { id: o.id, name: o.name, sets, gear, rules, v: 3 };
}

/**
 * Alte Orte (v1 oder v2 mit Katalog) → Orte mit eigenem Equipment (E-154). Jeder Ort bekommt eine Kopie der
 * Katalog-Einstellungen; Gewichte bleiben; die Scheiben eines Ortes werden sein Satz „50 mm“. Ungültiges fällt weg.
 */
export function migratePlaces(rows: readonly unknown[], defRows: readonly unknown[], newId: () => string): Location[] {
  const defs = new Map<string, Def>();
  for (const r of defRows) {
    const d = parseWith(Def, r);
    if (d.ok) defs.set(d.value.id, d.value);
  }
  return rows.flatMap((r) => {
    const a = parseWith(V1, r);
    if (a.ok) return [fromV1(a.value, newId)];
    const b = parseWith(V2, r);
    return b.ok ? [fromV2(b.value, defs, newId)] : [];
  });
}
