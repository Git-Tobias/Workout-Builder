<script lang="ts">
// Suchfeld der Listen (Übungen, Workouts; Entwurf BI-Bibliothek): runde Fläche, Lupe, 52 px hoch.
interface Props {
  value: string;
  label: string;
  oninput: (v: string) => void;
}
let { value, label, oninput }: Props = $props();
</script>

<label class="search">
  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"
    ><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2.2" /><path d="m16 16 4 4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" /></svg
  >
  <input type="search" placeholder={label} aria-label={label} {value} oninput={(e) => oninput(e.currentTarget.value)} enterkeyhint="search" />
</label>

<style>
  .search {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 52px;
    padding: 0 18px;
    border-radius: 999px;
    background: var(--surf);
    border: 1.5px solid var(--line2);
    color: var(--ink2);
  }
  .search:focus-within {
    border-color: var(--acc-ink);
  }
  input {
    flex: 1;
    min-width: 0;
    border: 0;
    outline: 0;
    background: none;
    font: inherit;
    font-size: 16px;
    color: var(--ink);
  }
</style>
