import json
import os
import sys
from datetime import datetime, timezone
from pathlib import Path

from scholarly import scholarly


scholar_id = os.environ.get("GOOGLE_SCHOLAR_ID", "GDaXojIAAAAJ")
try:
    author = scholarly.search_author_id(scholar_id)
    scholarly.fill(author, sections=["basics", "indices", "counts", "publications"])
except Exception as error:
    print(
        f"Google Scholar is temporarily unavailable ({type(error).__name__}); "
        "no statistics were published.",
        file=sys.stderr,
    )
    raise SystemExit(2)

publications = {}
for publication in author.get("publications", []):
    publication_id = publication.get("author_pub_id", "").split(":")[-1]
    if not publication_id:
        continue
    publications[publication_id] = {
        "title": publication.get("bib", {}).get("title", ""),
        "citations": publication.get("num_citations", 0),
    }

stats = {
    "scholar_id": scholar_id,
    "name": author.get("name", "Yuxiang Zhang"),
    "citedby": author["citedby"],
    "hindex": author.get("hindex"),
    "i10index": author.get("i10index"),
    "updated": datetime.now(timezone.utc).isoformat(),
    "publications": publications,
}

output_dir = Path("results")
output_dir.mkdir(exist_ok=True)
(output_dir / "gs_data.json").write_text(
    json.dumps(stats, ensure_ascii=False, indent=2),
    encoding="utf-8",
)
