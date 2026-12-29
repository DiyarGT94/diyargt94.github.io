#!/usr/bin/env python3
"""
GT94 site builder — turns the folders in content/ into data/manifest.js.

    python3 scripts/build.py

* Needs only Python 3.8+. If Pillow, pdftoppm (poppler) or the macOS tools
  sips / qlmanage are available, it also makes small preview images.
* Runs automatically on GitHub (see .github/workflows/deploy.yml), so after
  you drop a file into content/ and push, the site updates by itself.

Folder conventions (see content/README.md for the friendly version):
  content/site.json                         your name, texts, coursework, skills…
  content/projects/<YYYY-MM-name>/          one folder per project
      project.md                            optional: title, course, text (front matter)
      cover.jpg                             optional: card image (else first picture)
      *.pdf *.docx *.zip …                  listed as documents
      *.jpg *.png …                         shown as a gallery
      *.stl / *.glb                         shown in the 3D viewer
  content/certificates/<group>/YYYY-MM_Issuer_Title.pdf|jpg
  content/fieldwork/YYYY-MM_Caption-words.jpg
  content/cv/<your CV>.pdf
  content/profile/photo.jpg                 optional portrait
Files whose names start with "_" or "." are ignored.
"""
import datetime as _dt
import hashlib
import json
import os
import re
import shutil
import struct
import subprocess
import sys
import tempfile
from urllib.parse import quote

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
CONTENT = os.path.join(ROOT, "content")
DATA = os.path.join(ROOT, "data")
THUMBS = os.path.join(DATA, "thumbs")

IMG_EXT = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".svg"}
MODEL_EXT = {".stl", ".glb", ".gltf"}
VIDEO_EXT = {".mp4", ".webm"}
CODE_EXT = {".py": "python", ".ipynb": "notebook", ".js": "javascript", ".mjs": "javascript", ".ts": "javascript",
            ".md": "markdown", ".yml": "yaml", ".yaml": "yaml", ".json": "json", ".txt": "text", ".r": "r",
            ".m": "matlab", ".sql": "sql", ".sh": "shell", ".toml": "toml", ".cfg": "text", ".html": "html", ".css": "css", ".xml": "xml"}


def code_files(pdir):
    """Text files under <project>/code/ are shown in the code viewer on the project page."""
    cdir = os.path.join(pdir, "code")
    out = []
    if not os.path.isdir(cdir):
        return out
    for dp, dns, fns in os.walk(cdir):
        dns[:] = sorted(d for d in dns if visible(d) and d not in ("__pycache__", ".ipynb_checkpoints", "node_modules"))
        for fn in sorted(fns):
            ext = os.path.splitext(fn)[1].lower()
            fp = os.path.join(dp, fn)
            if fn.startswith((".", "_")) or ext not in CODE_EXT or os.path.getsize(fp) > 400_000:
                continue
            with open(fp, encoding="utf-8", errors="replace") as f:
                lines = f.read().count("\n") + 1
            out.append({"path": os.path.relpath(fp, cdir).replace(os.sep, "/"), "src": url(fp), "bytes": os.path.getsize(fp),
                        "lang": CODE_EXT[ext], "lines": lines})
    rank = lambda c: (0 if c["path"].lower().startswith("readme") else 2 if c["path"].startswith("tests/") or "test" in c["path"].lower() else 1, c["path"].count("/"), c["path"])
    return sorted(out, key=rank)
SKIP_NAMES = {"project.md", "readme.md", "desktop.ini", "thumbs.db"}
WARN_MB, LIMIT_MB = 25, 95

try:
    from PIL import Image, ImageOps  # optional
    Image.MAX_IMAGE_PIXELS = None
except Exception:  # pragma: no cover
    Image = None

warnings = []


# ---------------------------------------------------------------- helpers
def rel(path):
    return os.path.relpath(path, ROOT).replace(os.sep, "/")


def url(path):
    return quote(rel(path), safe="/-_.~()")


def visible(name):
    return not (name.startswith(".") or name.startswith("_") or name.lower() in SKIP_NAMES)


def pretty(stem):
    s = re.sub(r"^\d{4}(-\d{2})?[_ -]+", "", stem)
    s = s.replace("_", " – ").replace("-", " ")
    s = re.sub(r"\s+", " ", s).strip(" –")
    return s[:1].upper() + s[1:] if s else stem


def which(cmd):
    return shutil.which(cmd)


