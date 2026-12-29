#!/usr/bin/env python3
"""The last look before the site is published. Stops the publishing if something is missing or should not be public:
national ID, student or phone numbers, access keys, Office macros, location data in photographs, oversized files.
    python3 scripts/check.py            prints what it finds and returns 1 if there is anything
Standard library only; PDF text is read with pdftotext (poppler) when it is installed."""
import json, os, re, shutil, subprocess, sys, zipfile
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import unquote

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEXT = (".md", ".txt", ".csv", ".json", ".html", ".js", ".css", ".py", ".sql", ".svg", ".xml", ".yml", ".ipynb", ".webmanifest")
KEYS = [("GitHub token", rb"gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,}"), ("private key", rb"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY"),
        ("access token", rb"eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}"), ("Google key", rb"AIza[0-9A-Za-z_-]{35}"), ("AWS key", rb"\bAKIA[0-9A-Z]{16}\b")]
PHONE = re.compile(r"(?<![\d.,])(?:\+90[\s.-]?|0)\(?5\d{2}\)?[\s.-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}(?![\d.,]\d)")
STUDENT = re.compile(r"(?<![\d.,])0[1-9]0(?:1[5-9]|2[0-9])\d{4}(?![\d.,]*\d)")        # faculty, 0, year, serial
ID = re.compile(r"(?<![\d.,+-])[1-9]\d{10}(?![\d.,]*\d)")
DIGEST = re.compile(r"(?<![0-9A-Za-z])(?=[0-9]*[a-f])[0-9a-f]{12,128}(?![0-9A-Za-z])")   # a checksum can hold any run of digits by chance
VENDOR = re.compile(r"(^|/)(vendor|lib|dist|node_modules)/|\.bundle\.js$|game\.js$")


def national_id(n):
    d = [int(c) for c in n]
    return d[9] == (7 * sum(d[0:9:2]) - sum(d[1:8:2])) % 10 and d[10] == sum(d[:10]) % 10


def personal(text):
    text = DIGEST.sub("", text)
    out = [("phone number", m.group()) for m in PHONE.finditer(text)] + [("student number", m.group()) for m in STUDENT.finditer(text)]
    return out + [("national ID number", m.group()) for m in ID.finditer(text) if national_id(m.group())]


def photo_location(data):
    """True if a JPEG carries GPS coordinates."""
    i = data.find(b"Exif\0\0", 0, 65536)
    if i < 0:
        return False
    t = data[i + 6:i + 6 + 65536]
    o = "little" if t[:2] == b"II" else "big"
    n = lambda a, k: int.from_bytes(t[a:a + k], o)
    p = n(4, 4)
    for e in range(n(p, 2)):
        a = p + 2 + 12 * e
        if n(a, 2) == 0x8825:
            g = n(a + 8, 4)
            return any(n(g + 2 + 12 * k, 2) in (2, 4) for k in range(min(n(g, 2), 40)))
    return False


def look(path):
    rel, ext = os.path.relpath(path, ROOT).replace(os.sep, "/"), os.path.splitext(path)[1].lower()
    size, bad = os.path.getsize(path), []
    if size > 95e6:
        bad.append(("too large for GitHub", f"{size / 1e6:.0f} MB"))
    if ext in TEXT and size < 30e6:
        data = open(path, "rb").read()
        if not VENDOR.search(rel):
            bad += [(k, m.group()[:12].decode("latin1") + "…") for k, r in KEYS for m in re.finditer(r, data)]
            if ext in (".md", ".txt", ".html", ".py", ".sql", ".ipynb") or (ext == ".json" and "/projects/" not in rel):
                bad += personal(data.decode("utf-8", "replace"))
    elif ext in (".docx", ".xlsx", ".pptx", ".docm", ".xlsm", ".pptm"):
        with zipfile.ZipFile(path) as z:
            names = z.namelist()
            if any(n.lower().endswith("vbaproject.bin") for n in names):
                bad.append(("macro", "remove it or save as .xlsx"))
            for n in names:
                if n.endswith(".xml") and ("sharedStrings" in n or n.startswith(("word/", "ppt/slides/", "docProps/"))):
                    bad += personal(re.sub(r"<[^>]+>", " ", z.read(n).decode("utf-8", "replace")))
    elif ext == ".pdf" and shutil.which("pdftotext"):
        bad += personal(subprocess.run(["pdftotext", "-q", path, "-"], capture_output=True, timeout=240).stdout.decode("utf-8", "replace"))
    elif ext in (".jpg", ".jpeg"):
        with open(path, "rb") as f:
            if photo_location(f.read(200000)):
                bad.append(("location in a photograph", "take the GPS data out"))
    return [(rel, *b) for b in bad]


def main():
    found, files = [], []
    for d, ds, fs in os.walk(ROOT):
        ds[:] = [x for x in ds if x not in (".git", "node_modules", "__pycache__", "_backups")]
        files += [os.path.join(d, f) for f in fs if not f.startswith("._") and f != ".DS_Store"]
    with ThreadPoolExecutor(os.cpu_count() or 2) as ex:
        for r in ex.map(look, files):
            found += r
    # everything that the pages name has to exist, and every page keeps its security policy
    with open(os.path.join(ROOT, "data", "manifest.json"), encoding="utf-8") as f:
        refs = set(re.findall(r'"((?:content|assets|apps)/[^"?#]+)"', f.read()))
    found += [(unquote(r), "missing file", "named in data/manifest.json") for r in sorted(refs) if not os.path.exists(os.path.join(ROOT, unquote(r)))]
    for p in ("index.html", "project.html", "cv.html", "legal.html", "404.html"):
        with open(os.path.join(ROOT, p), encoding="utf-8") as f:
            if "Content-Security-Policy" not in f.read():
                found.append((p, "no security policy", ""))
    for rel, what, detail in sorted(set(found)):
        print(f"✗ {rel}: {what} {detail}")
    print(f"✗ {len(set(found))} things to put right" if found else f"✓ {len(files):,} files checked: nothing missing, nothing private")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
