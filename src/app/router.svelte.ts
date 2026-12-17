// Eine Adresse je Seite (#/bibliothek/uebungen …): Zurück-Taste und Wischgeste am Handy funktionieren wie erwartet.

export type Tab = 'heute' | 'bibliothek' | 'start' | 'kalender' | 'profil';
export type LibraryView = 'uebungen' | 'workouts';

export type Route =
  | { readonly tab: Exclude<Tab, 'bibliothek'> }
  | { readonly tab: 'bibliothek'; readonly view: LibraryView }
  /** Steckbrief einer Übung, ansehen oder bearbeiten; id „neu“ = neue eigene Übung (M2.2). */
  | { readonly tab: 'bibliothek'; readonly view: 'uebung' | 'bearbeiten'; readonly id: string };

export const HOME: Route = { tab: 'heute' };

export function parseRoute(hash: string): Route {
  const [tab, sub, id, mode] = hash.replace(/^#\/?/, '').split('/');
  switch (tab) {
    case 'bibliothek':
      if (sub === 'uebung' && id)
        return { tab, view: mode === 'bearbeiten' || id === 'neu' ? 'bearbeiten' : 'uebung', id: decodeURIComponent(id) };
      return { tab, view: sub === 'workouts' ? 'workouts' : 'uebungen' };
    case 'start':
    case 'kalender':
    case 'profil':
    case 'heute':
      return { tab };
    default:
      return HOME;
  }
}

export function routeHash(r: Route): string {
  if (r.tab !== 'bibliothek') return `#/${r.tab}`;
  if (r.view === 'uebung') return `#/bibliothek/uebung/${encodeURIComponent(r.id)}`;
  if (r.view === 'bearbeiten')
    return r.id === 'neu' ? '#/bibliothek/uebung/neu' : `#/bibliothek/uebung/${encodeURIComponent(r.id)}/bearbeiten`;
  return `#/bibliothek/${r.view}`;
}

/** Tiefe in der App-Geschichte: > 0 heißt, „Zurück“ bleibt in der App. */
const depth = (): number => {
  const d: unknown = history.state?.wbDepth;
  return typeof d === 'number' ? d : 0;
};

class Router {
  route = $state<Route>(parseRoute(location.hash));

  constructor() {
    const sync = () => {
      this.route = parseRoute(location.hash);
    };
    addEventListener('popstate', sync);
    addEventListener('hashchange', sync);
  }

  go(r: Route): void {
    const hash = routeHash(r);
    if (location.hash === hash) return;
    history.pushState({ wbDepth: depth() + 1 }, '', hash);
    this.route = parseRoute(hash);
  }

  /** Ersetzt die aktuelle Seite, z. B. „Neue Übung“ nach dem Speichern durch ihren Steckbrief: Zurück führt dann nicht ins leere Formular. */
  replace(r: Route): void {
    const hash = routeHash(r);
    history.replaceState({ wbDepth: depth() }, '', hash);
    this.route = parseRoute(hash);
  }

  /** Eine Seite zurück, wenn es in der App eine gibt; sonst zu `fallback` (z. B. nach direktem Öffnen eines Links). */
  back(fallback: Route): void {
    if (depth() > 0) {
      history.back();
      return;
    }
    history.replaceState({ wbDepth: 0 }, '', routeHash(fallback));
    this.route = fallback;
  }
}

export const router = new Router();
