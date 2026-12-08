const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const MONTHS_LONG = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

/** « gardé en juin », ou en version courte : « il y a 2 h », « hier », « 3 déc. ». */
export function formatSaved(iso: string, short = false, now = new Date()): string {
  const d = new Date(iso);
  const diffH = (now.getTime() - d.getTime()) / 3600000;
  if (short) {
    if (diffH < 1) return 'à l’instant';
    if (diffH < 24) return `il y a ${Math.floor(diffH)} h`;
    if (diffH < 48) return 'hier';
    return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
  }
  const sameYear = d.getUTCFullYear() === now.getUTCFullYear();
  return `gardé en ${MONTHS_LONG[d.getUTCMonth()]}${sameYear ? '' : ` ${d.getUTCFullYear()}`}`;
}