def image_size(path):
    """Width/height from the file header (PNG, JPEG, GIF, WebP) without Pillow."""
    try:
        with open(path, "rb") as f:
            head = f.read(64)
            if head[:8] == b"\x89PNG\r\n\x1a\n":
                return list(struct.unpack(">II", head[16:24]))
            if head[:6] in (b"GIF87a", b"GIF89a"):
                return list(struct.unpack("<HH", head[6:10]))
            if head[:4] == b"RIFF" and head[8:12] == b"WEBP":
                if head[12:16] == b"VP8X":
                    w = int.from_bytes(head[24:27], "little") + 1
                    h = int.from_bytes(head[27:30], "little") + 1
                    return [w, h]
            if head[:2] == b"\xff\xd8":
                f.seek(2)
                while True:
                    marker = f.read(2)
                    if len(marker) < 2 or marker[0] != 0xFF:
                        break
                    if marker[1] in (0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF):
                        f.read(3)
                        h, w = struct.unpack(">HH", f.read(4))
                        return [w, h]
                    ln = struct.unpack(">H", f.read(2))[0]
                    f.seek(ln - 2, 1)
    except Exception:
        pass
    if Image:
        try:
            with Image.open(path) as im:
                return list(ImageOps.exif_transpose(im).size)
        except Exception:
            pass
    return None


def pdf_pages(path):
    if which("pdfinfo"):
        try:
            out = subprocess.run(["pdfinfo", path], capture_output=True, text=True, timeout=30).stdout
            m = re.search(r"Pages:\s+(\d+)", out)
            if m:
                return int(m.group(1))
        except Exception:
            pass
    try:
        with open(path, "rb") as f:
            data = f.read()
        n = len(re.findall(rb"/Type\s*/Page[^s]", data))
        return n or None
    except Exception:
        return None


def _key(path):
    """Name of a preview: from the content of the file, so it is the same on every computer and changes only with the file."""
    h = hashlib.sha1()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()[:14]


def _img_to_jpg(src, dst, size):
    if Image:
        with Image.open(src) as im:
            im = ImageOps.exif_transpose(im)
            if im.mode in ("RGBA", "LA", "P"):
                im = im.convert("RGBA")
                bg = Image.new("RGB", im.size, (255, 255, 255))
                bg.paste(im, mask=im.split()[-1])
                im = bg
            im = im.convert("RGB")
            im.thumbnail((size, size))
            im.save(dst, "JPEG", quality=80, optimize=True, progressive=True)
        return True
    if which("sips"):
        r = subprocess.run(["sips", "-s", "format", "jpeg", "-Z", str(size), src, "--out", dst], capture_output=True)
        return r.returncode == 0 and os.path.exists(dst)
    return False


def thumb(path, size=900):
    """Return a site-relative URL to a small JPEG preview, or None."""
    ext = os.path.splitext(path)[1].lower()
    if ext == ".svg":
        return None
    os.makedirs(THUMBS, exist_ok=True)
    out = os.path.join(THUMBS, f"{_key(path)}-{size}.jpg")
    if os.path.exists(out):
        return url(out)
    try:
        if ext in IMG_EXT or ext in TIF_EXT:
            ok = _img_to_jpg(path, out, size)
        elif ext == ".pdf":
            ok = False
            tmp = tempfile.mkdtemp()
            if which("pdftoppm"):
                r = subprocess.run(["pdftoppm", "-f", "1", "-l", "1", "-singlefile", "-scale-to", str(size), "-png",
                                    path, os.path.join(tmp, "p")], capture_output=True, timeout=120)
                png = os.path.join(tmp, "p.png")
                ok = r.returncode == 0 and os.path.exists(png) and _img_to_jpg(png, out, size)
            elif which("qlmanage"):
                subprocess.run(["qlmanage", "-t", "-s", str(size), "-o", tmp, path], capture_output=True, timeout=120)
                pngs = [f for f in os.listdir(tmp) if f.endswith(".png")]
                ok = bool(pngs) and _img_to_jpg(os.path.join(tmp, pngs[0]), out, size)
            shutil.rmtree(tmp, ignore_errors=True)
        else:
            ok = False
        return url(out) if ok else None
    except Exception as e:  # never fail the whole build because of one preview
        warnings.append(f"preview failed for {rel(path)}: {e}")
        return None


def check_size(path):
    mb = os.path.getsize(path) / 1e6
    if mb > LIMIT_MB:
        warnings.append(f"{rel(path)} is {mb:.0f} MB — GitHub refuses files over 100 MB. Compress it or link it from Google Drive.")
    elif mb > WARN_MB:
        warnings.append(f"{rel(path)} is {mb:.0f} MB — fine for git, but github.com web upload stops at 25 MB.")


