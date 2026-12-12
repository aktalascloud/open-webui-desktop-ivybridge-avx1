import { BrowserWindow, ipcMain, safeStorage, app } from 'electron'
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { readFile, writeFile, rename, unlink } from 'node:fs/promises'
import { join } from 'node:path'

const derive = promisify(scrypt)
type RecordData = { kind: 'pin' | 'password'; salt: string; hash: string }
let record: RecordData | null = null
let checking = false
let failures = 0
let retryAt = 0

async function verify(value: string): Promise<boolean> {
  if (!record) return true
  if (Date.now() < retryAt || typeof value !== 'string' || value.length > 256) return false
  const actual = await derive(value, record.salt, 64) as Buffer
  if (!timingSafeEqual(actual, Buffer.from(record.hash, 'hex'))) {
    failures++
    if (failures >= 5) retryAt = Date.now() + Math.min(60000, 2000 * 2 ** (failures - 5))
    return false
  }
  failures = retryAt = 0
  return true
}

export async function startupLock(owner: () => BrowserWindow | null, russian: boolean): Promise<BrowserWindow | null> {
  const file = join(app.getPath('userData'), 'startup-lock.bin')
  try {
    const bytes = await readFile(file)
    const saved = JSON.parse(safeStorage.decryptString(bytes))
    if (!['pin', 'password'].includes(saved?.kind) || !/^[a-f0-9]{128}$/.test(saved.hash) ||
        !/^[a-f0-9]{32}$/.test(saved.salt)) throw new Error('Invalid lock record')
    record = saved
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
  }
  ipcMain.handle('lock:settings', async (event, kind, current, next) => {
    if (event.sender !== owner()?.webContents || event.senderFrame !== event.sender.mainFrame) return 'denied'
    if (kind === 'status') return record?.kind ?? 'off'
    if (checking || !['pin','password','off'].includes(kind)) return 'denied'
    checking = true
    try {
      if (!await verify(current)) return 'denied'
      if (kind === 'off') {
        if (record) await unlink(file)
        record = null
      } else {
        if (typeof next !== 'string' || next.length > 256 ||
            (kind === 'pin' ? !/^\d{4,12}$/.test(next) : next.trim().length < 8)) return 'invalid'
        if (!safeStorage.isEncryptionAvailable()) return 'error'
        const salt = randomBytes(16).toString('hex')
        const hash = (await derive(next, salt, 64) as Buffer).toString('hex')
        const updated = { kind, salt, hash }
        await writeFile(file + '.tmp', safeStorage.encryptString(JSON.stringify(updated)), { mode: 0o600 })
        await rename(file + '.tmp', file)
        record = updated
      }
      return 'saved'
    } catch { return 'error' } finally { checking = false }
  })
  if (!record) return null
  const gate = new BrowserWindow({
    width: 410, height: 330, resizable: false, autoHideMenuBar: true, title: 'Open WebUI',
    backgroundColor: '#151515',
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, devTools: false,
      preload: join(__dirname, '../preload/unlock.js') }
  })
  gate.setMenu(null)
  gate.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  gate.webContents.on('will-navigate', event => event.preventDefault())
  const pin = record.kind === 'pin'
  const label = pin ? (russian ? 'ПИН-код' : 'PIN') : (russian ? 'Пароль' : 'Password')
  const html = '<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; form-action \'none\'">' +
    '<style>body{background:#151515;color:white;font:14px system-ui;padding:24px}input,button{box-sizing:border-box;width:100%;border:0;border-radius:10px;padding:12px;margin-top:10px}input{background:#303030;color:white}button{cursor:pointer}p{color:#ffae98}</style>' +
    '<h2>Open WebUI</h2><form><label>' + label + '<input autofocus required maxlength="256" type="password" autocomplete="off" inputmode="' +
    (pin ? 'numeric' : 'text') + '"></label><button>' + (russian ? 'Разблокировать' : 'Unlock') +
    '</button><p role="alert" hidden>' + (russian ? 'Проверьте ввод и повторите позже.' : 'Check your entry and retry shortly.') + '</p></form>'
  await new Promise<void>((resolve, reject) => {
    let unlocked = false
    gate.once('closed', () => { if (!unlocked) app.quit() })
    ipcMain.handle('lock:unlock', async (event, value) => {
      if (checking || event.sender !== gate.webContents || event.senderFrame !== event.sender.mainFrame) return false
      checking = true
      try {
        if (!await verify(value)) return false
        unlocked = true
        ipcMain.removeHandler('lock:unlock')
        gate.hide()
        resolve()
        return true
      } finally { checking = false }
    })
    gate.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html)).catch(reject)
  })
  return gate
}
