"""Build the current approved design and wording. Historical builder: build-v19-reference.py."""
from pathlib import Path
import runpy
runpy.run_path(str(Path(__file__).resolve().parent/"build-current.py"),run_name="__main__")
