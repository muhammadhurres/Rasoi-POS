<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./public/icon.svg">
  <img src="./public/icon.svg" alt="Rasoi POS Logo" width="128" height="128">
</picture>

# **RASOI POS**

### **Restaurant intelligence, beautifully simplified.**

[![Typing SVG](https://readme-typing-svg.demolab.com?font=Fira+Code&weight=700&size=24&pause=1000&color=F59E0B&center=true&vCenter=true&random=false&width=700&lines=Offline-first+restaurant+operations;Smart+orders.+Elegant+menus.+Clear+finance.;Built+for+speed+on+every+device;Privacy-first+data+with+zero+cloud+dependency)](https://git.io/typing-svg)

[![Live Demo](https://img.shields.io/badge/🚀_LIVE_DEMO-Rasoi_POS-ff9f1c?style=for-the-badge)](https://muhammadhurres.github.io/Rasoi-POS/)
[![Vercel](https://img.shields.io/badge/☁️_PRODUCTION-Vercel-000000?style=for-the-badge&logo=vercel)](https://rasoi-pos-drab.vercel.app)
[![Android](https://img.shields.io/badge/📱_ANDROID-Capacitor-3DDC84?style=for-the-badge&logo=android&logoColor=white)](#-android)
[![PWA](https://img.shields.io/badge/⚡_PWA-Installable-5A0FC8?style=for-the-badge)](#-quick-start)

[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=0b2533)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Capacitor](https://img.shields.io/badge/Capacitor-9-119EFF?style=flat-square&logo=capacitor&logoColor=white)](https://capacitorjs.com/)
[![IndexedDB](https://img.shields.io/badge/IndexedDB-Offline_Empire-1F6E43?style=flat-square)](https://developer.mozilla.org/docs/Web/API/IndexedDB_API)
[![License](https://img.shields.io/badge/License-Proprietary-lightgrey?style=flat-square)](#-license)

**A resilient, offline-first point-of-sale and financial command center for modern restaurants.**

</div>

---

## ✨ Why Rasoi POS?

Rasoi POS transforms a restaurant's everyday workflow into a **calm, precise, and remarkably fast experience**. From opening an order to understanding the day's profitability, every interaction is designed for touch-first operation and dependable local control.

> **No cloud account. No remote database. No recurring vendor lock-in.**
> Your menu, orders, expenses, settings, and backups remain in your browser profile or Android application storage.

<table>
  <tr>
    <td width="50%">
      <h3>🍽️ Command the floor</h3>
      Create orders, curate dishes, apply discounts, and move seamlessly from open to pending to paid.
    </td>
    <td width="50%">
      <h3>📊 Know the numbers</h3>
      Measure sales, payment methods, costs, expenses, net profit, and top-selling dishes.
    </td>
  </tr>
  <tr>
    <td width="50%">
      <h3>🧾 Import at the speed of thought</h3>
      Bring menus in through PDF, photo, Excel, CSV, JSON, or plain text.
    </td>
    <td width="50%">
      <h3>🔐 Keep the business yours</h3>
      Export complete backups, restore with confidence, and operate without a server.
    </td>
  </tr>
</table>

## 🧭 Experience Map

| Workspace | What it delivers |
|:---|:---|
| **Orders** | Named orders, live item totals, discounts, pending orders, cash / online / card settlements |
| **Menu** | Categories, search, availability, dish pricing, optional costs, bulk imports, and review-before-save |
| **History** | Paid-order search with year, month, date, weekday, and exact time-range filters |
| **Finance** | Sales, payment mix, expenses, net profit, and top dishes across flexible reporting periods |
| **Preferences** | English or Urdu labels, larger text and controls, restaurant name, currency, and full JSON data tools |

## 🎬 Feature Showcase

<details open>
<summary><b>🛒 Order lifecycle</b></summary>

- Create a named order and select dishes from the active menu
- Review quantities and apply order-wide discounts
- Keep an order open or mark it pending
- Complete payments with **Cash**, **Online**, or **Card**
- Delete or edit orders throughout the workflow
- Track pending orders directly from the bottom navigation

</details>

<details>
<summary><b>🍛 Intelligent menu management</b></summary>

- Add, edit, search, categorize, and disable menu items
- Import menu data from `.xlsx`, `.xls`, `.csv`, `.json`, `.txt`, extractable PDFs, or images
- Review parsed dishes before committing them to the menu
- Image OCR is currently configured for **English**
- PDF text extraction is powered by PDF.js

</details>

<details>
<summary><b>📈 Business intelligence</b></summary>

- Today's sales and profitability
- Seven-day, monthly, or all-time views
- Payment-method breakdown
- Optional dish-cost accounting
- Expense tracking
- Net profit and leading-dish reporting

</details>

<details>
<summary><b>🛡️ Portability & recovery</b></summary>

- Export a complete JSON backup
- Restore menu, orders, expenses, and settings
- Export paid orders to CSV
- Install as a PWA on supported browsers
- Wrap and distribute as an Android application with Capacitor

</details>

## 🏛️ Architecture

```mermaid
flowchart LR
    A[React Interface] --> B[Application State]
    B --> C[Storage Facade]
    C --> D[(IndexedDB)]
    A --> E[Menu Import Pipeline]
    E --> F[PDF.js]
    E --> G[XLSX / CSV]
    E --> H[Tesseract OCR]
    B --> I[Finance Engine]
    I --> J[Sales & Profit Reports]
    A --> K[Service Worker]
    K --> L[Installable PWA]
    L --> M[Capacitor Android]
```

## 🧩 Technology Constellation

<div align="center">

<img src="https://skillicons.dev/icons?i=react,ts,vite,html,css,js,androidstudio,gradle,git,github&perline=5" alt="Technology stack">

</div>

| Layer | Technologies |
|:---|:---|
| Interface | React 18, React DOM, Lucide React |
| Experience | Mobile-first CSS, responsive navigation, English & Urdu localization |
| Application | TypeScript 5.6 |
| Build | Vite 6, TypeScript project build mode |
| Persistence | IndexedDB with `idb` |
| Imports | PDF.js, Tesseract.js, SheetJS |
| Delivery | Vite PWA, GitHub Pages, Vercel, Capacitor 9 |
| Quality | Vitest, fake-indexeddb |

## 🚀 Quick Start

### Prerequisites

- **Node.js 22**
- **npm**

### Installation

```bash
git clone https://github.com/muhammadhurres/Rasoi-POS.git
cd Rasoi-POS
npm ci
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

To expose the development server to other devices on your network:

```bash
npm run dev -- --host 0.0.0.0
```

### Essential Commands

| Command | Purpose |
|:---|:---|
| `npm run dev` | Launch the Vite development server |
| `npm run build` | Type-check and create the production build |
| `npm run preview` | Preview the compiled application locally |
| `npm test` | Run the Vitest suite once |
| `npm run typecheck` | Type-check without emitting output |
| `npm run build:android` | Build web assets and prepare Capacitor |
| `npm run android:sync` | Build and synchronize the Android project |
| `npm run android:open` | Open the native project in Android Studio |

## 📁 Project Anatomy

```text
Rasoi-POS/
├── src/
│   ├── components/       Orders, menu, history, finance, and import UI
│   ├── db/               IndexedDB persistence and data operations
│   ├── types/            Shared application and backup models
│   ├── utils/            Parsers, importers, finance, dates, currency, i18n
│   ├── __tests__/        Persistence, parser, finance, and date tests
│   ├── App.tsx           Application shell and screen orchestration
│   └── main.tsx          React entry point
├── public/               PWA metadata and brand assets
├── android/              Capacitor Android wrapper
├── scripts/              Android web preparation utilities
├── index.html            Landing page
├── pos.html              POS application entry
└── vite.config.ts        Multi-page and PWA build configuration
```

## 🌐 Deployment

### GitHub Pages

The repository workflow builds with `npm ci && npm run build`, publishes `dist/`, and runs on pushes to `main` or manual dispatch.

- **Landing:** <https://muhammadhurres.github.io/Rasoi-POS/>
- **POS:** <https://muhammadhurres.github.io/Rasoi-POS/pos.html>
- Configure Pages with **GitHub Actions** as the deployment source.

### Vercel

Import the repository into Vercel. The included `vercel.json` builds the application with `npm run build` and publishes `dist/`.

## 📱 Android

Rasoi POS uses **Capacitor 9** to present the PWA inside a native Android project.

```bash
npm ci
npm run android:sync
```

Open the project:

```bash
npm run android:open
```

The native APK build requires **JDK 21** and **Android SDK Platform 36**.

### Signed release workflow

Store a persistent release keystore and these repository secrets:

| Secret | Purpose |
|:---|:---|
| `ANDROID_KEYSTORE_BASE64` | Base64-encoded `.jks` keystore |
| `ANDROID_KEYSTORE_PASSWORD` | Keystore password |
| `ANDROID_KEY_ALIAS` | Signing key alias |
| `ANDROID_KEY_PASSWORD` | Signing key password |

Never commit a keystore or publish its passwords. Losing the signing key can prevent future updates to the installed application.

Generate a release key:

```powershell
keytool -genkeypair -v -keystore rasoi-pos-release.jks `
  -alias rasoipos -keyalg RSA -keysize 2048 -validity 10000
```

Push a new version tag to trigger the signed release workflow:

```bash
git tag v1.1.0
git push origin v1.1.0
```

## 🔒 Privacy & Data Integrity

Rasoi POS is intentionally self-contained:

- Menus, orders, expenses, and preferences live in IndexedDB
- There is no account system or remote application database
- Backups are local export artifacts
- Browser storage may be removed when site data is cleared
- Restoring JSON replaces the existing app data
- Export a current backup before restoration

> [!IMPORTANT]
> IndexedDB is not an encrypted backup system. Export important data regularly and protect backup files.

## 🧪 Quality

The Vitest suite covers:

- IndexedDB persistence
- JSON backup and restoration
- Menu parsing
- Finance calculations
- History date and time filters

```bash
npm test
```

The repository does not currently define a lint script or end-to-end browser test suite.

## ⚠️ Known Boundaries

- This is a local record-keeping application, not a payment processor
- No server-side accounting or cloud synchronization is implemented
- OCR and imported text require human review
- Offline imports may depend on online availability of PDF/OCR resources
- The app is not an official financial or tax accounting system
- The production build can produce a JavaScript bundle above Vite's default warning threshold

## 🤝 Contributing

Contributions are welcome. For focused, maintainable improvements:

1. Fork the repository
2. Create a feature branch
3. Make the change with tests where appropriate
4. Run `npm test` and `npm run build`
5. Open a pull request with a concise explanation and relevant screenshots

```bash
git checkout -b feature/your-improvement
npm test
npm run build
git add .
git commit -m "Add your improvement"
git push origin feature/your-improvement
```

## 📜 License

No license file is currently included. Accordingly, no explicit permission is granted to reuse or redistribute this source code.

---

<div align="center">

## 👑 Created & Crafted by

<a href="https://github.com/muhammadhurres">
  <img src="./public/muhammad-hurres.jpg" width="120" height="120" alt="Muhammad Hurres" style="border-radius:50%">
</a>

### **Muhammad Hurres**

**Founder · Developer · Digital Craftsman**

[![GitHub](https://img.shields.io/badge/GitHub-muhammadhurres-181717?style=for-the-badge&logo=github)](https://github.com/muhammadhurres)
[![Portfolio](https://img.shields.io/badge/Project-Rasoi_POS-F59E0B?style=for-the-badge&logo=google-chrome&logoColor=white)](https://rasoi-pos-drab.vercel.app)

<br>

[![Star](https://img.shields.io/badge/⭐_STAR_THIS_REPOSITORY-Support_the_builder-F59E0B?style=for-the-badge)](https://github.com/muhammadhurres/Rasoi-POS/stargazers)
[![Fork](https://img.shields.io/badge/🍴_FORK_THE_PROJECT-Contribute_your_vision-3B82F6?style=for-the-badge)](https://github.com/muhammadhurres/Rasoi-POS/fork)
[![Issues](https://img.shields.io/badge/🐛_OPEN_AN_ISSUE-Report_a_problem-EF4444?style=for-the-badge)](https://github.com/muhammadhurres/Rasoi-POS/issues)

<br>

<sub><b>RASOI POS</b> — designed for the rhythm of the restaurant.</sub>

<br><br>

<img src="https://capsule-render.vercel.app/api?type=waving&height=120&section=footer&color=0:F59E0B,100:EA580C" width="100%" alt="Animated footer">

</div>
