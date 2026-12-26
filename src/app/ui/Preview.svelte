<script lang="ts">
// Was aus den Feldern darüber wird, z. B. alle Gewichte oder Zeiten: „60-45-30 s“.
interface Props {
  text: string | undefined;
}
let { text }: Props = $props();
</script>

<p>{text}</p>

<style>
  p {
    margin: 0;
    padding: 12px 14px;
    border-radius: var(--r-inner);
    background: var(--acc-soft);
    color: var(--acc-ink);
    font-size: 18px;
    font-weight: 750;
    text-align: center;
  }
</style>
