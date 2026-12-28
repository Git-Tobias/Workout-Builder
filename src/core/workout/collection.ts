// Eigene Sammlungen (E-273): ein Name und die Kennungen der Workouts darin, eigene wie mitgelieferte. Das Workout selbst
// bleibt eines und weiß nichts davon, deshalb gehen auch mitgelieferte in mehrere.
import { type Parsed, parseWith } from '../parse';
import * as z from '../schema';

export const COLLECTION_NAME_MAX = 40;

const CollectionSchema = z.object({
  id: z.string().check(z.minLength(1)),
  name: z.string().check(z.minLength(1), z.maxLength(COLLECTION_NAME_MAX)),
  workouts: z.array(z.string()),
  v: z.literal(1),
});

export interface Collection {
  readonly id: string;
  readonly name: string;
  readonly workouts: readonly string[];
  readonly v: 1;
}

export const parseCollection = (x: unknown): Parsed<Collection> => parseWith(CollectionSchema, x);

export type NameProblem = 'invalid' | 'taken';

/** Derselbe Name für jemanden, der ihn liest. */
export const sameName = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Zwei gleich benannte Sammlungen wären im Filter nicht zu unterscheiden, auch nicht von einer mitgelieferten. */
export function nameProblem(name: string, taken: readonly string[], max = COLLECTION_NAME_MAX): NameProblem | undefined {
  if (!name.trim() || name.trim().length > max) return 'invalid';
  return taken.some((t) => sameName(t, name)) ? 'taken' : undefined;
}

/** Workout hinein oder heraus; die Reihenfolge bleibt. */
export function withMember(c: Collection, workoutId: string, member: boolean): Collection {
  const rest = c.workouts.filter((id) => id !== workoutId);
  return { ...c, workouts: member ? [...rest, workoutId] : rest };
}
