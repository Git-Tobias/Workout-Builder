// Eine Adresse je Seite (#/bibliothek/workouts …): Zurück-Taste und Wischgeste am Handy funktionieren wie erwartet.

import { untrack } from 'svelte';
import { todayIso } from '../adapters/clock';
import { isDay } from '../core/calendar/dates';

export type Tab = 'heute' | 'bibliothek' | 'start' | 'kalender' | 'profil';
export type LibraryView = 'uebungen' | 'workouts';

export type Route =
  | { readonly tab: 'heute' }
  /** Kalender-Woche um einen Tag (ohne Tag: diese Woche) und Planen der Woche (E-095, E-142). */
  | { readonly tab: 'kalender'; readonly view: 'woche'; readonly date?: string }
  | {
      readonly tab: 'kalender';
      readonly view: 'planen' | 'monat' | 'ziele' | 'fortschritt' | 'verlauf' | 'nachtragen';
      readonly date: string;
      /** Nachtragen für dieses verpasste Workout (E-313). */
      readonly plan?: string | undefined;
    }
  /** Ein gemachtes Workout ansehen und nachträglich bewerten (E-180). */
  | { readonly tab: 'kalender'; readonly view: 'ergebnis' | 'bewerten'; readonly id: string }
  /** Start-Seite und Briefing vor dem Start eines Workouts (eigenes oder Beispiel, E-103). */
  | { readonly tab: 'start'; readonly view: 'main' }
  | { readonly tab: 'start'; readonly view: 'briefing'; readonly id: string }
  /** Ein geplantes Workout nur für seinen Tag anpassen, id = Plan (E-183). */
  | { readonly tab: 'start'; readonly view: 'anpassen'; readonly id: string }
  /** Profil, Orte, ein Ort, ein Gerät an einem Ort. */
  | { readonly tab: 'profil'; readonly view: 'main' }
  | { readonly tab: 'profil'; readonly view: 'orte' }
  | { readonly tab: 'profil'; readonly view: 'ort'; readonly id: string }
  | { readonly tab: 'profil'; readonly view: 'auswahl'; readonly id: string }
  | { readonly tab: 'profil'; readonly view: 'geraet'; readonly id: string; readonly gear: string }
  | { readonly tab: 'profil'; readonly view: 'scheiben'; readonly id: string; readonly set: string }
  | { readonly tab: 'bibliothek'; readonly view: LibraryView }
  /** Steckbrief einer Übung, ansehen oder bearbeiten; id „neu“ = neue eigene Übung. */
  | { readonly tab: 'bibliothek'; readonly view: 'uebung' | 'bearbeiten'; readonly id: string }
  /** Workout bauen. */
  | { readonly tab: 'bibliothek'; readonly view: 'bauen'; readonly id: string };

const HOME: Route = { tab: 'heute' };

/** Startseite je Tab, z. B. für die Navigation unten. */
export function tabHome(t: Tab): Route {
  // Workouts sucht man immer wieder, Übungen sind irgendwann eingerichtet (E-276).
  if (t === 'bibliothek') return { tab: t, view: 'workouts' };
  if (t === 'profil' || t === 'start') return { tab: t, view: 'main' };
  if (t === 'kalender') return { tab: t, view: 'woche' };
  return { tab: t };
}

/** Teil der Adresse lesbar machen; Unlesbares (abgeschnittener Link) bleibt, wie es ist, und führt zu „gibt es nicht“ (B-155). */
function decoded(part: string): string {
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
}

