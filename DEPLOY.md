# Deploy Sri Mithran Finance to Cloudflare

The app runs entirely in the browser, so Cloudflare serves it as static files (free plan is enough).

| File | What it does |
|---|---|
| `wrangler.jsonc` | Cloudflare Workers config: serves `dist-web/` and sends unknown paths to the app |
| `.github/workflows/deploy-cloudflare.yml` | Auto-deploys on every push to `main` |
| `demo/public/_headers` | Security + caching headers |
| `demo/public/manifest.webmanifest`, `icons/` | "Add to Home screen" app with your logo |
| `npm run build` / `npm run build:web` | Builds the full app into `dist-web/` (the Next.js build is `npm run build:next`) |
| `npm run deploy` | Builds and deploys in one step |

Your site will be at `https://sri-mithran-finance.<your-account>.workers.dev` (change `name` in `wrangler.jsonc` for a different address).

---

## Option A: Cloudflare dashboard (no commands, auto-deploys from GitHub)

1. Sign in at <https://dash.cloudflare.com> (create a free account if needed).
2. **Workers & Pages → Create → Import a repository** and connect GitHub.
3. Pick the `finance-crm` repository and the branch to deploy.
4. Set:
   - **Build command:** `npm run build` (or leave empty: `wrangler deploy` builds it too)
   - **Deploy command:** `npx wrangler deploy`
5. **Deploy**. Every push to that branch redeploys automatically.

## Option B: From your computer

Needs Node.js 20+.

```bash
git clone <your repo url> && cd finance-crm
npm install
npx wrangler login      # opens the browser to sign in to Cloudflare once
npm run deploy
```

## Option C: GitHub Actions (workflow already included)

1. In Cloudflare: **My Profile → API Tokens → Create Token → "Edit Cloudflare Workers"** template. Copy the token.
2. Copy your **Account ID** (Workers & Pages overview page, right side).
3. In GitHub: **repo → Settings → Secrets and variables → Actions → New repository secret**:
   - `CLOUDFLARE_API_TOKEN` = the token
   - `CLOUDFLARE_ACCOUNT_ID` = the account ID
4. Push to `main` (or run the workflow from the **Actions** tab). It builds and deploys.

## Your own domain (e.g. `app.srimithranfinance.in`)

1. Add the domain to Cloudflare (**Websites → Add a site**) and switch its nameservers as shown.
2. **Workers & Pages → sri-mithran-finance → Settings → Domains & Routes → Add → Custom domain**.

## Install on phones

Open the site in Chrome (Android) → menu → **Add to Home screen**, or Safari (iPhone) → Share → **Add to Home Screen**. It opens full-screen with your logo.

---

## Before real use

- **Change the demo passwords** (Settings → Users), or remove the demo accounts and create your own.
- **Data lives in each browser**: each phone/computer has its own customers, loans and users. Download a backup regularly (Settings → Download backup).
- **Shared data across all staff phones** needs a database. The next step is a cloud database (Supabase, or Cloudflare D1) with server-checked logins; the app's data layer (`src/lib/store.tsx`) is built so that swap doesn't change the pages.
