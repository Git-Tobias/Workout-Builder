// Eine Adresse je Seite (#/bibliothek/uebungen …): Zurück-Taste und Wischgeste am Handy funktionieren wie erwartet.

export type Tab = 'heute' | 'bibliothek' | 'start' | 'kalender' | 'profil';
export type LibraryView = 'uebungen' | 'workouts';

export type Route =
  | { readonly tab: 'heute' }
  /** Kalender-Woche um einen Tag (ohne Tag: diese Woche) und Planen der Woche (E-095, E-142). */
  | { readonly tab: 'kalender'; readonly view: 'woche'; readonly date?: string }
  | { readonly tab: 'kalender'; readonly view: 'planen' | 'monat' | 'ziele' | 'verlauf'; readonly date: string }
  /** Ein gemachtes Workout ansehen und nachträglich bewerten (E-180). */
  | { readonly tab: 'kalender'; readonly view: 'ergebnis' | 'bewerten'; readonly id: string }
  /** Start-Seite und Briefing vor dem Start eines Workouts (eigenes oder Beispiel, E-103). */
  | { readonly tab: 'start'; readonly view: 'main' }
  | { readonly tab: 'start'; readonly view: 'briefing'; readonly id: string }
  /** Ein geplantes Workout nur für seinen Tag anpassen, id = Plan (E-183). */
  | { readonly tab: 'start'; readonly view: 'anpassen'; readonly id: string }
  /** Profil, Orte, ein Ort, ein Gerät an einem Ort (M2.3b). */
  | { readonly tab: 'profil'; readonly view: 'main' }
  | { readonly tab: 'profil'; readonly view: 'orte' }
  | { readonly tab: 'profil'; readonly view: 'ort'; readonly id: string }
  | { readonly tab: 'profil'; readonly view: 'auswahl'; readonly id: string }
  | { readonly tab: 'profil'; readonly view: 'geraet'; readonly id: string; readonly gear: string }
  | { readonly tab: 'profil'; readonly view: 'scheiben'; readonly id: string; readonly set: string }
  | { readonly tab: 'bibliothek'; readonly view: LibraryView }
  /** Steckbrief einer Übung, ansehen oder bearbeiten; id „neu“ = neue eigene Übung (M2.2). */
  | { readonly tab: 'bibliothek'; readonly view: 'uebung' | 'bearbeiten'; readonly id: string }
  /** Workout bauen (M2.4). */
  | { readonly tab: 'bibliothek'; readonly view: 'bauen'; readonly id: string };

export const HOME: Route = { tab: 'heute' };

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Startseite je Tab, z. B. für die Navigation unten. */
export function tabHome(t: Tab): Route {
  if (t === 'bibliothek') return { tab: t, view: 'uebungen' };
  if (t === 'profil' || t === 'start') return { tab: t, view: 'main' };
  if (t === 'kalender') return { tab: t, view: 'woche' };
  return { tab: t };
}

