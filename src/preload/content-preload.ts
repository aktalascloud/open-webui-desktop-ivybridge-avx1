import { ipcRenderer, contextBridge } from 'electron'

// Bridge the embedded WebUI theme, local model events, and allowed requests.

type EventCallback = (data: any) => void
const eventCallbacks: EventCallback[] = []

// Only the host sends these requests. Authentication and terminal credentials stay in the guest.
ipcRenderer.on('desktop:projects', async (_event, request) => {
  if (location.origin !== request.origin || location.hostname !== '127.0.0.1') return
  const token = localStorage.getItem('token')
  const reply = (result: unknown) => ipcRenderer.sendToHost('projects:result', request.key, result)
  if (!token) return reply({ error: 'signin' })
  const api = async (path: string, body?: unknown) => {
    if (localStorage.getItem('token') !== token) throw new Error('signin')
    const response = await fetch('/api/v1/' + path, {
      method: body ? 'POST' : 'GET', redirect: 'error',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined
    })
    if (!response.ok) throw new Error(response.status === 401 ? 'signin' : 'failed')
    return response.json()
  }
  try {
    const { action, id, name, directory, terminalUrl } = request
    const segment = encodeURIComponent(id || '')
    if (action === 'list') {
      const folders = await api('folders/')
      reply({ folders: folders.map((f: any) => ({ id: f.id, name: f.name, parent: f.parent_id })) })
    } else if (action === 'recent') {
      const [folder, chats] = await Promise.all([api('folders/' + segment), api('chats/folder/' + segment + '/list')])
      reply({ directory: folder.data?.working_directory || '', chats: chats.map((c: any) => ({ id: c.id, name: c.title })) })
    } else if (action === 'rename') {
      await api('folders/' + segment + '/update', { name })
      reply({ id })
    } else if (action === 'create' || action === 'bind') {
      const folder = id ? await api('folders/' + segment) : null
      if (folder && (folder.access_grants?.length || folder.data?.share_mode === 'shared')) return reply({ error: 'shared' })
      let data = { ...folder?.data }
      if (action === 'create') {
        data = { terminal_id: data.terminal_id, working_directory: data.working_directory }
      }
      if (directory) {
        const servers = await api('terminals/')
        const matches = servers.filter((s: any) => s.url?.replace(/\/$/, '') === terminalUrl && s.scope !== 'model')
        if (matches.length !== 1) return reply({ error: 'terminal' })
        if (!matches[0].id) {
          // Older Desktop connections were registered without a usable selector.
          const config = await api('configs/terminal_servers')
          const rows = config.TERMINAL_SERVER_CONNECTIONS
          const local = rows.filter((s: any) => s.url === terminalUrl && !s.id && s.name === 'Local Open Terminal')
          if (local.length !== 1 || rows.some((s: any) => s.policy || s.lifecycle)) return reply({ error: 'terminal' })
          const original = JSON.stringify(config)
          local[0].id = crypto.randomUUID()
          if (JSON.stringify(await api('configs/terminal_servers')) !== original) return reply({ error: 'terminal' })
          await api('configs/terminal_servers', config)
          matches[0].id = local[0].id
        }
        data.terminal_id = matches[0].id
        data.working_directory = directory
      }
      const saved = action === 'create'
        ? await api('folders/', { name, parent_id: id || null, data })
        : await api('folders/' + segment + '/update', { data })
      reply({ id: saved.id })
    }
  } catch (error) {
    reply({ error: error instanceof Error && error.message === 'signin' ? 'signin' : 'failed' })
  }
})

// Embedder → Guest (push events from desktop)
ipcRenderer.on('desktop:event', (_event, data) => {
  eventCallbacks.forEach((cb) => cb(data))
})

// ─── Theme Sync: Open WebUI → Desktop ───────────────────
let lastTheme = ''
const syncTheme = (): void => {
  if (location.protocol !== 'http:' && location.protocol !== 'https:') return
  const theme = localStorage.getItem('theme') ?? 'system'
  const resolvedTheme = document.documentElement.classList.contains('dark') ? 'dark' : 'light'
  const background = document.querySelector('meta[name="theme-color"]')?.getAttribute('content') ||
    (resolvedTheme === 'dark' ? '#171717' : '#ffffff')
  const signature = JSON.stringify({ theme, resolvedTheme, background })
  if (signature === lastTheme) return
  lastTheme = signature
  ipcRenderer.sendToHost('webview:event', {
    type: 'theme:update', data: { theme, resolvedTheme, background }
  })
}

// Run after WebUI finishes changing its classes, palette, and theme-color metadata.
const scheduleTheme = (): void => queueMicrotask(syncTheme)
contextBridge.exposeInMainWorld('applyTheme', scheduleTheme)
window.addEventListener('DOMContentLoaded', () => {
  const observer = new MutationObserver(scheduleTheme)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] })
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) observer.observe(meta, { attributes: true, attributeFilter: ['content'] })
  syncTheme()
  window.addEventListener('unload', () => observer.disconnect(), { once: true })
})

// Expose to the Open WebUI page via contextBridge (secure, unforgeable)
contextBridge.exposeInMainWorld('electronAPI', {
  // Push events: desktop → Open WebUI
  onEvent: (callback: EventCallback): void => {
    eventCallbacks.push(callback)
    ipcRenderer.sendToHost('webview:ready')
  },

  // Request/Response: Open WebUI → desktop
  send: (data: any): Promise<any> => {
    return new Promise((resolve) => {
      const id = Math.random().toString(36).slice(2)
      const handler = (_event: any, response: any) => {
        if (response?._responseId === id) {
          ipcRenderer.removeListener('desktop:response', handler)
          resolve(response.data)
        }
      }
      ipcRenderer.on('desktop:response', handler)
      ipcRenderer.sendToHost('webview:send', { ...data, _requestId: id })
    })
  }
})