# ------------------------------------------------------- front matter (YAML subset)
def parse_front_matter(text):
    """Supports  key: value  |  key: [a, b]  |  key:\n  - item  |  key: true/false/number."""
    meta, body = {}, text
    m = re.match(r"^\ufeff?---\s*\n(.*?)\n---\s*\n?(.*)$", text, re.S)
    if not m:
        return meta, body
    block, body = m.group(1), m.group(2)
    key = None
    for raw in block.splitlines():
        if not raw.strip() or raw.lstrip().startswith("#"):
            continue
        item = re.match(r"^\s+-\s+(.*)$", raw)
        if item and key:
            if not isinstance(meta.get(key), list):
                meta[key] = []
            meta[key].append(_scalar(item.group(1)))
            continue
        kv = re.match(r"^([A-Za-z0-9_]+)\s*:\s*(.*)$", raw)
        if kv:
            key, val = kv.group(1), kv.group(2).strip()
            if val == "":
                meta[key] = []
            elif val.startswith("[") and val.endswith("]"):
                meta[key] = [_scalar(v) for v in _split_list(val[1:-1])]
            else:
                meta[key] = _scalar(val)
    return meta, body.strip()


def _split_list(s):
    out, cur, q = [], "", None
    for ch in s:
        if q:
            if ch == q:
                q = None
            else:
                cur += ch
        elif ch in "\"'":
            q = ch
        elif ch == ",":
            out.append(cur.strip())
            cur = ""
        else:
            cur += ch
    if cur.strip():
        out.append(cur.strip())
    return out


def _scalar(v):
    v = v.strip()
    if len(v) >= 2 and v[0] == v[-1] and v[0] in "\"'":
        return v[1:-1]
    low = v.lower()
    if low in ("true", "yes"):
        return True
    if low in ("false", "no"):
        return False
    if re.fullmatch(r"-?\d+", v):
        return int(v)
    return v


def pairs(lst):
    """['Label | value', …] -> [[label, value], …]"""
    out = []
    for x in lst or []:
        s = str(x)
        if "|" in s:
            a, b = s.split("|", 1)
            out.append([a.strip(), b.strip()])
        else:
            out.append([s.strip(), ""])
    return out


def date_from_name(name):
    m = re.match(r"^(\d{4})(?:-(\d{2}))?", name)
    if not m:
        return ""
    return m.group(1) + (f"-{m.group(2)}" if m.group(2) else "")


# ------------------------------------------------------------------ builders
DOC_KIND = {"report": {".pdf", ".docx", ".doc", ".odt", ".rtf", ".md", ".txt"},
            "sheet": {".xlsx", ".xlsm", ".xls", ".ods", ".csv"},
            "drawing": {".dwg", ".dxf", ".ncz", ".ncy", ".dgn", ".skp"},
            "slides": {".pptx", ".ppt", ".odp", ".key"},
            "raster": {".tif", ".tiff"},
            "data": {".zip", ".rar", ".7z", ".kml", ".kmz", ".gpx", ".geojson", ".shp", ".las", ".laz",
                     ".rnx", ".crx", ".obs", ".nav", ".sp3", ".pos", ".sum", ".clk", ".tro", ".json"}}
def doc_kind(ext):
    return next((k for k, v in DOC_KIND.items() if ext in v), "other")
TIF_EXT = {".tif", ".tiff"}


def geotiff_info(path):
    """Size, map position and class names of a GeoTIFF, read from its header without extra libraries.
    The viewer uses it to show map coordinates (and the class) under the pointer."""
    try:
        with open(path, "rb") as f:
            en = {b"II": "<", b"MM": ">"}.get(f.read(2))
            if not en or struct.unpack(en + "H", f.read(2))[0] != 42:
                return None
            f.seek(struct.unpack(en + "I", f.read(4))[0])
            n = struct.unpack(en + "H", f.read(2))[0]
            raw = f.read(12 * n)
            size = {1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 12: 8}
            tags = {}
            for i in range(n):
                tag, typ, cnt = struct.unpack(en + "HHI", raw[12 * i:12 * i + 8])
                if tag not in (256, 257, 262, 270, 320, 33550, 33922, 34264, 34735) or typ not in size:
                    continue
                b = size[typ] * cnt
                if b <= 4:
                    data = raw[12 * i + 8:12 * i + 8 + b]
                else:
                    f.seek(struct.unpack(en + "I", raw[12 * i + 8:12 * i + 12])[0])
                    data = f.read(b)
                tags[tag] = data.split(b"\0")[0].decode("utf-8", "replace") if typ == 2 else \
                    struct.unpack(en + str(cnt) + {1: "B", 3: "H", 4: "I", 12: "d"}.get(typ, "Q"), data)
        out = {"w": tags[256][0], "h": tags[257][0]}
        if 33550 in tags and 33922 in tags:
            sx, sy = tags[33550][:2]
            i, j, _, x, y = tags[33922][:5]
            out.update(x=x - i * sx, y=y + j * sy, dx=sx, dy=sy)
        elif 34264 in tags:  # the same thing written as a 4 x 4 matrix (ESA SNAP does this)
            t = tags[34264]
            out.update(x=t[3], y=t[7], dx=t[0], dy=-t[5])
        if "x" in out:
            k = tags.get(34735, ())
            keys = {k[m]: k[m + 3] for m in range(4, len(k) - 3, 4) if k[m + 1] == 0}
            epsg = keys.get(3072) if keys.get(3072) not in (None, 32767) else keys.get(2048)
            if epsg and epsg != 32767:
                out["epsg"] = epsg
            out["deg"] = keys.get(1024) == 2
        # "0 water, 1 forest, ... . More text": class names in the description, colours in the palette
        head = str(tags.get(270, "")).split(". ")[0]
        names = [m.groups() for m in (re.match(r"\s*(\d+)\s+(.+?)\s*$", part) for part in head.split(",")) if m]
        cm = tags.get(320)
        if tags.get(262, (0,))[0] == 3 and cm and len(names) > 1:
            q = len(cm) // 3
            out["classes"] = [[name, [cm[int(v)] >> 8, cm[q + int(v)] >> 8, cm[2 * q + int(v)] >> 8]]
                              for v, name in names if int(v) < q and name != "no data"]
        return out
    except Exception:
        return None


