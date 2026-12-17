// Zufällige, zeitlich sortierbare Kennungen (Doku 16: nie fortlaufend, damit Handy und PC offline keine Kollisionen erzeugen).

const ALPHABET = '0123456789abcdefghjkmnpqrstvwxyz';

export function newId(now = Date.now()): string {
  const time = now.toString(32).padStart(10, '0');
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  let rand = '';
  for (const b of bytes) rand += ALPHABET[b & 31];
  return `${time}${rand}`;
}
