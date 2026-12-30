# VivahLedger — Indian Family Wedding Expense Tracker

A warm, elegant, traditional Indian wedding-inspired expense management website built with **React, Vite, Tailwind CSS, Lucide Icons, Recharts, and Firebase Firestore**.

## Features

- **Main Dashboard**: Wedding name, date & countdown, 4 live summary cards (Total Budget, Total Expense, Future Expenses, Remaining Budget), Projected Spending, Budget Utilization bar with 75%/90%/100%+ alerts, Recent Expenses, Upcoming Payments, Category Donut Chart, and Planned vs Actual Bar Chart.
- **All Expenses**: Full CRUD with confirmation dialog, search, category/function/payment-status/date filters, inline custom category & function creation, and Excel-compatible CSV export.
- **Future Expenses**: Plan upcoming costs with priority levels (High, Medium, Low) and **atomic one-click conversion to Actual Expense** (prevents duplicate conversions and double-counting).
- **Budget Management**: Overall wedding budget and category-wise allocations with live progress bars and threshold warnings (75%, 90%, Exceeded).
- **Vendor Payment Tracking**: Support advance + multiple installments against a single expense or vendor booking without double-counting total actual expenses, plus expandable installment history.
- **Wedding Functions**: Predefined functions (Haldi, Mehendi, Sangeet, Wedding Ceremony, Reception, Other) plus custom functions and function-wise spending breakdown.
- **Reports & Analytics**: Category, function, and planned-vs-actual visualizations, highest spending category, Excel-compatible UTF-8 CSV download, and print-ready PDF report.
- **Settings**: Update wedding details, currency (₹ INR default with Indian number formatting like `₹1,00,000`), custom categories, wedding functions, private share link management, and strongly confirmed data reset.
- **Private Shared-Link Access (No Login Required)**: Uses a 256-bit cryptographically random secret token kept solely in the URL fragment (`#k=<token>`). Firestore stores data under the SHA-256 hash (`weddings/{tokenHash}/...`), forbids listing `/weddings`, and enforces strict schema validation in `firestore.rules`.

## Local Development

```bash
npm install
npm run dev
```

Run the calculation verification test suite:

```bash
npm run test:calc
```

Build for production:

```bash
npm run build
```

> **Note:** If Firebase environment variables are not configured yet, VivahLedger automatically runs in **Local Mode** (browser storage with live cross-tab sync). Add your Firebase credentials to `.env` to enable real-time multi-device Firestore sync.

## Firebase Setup

1. Create a project at https://console.firebase.google.com/
2. Enable **Cloud Firestore** (Start in **Production mode**).
3. Register a **Web App** in Project Settings → Your apps, and copy the configuration values.
4. Copy `.env.example` to `.env` and fill in your values:

```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_FIREBASE_USE_ANON_AUTH=false
```

5. Deploy the provided security rules (`firestore.rules`):

```bash
npm install -g firebase-tools
firebase login
firebase use --add
firebase deploy --only firestore:rules
```

### Optional Defense-in-Depth (Anonymous Auth)
To additionally require a Firebase Auth session token:
1. Enable **Anonymous** sign-in in Firebase Console → Authentication → Sign-in method.
2. In `firestore.rules`, uncomment `return request.auth != null;` inside `isAuthorizedClient()` and remove `return true;`.
3. Set `VITE_FIREBASE_USE_ANON_AUTH=true` in `.env` and Vercel environment variables.
4. Redeploy rules with `firebase deploy --only firestore:rules`.

## Deploying to Vercel

1. Push this repository to GitHub/GitLab/Bitbucket (`.env` is gitignored).
2. Import the repository in https://vercel.com/new.
3. Framework Preset: **Vite** (`npm run build`, output directory `dist`).
4. Add all `VITE_FIREBASE_*` environment variables in Vercel Project Settings → Environment Variables.
5. Deploy! `vercel.json` is already configured with SPA rewrites and `Referrer-Policy: no-referrer`.