PREVIEW_RE = re.compile(r"^(?P<doc>.+\.[A-Za-z0-9]+)\.preview\.(png|jpg|jpeg|svg|webp)$", re.I)


SITE = {}  # content/site.json, read once in main()


def repo_live(name):
    """2-GITHUB.command writes the names of the public repositories to content/site.json ("github_repos")."""
    return str(name).lower() in {str(x).lower() for x in SITE.get("github_repos") or []}


def dead_repo(link):
    """A link to one of the owner's repositories stays hidden until that repository is public; before that it would end in a 404."""
    user = re.escape(str(SITE.get("github") or ""))
    m = re.match(rf"https?://github\.com/{user}/([^/?#]+)", str(link), re.I) if user else None
    return bool(m) and not repo_live(m.group(1))


def dead_app(link):
    """A link to an app of this site (apps/<name>/) stays hidden until its folder is there."""
    m = re.match(r"apps/[^?#]+", str(link))
    return bool(m) and not os.path.exists(os.path.join(ROOT, m.group(0)))


def build_projects():
    root = os.path.join(CONTENT, "projects")
    projects = []
    if not os.path.isdir(root):
        return projects
    for folder in sorted(os.listdir(root)):
        pdir = os.path.join(root, folder)
        if not os.path.isdir(pdir) or not visible(folder):
            continue
        meta, body = {}, ""
        mdp = os.path.join(pdir, "project.md")
        if os.path.exists(mdp):
            with open(mdp, encoding="utf-8") as f:
                meta, body = parse_front_matter(f.read())
        if meta.get("draft") is True:
            continue
        slug = folder
        hidden = set(str(h) for h in (meta.get("hide") or []))
        titles = dict(pairs(meta.get("files")))
        captions = dict(pairs(meta.get("captions")))
        files = sorted(f for f in os.listdir(pdir) if os.path.isfile(os.path.join(pdir, f)) and visible(f) and f not in hidden)
        cover_name = meta.get("cover") or ("cover.jpg" if "cover.jpg" in files else None)
        model_files = [f for f in files if os.path.splitext(f)[1].lower() in MODEL_EXT]
        posters = set()
        for mf in model_files + [f for f in files if os.path.splitext(f)[1].lower() in VIDEO_EXT]:
            stem = os.path.splitext(mf)[0]
            posters |= {stem + e for e in (".jpg", ".jpeg", ".png")}
        previews, preview_files = {}, set()
        for f in files:
            m_ = PREVIEW_RE.match(f)
            if m_ and m_.group("doc") in files:
                previews.setdefault(m_.group("doc"), []).append(f)
                preview_files.add(f)
        images, docs, models, videos = [], [], [], []
        for f in files:
            fp = os.path.join(pdir, f)
            ext = os.path.splitext(f)[1].lower()
            check_size(fp)
            if f == cover_name or f in posters or f in preview_files:
                continue
            if ext in IMG_EXT:
                stem = os.path.splitext(f)[0]
                if f in captions:
                    cap = captions[f]
                elif re.fullmatch(r"(fig|figure|img|image|photo)[-_ ]?\d+", stem, re.I):
                    cap = ""
                else:
                    cap = pretty(re.sub(r"^(\d+|slide[-_]\d+|map[-_][a-z])[-_ ]+", "", stem, flags=re.I))
                images.append({"src": url(fp), "thumb": thumb(fp), "size": image_size(fp), "caption": cap})
            elif ext in VIDEO_EXT:
                stem = os.path.splitext(f)[0]
                vposter = next((os.path.join(pdir, stem + e) for e in (".jpg", ".jpeg", ".png") if os.path.exists(os.path.join(pdir, stem + e))), None)
                videos.append({"src": url(fp), "title": titles.get(f, captions.get(f, pretty(stem))), "bytes": os.path.getsize(fp),
                               "poster": url(vposter) if vposter else None})
            elif ext in MODEL_EXT:
                stem = os.path.splitext(f)[0]
                poster = next((os.path.join(pdir, stem + e) for e in (".jpg", ".jpeg", ".png") if os.path.exists(os.path.join(pdir, stem + e))), None)
                models.append({"src": url(fp), "type": ext[1:], "title": titles.get(f, pretty(stem)),
                               "bytes": os.path.getsize(fp), "poster": url(poster) if poster else None})
            else:
                d = {"src": url(fp), "name": f, "title": titles.get(f, pretty(os.path.splitext(f)[0])),
                     "ext": ext[1:].upper(), "bytes": os.path.getsize(fp), "kind": doc_kind(ext)}
                if f in previews:
                    # X.dwg.preview.svg is drawn in the viewer; X.dwg.preview.png (or .jpg/.webp) gives the thumbnail
                    vec = next((x for x in previews[f] if x.lower().endswith(".svg")), None)
                    ras = next((x for x in previews[f] if not x.lower().endswith(".svg")), None)
                    d["preview"] = url(os.path.join(pdir, vec or ras))
                    if ras:
                        d["preview_img"] = url(os.path.join(pdir, ras))
                        d["thumb"] = thumb(os.path.join(pdir, ras), 420)
                if ext in TIF_EXT:
                    geo = geotiff_info(fp)
                    if geo:
                        d["geo"] = geo
                    if f not in previews:  # no sidecar: make a preview here, so the picture still opens in the page
                        big = thumb(fp, 1800)
                        if big:
                            d["preview"] = d["preview_img"] = big
                            d["thumb"] = thumb(fp, 420)
                if ext == ".pdf":
                    d["pages"] = pdf_pages(fp)
                    d["thumb"] = thumb(fp, 420)
                docs.append(d)
        order_hint = [a for a, _ in pairs(meta.get("files"))]
        docs.sort(key=lambda d: (order_hint.index(d["name"]) if d["name"] in order_hint else 99, d["name"]))
        cover = None
        if cover_name and os.path.exists(os.path.join(pdir, cover_name)):
            cp = os.path.join(pdir, cover_name)
            cover = {"src": url(cp), "thumb": thumb(cp), "size": image_size(cp)}
        elif images:
            cover = {"src": images[0]["src"], "thumb": images[0]["thumb"], "size": images[0]["size"]}
        terrain = None
        if meta.get("terrain"):
            tp = os.path.join(pdir, str(meta["terrain"]))
            if os.path.exists(tp):
                with open(tp, encoding="utf-8") as f:
                    terrain = json.load(f)
                tdir = os.path.dirname(tp)
                for k in ("heightmap", "texture", "poster", "heightmap_hi", "texture_hi"):
                    if terrain.get(k):
                        terrain[k] = url(os.path.join(tdir, terrain[k]))
                terrain["type"] = "terrain"
            else:
                warnings.append(f"{rel(pdir)}: terrain file {meta['terrain']} not found")
        date = str(meta.get("date") or date_from_name(folder))
        projects.append({
            "slug": slug,
            "title": meta.get("title") or pretty(folder),
            "subtitle": meta.get("subtitle", ""),
            "date": date,
            "end": str(meta.get("end", "")),
            "term": meta.get("term", ""),
            "course": meta.get("course", ""),
            "programme": meta.get("programme", ""),
            "category": meta.get("category", "Other"),
            "tags": meta.get("tags") or [],
            "team": meta.get("team", ""),
            "role": meta.get("role", ""),
            "supervisor": meta.get("supervisor", ""),
            "instructor": meta.get("instructor", ""),
            "featured": bool(meta.get("featured", False)),
            "highlight": int(meta.get("highlight")) if str(meta.get("highlight", "")).isdigit() else 0,
            "kicker": meta.get("kicker", ""),
            "credit": meta.get("credit", ""),
            "drawings_note": meta.get("drawings_note", ""),
            "studio": bool(meta.get("studio", False)),
            "status": meta.get("status", ""),
            "folder": rel(pdir),
            "files": files,
            "hidden": sorted(hidden),
            "thesis": bool(meta.get("thesis", False)),
            "order": int(meta.get("order", 999)) if str(meta.get("order", "")).lstrip("-").isdigit() else 999,
            "summary": meta.get("summary", ""),
            "facts": pairs(meta.get("facts")),
            "links": [x for x in pairs(meta.get("links")) if not dead_repo(x[1]) and not dead_app(x[1])],
            "note": meta.get("note", ""),
            "cv": [str(x) for x in (meta.get("cv") or [])],
            "cv_section": meta.get("cv_section", "projects"),
            "cv_order": int(meta.get("cv_order", 99)) if str(meta.get("cv_order", "")).isdigit() else 99,
            "cv_title": meta.get("cv_title", ""),
            "cv_sub": meta.get("cv_sub", ""),
            "body": body,
            "cover": cover,
            "images": images,
            "documents": docs,
            "models": models,
            "videos": videos,
            "code": code_files(pdir),
            "code_note": str(meta.get("code_note", "")),
            "repo": "" if dead_repo(meta.get("repo", "")) else meta.get("repo", ""),
            "terrain": terrain,
            "widget": str(meta.get("widget", "")),
            "automation": automation(meta, pdir),
        })
    projects.sort(key=lambda p: (p["order"], [-int(x) for x in re.findall(r"\d+", p["date"])[:2]] or [0], p["title"]))
    return projects


