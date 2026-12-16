"""Refresh LGD districts, validate them against the current map and emit JSON and CSV."""
from fetch_boundaries import main

if __name__ == "__main__":
    main("districts")

