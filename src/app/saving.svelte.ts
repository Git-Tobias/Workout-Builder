// Speichern überall gleich: Scheitert es, steht der Grund dort, wo man getippt hat (P-19).
import { EX } from '../i18n/de';
import { problem } from './problems';
import { router } from './router.svelte';

type Job = () => unknown;

export class Saving {
  error = $state('');
  /** Läuft gerade etwas mit `once`? */
  busy = $state(false);

  /** Führt `job` aus und sagt, ob es geklappt hat. */
  async run(job: Job, message: string = EX.saveError): Promise<boolean> {
    this.error = '';
    try {
      await job();
      return true;
    } catch (e) {
      this.error = problem(message, e);
      return false;
    }
  }

  /** Was etwas anlegt oder die Seite verlässt, läuft nur einmal, bis es fertig und die App angekommen ist (B-301). */
  async once(job: Job, message?: string): Promise<boolean> {
    if (this.busy) return false;
    this.busy = true;
    const ok = await this.run(job, message);
    await router.arrived();
    this.busy = false;
    return ok;
  }
}
