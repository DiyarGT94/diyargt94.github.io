"""Collect the maps, the tables and the run log in one small file: results.zip"""
import zipfile

import config as C

out = C.HOME / "results.zip"
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    for p in sorted((C.OUT / "tables").glob("*")) + sorted((C.OUT / "maps").glob("*.png")):
        z.write(p, p.relative_to(C.HOME))
    log = C.OUT / "run_log.txt"
    if log.exists():
        z.write(log, log.relative_to(C.HOME))
print(f"Written {out}  ({out.stat().st_size / 1e6:.1f} MB)")
