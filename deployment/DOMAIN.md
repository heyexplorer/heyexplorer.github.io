# Free Deployment on GitHub Pages (`heyexplorer.github.io`)

The site is configured for free hosting at **https://heyexplorer.github.io/prkhr.github.io/** using the `heyexplorer/prkhr.github.io` repository and GitHub Actions (no custom domain or Cloudflare account required).

## 3-Step Deployment

1. **Push to `main`**:
   - Repository: `https://github.com/heyexplorer/prkhr.github.io`
2. **Enable GitHub Pages with GitHub Actions**:
   - In the repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
   - Every push to `main` automatically runs `npm run build`, `npm test`, and deploys `dist/` via `.github/workflows/publish.yml`.
   - Your site will be live at **`https://heyexplorer.github.io/prkhr.github.io/`** with free HTTPS.
3. **Connect the Contact Form (`site/contact-config.js`)**:
   - Follow [apps-script/README.md](../apps-script/README.md) with `SITE_URL=https://heyexplorer.github.io/prkhr.github.io/` and `ALLOWED_HOSTNAME=heyexplorer.github.io`.
   - Paste your public `endpoint` (`/exec` URL) and `recaptchaSiteKey` into `site/contact-config.js`, commit, and push to `main`.

> **Tip (Shorter URL):** If you rename the GitHub repository from `prkhr.github.io` to `heyexplorer.github.io` under **Settings → General → Repository name**, GitHub Pages will serve it directly at **`https://heyexplorer.github.io/`** — just run `node scripts/set-site-url.mjs https://heyexplorer.github.io` and update `SITE_URL`.
