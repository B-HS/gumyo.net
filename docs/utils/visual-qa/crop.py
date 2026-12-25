# /// script
# requires-python = ">=3.11"
# dependencies = ["pillow"]
# ///
# Usage: uv run --quiet crop.py <in.png> <out.png> <x> <y> <w> <h>   (crop a region for close inspection)
import sys
from PIL import Image

source, target, x, y, w, h = sys.argv[1], sys.argv[2], *map(int, sys.argv[3:7])
Image.open(source).crop((x, y, x + w, y + h)).save(target)
print(target)