export function parseRoute(hash: string): Route {
  const [tab, sub, id, mode, gear] = hash.replace(/^#\/?/, '').split('/');
  switch (tab) {
    case 'bibliothek':
      if (sub === 'workout' && id) return { tab, view: 'bauen', id: decodeURIComponent(id) };
      if (sub === 'uebung' && id)
        return { tab, view: mode === 'bearbeiten' || id === 'neu' ? 'bearbeiten' : 'uebung', id: decodeURIComponent(id) };
      return { tab, view: sub === 'workouts' ? 'workouts' : 'uebungen' };
    case 'profil':
      if (sub === 'ort' && id) {
        const loc = decodeURIComponent(id);
        if (mode === 'equipment' && gear) return { tab, view: 'geraet', id: loc, gear: decodeURIComponent(gear) };
        if (mode === 'scheiben' && gear) return { tab, view: 'scheiben', id: loc, set: decodeURIComponent(gear) };
        return mode === 'auswahl' ? { tab, view: 'auswahl', id: loc } : { tab, view: 'ort', id: loc };
      }
      return sub === 'orte' ? { tab, view: 'orte' } : { tab, view: 'main' };
    case 'start':
      return sub ? { tab, view: id === 'anpassen' ? 'anpassen' : 'briefing', id: decodeURIComponent(sub) } : { tab, view: 'main' };
    case 'kalender': {
      if (sub === 'ergebnis' && id) return { tab, view: mode === 'bearbeiten' ? 'bewerten' : 'ergebnis', id: decodeURIComponent(id) };
      const date = sub && ISO_DATE.test(sub) ? sub : undefined;
      if (date && (id === 'planen' || id === 'monat' || id === 'ziele' || id === 'verlauf')) return { tab, view: id, date };
      return date ? { tab, view: 'woche', date } : { tab, view: 'woche' };
    }
    case 'heute':
      return { tab };
    default:
      return HOME;
  }
}

export function routeHash(r: Route): string {
  if (r.tab === 'profil') {
    if (r.view === 'main') return '#/profil';
    if (r.view === 'orte') return '#/profil/orte';
    const loc = `#/profil/ort/${encodeURIComponent(r.id)}`;
    if (r.view === 'auswahl') return `${loc}/auswahl`;
    if (r.view === 'geraet') return `${loc}/equipment/${encodeURIComponent(r.gear)}`;
    if (r.view === 'scheiben') return `${loc}/scheiben/${encodeURIComponent(r.set)}`;
    return loc;
  }
  if (r.tab === 'kalender') {
    if ('id' in r) return `#/kalender/ergebnis/${encodeURIComponent(r.id)}${r.view === 'bewerten' ? '/bearbeiten' : ''}`;
    if (r.view !== 'woche') return `#/kalender/${r.date}/${r.view}`;
    return r.date ? `#/kalender/${r.date}` : '#/kalender';
  }
  if (r.tab === 'start')
    return r.view === 'main' ? '#/start' : `#/start/${encodeURIComponent(r.id)}${r.view === 'anpassen' ? '/anpassen' : ''}`;
  if (r.tab !== 'bibliothek') return `#/${r.tab}`;
  if (r.view === 'uebung') return `#/bibliothek/uebung/${encodeURIComponent(r.id)}`;
  if (r.view === 'bauen') return `#/bibliothek/workout/${encodeURIComponent(r.id)}`;
  if (r.view === 'bearbeiten')
    return r.id === 'neu' ? '#/bibliothek/uebung/neu' : `#/bibliothek/uebung/${encodeURIComponent(r.id)}/bearbeiten`;
  return `#/bibliothek/${r.view}`;
}

/** Tiefe in der App-Geschichte: > 0 heißt, „Zurück“ bleibt in der App. */
const depth = (): number => {
  const d: unknown = history.state?.wbDepth;
  return typeof d === 'number' ? d : 0;
};

/** Was man öffnet, beginnt oben (E-187). Nur Zurück und Vor lassen den Browser die alte Stelle wiederherstellen. */
export const toTop = (): void => scrollTo(0, 0);

/** Dieselbe Kalender-Seite mit anderem Datum: ein Wechsel darin ist kein Öffnen, sie bleibt stehen. */
const onlyDateChanges = (a: Route, b: Route): boolean => a.tab === 'kalender' && b.tab === 'kalender' && a.view === b.view && !('id' in b);

class Router {
  route = $state<Route>(parseRoute(location.hash));
  /** Seite vor dem letzten `go`, z. B. damit das Briefing weiß, ob es aus dem Editor kam. */
  previous: Route | undefined;
  /** Das Briefing hat den Start abgewiesen: Der Editor zeigt sofort, was fehlt (B-102). */
  startRejected = false;

  constructor() {
    const sync = () => {
      this.previous = undefined;
      this.startRejected = false;
      this.route = parseRoute(location.hash);
    };
    addEventListener('popstate', sync);
    addEventListener('hashchange', sync);
  }

  go(r: Route, startRejected = false): void {
    const hash = routeHash(r);
    this.startRejected = startRejected;
    if (location.hash === hash) return;
    history.pushState({ wbDepth: depth() + 1 }, '', hash);
    this.previous = this.route;
    this.route = parseRoute(hash);
    toTop();
  }

  /** Ersetzt die aktuelle Seite, z. B. „Neue Übung“ nach dem Speichern durch ihren Steckbrief: Zurück führt dann nicht ins leere Formular. */
  replace(r: Route): void {
    const hash = routeHash(r);
    history.replaceState({ wbDepth: depth() }, '', hash);
    if (!onlyDateChanges(this.route, r)) toTop();
    this.route = parseRoute(hash);
  }

  /** `steps` Seiten zurück, wenn es sie in der App gibt; sonst zu `fallback` (z. B. nach direktem Öffnen eines Links). */
  back(fallback: Route, steps = 1): void {
    if (depth() >= steps) {
      history.go(-steps);
      return;
    }
    history.replaceState({ wbDepth: 0 }, '', routeHash(fallback));
    this.route = fallback;
    toTop();
  }
}

export const router = new Router();
