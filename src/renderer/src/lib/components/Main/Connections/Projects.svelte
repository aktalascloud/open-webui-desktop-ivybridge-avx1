<script lang="ts">
  import { onMount } from 'svelte'
  import type { WebviewTag, IpcMessageEvent, DidStartNavigationEvent } from 'electron'
  import i18n from '../../../i18n'
  import Folder from 'iconoir/icons/folder.svg?raw'
  import Plus from 'iconoir/icons/plus.svg?raw'
  import Refresh from 'iconoir/icons/refresh-double.svg?raw'

  let { origin }: { origin: string } = $props()
  type Item = { id: string; name: string; parent?: string }
  let folders = $state<Item[]>([])
  let chats = $state<Item[]>([])
  let selected = $state('')
  let directory = $state('')
  let mode = $state('')
  let name = $state('')
  let error = $state('')
  let busy = $state(false)
  let path = $state('')
  let guest: WebviewTag | null = null
  let generation = 0
  const current = $derived(folders.find(f => f.id === selected))
  const children = $derived(folders.filter(f => (f.parent || '') === selected))

  function request(action: string, fields: Record<string, string> = {}): Promise<any> {
    const view = guest
    if (!view || new URL(view.getURL()).origin !== origin) throw new Error('signin')
    const key = crypto.randomUUID()
    return new Promise((resolve, reject) => {
      const finish = () => {
        clearTimeout(timer)
        view.removeEventListener('ipc-message', receive)
      }
      const receive = (event: IpcMessageEvent) => {
        if (event.channel !== 'projects:result' || event.args[0] !== key) return
        finish()
        const result = event.args[1]
        if (result?.error) reject(new Error(result.error))
        else resolve(result)
      }
      const timer = setTimeout(() => { finish(); reject(new Error('failed')) }, 15000)
      view.addEventListener('ipc-message', receive)
      void view.send('desktop:projects', { origin, action, key, ...fields }).catch(() => {
        finish()
        reject(new Error('failed'))
      })
    })
  }

  function fail(reason: unknown) {
    error = reason instanceof Error && ['signin','terminal','shared'].includes(reason.message)
      ? reason.message : 'failed'
  }

  async function refresh(id = selected) {
    const revision = ++generation
    busy = true
    error = mode = directory = ''
    chats = []
    try {
      const result = await request('list')
      if (revision !== generation) return
      folders = result.folders
      selected = folders.some(f => f.id === id) ? id : ''
      if (selected) {
        const detail = await request('recent', { id: selected })
        if (revision !== generation) return
        directory = detail.directory
        chats = detail.chats
      }
    } catch (reason) {
      if (revision === generation) { folders = []; selected = ''; fail(reason) }
    } finally { if (revision === generation) busy = false }
  }

  function navigate(type: 'c' | 'folders', id: string) {
    if (!guest || !/^[A-Za-z0-9_-]+$/.test(id) || new URL(guest.getURL()).origin !== origin) return
    void guest.loadURL(origin + '/' + type + '/' + id).catch(fail)
  }

  async function choose(action: string) {
    const chosen = await window.electronAPI.selectFolder()
    if (!chosen) return
    path = chosen
    name = chosen.split(/[\\/]/).filter(Boolean).pop() || chosen
    mode = action
    error = ''
  }

  async function save() {
    if (busy || !mode || !name.trim()) return
    busy = true
    try {
      const terminal = path ? await window.electronAPI.getOpenTerminalInfo() : null
      if (path && !terminal?.url) throw new Error('terminal')
      const result = await request(mode, {
        id: mode === 'create' && path ? '' : selected, name: name.trim(),
        directory: path, terminalUrl: terminal?.url?.replace(/\/$/, '') || ''
      })
      await refresh(result.id)
      if (!error) navigate('folders', result.id)
    } catch (reason) { fail(reason) } finally { busy = false }
  }

  onMount(() => {
    const ready = () => { void refresh() }
    const clear = (event?: DidStartNavigationEvent) => {
      if (event && (!event.isMainFrame || event.isInPlace)) return
      ++generation
      folders = []
      chats = []
      directory = mode = ''
      busy = false
    }
    const attach = () => {
      const view = document.querySelector<WebviewTag>('webview[partition="persist:connection-local"]')
      if (guest === view) return
      guest?.removeEventListener('dom-ready', ready)
      guest?.removeEventListener('did-start-navigation', clear)
      guest = view
      clear()
      if (!view) return
      view.addEventListener('dom-ready', ready)
      view.addEventListener('did-start-navigation', clear)
      try { if (view.getURL().startsWith(origin + '/')) ready() } catch { /* waiting for dom-ready */ }
    }
    const observer = new MutationObserver(attach)
    observer.observe(document.body, { childList: true, subtree: true })
    attach()
    return () => {
      observer.disconnect()
      guest?.removeEventListener('dom-ready', ready)
      guest?.removeEventListener('did-start-navigation', clear)
      generation++
    }
  })