function parseRoute(hash: string): Route {
  const [tab, sub, id, mode, gear] = hash.replace(/^#\/?/, '').split('/').map(decoded);
  switch (tab) {
    case 'bibliothek':
      if (sub === 'workout' && id) return { tab, view: 'bauen', id };
      if (sub === 'uebung' && id) return { tab, view: mode === 'bearbeiten' || id === 'neu' ? 'bearbeiten' : 'uebung', id };
      return { tab, view: sub === 'uebungen' ? 'uebungen' : 'workouts' };
    case 'profil':
      if (sub === 'ort' && id) {
        if (mode === 'equipment' && gear) return { tab, view: 'geraet', id, gear };
        if (mode === 'scheiben' && gear) return { tab, view: 'scheiben', id, set: gear };
        return mode === 'auswahl' ? { tab, view: 'auswahl', id } : { tab, view: 'ort', id };
      }
      return sub === 'orte' ? { tab, view: 'orte' } : { tab, view: 'main' };
    case 'start':
      return sub ? { tab, view: id === 'anpassen' ? 'anpassen' : 'briefing', id: sub } : { tab, view: 'main' };
    case 'kalender': {
      if (sub === 'ergebnis' && id) return { tab, view: mode === 'bearbeiten' ? 'bewerten' : 'ergebnis', id };
      // „heute“ kommt nur von außen: Die Kurzbefehle am App-Symbol kennen den Tag nicht (E-227).
      const date = sub === 'heute' ? todayIso() : sub && isDay(sub) ? sub : undefined;
      if (date && (id === 'planen' || id === 'monat' || id === 'ziele' || id === 'fortschritt' || id === 'verlauf' || id === 'nachtragen'))
        return { tab, view: id, date, plan: mode };
      return date ? { tab, view: 'woche', date } : { tab, view: 'woche' };
    }
    case 'heute':
      return { tab };
    default:
      return HOME;
  }
}

function routeHash(r: Route): string {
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
    if (r.view !== 'woche') return `#/kalender/${r.date}/${r.view}${r.plan ? `/${encodeURIComponent(r.plan)}` : ''}`;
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

/** Hat diese Seite mit dem Ding `id` zu tun (Workout, Plan, Übung, Ergebnis)? Nach dem Löschen führt Zurück nie dorthin (P-13). */
export const shows =
  (id: string) =>
  (r: Route): boolean =>
    'id' in r && r.id === id;

/** Was an jedem Eintrag der Browser-Geschichte hängt: die Seiten davor (als Adresse) und wie viele Blätter über der Seite offen sind. */
interface Step {
  readonly pages: readonly string[];
  readonly layers: number;
  /** Über die Leiste geöffnet; steht hier und nicht in `hint`, damit es Neuladen übersteht (B-129). */
  readonly fromTab?: boolean;
}

function here(): Step {
  const s: Partial<Step> | null = history.state;
  return Array.isArray(s?.pages) && typeof s.layers === 'number' ? { pages: s.pages, layers: s.layers } : { pages: [], layers: 0 };
}

/** Blatt oder Modus über der Seite. `close` reagiert auf die Zurück-Taste. */
export interface Layer {
  readonly close: () => void;
  /** Bleibt bei Zurück offen und antwortet anders, z. B. der Timer mit seinem Menü (P-11). */
  readonly stays?: boolean;
}

/**
 * Vorrat an Schritten über einem Modus: So oft fängt er Zurück ab, auch ohne dass man dazwischen tippt; jeder Tipp füllt ihn auf.
 * Unbegrenzt geht nicht: Ohne Tipp nachgelegte Schritte überspringt Chrome, dann verließe schon das nächste Zurück die App.
 */
const SPARE = 9;
/** So lange darf der Browser für einen Schritt zurück brauchen; danach gilt der Weg als nicht vorhanden. */
const TRAVEL_MS = 1000;

/** Was man öffnet, beginnt oben (E-187). Nur Zurück und Vor lassen den Browser die alte Stelle wiederherstellen. */
const toTop = (): void => scrollTo(0, 0);

/**
 * Oben beginnen nach einem Weg durch die Geschichte: nach dem Workout (E-187) und beim Wechsel des Tabs (E-223).
 * Der Browser stellt die alte Stelle erst her, wenn die Seite vermessen ist. Das Lesen von `scrollY` erzwingt das;
 * sonst käme er nach `toTop` und gewänne (B-175).
 */
export const landOnTop = (): void =>
  void requestAnimationFrame(() => {
    if (scrollY > 0) toTop();
  });

/** Dieselbe Kalender-Seite mit anderem Datum: ein Wechsel darin ist kein Öffnen, sie bleibt stehen. */
const onlyDateChanges = (a: Route, b: Route): boolean => a.tab === 'kalender' && b.tab === 'kalender' && a.view === b.view && !('id' in b);

/**
 * Jede Seite und jedes offene Blatt ist ein Eintrag der Browser-Geschichte: Zurück schließt immer nur den letzten Schritt (E-190).
 * Nur die Leiste unten wechselt, statt zu öffnen (`tab`, E-223).
 *
 * Neue Einträge entstehen nur nach einem Tipp. Chrome überspringt sonst bei der Zurück-Taste alle Schritte der App
 * (history manipulation intervention). Fehlt der Tipp, holt `#match` den Eintrag beim nächsten nach.
 */
class Router {
  route = $state<Route>(parseRoute(location.hash));
  /** Wie die Seite geöffnet wurde: Start abgewiesen, der Editor zeigt sofort, was fehlt (B-102); oder frische Kopie eines Beispiels. */
  hint: 'rejected' | 'copy' | undefined;
  /** Kam man über Zurück auf diese Seite? Dann stehen Listen wieder so da, wie man sie verlassen hat (B-176). */
  returned = false;
  #layers: readonly Layer[] = $state.raw([]);
  /** Stand vor dem nächsten `popstate`: So weiß die App, wie viele Blätter die Zurück-Taste schließt. */
  #last = { hash: location.hash, layers: here().layers };
  /** Seit dem letzten Zurück getippt? */
  #tapped = false;
  /** Die App geht selbst zurück; was danach kommt, wartet hier auf `popstate`. */
  #arrive: (() => void) | undefined;

  constructor() {
    addEventListener('popstate', () => this.#sync());
    // `pointerup`: Nach langem Drücken kommt kein Klick (E-228).
    for (const type of ['click', 'keydown', 'pointerup'])
      addEventListener(
        type,
        () => {
          this.#tapped = true;
          this.#match();
        },
        { capture: true },
      );
    // Nach dem Neuladen ist kein Blatt mehr offen.
    this.#match();
  }

  /**
   * Meldet ein offenes Blatt an; die Rückgabe meldet es ab. Auch aus einem Effekt heraus: Er hängt nicht an den anderen Blättern.
   * Was bei Zurück offen bleibt, gehört zur Seite und liegt unter jedem Blatt, auch wenn es erst danach dazukommt (B-216).
   */
  open(layer: Layer): () => void {
    const now = untrack(() => this.#layers);
    this.#layers = layer.stays ? [layer, ...now] : [...now, layer];
    queueMicrotask(() => this.#match());
    return () => {
      this.#layers = this.#layers.filter((l) => l !== layer);
      queueMicrotask(() => this.#match());
    };
  }

  /** Liegt ein Blatt oder Modus über der Seite? */
  get covered(): boolean {
    return this.#layers.length > 0;
  }

  /** Geht die App gerade selbst zurück? */
  get moving(): boolean {
    return !!this.#arrive;
  }

  /** Wartet, bis die App nach einem Schritt zurück angekommen ist. */
  arrived(): Promise<void> {
    return new Promise((done) => this.#idle(done));
  }

  isTop(layer: Layer): boolean {
    return this.#layers.at(-1) === layer;
  }

  /** Wurde die Seite über die Leiste geöffnet (E-199)? Nur bei geschlossenen Blättern fragen. */
  get fromTab(): boolean {
    const s: Partial<Step> | null = history.state;
    return s?.fromTab === true;
  }

  /** Öffnet eine Seite. Aus einem Blatt heraus nimmt sie dessen Platz ein: Zurück führt auf die Seite darunter. */
  go(r: Route, hint?: Router['hint']): void {
    const hash = routeHash(r);
    this.#idle(() => {
      if (location.hash === hash) return;
      this.#travel(Math.max(0, here().layers - 1), () => {
        const { pages, layers } = here();
        const step: Step = { pages: [...pages, location.hash], layers: 0 };
        if (layers) history.replaceState(step, '', hash);
        else history.pushState(step, '', hash);
        this.#show(r, hint);
        toTop();
      });
    });
  }

  /**
   * Wechselt den Tab über die Leiste: kein Schritt, darunter liegt immer nur Heute (E-223).
   * Der neue Tab nimmt den Platz des ersten Schritts ein, statt nach dem Zurückgehen neu angehängt zu werden:
   * Das wäre ein Eintrag ohne Tipp, und Chrome überspränge Heute.
   */
  tab(r: Route): void {
    this.#idle(() => {
      const hash = routeHash(r);
      const home = routeHash(HOME);
      const { pages, layers } = here();
      const depth = pages.length + layers;
      const step: Step = { pages: [home], layers: 0, fromTab: true };
      const base = () => history.replaceState({ pages: [], layers: 0 } satisfies Step, '', home);
      const show = () => {
        this.#show(r);
        landOnTop();
      };
      const take = () => {
        history.replaceState(step, '', hash);
        show();
      };
      if (hash === home)
        this.#travel(depth, () => {
          base();
          show();
        });
      else if (!depth) {
        base();
        history.pushState(step, '', hash);
        show();
      } else if (pages[0] === home) this.#travel(depth - 1, take);
      // Über einen Link geöffnet: erst Heute darunterlegen, dann wieder einen Schritt vor.
      else
        this.#travel(depth, () => {
          base();
          this.#travel(-1, take);
        });
    });
  }

  /** Ersetzt die aktuelle Seite, z. B. „Neue Übung“ nach dem Speichern durch ihren Steckbrief: Zurück führt dann nicht ins leere Formular. */
  replace(r: Route): void {
    this.closeLayers(() => {
      history.replaceState(here(), '', routeHash(r));
      const opens = !onlyDateChanges(this.route, r);
      if (opens) toTop();
      this.#show(r);
      // „Speichern“ geht von überall auf der Seite: Auch nach dem Schritt zurück aus dem Formular stellt der Browser die Stelle her (B-344).
      if (opens) landOnTop();
    });
  }

  /**
   * Eine Seite zurück; Seiten, auf die `skip` zutrifft, werden übersprungen (z. B. alle eines gelöschten Workouts).
   * Gibt es in der App keine Seite davor (Link direkt geöffnet), zu `fallback`. `then` läuft nach der Ankunft.
   */
  back(fallback: Route, skip: (r: Route) => boolean = () => false, then?: () => void): void {
    this.#idle(() => {
      const { pages, layers } = here();
      const target = pages.findLastIndex((hash) => !skip(parseRoute(hash)));
      this.#travel(layers + pages.length - Math.max(0, target), () => {
        if (target < 0 || here().pages.length === pages.length) {
          history.replaceState({ pages: [], layers: 0 } satisfies Step, '', routeHash(fallback));
          this.#show(fallback);
          toTop();
        }
        then?.();
      });
    });
  }

  /** Schließt Blätter und Modus über der Seite; `then` läuft danach. */
  closeLayers(then: () => void): void {
    this.#idle(() => this.#travel(here().layers, then));
  }

  #show(r: Route, hint?: Router['hint']): void {
    this.hint = hint;
    this.returned = false;
    this.route = parseRoute(routeHash(r));
    this.#remember();
  }

  #remember(): void {
    this.#last = { hash: location.hash, layers: here().layers };
  }

  /** Sofort, oder der Reihe nach, sobald die App angekommen ist. */
  #idle(f: () => void): void {
    const before = this.#arrive;
    if (!before) {
      f();
      return;
    }
    this.#arrive = () => {
      before();
      this.#idle(f);
    };
  }

  /** Geht `n` Einträge zurück (negativ: vor) und macht dort weiter. */
  #travel(n: number, then: () => void): void {
    if (!n) {
      then();
      return;
    }
    const timer = setTimeout(() => this.#sync(), TRAVEL_MS);
    this.#arrive = () => {
      clearTimeout(timer);
      then();
    };
    history.go(-n);
  }

  /** Der Browser steht auf einem anderen Eintrag: durch die Zurück-Taste, durch `#travel` oder durch eine neue Adresse. */
  #sync(): void {
    const { hash, layers } = this.#last;
    const arrive = this.#arrive;
    this.#arrive = undefined;
    this.#tapped = false;
    this.#remember();
    if (location.hash !== hash) {
      this.hint = undefined;
      this.returned = true;
      this.route = parseRoute(location.hash);
    }
    if (arrive) arrive();
    else if (location.hash === hash) {
      const closing = layers - here().layers;
      if (closing > 0) for (const l of this.#layers.slice(-closing).reverse()) l.close();
    }
    queueMicrotask(() => this.#match());
  }

  /** Bringt die Einträge der Geschichte auf die Zahl der offenen Blätter. */
  #match(): void {
    if (this.#arrive) return;
    const { pages, layers } = here();
    const want = this.#layers.length + (this.#layers.some((l) => l.stays) ? SPARE : 0);
    if (layers > want) this.#travel(layers - want, () => {});
    else if (this.#tapped)
      for (let n = layers + 1; n <= want; n++) history.pushState({ pages, layers: n } satisfies Step, '', location.hash);
    this.#remember();
  }
}

export const router = new Router();
