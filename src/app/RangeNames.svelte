<script lang="ts">
import { RANGES } from '../core/rules/ranges';
import { RANGE_LABEL } from '../i18n/de';

// Die vier Bereiche mit ihrer Farbe über einer Liste geteilter Balken (E-324).
</script>

<ul>
  {#each RANGES as r (r)}<li><i style:background="var(--range-{r})"></i>{RANGE_LABEL[r]}</li>{/each}
</ul>

<style>
  ul {
    display: flex;
    justify-content: space-between;
    margin: 0 0 8px;
    padding: 0;
    list-style: none;
    font-size: 12px;
    line-height: 16px;
    color: var(--ink2);
  }
  li {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  i {
    width: 10px;
    height: 10px;
    border-radius: 3px;
  }
</style>