def automation(meta, pdir):
    """Topics a program goes through by itself:  - Title | what it does | file | result: note | picture"""
    items = []
    for row in meta.get("automation") or []:
        c = [x.strip() for x in str(row).split(" | ")] + [""] * 5
        pic = os.path.join(pdir, c[4]) if c[4] else ""
        items.append({"title": c[0], "text": c[1], "file": c[2], "result": c[3], "image": url(pic) if pic and os.path.exists(pic) else ""})
    return {"text": str(meta.get("automation_text", "")), "command": str(meta.get("automation_command", "")), "items": items} if len(items) > 1 else None


def build_certificates(site):
    root = os.path.join(CONTENT, "certificates")
    groups_named = site.get("certificate_groups", {})
    items = []
    if os.path.isdir(root):
        for dirpath, dirnames, filenames in os.walk(root):
            dirnames[:] = sorted(d for d in dirnames if visible(d))
            group = os.path.relpath(dirpath, root).replace(os.sep, "/")
            group = "other" if group == "." else group.split("/")[0]
            for f in sorted(filenames):
                if not visible(f) or f.lower().endswith(".md"):
                    continue
                fp = os.path.join(dirpath, f)
                stem, ext = os.path.splitext(f)
                parts = stem.split("_")
                date = date_from_name(stem)
                if date and len(parts) >= 3:
                    issuer, title = pretty(parts[1]), pretty("_".join(parts[2:]).replace("_", "-"))
                elif date and len(parts) == 2:
                    issuer, title = "", pretty(parts[1])
                else:
                    issuer, title = "", pretty(stem)
                meta = {}
                side = os.path.join(dirpath, stem + ".md")
                if os.path.exists(side):
                    with open(side, encoding="utf-8") as fh:
                        meta, _ = parse_front_matter(fh.read())
                check_size(fp)
                items.append({
                    "path": rel(fp),
                    "group": group,
                    "group_title": groups_named.get(group, pretty(group)),
                    "title": meta.get("title", title),
                    "issuer": meta.get("issuer", issuer),
                    "date": str(meta.get("date", date)),
                    "note": meta.get("note", ""),
                    "src": url(fp),
                    "ext": ext[1:].upper(),
                    "thumb": thumb(fp, 640),
                })
    for t in site.get("credentials_text", []):
        g = t.get("group", "other")
        items.append({"group": g, "group_title": groups_named.get(g, pretty(g)), "title": t.get("title", ""), "badge": t.get("badge", ""),
                      "issuer": t.get("issuer", ""), "date": t.get("date", ""), "note": t.get("note", ""),
                      "src": None, "ext": "", "thumb": None})
    order = list(groups_named.keys())
    items.sort(key=lambda c: (order.index(c["group"]) if c["group"] in order else 99, c["date"] or "0000"), reverse=False)
    # newest first inside each group
    out = []
    for g in dict.fromkeys(c["group"] for c in items):
        grp = [c for c in items if c["group"] == g]
        grp.sort(key=lambda c: c["date"] or "0000", reverse=True)
        out += grp
    return out


