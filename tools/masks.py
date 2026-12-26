"""Build a grayscale subject atlas from Tazos artwork, without editing originals."""

import argparse
import base64
import hashlib
from pathlib import Path
import re
import urllib.request

import onnxruntime as ort
import cv2 as cv
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
URL = "https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx"
SHA = "309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8"
SIZE = 160
COLS = 8


def sources():
    for name, count, step, inset in (("art", 3, 400, 5), ("atlas", 9, 320, 4)):
        raw = base64.b64decode((ROOT / (name + ".txt")).read_text())
        sheet = cv.imdecode(np.frombuffer(raw, np.uint8), cv.IMREAD_COLOR)
        for i in range(count):
            x, y = i % 3 * step + inset, i // 3 * step + inset
            length = step - 2 * inset
            yield sheet[y : y + length, x : x + length]
    js = (ROOT / "art.js").read_text()
    imports = dict(re.findall(r'import (\w+) from "([^"]+)"', js))
    order = js.split("export const fronts = [", 1)[1].split("].map(load)", 1)[0]
    for key in order.split(","):
        if key.strip():
            yield cv.imread(str(ROOT / imports[key.strip()]), cv.IMREAD_COLOR)


def segment(net, image):
    # Remove the circular silhouette by reflecting the outer band.
    y, x = np.indices((320, 320), np.float32) - 159.5
    radius = np.hypot(x, y)
    scale = np.minimum(1, 290 / np.maximum(1, radius) - 1)
    flat = cv.remap(image, x * scale + 159.5, y * scale + 159.5, cv.INTER_LINEAR)
    rgb = cv.cvtColor(flat, cv.COLOR_BGR2RGB).astype(np.float32) / 255
    rgb = (rgb - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]
    result = net.run(
        [net.get_outputs()[0].name],
        {net.get_inputs()[0].name: cv.dnn.blobFromImage(rgb.astype(np.float32))},
    )[0][0, 0]
    return np.clip((result - 0.15) / 0.65, 0, 1)


def refine(image, saliency):
    # The character tends to be central; a second subject is the nameplate.
    y, x = np.indices((320, 320), np.float32) - 159.5
    r = np.hypot(x, y)
    core = np.hypot(x / 94, (y + 16) / 112)
    labels = (y > 60) & (y < 133) & (np.abs(x) < 112)
    state = np.where((core < 1) | (saliency > 0.45) | labels, 3, 2).astype(np.uint8)
    state[
        (core < 0.51) | (saliency > 0.85) | ((y > 78) & (y < 115) & (np.abs(x) < 66))
    ] = 1
    state[(r > 138) & (saliency < 0.3)] = 0
    state[r > 150] = 0
    cv.setRNGSeed(17)
    state = cv.resize(state, (160, 160), interpolation=cv.INTER_NEAREST)
    cv.grabCut(
        cv.resize(cv.GaussianBlur(image, (7, 7), 2), (160, 160)),
        state,
        None,
        None,
        None,
        2,
        cv.GC_INIT_WITH_MASK,
    )
    state = cv.resize(state, (320, 320), interpolation=cv.INTER_NEAREST)
    subject = (state % 2).astype(np.float32)
    subject = np.maximum(subject, np.clip((0.85 - core) * 3, 0, 1))
    subject = np.maximum(subject, saliency)
    subject = np.maximum(
        subject, np.clip((1.14 - np.hypot(x / 107, (y - 97) / 38)) * 5, 0, 1)
    )
    return cv.GaussianBlur(subject, (11, 11), 2)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--preview", action="store_true", help="Write revision.png")
    parser.add_argument("--check", action="store_true")
    parser.add_argument(
        "--export",
        action="store_true",
        help="Create borradores/ with editable PNG masks",
    )
    args = parser.parse_args()
    model = Path.home() / ".cache/tazos/u2netp.onnx"
    export = ROOT / "borradores"
    preview_path = ROOT / "revision.png"
    if args.export:
        export.mkdir(exist_ok=False)
    if args.preview and preview_path.is_symlink():
        raise ValueError("Refusing to replace a symlink")
    if not model.exists():
        with urllib.request.urlopen(URL, timeout=60) as response:
            data = response.read()
        if hashlib.sha256(data).hexdigest() != SHA:
            raise ValueError("Unexpected model download")
        model.parent.mkdir(exist_ok=True, parents=True)
        model.write_bytes(data)
    if hashlib.sha256(model.read_bytes()).hexdigest() != SHA:
        raise ValueError("Unexpected U2NetP weights")
    cv.setNumThreads(1)
    opts = ort.SessionOptions()
    opts.intra_op_num_threads = 2
    net = ort.InferenceSession(str(model), opts, providers=["CPUExecutionProvider"])
    images = list(sources())
    rows = (len(images) + COLS - 1) // COLS
    atlas = np.zeros((SIZE * rows, SIZE * COLS), np.uint8)
    preview = np.zeros((*atlas.shape, 3), np.uint8)
    for i, src in enumerate(images):
        image = cv.resize(src, (320, 320), interpolation=cv.INTER_AREA)
        override = ROOT / "assets/masks" / f"{i}.png"
        if override.exists():
            mask = cv.imread(str(override), cv.IMREAD_GRAYSCALE)
            if mask is None or mask.shape != (320, 320):
                raise ValueError(f"{override} must be 320x320")
            mask = mask.astype(np.float32) / 255
        else:
            mask = refine(image, segment(net, image))
        if args.export:
            path = export / f"{i}.png"
            if not cv.imwrite(str(path), np.rint(mask * 255).astype(np.uint8)):
                raise IOError(path)
        y, x = i // COLS * SIZE, i % COLS * SIZE
        cell = np.s_[y : y + SIZE, x : x + SIZE]
        atlas[cell] = cv.resize(mask * 255, (SIZE, SIZE), interpolation=cv.INTER_AREA)
        if not args.preview:
            continue
        tinted = image * (0.35 + 0.65 * mask[..., None]) + (1 - mask[..., None]) * [
            130,
            90,
            0,
        ]
        preview[cell] = cv.resize(tinted, (SIZE, SIZE))
        cv.putText(
            preview[cell],
            str(i),
            (3, 18),
            cv.FONT_HERSHEY_SIMPLEX,
            0.5,
            (255, 255, 255),
        )
    if args.preview and not cv.imwrite(str(preview_path), preview):
        raise IOError(preview_path)
    ok, encoded = cv.imencode(".webp", atlas, [cv.IMWRITE_WEBP_QUALITY, 80])
    if not ok:
        raise ValueError("WebP encoding failed")
    target = ROOT / "masks.js"
    js = (
        "// Generated by tools/masks.py. White protects the printed subject.\n"
        f"export const count = {len(images)}, columns = {COLS}, size = {SIZE};\n"
        f'export const data = "data:image/webp;base64,{base64.b64encode(encoded).decode()}";\n'
    )
    if args.check:
        if target.read_text() != js:
            raise SystemExit("Stale masks.js")
    else:
        target.write_text(js)
    print(f"{len(images)} masks, {len(encoded)} bytes WebP")


if __name__ == "__main__":
    main()
