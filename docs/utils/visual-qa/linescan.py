# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "pillow"]
# ///
import glob
import json
import os
import sys
from collections import Counter, defaultdict

import numpy as np
from PIL import Image

STEP = 4
MIN_COLUMNS = 30
DOUBLE_COVERAGE = 1.4


def luminance(pixel):
    return 0.299 * float(pixel[0]) + 0.587 * float(pixel[1]) + 0.114 * float(pixel[2])


def thin_segments(column):
    change = np.any(column[1:] != column[:-1], axis=1)
    bounds = np.concatenate(([0], np.where(change)[0] + 1, [len(column)]))
    regions = [(int(a), int(b)) for a, b in zip(bounds[:-1], bounds[1:])]
    segments = []
    index = 0
    while index < len(regions):
        start, end = regions[index]
        if end - start >= 3:
            index += 1
            continue
        first = index
        while index < len(regions) and regions[index][1] - regions[index][0] < 3:
            index += 1
        seg_start = regions[first][0]
        seg_end = regions[index - 1][1]
        if first == 0 or index >= len(regions) or seg_end - seg_start > 4:
            continue
        segments.append((seg_start, seg_end, regions[first - 1], regions[index]))
    return segments


def analyse(arr):
    counter = Counter()
    per_column = {}
    for x in range(2, arr.shape[1], STEP):
        column = arr[:, x]
        segments = thin_segments(column)
        per_column[x] = segments
        for start, end, _, _ in segments:
            if end - start == 1:
                counter[tuple(int(v) for v in column[start])] += 1
    if not counter:
        return None, [], []
    border = counter.most_common(1)[0][0]
    border_l = luminance(border)
    by_row = defaultdict(list)
    for x, segments in per_column.items():
        column = arr[:, x]
        for start, end, above, below in segments:
            above_l = luminance(column[above[0]])
            below_l = luminance(column[below[0]])
            coverages = []
            for background in (above_l, below_l):
                if abs(border_l - background) < 6:
                    continue
                coverages.append(sum((luminance(column[y]) - background) / (border_l - background) for y in range(start, end)))
            if not coverages:
                continue
            by_row[start].append((x, end - start, max(coverages)))
    doubles = []
    soft = []
    for start, entries in sorted(by_row.items()):
        entries.sort()
        run = [entries[0]]
        for entry in entries[1:] + [None]:
            if entry is not None and entry[0] - run[-1][0] == STEP:
                run.append(entry)
                continue
            if len(run) >= MIN_COLUMNS:
                coverage = float(np.median([item[2] for item in run]))
                rows = int(np.median([item[1] for item in run]))
                record = {"pos": start, "rows": rows, "coverage": round(coverage, 2), "from": run[0][0], "to": run[-1][0]}
                if coverage >= DOUBLE_COVERAGE and rows >= 2:
                    doubles.append(record)
                elif rows >= 2 and 0.7 <= coverage <= 1.3:
                    soft.append(record)
            if entry is not None:
                run = [entry]
    return border, doubles, soft


results = {}
soft_total = 0
count = 0
for pattern in sys.argv[1:]:
    for path in sorted(glob.glob(pattern)):
        if path.endswith("-bottom.png"):
            continue
        arr = np.array(Image.open(path).convert("RGB"))
        count += 1
        border, horizontal, soft_h = analyse(arr)
        _, vertical, soft_v = analyse(np.transpose(arr, (1, 0, 2)))
        soft_total += len(soft_h) + len(soft_v)
        if horizontal or vertical or soft_h or soft_v:
            results[os.path.basename(path)] = {"border": border, "doubleH": horizontal[:5], "doubleV": vertical[:5], "softH": soft_h[:4], "softV": soft_v[:4]}
doubles = {name: value for name, value in results.items() if value["doubleH"] or value["doubleV"]}
print(json.dumps(doubles if len(sys.argv) > 2 else results, indent=1))
print("scanned:", count, "files with double lines:", len(doubles), "files with soft(2-row) single lines:", sum(1 for value in results.values() if value["softH"] or value["softV"]), "soft lines:", soft_total)