def build_fieldwork():
    root = os.path.join(CONTENT, "fieldwork")
    out = []
    caps = {}
    cap_file = os.path.join(root, "_captions.txt")  # optional: "file name | caption" per line
    if os.path.exists(cap_file):
        with open(cap_file, encoding="utf-8") as fh:
            caps = dict(pairs([ln for ln in fh.read().splitlines() if "|" in ln]))
    if os.path.isdir(root):
        for f in sorted(os.listdir(root)):
            fp = os.path.join(root, f)
            if not (os.path.isfile(fp) and visible(f) and os.path.splitext(f)[1].lower() in IMG_EXT):
                continue
            check_size(fp)
            out.append({"name": f, "src": url(fp), "thumb": thumb(fp), "size": image_size(fp),
                        "date": date_from_name(f), "caption": caps.get(f, pretty(os.path.splitext(f)[0]))})
    return out


def first_file(folder, exts):
    d = os.path.join(CONTENT, folder)
    if not os.path.isdir(d):
        return None
    for f in sorted(os.listdir(d)):
        if visible(f) and os.path.splitext(f)[1].lower() in exts:
            return os.path.join(d, f)
    return None


def read_theme():
    """content/theme.json — look and motion settings written by the Studio."""
    p = os.path.join(CONTENT, "theme.json")
    if not os.path.isfile(p):
        return {}
    try:
        with open(p, encoding="utf-8") as f:
            th = json.load(f)
        return th if isinstance(th, dict) else {}
    except ValueError:
        warnings.append("content/theme.json is not valid JSON; ignored")
        return {}


