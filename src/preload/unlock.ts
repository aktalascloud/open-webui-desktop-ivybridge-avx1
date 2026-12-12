import { ipcRenderer } from 'electron'

window.addEventListener('DOMContentLoaded', () => {
  const form = document.querySelector('form')!
  const input = document.querySelector('input')!
  const button = document.querySelector('button')!
  form.onsubmit = async event => {
    event.preventDefault()
    if (button.disabled) return
    button.disabled = true
    const attempt = ipcRenderer.invoke('lock:unlock', input.value)
    input.value = ''
    if (!await attempt) {
      document.querySelector('p')!.hidden = false
      button.disabled = false
      input.focus()
    }
  }
})
