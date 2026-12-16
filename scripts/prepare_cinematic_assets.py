"""Encode original transparent architecture and sky for HTML picture sources."""
import subprocess,sys,pathlib
root=pathlib.Path(__file__).resolve().parents[1]
subprocess.run(['node','scripts/scene.mjs',*sys.argv[1:]],cwd=root,check=True)
