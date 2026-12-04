"""Render the public one-page CV PDF from cv/resume.html using headless Chrome."""
from pathlib import Path
import argparse
import os
import shutil
import subprocess
import tempfile

DEFAULT_CHROME_PATHS = (
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
)


def find_chrome() -> str:
    """Return the path to a Chrome or Chromium binary."""
    env_bin = os.environ.get("CHROME_BIN")
    if env_bin and Path(env_bin).is_file():
        return env_bin
    for candidate in DEFAULT_CHROME_PATHS:
        if Path(candidate).is_file():
            return candidate
    for name in ("google-chrome", "chromium", "chromium-browser"):
        found = shutil.which(name)
        if found:
            return found
    raise FileNotFoundError(
        "Chrome/Chromium not found. Set CHROME_BIN to your browser binary path."
    )


def render(source_html: Path, output_dir: Path) -> Path:
    """Render source_html into output_dir/cv-one-page.pdf."""
    output_dir.mkdir(parents=True, exist_ok=True)
    pdf_path = (output_dir / "cv-one-page.pdf").resolve()
    chrome = find_chrome()
    with tempfile.TemporaryDirectory(prefix="cv-chrome-") as profile_dir:
        subprocess.run(
            [
                chrome,
                "--headless",
                f"--user-data-dir={profile_dir}",
                "--disable-gpu",
                "--no-pdf-header-footer",
                f"--print-to-pdf={pdf_path}",
                source_html.resolve().as_uri(),
            ],
            check=True,
        )
    print(pdf_path)
    return pdf_path


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Render cv-one-page.pdf from cv/resume.html")
    parser.add_argument(
        "--output",
        type=Path,
        default=Path(__file__).resolve().parent.parent / "site" / "assets",
        help="Output directory for cv-one-page.pdf (default: site/assets)",
    )
    args = parser.parse_args()
    render(Path(__file__).with_name("resume.html"), args.output)
