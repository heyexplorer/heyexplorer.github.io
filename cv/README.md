# Public Web CV

`cv/resume.html` is the public web-CV source (omitting private phone details), rendered into `site/assets/cv-one-page.pdf` using headless Google Chrome so the site's self-hosted Newsreader & Inter fonts and `#124c43` green palette are preserved cleanly.

To regenerate:

```sh
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  --headless --disable-gpu --no-pdf-header-footer \
  --print-to-pdf=site/assets/cv-one-page.pdf cv/resume.html
```
