# Prakhar Pandey — Portfolio & CV

Plain HTML, CSS, and JavaScript portfolio and CV website for GitHub Pages (`https://prakharpandey999.github.io/prkhr.github.io/`), with zero frontend build dependencies and \$0 hosting cost.

## Local preview, test & build

Requires Node.js 15+ (no `npm install` needed):

```sh
npm run dev
```

Open `http://127.0.0.1:4173`. Run tests and build the static bundle (`dist/`):

```sh
npm test
npm run build
```

Only `site/` is copied to `dist/`. Backend Apps Script code, Markdown sources, CV HTML source, tests, and setup docs are never published in `dist/`.

## Writing Blog Posts

Add a `.md` file to [blog/](blog/README.md) with `title`, `date`, `category`, and `summary` frontmatter. `npm run build` (and GitHub Actions on push) compiles all posts into `site/blog/`, updates the homepage `04 / Writing` section, and refreshes `site/sitemap.xml`.

## Contact Form (Free: reCAPTCHA + Google Sheet DB + Email Alerts)

The contact form stays safely disabled (with the direct `mailto:sakshampandey15900@gmail.com` link active) until you configure `site/contact-config.js`.

1. Follow [apps-script/README.md](apps-script/README.md) to set up:
   - Google Cloud **reCAPTCHA Enterprise Checkbox** key (`ALLOWED_HOSTNAME=prakharpandey999.github.io`)
   - Private **Google Sheet** (`Messages` tab, initialized by `setup()`)
   - **Apps Script** Web App (`apps-script/Code.gs`) deployed with access **Anyone**
2. Add the two **public** values (`endpoint` and `recaptchaSiteKey`) into `site/contact-config.js`.
3. Verify locally with `npm run check:live`.

## Free Deployment (`prakharpandey999.github.io`)

See [deployment/DOMAIN.md](deployment/DOMAIN.md) for the 3-step GitHub Pages setup via `.github/workflows/publish.yml`.
