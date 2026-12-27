"""One command for the whole study, from open data to the finished maps.

    python run_all.py             every topic, in order
    python run_all.py --list      show the topics
    python run_all.py --from 5    go on from topic 5 (also: python run_all.py 5)
    python run_all.py --only 8    one topic, for example to redraw the maps

Everything printed is also written to outputs/run_log.txt.
"""
import argparse
import importlib
import sys
import time
import traceback

# topic, module, what it does without a hand on it
TOPICS = [
    ("Study area", "s01_boundaries",
     "looks up the district boundaries and lays one common 30 m grid over them"),
    ("Satellite images", "s02_landsat",
     "finds every usable Landsat 8/9 scene, masks clouds and shadow, builds six seasonal composites"),
    ("Land cover", "s03_classify",
     "takes its own training cells from ESA WorldCover, trains the Random Forest, measures it, maps three years"),
    ("Urban growth", "s04_change",
     "applies the change rule, drops patches under 0.45 ha, writes the growth table"),
    ("Streets and stops", "s05_osm",
     "downloads the walking network, the stops and the bus routes; changes server when one fails"),
    ("Walking time", "s06_walk_access",
     "finds the shortest walk to a stop from every street node, for three stop scenarios and three speeds"),
    ("Access and certainty", "s07_overlay_stats",
     "overlays growth and walking time; coverage by district, speed test, gaps that hold in every scenario"),
    ("Maps", "s08_maps",
     "draws the four poster maps and the scenario chart"),
]


class Tee:
    def __init__(self, *streams):
        self.streams = streams

    def write(self, s):
        for st in self.streams:
            st.write(s); st.flush()

    def flush(self):
        for st in self.streams:
            st.flush()


def show_topics():
    for i, (title, module, text) in enumerate(TOPICS, start=1):
        print(f"{i}  {title:21s} {module + '.py':22s} {text}")


def run(numbers):
    """Run the topics with these numbers; stop at the first error and say how to go on."""
    for i in numbers:
        title, module, text = TOPICS[i - 1]
        t0 = time.time()
        print(f"\n=== {i}/{len(TOPICS)} {title}: {text}")
        try:
            importlib.import_module(module).main()
        except Exception:
            traceback.print_exc()
            print(f"\n!!! '{title}' failed. Fix the error, then run:  python run_all.py --from {i}")
            sys.exit(1)
        print(f"=== {title} finished in {(time.time() - t0) / 60:.1f} min")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("start", nargs="?", type=int, default=1, help=argparse.SUPPRESS)
    ap.add_argument("--from", dest="first", type=int, metavar="N", help="go on from topic N")
    ap.add_argument("--only", type=int, metavar="N", help="run topic N alone")
    ap.add_argument("--list", action="store_true", help="show the topics and stop")
    a = ap.parse_args()
    if a.list:
        show_topics(); sys.exit()
    first = a.only or a.first or a.start
    if not 1 <= first <= len(TOPICS):
        ap.error(f"topics are numbered 1 to {len(TOPICS)}")
    numbers = [a.only] if a.only else range(first, len(TOPICS) + 1)

    import config as C
    log = open(C.OUT / "run_log.txt", "a", encoding="utf-8")
    sys.stdout = sys.stderr = Tee(sys.__stdout__, log)
    print(f"\n##### run started {time.strftime('%Y-%m-%d %H:%M')}, topic {first}")
    run(numbers)
    print("\nDone. Maps: outputs/maps, tables: outputs/tables. One file with both:  python pack_results.py")
