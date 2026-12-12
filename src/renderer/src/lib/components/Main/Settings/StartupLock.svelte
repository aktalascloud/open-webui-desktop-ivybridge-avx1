<script lang="ts">
  import { onMount } from 'svelte'
  import i18n from '../../../i18n'
  let active = $state('')
  let kind = $state('off')
  let current = $state('')
  let next = $state('')
  let repeat = $state('')
  let result = $state('')
  let busy = $state(false)
  onMount(() => {
    window.electronAPI.startupLock('status').then(value => { active = kind = value })
  })
  async function save() {
    if (busy) return
    if (kind !== 'off' && next !== repeat) { result = 'mismatch'; return }
    busy = true
    try {
      result = await window.electronAPI.startupLock(kind, current, next)
      if (result === 'saved') {
        active = kind
        next = repeat = ''
      }
    } catch { result = 'error' } finally { current = ''; busy = false }
  }
</script>

{#if active}
  <section class="my-4 flex flex-col gap-2 text-xs">
    <label class="flex items-center justify-between font-medium">
      {$i18n.t('lock.title')}
      <select class="bg-transparent rounded-lg border border-current/20 p-2" bind:value={kind}
        disabled={busy} onchange={() => { result = ''; current = next = repeat = '' }}>
        {#each ['off','pin','password'] as option}
          <option value={option}>{$i18n.t('lock.' + option)}</option>
        {/each}
      </select>
    </label>
    {#if kind !== 'off' || active !== 'off'}
      {#if active !== 'off'}
        <input type="password" maxlength="256" autocomplete="current-password" bind:value={current}
          placeholder={$i18n.t('lock.current')} class="rounded-lg p-2 bg-black/5 dark:bg-white/10" />
      {/if}
      {#if kind !== 'off'}
        <input type="password" maxlength="256" autocomplete="new-password" bind:value={next}
          placeholder={$i18n.t('lock.new')} class="rounded-lg p-2 bg-black/5 dark:bg-white/10" />
        <input type="password" maxlength="256" autocomplete="new-password" bind:value={repeat}
          placeholder={$i18n.t('lock.repeat')} class="rounded-lg p-2 bg-black/5 dark:bg-white/10" />
        <span class="opacity-70">{$i18n.t('lock.hint')}</span>
      {/if}
      <button type="button" class="self-end rounded-lg bg-black text-white dark:bg-white dark:text-black px-4 py-2"
        disabled={busy} onclick={save}>{$i18n.t('lock.save')}</button>
    {/if}
    {#if result}<span role="status">{$i18n.t('lock.' + result)}</span>{/if}
  </section>
{/if}
