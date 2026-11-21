"""Export the original artwork's pixel layers without its light overlays."""
import argparse
import json
from pathlib import Path

from psd_tools import PSDImage


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("psd", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()

    document = PSDImage.open(args.psd)
    layers = list(document.descendants())
    if (document.size != (4892, 2360) or len(layers) < 51
            or layers[21].name != "LAMP" or layers[26].name != "Layer 42"
            or layers[47].name.strip() != "Opened"):
        parser.error("Use the layered room artwork, Untitled_Artwork 3.psd.")

    args.output.mkdir(parents=True, exist_ok=True)
    index = []
    for layer_id, layer in enumerate(layers):
        if layer.is_group() or layer_id in (0, 2, 3, 24, 51):
            continue
        rgba = layer.topil().convert("RGBA")
        bounds = rgba.getchannel("A").getbbox()
        if not bounds:
            continue
        rgba.crop(bounds).save(args.output / f"{layer_id}.png")
        bbox = (
            bounds[0] + layer.left,
            bounds[1] + layer.top,
            bounds[2] + layer.left,
            bounds[3] + layer.top,
        )
        index.append({"id": layer_id, "name": layer.name, "box": bbox})

    (args.output / "layers.json").write_text(json.dumps(index), encoding="utf-8")


if __name__ == "__main__":
    main()
