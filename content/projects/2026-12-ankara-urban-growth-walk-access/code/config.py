"""Project settings: every threshold, date, speed and address used by the automation.

Nothing is hidden in the step files, so each number on the maps and in the
tables can be traced back to a line here.
"""
import os
from pathlib import Path

# ---------------------------------------------------------------- paths
ROOT = Path(__file__).resolve().parent
HOME = Path(os.environ.get("GEO403E_HOME", ROOT))   # demo.py and the tests write elsewhere
DATA = HOME / "data"            # downloaded / intermediate files
OUT = HOME / "outputs"          # maps, tables, GeoPackage
for _p in (DATA, OUT, OUT / "maps", OUT / "tables"):
    _p.mkdir(parents=True, exist_ok=True)

GPKG = OUT / "geo403e_g6.gpkg"

# ---------------------------------------------------------------- study area
DISTRICTS = {
    "Sincan": "Sincan, Ankara, Türkiye",
    "Etimesgut": "Etimesgut, Ankara, Türkiye",
    "Yenimahalle": "Yenimahalle, Ankara, Türkiye",
}
CRS = "EPSG:5255"               # TUREF / TM33, metres
RES = 30                        # Landsat grid (m)

# ---------------------------------------------------------------- Landsat
STAC_URL = "https://planetarycomputer.microsoft.com/api/stac/v1"
LANDSAT_COLLECTION = "landsat-c2-l2"
LANDSAT_PLATFORMS = ["landsat-8", "landsat-9"]
# Planetary Computer asset names -> Landsat 8/9 OLI band numbers
LANDSAT_BANDS = {"green": "B3", "red": "B4", "nir08": "B5",
                 "swir16": "B6", "swir22": "B7"}
SR_SCALE, SR_OFFSET = 0.0000275, -0.2   # Collection 2 Level-2 surface reflectance
MAX_SCENE_CLOUD = 40                     # % (eo:cloud_cover) per scene

# 3-year epochs, two seasons each
EPOCHS = {2015: (2014, 2016), 2020: (2019, 2021), 2025: (2023, 2025)}
SEASONS = {"spring": ("04-01", "05-31"), "summer": ("07-01", "08-31")}

# ---------------------------------------------------------------- labels / RF
WORLDCOVER_COLLECTION = "esa-worldcover"
WORLDCOVER_YEAR = 2020
# ESA WorldCover code -> our 4 classes (1 built, 2 vegetation, 3 bare, 4 water)
WORLDCOVER_TO_CLASS = {50: 1, 10: 2, 20: 2, 30: 2, 40: 2, 90: 2, 95: 2, 100: 2,
                       60: 3, 80: 4}
CLASS_NAMES = {1: "Built-up", 2: "Vegetation", 3: "Bare", 4: "Water"}
MAX_SAMPLES_PER_CLASS = 6000
BLOCK_M = 1000                  # spatial blocks for train/test split
TEST_SHARE = 1 / 3
RF_TREES = 300
RF_MAX_FEATURES = "sqrt"       # sqrt(25) = 5
RANDOM_STATE = 42

# ---------------------------------------------------------------- change rule
P_NEW = 0.6                     # P(built) in the later epoch
P_OLD = 0.4                     # P(built) in 2015
MMU_CELLS = 5                   # 5 x 900 m2 = 0.45 ha

# ---------------------------------------------------------------- walk access
WALK_SPEEDS = [1.0, 1.2, 1.4]   # m/s
BASE_SPEED = 1.2
SNAP_MAX_M = 150                # stop -> nearest network node
OFF_NETWORK_M = 300             # cell -> nearest node
TIME_CLASSES_MIN = [5, 10, 15]
ARTERIALS = ["trunk", "primary", "secondary", "tertiary",
             "trunk_link", "primary_link", "secondary_link", "tertiary_link"]
OVERPASS_MIRRORS = [
    "https://overpass.kumi.systems/api",
    "https://overpass-api.de/api",
    "https://maps.mail.ru/osm/tools/overpass/api",
]
STOP_TAGS = {
    "highway": ["bus_stop"],
    "public_transport": ["platform", "stop_position", "station"],
    "railway": ["station", "halt", "stop", "subway_entrance"],
    "amenity": ["bus_station"],
}
STOP_DEDUP_M = 30               # same-mode stop features closer than this = one stop
ROUTE_NODE_M = 20               # network nodes this close to an OSM bus route count as 'on the route'
ROUTE_SAMPLE_M = 10             # sampling step along bus-route lines
