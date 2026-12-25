# Rasoi POS

[![Deploy to GitHub Pages](https://github.com/muhammadhurres/Rasoi-POS/actions/workflows/deploy.yml/badge.svg?branch=main)](https://github.com/muhammadhurres/Rasoi-POS/actions/workflows/deploy.yml)

Rasoi POS is a mobile-first restaurant point-of-sale and finance Progressive Web App (PWA). It helps a restaurant manage its menu, open and paid orders, expenses, and basic sales and profit summaries. The app stores its working data in the browser's IndexedDB; this repository does not include an application server or cloud-sync service.

[Open the landing page](https://muhammadhurres.github.io/Rasoi-POS/) · [Launch the POS app](https://muhammadhurres.github.io/Rasoi-POS/pos.html)

## Features

- **Orders:** Create named orders, add menu items, apply discounts, keep orders open or mark them payment-pending, and record completed payments as cash, online, or card.
- **Menu:** Add, edit, categorize, search, and mark dishes unavailable. Import menu data from Excel (`.xlsx`/`.xls`), CSV, JSON, text, PDFs with extractable text, or menu images. Review and edit parsed items before saving; image OCR currently uses English.
- **Order history:** Search paid orders and filter by year, month, date, weekday, and time range.
- **Finance:** Summarize sales, payment methods, optional dish costs, expenses, net profit, and top-selling dishes for today, the past seven days, this month, or all time.
- **Backups:** Export a full JSON backup, restore from JSON, or export paid orders as CSV.
- **Preferences and installability:** Choose English or Urdu UI labels, increase text and button size, and install the PWA where the browser supports installation.

## Requirements

- Node.js 22
- npm

## Run locally

```bash
npm ci
npm run dev
```

Vite prints the local development URL (normally `http://localhost:5173`). To make the development server available to other devices on your local network:

```bash
npm run dev -- --host 0.0.0.0
```

## Project scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server. |
| `npm run build` | Type-check with TypeScript project build mode and create the production site in `dist/`. |
| `npm run build:android` | Build the web app and prepare the Capacitor app assets. |
| `npm run android:sync` | Build web assets and sync them into the Android project. |
| `npm run android:open` | Open the native project in Android Studio. |
| `npm run preview` | Preview the production build locally. Run `npm run build` first. |
| `npm test` | Run the Vitest unit tests once. |
| `npm run typecheck` | Run the TypeScript compiler without emitting files. |

## Project structure

```text
src/
  components/   Order, menu, history, finance, and menu-import screens
  db/           IndexedDB schema and persistence, order lifecycle, and backup/restore
  types/        Shared POS and backup data types
  utils/        Menu parsing, file import, finance calculations, dates, currency, and UI text
  __tests__/    Unit tests for persistence, parsers, finance calculations, and date filters
public/         PWA icon and static metadata files
android/        Capacitor Android project
scripts/        Build helpers
.github/
  workflows/    GitHub Pages deployment and Android release workflows
index.html      Landing page served at the site root
pos.html        React POS app entry point
vite.config.ts  Vite multi-page build and PWA configuration
```

The React app starts in `src/main.tsx`; `src/App.tsx` coordinates the four main screens. The production web build serves the static landing page at `/` and the POS app at `/pos.html`. The Android wrapper opens the POS app directly.

## Deployment

### GitHub Pages

The workflow in [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) builds the app with `npm ci` and `npm run build`, then deploys `dist/` to GitHub Pages. It runs on pushes to `main` and on manual workflow dispatch. In the repository's **Settings → Pages**, select **GitHub Actions** as the build and deployment source.

After a successful Pages deployment:

- Landing page: `https://muhammadhurres.github.io/Rasoi-POS/`
- POS app: `https://muhammadhurres.github.io/Rasoi-POS/pos.html`

### Vercel

Import this GitHub repository into Vercel. The included `vercel.json` builds with `npm run build` and publishes `dist/`; the root URL serves the landing page and `/pos.html` serves the PWA.

### Android APK and GitHub Releases

The Android app is a Capacitor wrapper around the PWA. Before creating a release, generate one persistent Android signing key and add these repository secrets under **Settings → Secrets and variables → Actions**:

- `ANDROID_KEYSTORE_BASE64` — Base64-encoded `.jks` file
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

Keep the keystore and its passwords private and backed up securely. Never commit the keystore or share it in chat; losing the key prevents updates to the installed app. With JDK 21 available, generate the key on Windows:

```powershell
keytool -genkeypair -v -keystore rasoi-pos-release.jks -alias rasoipos -keyalg RSA -keysize 2048 -validity 10000
```

You can send the Base64 value directly to GitHub CLI without printing it:

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes(".\rasoi-pos-release.jks")) | gh secret set ANDROID_KEYSTORE_BASE64
```

After all four secrets are set, push a new, unused version tag to trigger the signed APK build and GitHub Release. For example:

```bash
git tag v1.1.0
git push origin v1.1.0
```

For a local debug build, install Android Studio with Android SDK Platform 36 and use JDK 21 for Gradle:

```powershell
npm ci
npm run android:sync
cd android
.\gradlew.bat assembleDebug
```

The local debug APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`.

## Technology and dependencies

- **UI:** React 18, React DOM, and Lucide icons (`lucide-react`).
- **Build and PWA:** Vite, the Vite React plugin, and `vite-plugin-pwa`.
- **Android:** Capacitor.
- **Browser storage:** `idb` for IndexedDB access.
- **Menu imports:** `pdfjs-dist` for PDF text, `tesseract.js` for image OCR, and `xlsx` for spreadsheet and CSV parsing.
- **Types and tests:** TypeScript, Vitest, and `fake-indexeddb` for storage tests.

## Data storage and privacy

Menu items, orders, expenses, and settings are stored in IndexedDB in the browser profile for the app's origin. No server-side database, user account, or cloud synchronization is configured in this repository. Local browser storage is not a backup and is not encrypted by the app. It can be lost if browser/site data is cleared or the app is removed, so export backups regularly and protect any exported files.

Restoring a JSON backup replaces the existing app data in that browser. Export a current backup before restoring if you need to keep the current data. CSV export contains paid orders; use JSON for the complete backup, including settings, menu, orders, and expenses.

The app is designed as an installable, offline-first PWA. Offline use depends on browser support and the app assets having been loaded and cached; the first visit and installation require a network connection. File-import offline availability is not guaranteed: the PDF worker and OCR resources are not explicitly included in the service-worker precache configuration. Menu-photo OCR uses Tesseract.js and the English language model.

## Tests

The current Vitest suite covers IndexedDB persistence and backup/restore, menu parsing, finance summaries, and history date/time filters. Run it with `npm test`. The repository does not currently define a lint script or end-to-end browser tests.

## Limitations

Rasoi POS is a local record-keeping tool, not a payment processor or accounting service. The current source does not implement cloud synchronization, user accounts, multiple-device data sharing, or server-side backups. Imported menu text and OCR results are best-effort and should be reviewed before saving. The current production build also emits a 922 kB JavaScript chunk, above Vite's default 500 kB warning threshold.

## License

No license file is currently included, so the repository does not explicitly grant reuse or redistribution rights.
