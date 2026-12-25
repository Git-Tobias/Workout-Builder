/** „Bewegung reduzieren“ des Systems (Doku 18): Dann wechselt alles ohne Bewegung. */
export const calm = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;
