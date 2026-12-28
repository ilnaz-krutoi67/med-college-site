import json
from pathlib import Path

from django.db import migrations


def load_content(apps, schema_editor):
    source = Path(__file__).resolve().parents[2] / "public" / "data.json"
    data = json.loads(source.read_text(encoding="utf-8"))
    for name in ("Publication", "Document"):
        model = apps.get_model("college", name)
        rows = data[name.lower() + "s"]
        model.objects.bulk_create([model(position=i, **row) for i, row in enumerate(rows, 1)])


class Migration(migrations.Migration):
    dependencies = [("college", "0001_initial")]
    operations = [migrations.RunPython(load_content)]
