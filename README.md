# eluZ1uM Technologies — studio website

Static site for https://eluz1um.github.io (GitHub Pages, no server-side build).

## Languages

English is the source. The build creates Russian, Spanish, French, German, Brazilian Portuguese and Simplified Chinese pages from i18n/{ru,es,fr,de,pt,zh}.json. Edit each translation before running node tools/build-ru.mjs. English, Russian and each additional locale have the same eight routes including legal/, labs/, lira/, pushup/ and about/. Language links preserve project anchors and the selected slide. Screenshots retain the original app interface.

## Pages

| English (source)        | Russian (generated)        |
| ----------------------- | -------------------------- |
| `index.html`            | `ru/index.html`            |
| `scribnox/index.html`   | `ru/scribnox/index.html`   |
| `helmavio/index.html`   | `ru/helmavio/index.html`   |

- `404.html` — bilingual "page not found" (absolute paths, GitHub Pages serves it for any missing URL)
- `oauth/` — sign-in relay for the Helmavio desktop app (not linked, `noindex`, blocked in `robots.txt`)
- `sitemap.xml`, `robots.txt` — for search engines (sitemap is generated)
- `work-log/` — reports on each piece of work done on the site (Russian)

## Editing text

1. Edit the English page. Translatable text carries `data-i18n="key"`; translatable attributes carry
   `data-i18n-attr="alt:key"`; Russian-only values (screenshots, URLs) carry `data-ru-NAME="…"`.
2. Add or change the Russian text for the same key in `i18n/ru.json`.
3. Rebuild the Russian pages and the sitemap, then commit everything:

   ```
   node tools/build-ru.mjs
   ```

   The script fails if a key has no Russian text and warns about keys that are no longer used.
   Never edit files under `ru/` by hand — they are overwritten.

Visitors whose browser language is Russian are sent from an English page to its Russian twin on their
first visit; the EN/RU switch is a normal link and remembers the choice.

## Assets

- `assets/styles.css` — dark/light styles; `assets/site.js` — theme, mobile menu, Store badges, reveal animation (no tracking)
- `assets/fonts/` — self-hosted Inter, Instrument Serif and Cormorant Garamond (OFL, see its README)
- `assets/og/` — social preview images (1200×630) per page and language
- `assets/icons/` — favicon and Apple touch icon; `assets/logo.svg` — logo
- `assets/sx/`, `assets/hm/`, `assets/*.webp` — product screenshots (`hm/ru-*` and `sx/*` show the Russian UI)

Products: Lira Studio (in development), Scribnox (Microsoft Store 9PL5TT6W1RSF), Helmavio (Microsoft Store 9NWDJV026M44), Pushup Battle (in development).

## Управление портфолио

В Windows откройте Studio.cmd в корне рабочей копии. Для ручного запуска используйте node tools/admin.mjs --manual и откройте локальную ссылку из терминала. Требуются Node.js 20+ и Git с правами записи в репозиторий.

Редактор слушает только 127.0.0.1. Ссылка с одноразовым для сеанса ключом даёт доступ к правке и публикации. Не пересылайте ссылку и не открывайте порт в интернет. Для выхода остановите процесс через Ctrl+C.

Правьте тексты на семи языках. Для замены снимка выберите файл того же формата до 3 МБ. Скриншоты Helmavio и Scribnox также используются на страницах приложений. Не публикуйте личные данные. Сначала сохраните черновик и проверьте языковые версии. Черновик записывается в рабочие файлы. Работайте в отдельной чистой копии без параллельных правок. Кнопка публикации делает коммит и push в main через Git. При расхождении с origin/main или сбое отправки проверьте git status и git log до повторной попытки.

Шаблон главной страницы находится в index.html. Карточкам соответствуют ссылки меню и переводы i18n/ru.json. Сайт не требует запущенного редактора. Политики сайта находятся в legal/. Условия приложений и их отдельные страницы конфиденциальности остаются самостоятельными документами.


## Проверка и редактор

После сборки запустите node tools/audit.mjs. Проверяются канонические адреса, якоря, изображения, видео и ссылки переключателя языка. В демо Лиры используются только синтетический вокал и экспортированные из студии партии. Записи интерфейсов в assets/films показывают браузерные демо. Для замены обзора перезапишите одноимённый MP4 и обновите обложку в assets/og.

Для входа через GitHub можно запустить node tools/admin.mjs --manual внутри собственного GitHub Codespace из ветки main. В разделе Ports проверьте, что порт 4173 имеет видимость Private. Откройте выведенную ссылку в браузере с авторизацией GitHub. Не публикуйте порт и ключ. По окончании остановите процесс и Codespace. Облачная среда расходует квоту GitHub. Публикация требует права записи в main. Локальный Studio.cmd остаётся доступным без облака.

Поисковая аналитика читает CSV с полями Clicks и Impressions либо Клики и Показы. Считаются переходы, показы и CTR только для строк выбранной выгрузки. Данные не отправляются на сервер. На публичных страницах нет счётчика посещений. Заявка формируется в браузере, её отправляет посетитель через свою почту.

## Account and owner dashboard

The public site and /account/ run on GitHub Pages. The Worker in _studio handles passkeys, private requests, owner replies, localized text overrides and daily aggregate counts in D1. Only deploy trusted code under this GitHub Pages origin. No credentials belong in this repository.

The visitor area at /account/ is optional. Use /admin/ directly for owner access. Run Owner.cmd on a trusted computer with authenticated Wrangler after npm ci in _studio. Enter the single-use code under First sign-in within five minutes and confirm a passkey. A new code invalidates the previous code. If interrupted, run Owner.cmd again. Once a key is assigned the command cannot add another owner. Use a backed-up credential manager. No email recovery. Reloading clears the in-memory session, which lasts at most eight hours.

Run npm ci inside _studio. Use npx wrangler d1 execute eluz1um-account --local --file schema.sql and npx wrangler dev for development. Run python test_local.py in a second terminal with Playwright and Chrome installed. Tests use only local D1, reset its owner and create test records. Use npx wrangler deploy for API changes. Pages publishes frontend changes from main.

Counts are events, not distinct visitors. Totals expire after 90 days. The dashboard covers 7 or 30 UTC days. Empty editor values restore static copy. Use Studio.cmd for static media and layout changes.
