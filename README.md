# Thomas English Café: static site (HTML5 + Sass)

📘 **[Website features guide](docs/index.html)**, a page-by-page tour with screenshots (`docs/`).

A small, responsive, interactive website. All page copy lives in one **encrypted JSON** file. The browser decrypts it and renders it at runtime.

## Folder
```
tec-site/
├─ index.html  services.html  blog.html  post.html  portfolio.html  contact.html   ← HTML5 page shells (SEO head + JSON-LD)
├─ scss/                 ← Sass source
│  ├─ abstracts/  _tokens (colours, fonts, breakpoints) · _mixins
│  ├─ base/       _base (reset, type scale, grid, motion)
│  ├─ layout/     _header (dark navy, inverted) · _footer
│  ├─ components/ _components (buttons, chips, cards, FAQ, forms, modal, compare slider…)
│  └─ pages/      _pages (home, services, blog/post, portfolio, contact)
├─ css/main.css          ← compiled from scss (don't edit by hand)
├─ js/app.js             ← decrypts content, renders pages, interactions
├─ data/content.enc.json ← encrypted content (AES-256-GCM)
├─ icons/sprite.svg      ← Iconsax Linear icons (+ icons/svg/*.svg standalone)
├─ img/logo.svg        ← full-colour logo (cropped from Referance/Logo/ThomasCafe-03.svg)
├─ _src/content.json     ← EDIT CONTENT HERE (plain text; do not deploy this folder)
└─ tools/                ← build scripts
```

## Commands
```
npm install            # one-time: installs sass and the Iconsax icons package
npm run build          # icons + encrypt content + compile Sass
npm run build:data     # after editing _src/content.json
npm run watch:css      # while editing scss
npm run serve          # http://localhost:5180
```
The site must be opened through a web server: `fetch()` and Web Crypto don't work on `file://` pages.

## Fonts (two families only)
- **Fraunces** (serif) for titles: Light, Regular and SemiBold, plus Light Italic and Italic for the gold accent words.
- **Plus Jakarta Sans** (sans) for body copy: Regular, Medium, SemiBold, Bold and Italic.

## Header
The header is dark navy (#00203F). The links, phone number, menu button and site name are inverted to white and gold. The logo is the full-colour SVG shown as-is (its gold wordmark already carries the name, so no extra text sits beside it).

## Interactions
- **Home:**
  - The editing demo types its rewrite, then shows editor's margin notes. It has a Replay button.
  - A "What are you working on?" picker recommends a service and pre-fills the contact form.
  - The client strip scrolls continuously, and the stats count up.
- **Services:** tabs switch between services (arrow keys and deep links like `services.html#translation` work), and a toggle switches pricing between one-off and ongoing.
- **Daily Blog:**
  - Category filters and live search (press `/` to focus the search box).
  - A "Show more" button, and a friendly message when nothing matches.
- **Post:** reading-progress bar, a table of contents that tracks your position, copy-link and share buttons, a "Was this helpful?" vote, and previous/next and related posts.
- **Portfolio:** 18 real client projects (XSQUARE, H3 Dynamics, Changi Airport, Singapore Pools and more) with category filters and a pop-up showing the deliverables and our four-step roadmap.
- **Contact:**
  - A three-step form with friendly validation, drag-and-drop file upload, a character counter and a summary before sending.
  - A personal thank-you message after sending.
  - Live clocks for Kochi, Singapore and Seoul, and a copy-address button.
- **Everywhere:** a dismissible announcement bar, a sticky header that shrinks on scroll, a mobile drawer menu, a back-to-top button with a progress ring, scroll reveals, toasts and `prefers-reduced-motion` support.

## About the encryption: please read
- The content is encrypted with AES-256-GCM, using a key derived with PBKDF2-SHA256 (150k iterations).
- The browser must decrypt the file, so the passphrase ships inside `js/app.js`. This stops casual copying and scraping of the raw JSON, but it is **not** real security. Never put secrets in the content.
- **SEO trade-off:** search engines only see the page text after running the JavaScript.
  - Google does run JavaScript, but more slowly. Many other crawlers and AI bots don't run it at all.
  - Each shell keeps its title, meta description, canonical URL and JSON-LD in plain HTML, so the basics are still indexed.
  - For the best rankings in production, render the pages on the server (WordPress + React SSR / Next.js) and use the encrypted JSON only for content you don't want scraped.

## Going live with WordPress + React
- Content in `_src/content.json` maps to WordPress pages and posts, plus custom post types for Services, FAQ and Portfolio samples (with ACF fields).
- The React components mirror the render functions in `app.js` (header, footer, post card, service panel and so on).
- The contact form posts to Contact Form 7 or Gravity Forms REST.

## Temporary reference site (GitHub Pages)
`.github/workflows/pages.yml` publishes the public files (HTML, css, js, data, icons, img) when you run it by hand from the **Actions** tab (**Run workflow**).
It doesn't run automatically on push.
Live preview: https://uidamaljith.github.io/ThomasEnlishCafe/ · Features guide: https://uidamaljith.github.io/ThomasEnlishCafe/docs/
It also adds a `robots.txt` that blocks search engines while this is a reference build.
One-time setup: in the GitHub repo, open **Settings → Pages** and set **Source** to **GitHub Actions**.
