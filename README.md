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

The visitor area at /account/ is optional. Use /admin/ directly for owner access. Sign in as admin with a personal password and a rotating Google Authenticator code. Initial provisioning uses a private local QR page and a random one-use setup link. Never commit or share this file. Remove it after enrollment. ADMIN_AUTH is a Worker secret, not a Pages variable. Reloading clears the in-memory session, which lasts at most eight hours.

Run npm ci inside _studio. Use npx wrangler d1 execute eluz1um-account --local --file schema.sql and npx wrangler dev for development. Run python test_local.py in a second terminal with Playwright and Chrome installed. Tests use only local D1, reset its owner and create test records. Use npx wrangler deploy for API changes. Pages publishes frontend changes from main.

Counts are events, not distinct visitors. Totals expire after 90 days. The dashboard covers 7 or 30 UTC days. Empty editor values restore static copy. Use Studio.cmd for static media and layout changes.

### Localized media and idea submissions

The standard build runs the language and asset audit. Keep screenshots, full-size links, films, posters and social cards in the language of the page. Update translated artwork in assets/views or the original Russian artwork when UI text changes. The audit catches mismatched paths, missing files and repeated media. Review the actual words in raster images visually.

After changing demo content, use Python with Playwright, Chromium and ffmpeg to refresh localized demo clips and share cards. Set CHROMIUM to a Chromium executable if it is outside the Playwright cache.

    node tools/build-ru.mjs --prepare-media
    python tools/render-media.py
    node tools/build-ru.mjs

Pass language codes to the Python script to refresh selected locales. English uses the original media. The idea form in assets/labs.js keeps drafts separate and creates a mailto link only. When adding a locale, translate the form labels and include the locale in media rendering and checks.
