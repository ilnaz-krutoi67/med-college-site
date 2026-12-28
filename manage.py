import os
import sys
from pathlib import Path

if __name__ == "__main__":
    packages = Path(__file__).parent / ".local-py"
    if packages.is_dir():
        sys.path.insert(0, str(packages))
    from django.core.management import execute_from_command_line

    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "college.settings")
    execute_from_command_line(sys.argv)
