// Prüft Daten unbekannter Herkunft gegen ein Schema (Doku 16). Namen und Regeln wie in `zod/mini`, nur mit dem, was die App
// braucht (E-299): Zod kostet je Feld ein Zwischenobjekt, auch für fehlende Felder, und hielt damit bei langem Verlauf den
// Start auf. Ein Test baut dieselben Schemas mit Zod und vergleicht beide.

/** Warum etwas nicht passt; der Weg dorthin entsteht beim Hochreichen. */
class Unfit extends Error {
  readonly path: (string | number)[] = [];
}
const unfit = (expected: string): never => {
  throw new Unfit(expected);
};
/** Liest einen Teil; passt er nicht, steht danach im Fehler, wo er liegt. */
function at<T>(key: string | number, part: { readonly read: (x: unknown) => T }, x: unknown): T {
  try {
    return part.read(x);
  } catch (e) {
    if (e instanceof Unfit) e.path.unshift(key);
    throw e;
  }
}

type Check<T> = (x: T) => void;
export type Result<T> = { success: true; data: T } | { success: false; error: string };

export class Schema<T, Missing extends 'no' | 'may' | 'maybeUndefined' = 'no'> {
  /** Nur für die Typen: ob das Feld fehlen darf. */
  declare readonly missing: Missing;
  /** Liefert nur, was das Schema kennt; wirft `Unfit`. */
  readonly read: (x: unknown) => T;
  readonly mayMiss: boolean;

  constructor(read: (x: unknown) => T, mayMiss = false) {
    this.read = read;
    this.mayMiss = mayMiss;
  }

  check(...checks: Check<T>[]): Schema<T> {
    return new Schema((x) => {
      const value = this.read(x);
      for (const c of checks) c(value);
      return value;
    });
  }

  safeParse(x: unknown): Result<T> {
    try {
      return { success: true, data: this.read(x) };
    } catch (e) {
      if (!(e instanceof Unfit)) throw e;
      return { success: false, error: `${e.path.join('.') || 'Ganzes'}: erwartet ${e.message}` };
    }
  }
}

type AnySchema = Schema<unknown, 'no' | 'may' | 'maybeUndefined'>;
export type Infer<S> = S extends Schema<infer T, infer _> ? T : never;

type Shape = Record<string, AnySchema>;
type May<S extends Shape> = { [K in keyof S]: S[K]['missing'] extends 'no' ? never : K }[keyof S];
type Flat<T> = { [K in keyof T]: T[K] } & {};
type Fields<S extends Shape> = Flat<{ -readonly [K in Exclude<keyof S, May<S>>]: Infer<S[K]> } & { -readonly [K in May<S>]?: Infer<S[K]> }>;

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

export const string = (): Schema<string> => new Schema((x) => (typeof x === 'string' ? x : unfit('Text')));
export const number = (): Schema<number> => new Schema((x) => (typeof x === 'number' && Number.isFinite(x) ? x : unfit('Zahl')));
export const boolean = (): Schema<boolean> => new Schema((x) => (typeof x === 'boolean' ? x : unfit('Ja oder Nein')));

type Value = string | number | boolean;
type OneOf<T> = Schema<T> & { readonly values: readonly T[] };
const oneOf = <T extends Value>(values: readonly T[]): OneOf<T> =>
  Object.assign(new Schema((x) => (values.includes(x as T) ? (x as T) : unfit(values.join(' | ')))), { values });
export const literal = <const T extends Value>(v: T | readonly T[]): OneOf<T> => oneOf(Array.isArray(v) ? v : [v as T]);
const enumOf = <const T extends string>(values: readonly T[]): OneOf<T> => oneOf(values);

export { enumOf as enum };
export const custom = <T>(fits: (x: unknown) => boolean): Schema<T> => new Schema((x) => (fits(x) ? (x as T) : unfit('anderer Wert')));

/** Darf fehlen; steht das Feld da, dann mit Wert. */
export const exactOptional = <T>(s: Schema<T>): Schema<T, 'may'> => new Schema(s.read, true);
/** Darf fehlen oder `undefined` sein. */
export const optional = <T>(s: Schema<T>): Schema<T | undefined, 'maybeUndefined'> =>
  new Schema((x) => (x === undefined ? x : s.read(x)), true);

export function object<S extends Shape>(shape: S): Schema<Fields<S>> & { readonly shape: S } {
  const fields = Object.entries(shape);
  const schema = new Schema((x) => {
    if (!isObject(x)) return unfit('Objekt');
    const out: Record<string, unknown> = {};
    for (const [key, field] of fields) {
      const value = x[key];
      if (value === undefined && field.mayMiss && !(key in x)) continue;
      out[key] = at(key, field, value);
    }
    return out as Fields<S>;
  });
  return Object.assign(schema, { shape });
}

export const array = <T>(item: Schema<T>): Schema<T[]> =>
  new Schema((x) => (Array.isArray(x) ? Array.from(x, (v, i) => at(i, item, v)) : unfit('Liste')));

export const record = <K extends string, T>(key: Schema<K>, value: Schema<T>): Schema<Record<K, T>> =>
  new Schema((x) => {
    if (!isObject(x)) return unfit('Objekt');
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(x)) {
      // Als Schlüssel gesetzt, tauschte er die Herkunft des Objekts aus.
      if (k === '__proto__') continue;
      out[at(k, key, k)] = at(k, value, x[k]);
    }
    return out as Record<K, T>;
  });
export const partialRecord: <K extends string, T>(key: Schema<K>, value: Schema<T>) => Schema<Partial<Record<K, T>>> = record;

type Form<Tag extends string> = AnySchema & { readonly shape: Shape & Record<Tag, OneOf<unknown>> };
/** Eine von mehreren Formen; das Feld `tag` sagt, welche. */
export function discriminatedUnion<Tag extends string, const F extends readonly Form<Tag>[]>(tag: Tag, forms: F): Schema<Infer<F[number]>> {
  const byTag = new Map(forms.flatMap((f) => f.shape[tag].values.map((v) => [v, f] as const)));
  const anyTag = oneOf([...byTag.keys()] as Value[]);
  return new Schema((x) => {
    if (!isObject(x)) return unfit('Objekt');
    const form = byTag.get(x[tag]);
    return (form ? form.read(x) : at(tag, anyTag, x[tag])) as Infer<F[number]>;
  });
}

const rule =
  <T>(fits: (x: T) => boolean, expected: string): Check<T> =>
  (x) => {
    if (!fits(x)) unfit(expected);
  };
export const refine = rule;
export const int = (): Check<number> => rule(Number.isSafeInteger, 'ganze Zahl');
export const gt = (n: number): Check<number> => rule((x) => x > n, `mehr als ${n}`);
export const gte = (n: number): Check<number> => rule((x) => x >= n, `mindestens ${n}`);
export const lte = (n: number): Check<number> => rule((x) => x <= n, `höchstens ${n}`);
type Long = { readonly length: number };
export const minLength = (n: number): Check<Long> => rule((x) => x.length >= n, `Länge ab ${n}`);
export const maxLength = (n: number): Check<Long> => rule((x) => x.length <= n, `Länge bis ${n}`);
export const regex = (r: RegExp): Check<string> => rule((x) => r.test(x), `${r}`);