def _attr(v):
    return (str(v or "").replace("&", "&amp;").replace('"', "&quot;").replace("<", "&lt;").replace(">", "&gt;"))


def write_verification(site):
    """Search Console ownership: <meta name="google-site-verification"> in index.html, from site.json."""
    path = os.path.join(ROOT, "index.html")
    code = re.sub(r"[^A-Za-z0-9_\-]", "", str(site.get("google_site_verification", "")))
    with open(path, encoding="utf-8") as f:
        html = f.read()
    new = re.sub(r'\n?\s*<meta name="google-site-verification"[^>]*>', "", html)
    if code:
        new = new.replace("</title>", f'</title>\n  <meta name="google-site-verification" content="{code}">', 1)
    if new != html:
        with open(path, "w", encoding="utf-8") as f:
            f.write(new)


def write_pages(manifest):
    """One small static page per project (p/<slug>/index.html) with its own title, description and
    preview image, so search engines and link previews (WhatsApp, LinkedIn, e-mail) show the right
    project. The page then runs the same project.js as project.html. Plus sitemap.xml and robots.txt."""
    site = manifest["site"]
    base = (site.get("site_url") or "").rstrip("/")
    tpl_path = os.path.join(ROOT, "project.html")
    if not os.path.isfile(tpl_path):
        return
    with open(tpl_path, encoding="utf-8") as f:
        tpl = f.read()
    pages_dir = os.path.join(ROOT, "p")
    keep = set()
    for pr in manifest["projects"]:
        slug = pr["slug"]
        keep.add(slug)
        title = f"{pr['title']} — {site.get('name', '')}".strip(" —")
        desc = pr.get("subtitle") or pr.get("summary") or pr["title"]
        img = (pr.get("cover") or {}).get("thumb") or "assets/img/og-image.jpg"
        abs_url = f"{base}/p/{quote(slug)}/" if base else ""
        head_extra = (f'<base href="../../">\n  <link rel="canonical" href="{_attr(abs_url)}">\n' if base else '<base href="../../">\n') + \
            f'  <meta property="og:url" content="{_attr(abs_url)}">\n  <meta property="og:type" content="article">\n' + \
            f'  <meta property="og:title" content="{_attr(pr["title"])}">\n  <meta property="og:description" content="{_attr(desc)}">\n' + \
            f'  <meta name="twitter:card" content="summary_large_image">\n'
        html = tpl
        html = re.sub(r"<title>.*?</title>", f"<title>{_attr(title)}</title>", html, count=1, flags=re.S)
        html = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{_attr(desc)}">', html, count=1)
        html = re.sub(r'<meta property="og:image" content="[^"]*">', f'<meta property="og:image" content="{_attr((base + "/" + img) if base else img)}">', html, count=1)
        html = html.replace("<head>", "<head>\n  " + head_extra, 1)
        html = html.replace("<html", f'<html data-slug="{_attr(slug)}"', 1)
        d = os.path.join(pages_dir, slug)
        os.makedirs(d, exist_ok=True)
        with open(os.path.join(d, "index.html"), "w", encoding="utf-8") as f:
            f.write(html)
    if os.path.isdir(pages_dir):
        for old in os.listdir(pages_dir):
            if old not in keep and os.path.isdir(os.path.join(pages_dir, old)):
                shutil.rmtree(os.path.join(pages_dir, old), ignore_errors=True)
    if base:
        today = _dt.date.today().isoformat()
        urls = [f"{base}/", f"{base}/cv.html", f"{base}/legal.html"] + [f"{base}/p/{quote(pr['slug'])}/" for pr in manifest["projects"]]
        with open(os.path.join(ROOT, "sitemap.xml"), "w", encoding="utf-8") as f:
            f.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n')
            for u in urls:
                f.write(f"  <url><loc>{u}</loc><lastmod>{today}</lastmod></url>\n")
            f.write("</urlset>\n")
        with open(os.path.join(ROOT, "robots.txt"), "w", encoding="utf-8") as f:
            f.write(f"User-agent: *\nAllow: /\n\nSitemap: {base}/sitemap.xml\n")
        write_security(site, base)
    write_checksums()


