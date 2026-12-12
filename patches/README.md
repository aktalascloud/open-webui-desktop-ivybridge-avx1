# Desktop patches · Патчи Desktop

[Upstream / База](https://github.com/open-webui/desktop/tree/f09e8015f7ffa237f4f1b99177abf42c11cc99bc) · [Snapshot / Снимок](https://github.com/aktalascloud/open-webui-desktop-ivybridge-avx1/tree/7c7baf3959d4b827c6d480e34467e08c9a47a6b7) · [SHA-256](manifest.json)

Already applied. To reproduce the fork, start from the linked upstream revision and follow [series](series).
В форке патчи уже применены. Для воспроизведения возьмите указанную базу и соблюдайте порядок [series](series).

| № | Patch / Патч | Change / Изменение | Files / Файлы |
|---:|---|---|---:|
| 1 | [01-projects.patch](01-projects.patch) | Connect local working directories to WebUI folders, nested projects and recent chats / Связывает рабочие каталоги с папками WebUI, подпапками и чатами. | 3 |
| 2 | [02-startup-lock.patch](02-startup-lock.patch) | Protect Desktop startup with an optional PIN or password / Защищает запуск Desktop ПИН-кодом или паролем. | 5 |
| 3 | [03-connection-isolation.patch](03-connection-isolation.patch) | Isolate WebView guests by connection and scope navigation and permissions / Изолирует WebView по подключениям и ограничивает навигацию и разрешения. | 7 |
| 4 | [04-voice-shortcuts.patch](04-voice-shortcuts.patch) | Bind microphone shortcuts to account sessions and add recorder UI and cues / Привязывает голосовые команды к сессии аккаунта, добавляет интерфейс записи и сигналы. | 11 |
| 5 | [05-managed-services.patch](05-managed-services.patch) | Track independently launched WebUI and Terminal, showing readiness and logs in Desktop / Отслеживает независимо запущенные WebUI и Terminal, показывает готовность и логи в Desktop. | 14 |
| 6 | [06-localization.patch](06-localization.patch) | Translate Desktop menus and connection settings / Переводит меню Desktop и настройки подключений. | 14 |
| 7 | [07-desktop-shell.patch](07-desktop-shell.patch) | Wire connection and setup screens, IPC and the Refresh binding into the Desktop shell / Связывает окна подключения и настройки, IPC и кнопку обновления. | 28 |
| 8 | [08-updates.patch](08-updates.patch) | Point updates to the fork’s installer and verify update policy / Направляет обновления на установщик форка и проверяет политику обновлений. | 4 |
| 9 | [09-avx-pty.patch](09-avx-pty.patch) | Build and verify the Windows PTY payload for AVX and LTCG / Собирает и проверяет Windows PTY с AVX и LTCG. | 4 |
| 10 | [10-electron-packaging.patch](10-electron-packaging.patch) | Set Electron dependencies, installer metadata, entitlements and packaged launch checks / Настраивает зависимости Electron, метаданные установщика, права и проверки запуска. | 18 |
| 11 | [11-portable-install.patch](11-portable-install.patch) | Provide portable build commands and the fork installer / Добавляет команды переносимой сборки и установщик. | 4 |
| 12 | [12-ci-build.patch](12-ci-build.patch) | Pin toolchains and package inputs, and run the fork build and publication checks / Закрепляет инструменты и входы сборки, запускает проверки пакетов и публикации. | 9 |
| 13 | [13-project-docs.patch](13-project-docs.patch) | Document fork setup, support and license terms / Описывает установку, поддержку и условия лицензирования форка. | 4 |
| 14 | [14-fork-records.patch](14-fork-records.patch) | Record fork changes, upstream reviews and qualification measurements / Хранит журнал изменений, разбор upstream и результаты проверок. | 2 |
