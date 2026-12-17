<script lang="ts">
interface Props {
  title: string;
  text: string;
}
let { title, text }: Props = $props();
</script>

<main class="page">
  <h1 class="page-title">{title}</h1>
  <p class="card">{text}</p>
</main>

<style>
  .card {
    margin: 0;
    font-size: 14px;
    line-height: 1.4;
    color: var(--ink2);
  }
</style>
