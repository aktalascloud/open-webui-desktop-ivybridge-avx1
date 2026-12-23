# Desktop patches · Патчи Desktop

[Upstream / База](https://github.com/open-webui/desktop/tree/f09e8015f7ffa237f4f1b99177abf42c11cc99bc) · [Snapshot / Снимок](https://github.com/aktalascloud/open-webui-desktop-ivybridge-avx1/tree/73b167de48a02db2282edf7388c7ca13f2937cf5) · [SHA-256](manifest.json)

Already applied. To reproduce the fork, start from the linked upstream revision and follow [series](series).
В форке патчи уже применены. Для воспроизведения возьмите указанную базу и соблюдайте порядок [series](series).

| № | Patch / Патч | Change / Изменение | Files / Файлы |
|---:|---|---|---:|
| 1 | [01-python-download.patch](01-python-download.patch) | Use one verified URL and SHA-256 for Python download, cache and extraction / Единые URL и SHA-256 для загрузки Python, кэша и распаковки. | 3 |
| 2 | [02-projects.patch](02-projects.patch) | Connect local working directories to WebUI folders, nested projects and recent chats / Связывает рабочие каталоги с папками WebUI, подпапками и чатами. | 3 |
| 3 | [03-startup-lock.patch](03-startup-lock.patch) | Protect Desktop startup with an optional PIN or password / Защищает запуск Desktop ПИН-кодом или паролем. | 5 |
| 4 | [04-connection-isolation.patch](04-connection-isolation.patch) | Isolate WebView guests by connection and scope navigation and permissions / Изолирует WebView по подключениям и ограничивает навигацию и разрешения. | 7 |
| 5 | [05-voice-shortcuts.patch](05-voice-shortcuts.patch) | Bind microphone shortcuts to account sessions and add recorder UI and cues / Привязывает голосовые команды к сессии аккаунта, добавляет интерфейс записи и сигналы. | 11 |
| 6 | [06-managed-services.patch](06-managed-services.patch) | Track independently launched WebUI and Terminal, showing readiness and logs in Desktop / Отслеживает независимо запущенные WebUI и Terminal, показывает готовность и логи в Desktop. | 13 |
| 7 | [07-localization.patch](07-localization.patch) | Translate Desktop menus and connection settings / Переводит меню Desktop и настройки подключений. | 14 |
| 8 | [08-desktop-shell.patch](08-desktop-shell.patch) | Wire connection and setup screens, IPC and the Refresh binding into the Desktop shell / Связывает окна подключения и настройки, IPC и кнопку обновления. | 28 |
| 9 | [09-updates.patch](09-updates.patch) | Point updates to the fork’s installer and verify update policy / Направляет обновления на установщик форка и проверяет политику обновлений. | 4 |
| 10 | [10-avx-pty.patch](10-avx-pty.patch) | Build and verify the Windows PTY payload for AVX and LTCG / Собирает и проверяет Windows PTY с AVX и LTCG. | 4 |
| 11 | [11-electron-packaging.patch](11-electron-packaging.patch) | Set Electron dependencies, installer metadata, entitlements and packaged launch checks / Настраивает зависимости Electron, метаданные установщика, права и проверки запуска. | 18 |
| 12 | [12-portable-install.patch](12-portable-install.patch) | Provide portable build commands and the fork installer / Добавляет команды переносимой сборки и установщик. | 4 |
| 13 | [13-ci-build.patch](13-ci-build.patch) | Pin toolchains and package inputs, and run the fork build and publication checks / Закрепляет инструменты и входы сборки, запускает проверки пакетов и публикации. | 8 |
| 14 | [14-project-docs.patch](14-project-docs.patch) | Document fork setup, support and license terms / Описывает установку, поддержку и условия лицензирования форка. | 4 |
| 15 | [15-fork-records.patch](15-fork-records.patch) | Record fork changes, upstream reviews and qualification measurements / Хранит журнал изменений, разбор upstream и результаты проверок. | 2 |
