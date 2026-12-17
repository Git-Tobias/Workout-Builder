// Eine Adresse je Seite (#/bibliothek/uebungen …): Zurück-Taste und Wischgeste am Handy funktionieren wie erwartet.

export type Tab = 'heute' | 'bibliothek' | 'start' | 'kalender' | 'profil';
export type LibraryView = 'uebungen' | 'workouts';

export type Route = { readonly tab: Exclude<Tab, 'bibliothek'> } | { readonly tab: 'bibliothek'; readonly view: LibraryView };

export const HOME: Route = { tab: 'heute' };

export function parseRoute(hash: string): Route {
  const [tab, sub] = hash.replace(/^#\/?/, '').split('/');
  switch (tab) {
    case 'bibliothek':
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
  return r.tab === 'bibliothek' ? `#/bibliothek/${r.view}` : `#/${r.tab}`;
}

class Router {
  route = $state<Route>(parseRoute(location.hash));

  constructor() {
    addEventListener('hashchange', () => {
      this.route = parseRoute(location.hash);
    });
  }

  go(r: Route): void {
    const hash = routeHash(r);
    if (location.hash !== hash) location.hash = hash;
  }
}

export const router = new Router();
