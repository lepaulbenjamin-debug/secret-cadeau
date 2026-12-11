/**
 * Le pronostic et la révélation : après le tirage, chacun devine qui est son Père
 * Noël secret ; au moment choisi par l'organisateur, chacun découvre le sien.
 */

/** La révélation a-t-elle commencé ? */
export function revelationFaite(g: { reveleLe: Date | null }, maintenant = new Date()): boolean {
  return Boolean(g.reveleLe && g.reveleLe.getTime() <= maintenant.getTime());
}

const FUSEAU = "Europe/Paris";

function partiesParis(t: number) {
  const p = new Intl.DateTimeFormat("en-US", {
    timeZone: FUSEAU, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
  }).formatToParts(new Date(t));
  const g = (k: string) => Number(p.find((x) => x.type === k)!.value);
  return { a: g("year"), mo: g("month"), j: g("day"), h: g("hour"), mi: g("minute") };
}

/** Décalage de Paris par rapport à UTC à cet instant, en ms (été et hiver). */
function decalageParis(t: number): number {
  const { a, mo, j, h, mi } = partiesParis(t);
  return Date.UTC(a, mo - 1, j, h, mi) - Math.floor(t / 60000) * 60000;
}

/** « 2026-12-24T20:00 » (champ datetime-local), lu comme une heure de Paris. */
export function dateHeureParis(brut: string): Date | null {
  const m = brut.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);
  if (!m) return null;
  const [a, mo, j, h, mi] = m.slice(1).map(Number);
  const devine = Date.UTC(a, mo - 1, j, h, mi);
  const t = devine - decalageParis(devine - decalageParis(devine));
  const d = new Date(t);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** L'inverse : une date, au format du champ datetime-local, en heure de Paris. */
export function versChampParis(d: Date): string {
  const { a, mo, j, h, mi } = partiesParis(d.getTime());
  const z = (n: number, l = 2) => String(n).padStart(l, "0");
  return `${z(a, 4)}-${z(mo)}-${z(j)}T${z(h)}:${z(mi)}`;
}

/** « 2 j 3 h 12 min 05 s » (les unités vides en tête sont omises). */
export function dureeTexte(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const j = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), mi = Math.floor((s % 3600) / 60), sec = s % 60;
  const z = (n: number) => String(n).padStart(2, "0");
  return [j ? `${j} j` : "", j || h ? `${h} h` : "", j || h || mi ? `${z(mi)} min` : "", `${z(sec)} s`].filter(Boolean).join(" ");
}

/**
 * Le bilan du groupe, SANS noms : combien ont fait un pronostic, combien l'ont
 * trouvé. Le Père Noël de X est le participant dont le destinataire est X.
 */
export function bilanPronostics(ps: readonly { id: string; destinataireId: string | null; pronosticId: string | null }[]) {
  const pere = new Map(ps.filter((p) => p.destinataireId).map((p) => [p.destinataireId!, p.id]));
  const avec = ps.filter((p) => p.pronosticId && pere.has(p.id));
  return { participants: ps.filter((p) => pere.has(p.id)).length, pronostics: avec.length, justes: avec.filter((p) => pere.get(p.id) === p.pronosticId).length };
}
