"""Import the active dataset into the configured PostgreSQL database."""
import subprocess,shutil,pathlib
subprocess.run([shutil.which('npm'),'run','import'],cwd=pathlib.Path(__file__).resolve().parents[1],check=True)
