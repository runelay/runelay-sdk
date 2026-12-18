from importlib.metadata import PackageNotFoundError, version
from typing import Final


def _installed_version() -> str:
    try:
        return version("runelay")
    except PackageNotFoundError:
        return "0.0.0"


VERSION: Final = _installed_version()