</script>

<section class="projects mt-4 border-t border-current/10 pt-3 text-xs">
  <div class="flex items-center gap-1">
    <span class="flex-1 uppercase tracking-wider opacity-60 text-[10px] px-2">{$i18n.t('project.title')}</span>
    <button disabled={busy} title={$i18n.t('project.refresh')} aria-label={$i18n.t('project.refresh')} onclick={() => refresh()}>{@html Refresh}</button>
    <button disabled={busy} title={$i18n.t('project.add')} aria-label={$i18n.t('project.add')} onclick={() => choose('create')}>{@html Plus}</button>
  </div>
  {#if current}
    <button class="w-full text-left truncate font-medium" disabled={busy} onclick={() => refresh(current?.parent || '')}>‹ {$i18n.t('project.back')}</button>
    <div class="px-2 py-1 font-semibold break-words">{current.name}</div>
    {#if directory}<div class="truncate opacity-65 px-2 pb-1" title={directory}>{directory}</div>{/if}
    <button class="w-full text-left font-medium" onclick={() => navigate('folders', selected)}>＋ {$i18n.t('project.new')}</button>
    <div class="flex flex-wrap text-[11px] opacity-80">
      <button onclick={() => { mode = 'create'; path = name = '' }}>{$i18n.t('project.child')}</button>
      <button onclick={() => { mode = 'rename'; path = ''; name = current?.name || '' }}>{$i18n.t('project.rename')}</button>
      <button onclick={() => choose('bind')}>{$i18n.t('project.bind')}</button>
    </div>
  {:else}
    <button class="w-full text-left opacity-80" disabled={busy} onclick={() => choose('create')}>＋ {$i18n.t('project.add')}</button>
  {/if}
  {#if mode}
    <form class="py-2" onsubmit={(event) => { event.preventDefault(); void save() }}>
      {#if path}<div class="break-all opacity-70 pb-2">{path}</div>{/if}
      {#if mode !== 'bind'}
        <input class="bg-black/5 dark:bg-white/10 rounded-lg p-2 w-full" required maxlength="120" bind:value={name} placeholder={$i18n.t('project.name')} />
      {/if}
      <div class="flex justify-end gap-1">
        <button type="button" disabled={busy} onclick={() => { mode = error = '' }}>{$i18n.t('common.cancel')}</button>
        <button type="submit" disabled={busy || !name.trim()} class="font-semibold">{$i18n.t('project.save')}</button>
      </div>
    </form>
  {/if}
  {#if error}<p role="alert" class="px-2 py-1 text-amber-700 dark:text-amber-300">{$i18n.t('project.' + error)}</p>{/if}
  {#each children as item (item.id)}
    <button class="flex w-full items-center gap-2 text-left" disabled={busy} title={item.name} onclick={() => refresh(item.id)}>
      {@html Folder}<span class="truncate">{item.name}</span>
    </button>
  {/each}
  {#if chats.length}
    <div class="text-[10px] uppercase opacity-60 px-2 pt-3 pb-1">{$i18n.t('project.recent')}</div>
    {#each chats as chat (chat.id)}
      <button class="block truncate w-full text-left" title={chat.name} onclick={() => navigate('c', chat.id)}>{chat.name}</button>
    {/each}
  {/if}
</section>

<style>
  .projects button { padding: 6px 7px; border-radius: 8px; cursor: pointer; }
  .projects button:hover { background: color-mix(in srgb, currentColor 8%, transparent); }
  .projects button:disabled { opacity: .45; cursor: default; }
  .projects :global(svg) { width: 15px; height: 15px; flex-shrink: 0; }
</style>
