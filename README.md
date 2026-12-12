# Open WebUI Desktop · Windows x64 / AVX1

[Скачать EXE · Download EXE](https://github.com/aktalascloud/open-webui-desktop-ivybridge-avx1/releases/latest/download/Open-WebUI-AVX1-Setup.exe) · [Русский](#русский) · [English](#english) · [Патчи · Patches](patches/README.md) · [Upstream](https://github.com/open-webui/desktop)

## Русский

Форк Open WebUI Desktop для Windows x64. Нативный модуль терминала проверен на Intel Ivy Bridge с AVX1. WebUI и Open Terminal могут работать независимо от Desktop.

1. Запустите `Open-WebUI-AVX1-Setup.exe` и войдите в локальный WebUI.
2. В разделе **Проекты → Добавить проект** выберите рабочий каталог. Подпапки наследуют его при создании. Из проекта можно начать чат или открыть недавний.
3. При желании задайте ПИН-код или пароль в **Настройки → Основные → Защита запуска Desktop**. Блокировка действует при новом запуске приложения. У браузера и Terminal своя авторизация.

## English

A Windows x64 fork of Open WebUI Desktop. The native terminal module was tested on Intel Ivy Bridge with AVX1. WebUI and Open Terminal can run independently of Desktop.

1. Run `Open-WebUI-AVX1-Setup.exe` and sign in to your local WebUI.
2. Choose **Projects → Add project** and select a working directory. Subfolders inherit it at creation. Start a chat or reopen a recent conversation from the project.
3. Optionally set a PIN or password in **Settings → General → Desktop startup lock**. The lock applies on a fresh app launch. Browser and Terminal access use separate authentication.

## Проверки · Verification

[Релиз и SHA-256 · Release and SHA-256](https://github.com/aktalascloud/open-webui-desktop-ivybridge-avx1/releases/latest) · [Результаты · Results](.avx1/measurements/latest.json) · [Windows CI](https://github.com/aktalascloud/open-webui-desktop-ivybridge-avx1/actions/runs/48934901306)

**Сборка · Build** — Python 3.12+, Git, GitHub CLI · `Build.cmd status` → `Build.cmd build`
