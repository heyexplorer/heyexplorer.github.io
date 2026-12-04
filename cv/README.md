# Public Web CV

`cv/resume.html` is the public web-CV source (omitting private phone details), rendered into `site/assets/cv-one-page.pdf` using `cv/render.py` and headless Google Chrome so the site's self-hosted Newsreader & Inter fonts and `#124c43` green palette are preserved cleanly.

To regenerate `site/assets/cv-one-page.pdf` (uses Python standard library only):

```sh
python3 cv/render.py
```

Or write to a custom preview directory:

```sh
python3 cv/render.py --output .preview/cv-update
```