def write_security(site, base):
    """RFC 9116 contact file. It expires within a year and renews itself when the site is built."""
    d = _dt.date.today().replace(day=1)
    end = _dt.date(d.year + (d.month + 10) // 12, (d.month + 10) % 12 + 1, 1)
    text = (f"Contact: mailto:{site.get('email', '')}\nExpires: {end.isoformat()}T00:00:00.000Z\n"
            f"Preferred-Languages: tr, en\nCanonical: {base}/.well-known/security.txt\n")
    os.makedirs(os.path.join(ROOT, ".well-known"), exist_ok=True)
    for p in (os.path.join(".well-known", "security.txt"), "security.txt"):
        with open(os.path.join(ROOT, p), "w", encoding="utf-8") as f:
            f.write(text)


def write_checksums():
    """SHA-256 of every document that can be downloaded, so that a copy can be checked against the original."""
    import hashlib
    out = []
    for dirpath, dirnames, filenames in os.walk(CONTENT):
        dirnames[:] = sorted(x for x in dirnames if visible(x))
        for name in sorted(filenames):
            if not visible(name) or ".preview." in name or name.lower().endswith(".md") or dirpath == CONTENT:
                continue
            path = os.path.join(dirpath, name)
            h = hashlib.sha256()
            with open(path, "rb") as f:
                for chunk in iter(lambda: f.read(1 << 20), b""):
                    h.update(chunk)
            out.append(f"{h.hexdigest()}  {rel(path)}")
    with open(os.path.join(ROOT, "checksums.txt"), "w", encoding="utf-8") as f:
        f.write("\n".join(out) + "\n")


def main():
    with open(os.path.join(CONTENT, "site.json"), encoding="utf-8") as f:
        site = json.load(f)
    SITE.update(site)
    photo = first_file("profile", {".jpg", ".jpeg", ".png", ".webp"})
    if photo:
        site["photo"] = url(photo)
    cv = first_file("cv", {".pdf"})
    manifest = {
        "generated": _dt.datetime.now(_dt.timezone.utc).replace(microsecond=0).isoformat(),
        "site": site,
        "projects": build_projects(),
        "certificates": build_certificates(site),
        "fieldwork": build_fieldwork(),
        "repositories": [r for r in site.get("repositories") or [] if repo_live(r.get("name"))],
        "cv_pdf": url(cv) if cv else None,
        "theme": read_theme(),
        "custom_css": url(os.path.join(CONTENT, "custom.css")) if os.path.isfile(os.path.join(CONTENT, "custom.css")) and os.path.getsize(os.path.join(CONTENT, "custom.css")) else None,
        "custom_js": url(os.path.join(CONTENT, "custom.js")) if os.path.isfile(os.path.join(CONTENT, "custom.js")) and os.path.getsize(os.path.join(CONTENT, "custom.js")) else None,
    }
    os.makedirs(DATA, exist_ok=True)
    js = "window.GT94 = " + json.dumps(manifest, ensure_ascii=False, separators=(",", ":")) + ";\n"
    with open(os.path.join(DATA, "manifest.js"), "w", encoding="utf-8") as f:
        f.write("/* generated by scripts/build.py — do not edit by hand */\n" + js)
    with open(os.path.join(DATA, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)
    try:
        write_pages(manifest)
        write_verification(manifest.get("site", {}))
    except Exception as e:  # pages are a nicety; the site works without them
        warnings.append(f"project pages for search engines were not written: {e}")
    # remove previews that nothing points to any more (ignore failures)
    used = set(re.findall(r"data/thumbs/([\w.-]+)", js))
    if os.path.isdir(THUMBS):
        for t in os.listdir(THUMBS):
            if t not in used:
                try:
                    os.remove(os.path.join(THUMBS, t))
                except OSError:
                    pass
    n = manifest
    print(f"✓ {len(n['projects'])} projects, {len(n['certificates'])} credentials, {len(n['fieldwork'])} field photos"
          f"{', CV' if cv else ''} → data/manifest.js")
    tools = [t for t in ("Pillow" if Image else None, "pdftoppm" if which("pdftoppm") else None,
                         "sips" if which("sips") else None, "qlmanage" if which("qlmanage") else None) if t]
    print("  previews made with: " + (", ".join(tools) if tools else "nothing (install Pillow for previews)"))
    for w in warnings:
        print("  ! " + w)


if __name__ == "__main__":
    sys.exit(main())
