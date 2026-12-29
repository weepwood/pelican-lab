"""Check the browser's paired exports. Requires cadquery and trimesh."""
import io
import math
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile

import cadquery as cq
import trimesh


def check(archive):
    with ZipFile(archive) as files, TemporaryDirectory() as temp:
        prefix = "mechanical/" if "mechanical/drive_jig.step" in files.namelist() else ""
        names = ("drive_jig", "shell_front", "shell_rear", "crank_1", "crank_-1",
                 "thigh_1", "shin_1", "gear_0", "gear_1", "gear_2", "gear_3",
                 "motor_mount", "stay_left", "stay_drive", "steering_link")
        for name in names:
            path = Path(temp, name + ".step")
            path.write_bytes(files.read(prefix + path.name))
            work = cq.importers.importStep(str(path))
            mesh = trimesh.load(io.BytesIO(files.read(prefix + name + ".stl")), file_type="stl")
            if work.solids().size() != 1 or not work.val().isValid() or not mesh.is_volume:
                raise ValueError(f"Invalid solid or mesh for {name}")
            volume = work.val().Volume()
            if not math.isclose(volume, mesh.volume, rel_tol=1e-5):
                raise ValueError(f"Volume mismatch for {name}")
            print(f"{name}  {volume:.3f} mm^3", flush=True)


if __name__ == "__main__":
    check(sys.argv[1])
