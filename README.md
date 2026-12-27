<a href="https://diyargt94.github.io"><img src="assets/img/og-image.jpg" width="100%" alt="GT94, the portfolio of Diyar Öztürk"></a>

# GT94: the portfolio of Diyar Öztürk

[![Publish site](https://github.com/DiyarGT94/diyargt94.github.io/actions/workflows/deploy.yml/badge.svg)](https://github.com/DiyarGT94/diyargt94.github.io/actions/workflows/deploy.yml)

**https://diyargt94.github.io**: work of a geomatics engineering student at Istanbul Technical University, from geodetic networks and GNSS to photogrammetry, remote sensing and GIS. Every project comes with its original files, and they open in the browser.

## What it can open

| File | How |
|---|---|
| PDF reports | [PDF.js](https://mozilla.github.io/pdf.js/), page by page |
| Excel and CSV | [SheetJS](https://sheetjs.com), with sheet tabs |
| CAD drawings (DXF, NCZ) | a drawn preview; the drawing itself is one click away |
| GeoTIFF rasters | a preview with a suitable stretch and colours; the raster itself is one click away |
| 3D models and point clouds | [three.js](https://threejs.org) |
| Code | a reader with colours, line numbers and notebooks |
| The apps | [Hamle](apps/hamle), [TozDuman](apps/tozduman) and the [campus twin](apps/ayazaga) run as they are |

## How it is made

Plain HTML, CSS and JavaScript. No framework and no server.

```
content/            the work itself: projects, certificates, photographs, CV and texts
scripts/build.py    turns content/ into data/manifest.js, previews, one page per project, sitemap and checksums
scripts/check.py    the last look before publishing
assets/             design, fonts, viewers
apps/               three apps, each in its own folder
```

A push to `main` builds the site, checks it and publishes it on GitHub Pages. Locally:

```bash
python3 scripts/build.py && python3 -m http.server 8094     # http://localhost:8094
```

## Security and privacy

- Read-only: no login, no form, no database. The editor stays on my computer and is not in this repository.
- A content security policy lets the pages run only the scripts of this site. Fonts, viewers and libraries are served from here; the campus twin takes its base map from OpenStreetMap.
- No cookies, no analytics.
- `scripts/check.py` stops the publishing if a file holds a national ID, student or phone number, an access key, an Office macro or the location of a photograph.
- Every step of the workflow is fixed to one commit. The SHA-256 sums of all documents are in [`checksums.txt`](https://diyargt94.github.io/checksums.txt), the contact for reports in [`security.txt`](https://diyargt94.github.io/.well-known/security.txt).

## Credits

Built with the help of Claude, Anthropic's AI model, from my own files, notes and decisions.

[Archivo](https://github.com/Omnibus-Type/Archivo) and [Source Serif 4](https://github.com/adobe-fonts/source-serif) (SIL OFL) · three.js, [marked](https://marked.js.org), [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT) · PDF.js, SheetJS, [CesiumJS](https://cesium.com/platform/cesiumjs/) (Apache-2.0) · [Leaflet](https://leafletjs.com) (BSD-2-Clause) · [Proj4js](http://proj4js.org) (MIT) · Hamle contains [Stockfish](https://stockfishchess.org) and is GPL-3.0; its source and tests are in [DiyarGT94/hamle](https://github.com/DiyarGT94/hamle).

Texts, reports, drawings, data and photographs © Diyar Öztürk, all rights reserved; reports of course teams are shared work. Code: MIT, unless a file says otherwise. See [privacy and terms](https://diyargt94.github.io/legal.html).
