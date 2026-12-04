# Free Deployment on GitHub Pages (`https://heyexplorer.github.io/`)

The site is configured for free hosting at **https://heyexplorer.github.io/** using the `heyexplorer/heyexplorer.github.io` repository and GitHub Actions (no custom domain or Cloudflare account required).

## 3-Step Deployment

1. **Push to `main`**:
   - Repository: `https://github.com/heyexplorer/heyexplorer.github.io`
2. **Enable GitHub Pages with GitHub Actions**:
   - In the repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
   - Every push to `main` automatically runs `npm run build`, `npm test`, and deploys `dist/` via `.github/workflows/publish.yml`.
   - Your site will be live at **`https://heyexplorer.github.io/`** with free HTTPS.
3. **Connect the Contact Form (`site/contact-config.js`)**:
   - Follow [apps-script/README.md](../apps-script/README.md) with `SITE_URL=https://heyexplorer.github.io/` and `ALLOWED_HOSTNAME=heyexplorer.github.io`.
   - Paste your public `endpoint` (`/exec` URL) and `recaptchaSiteKey` into `site/contact-config.js`, commit, and push to `main`.

## Optional: Custom Domain Later

If you ever buy a custom domain (e.g. `prkhr.me`), run `node scripts/set-site-url.mjs https://prkhr.me`, add your DNS records to GitHub Pages, and update `SITE_URL` / `ALLOWED_HOSTNAME`.
