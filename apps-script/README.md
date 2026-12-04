# Contact form Apps Script backend

This web app accepts the static portfolio site's native `application/x-www-form-urlencoded` form POST. It validates a Google Cloud reCAPTCHA Enterprise checkbox token via a server-side `CreateAssessment` call, stores the submission in a private Google Sheet, and sends an email notification.

## Deployment configuration (100% Free Tier)

1. Create a Google Cloud project (e.g., `portfolio-contact`) and enable **reCAPTCHA Enterprise API** (no billing account needed for up to 10,000 assessments/month).
2. Create a **Website / Challenge (v2) / Checkbox** key under reCAPTCHA Enterprise (`I'm not a robot` checkbox).
   - Allowed domain: `heyexplorer.github.io` (keep domain verification enabled).
   - Copy the **Site Key / Key ID** (public).
3. In Google Cloud **APIs & Services → Credentials**, create an **API Key**:
   - Application restrictions: **None** (Apps Script calls Google server-to-server).
   - API restrictions: Restrict key → **reCAPTCHA Enterprise API**.
4. Create a private Google Sheet (copy its **Spreadsheet ID** from the URL: `https://docs.google.com/spreadsheets/d/<SPREADSHEET_ID>/edit`).
5. Create a standalone Apps Script project at [script.google.com](https://script.google.com/), paste `Code.gs` and `appsscript.json` (enable `Show "appsscript.json" manifest file in editor` in Project Settings).
6. In **Project Settings → Script Properties**, add these 7 properties:
   - `RECAPTCHA_API_KEY`: Restricted Google Cloud API key (keep secret).
   - `RECAPTCHA_PROJECT_ID`: Google Cloud project ID that owns the reCAPTCHA key.
   - `RECAPTCHA_SITE_KEY`: Public reCAPTCHA Enterprise Checkbox Key ID.
   - `SPREADSHEET_ID`: Private Google Sheet ID.
   - `NOTIFY_EMAIL`: Private email address that receives notifications.
   - `PUBLIC_CONTACT_EMAIL` *(optional)*: Public email link shown on HTML fallback receipts.
   - `SITE_URL`: `https://heyexplorer.github.io/`
   - `ALLOWED_HOSTNAME`: `heyexplorer.github.io`
7. Run `setup()` once from the Apps Script editor and authorize access. It creates the `Messages` tab and initializes the 8 column headers.
8. Deploy: **Deploy → New deployment → Web app**:
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Copy the **`/exec`** Web app URL.
9. Put the **`endpoint`** (`/exec` URL) and **`recaptchaSiteKey`** into `site/contact-config.js` and push.
10. Run `diagnoseSetup()` in the Apps Script editor if troubleshooting Sheet/config issues (`CONFIG_AND_SHEET_OK`).
