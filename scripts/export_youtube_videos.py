#!/usr/bin/env python3
"""Export YouTube search results to JSON, CSV, and XLSX files.

The script uses yt-dlp in flat-search mode. That keeps the collection focused on
public metadata from the search result page and avoids downloading videos.
"""

from __future__ import annotations

import argparse
import csv
import json
import re
import sys
import zipfile
from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path
from typing import Iterable
from xml.sax.saxutils import escape

try:
    from yt_dlp import YoutubeDL
except ImportError:  # pragma: no cover - exercised by users without dependency
    print(
        "yt-dlp가 필요합니다. 먼저 실행하세요: python3 -m pip install --user --upgrade yt-dlp",
        file=sys.stderr,
    )
    raise SystemExit(1)


DEFAULT_QUERY = "노진준"
DEFAULT_LIMIT = 50
DEFAULT_OUTPUT_STEM = "noh_jinjoon_youtube_videos"

FIELDNAMES = [
    "rank",
    "search_query",
    "video_id",
    "title",
    "channel",
    "channel_id",
    "channel_url",
    "uploader",
    "uploader_id",
    "uploader_url",
    "url",
    "duration_seconds",
    "duration_text",
    "view_count",
    "description",
    "upload_date",
    "sermon_or_event_date_in_title",
    "collected_at",
    "manual_topic",
    "manual_notes",
]

FIELD_LABELS = {
    "rank": "순번",
    "search_query": "검색어",
    "video_id": "동영상 ID",
    "title": "제목",
    "channel": "채널",
    "channel_id": "채널 ID",
    "channel_url": "채널 URL",
    "uploader": "업로더",
    "uploader_id": "업로더 ID",
    "uploader_url": "업로더 URL",
    "url": "동영상 URL",
    "duration_seconds": "길이(초)",
    "duration_text": "길이",
    "view_count": "조회수",
    "description": "설명",
    "upload_date": "업로드일",
    "sermon_or_event_date_in_title": "제목에서 추정한 설교/행사일",
    "collected_at": "수집일시",
    "manual_topic": "주제(수동입력)",
    "manual_notes": "메모(수동입력)",
}


@dataclass(frozen=True)
class ExportPaths:
    json_path: Path
    csv_path: Path
    xlsx_path: Path


def duration_text(seconds: object) -> str:
    if seconds in (None, ""):
        return ""
    total = int(float(seconds))
    hours, remainder = divmod(total, 3600)
    minutes, secs = divmod(remainder, 60)
    if hours:
        return f"{hours}:{minutes:02d}:{secs:02d}"
    return f"{minutes}:{secs:02d}"


def extract_date_from_title(title: str) -> str:
    match = re.search(r"(20\d{2})[.\-/년]\s*(\d{1,2})[.\-/월]\s*(\d{1,2})", title)
    if not match:
        return ""
    year, month, day = match.groups()
    return f"{int(year):04d}-{int(month):02d}-{int(day):02d}"


def normalize_entry(entry: dict, rank: int, query: str, collected_at: str) -> dict:
    title = entry.get("title") or ""
    video_id = entry.get("id") or ""
    url = entry.get("url") or entry.get("webpage_url") or ""
    if video_id and not url:
        url = f"https://www.youtube.com/watch?v={video_id}"

    row = {
        "rank": rank,
        "search_query": query,
        "video_id": video_id,
        "title": title,
        "channel": entry.get("channel") or "",
        "channel_id": entry.get("channel_id") or "",
        "channel_url": entry.get("channel_url") or "",
        "uploader": entry.get("uploader") or "",
        "uploader_id": entry.get("uploader_id") or "",
        "uploader_url": entry.get("uploader_url") or "",
        "url": url,
        "duration_seconds": int(float(entry["duration"])) if entry.get("duration") else "",
        "duration_text": duration_text(entry.get("duration")),
        "view_count": entry.get("view_count") if entry.get("view_count") is not None else "",
        "description": entry.get("description") or "",
        "upload_date": entry.get("upload_date") or "",
        "sermon_or_event_date_in_title": extract_date_from_title(title),
        "collected_at": collected_at,
        "manual_topic": "",
        "manual_notes": "",
    }
    return {field: row.get(field, "") for field in FIELDNAMES}


def collect_videos(query: str, limit: int) -> list[dict]:
    search_spec = f"ytsearch{limit}:{query}"
    options = {
        "quiet": True,
        "skip_download": True,
        "extract_flat": True,
        "socket_timeout": 30,
        "ignoreerrors": True,
    }
    collected_at = datetime.now(UTC).isoformat(timespec="seconds")

    with YoutubeDL(options) as ydl:
        info = ydl.extract_info(search_spec, download=False)

    entries = [entry for entry in info.get("entries", []) if entry]
    return [
        normalize_entry(entry, rank=index + 1, query=query, collected_at=collected_at)
        for index, entry in enumerate(entries)
    ]


def write_json(rows: list[dict], path: Path) -> None:
    path.write_text(json.dumps(rows, ensure_ascii=False, indent=2), encoding="utf-8")


def write_csv(rows: list[dict], path: Path) -> None:
    with path.open("w", newline="", encoding="utf-8-sig") as csv_file:
        labels = [FIELD_LABELS[field] for field in FIELDNAMES]
        writer = csv.DictWriter(csv_file, fieldnames=labels)
        writer.writeheader()
        writer.writerows(label_row(row) for row in rows)


def label_row(row: dict) -> dict:
    return {FIELD_LABELS[field]: row.get(field, "") for field in FIELDNAMES}


def xlsx_cell(value: object, row_index: int, column_index: int) -> str:
    cell_ref = f"{column_name(column_index)}{row_index}"
    if isinstance(value, int | float) and value != "":
        return f'<c r="{cell_ref}"><v>{value}</v></c>'
    text = escape(str(value))
    return f'<c r="{cell_ref}" t="inlineStr"><is><t>{text}</t></is></c>'


def column_name(index: int) -> str:
    name = ""
    while index:
        index, remainder = divmod(index - 1, 26)
        name = chr(65 + remainder) + name
    return name


def worksheet_xml(rows: Iterable[dict]) -> str:
    all_rows = [dict(zip(FIELDNAMES, [FIELD_LABELS[field] for field in FIELDNAMES], strict=True))]
    all_rows.extend(rows)
    sheet_rows = []
    for row_index, row in enumerate(all_rows, start=1):
        cells = "".join(
            xlsx_cell(row.get(field, ""), row_index=row_index, column_index=column_index)
            for column_index, field in enumerate(FIELDNAMES, start=1)
        )
        sheet_rows.append(f'<row r="{row_index}">{cells}</row>')

    column_widths = "".join(
        f'<col min="{index}" max="{index}" width="{width}" customWidth="1"/>'
        for index, width in enumerate([8, 16, 16, 54, 24, 18, 38, 24, 18, 38, 44, 16, 14, 14, 60, 14, 20, 24, 20, 28], start=1)
    )

    return (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
        f"<cols>{column_widths}</cols>"
        f"<sheetData>{''.join(sheet_rows)}</sheetData>"
        "</worksheet>"
    )


def write_xlsx(rows: list[dict], path: Path) -> None:
    workbook = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" '
        'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
        "<sheets>"
        '<sheet name="YouTube Videos" sheetId="1" r:id="rId1"/>'
        "</sheets>"
        "</workbook>"
    )
    workbook_rels = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" '
        'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" '
        'Target="worksheets/sheet1.xml"/>'
        "</Relationships>"
    )
    root_rels = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" '
        'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" '
        'Target="xl/workbook.xml"/>'
        "</Relationships>"
    )
    content_types = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
        '<Default Extension="xml" ContentType="application/xml"/>'
        '<Override PartName="/xl/workbook.xml" '
        'ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
        '<Override PartName="/xl/worksheets/sheet1.xml" '
        'ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
        "</Types>"
    )

    with zipfile.ZipFile(path, "w", compression=zipfile.ZIP_DEFLATED) as xlsx:
        xlsx.writestr("[Content_Types].xml", content_types)
        xlsx.writestr("_rels/.rels", root_rels)
        xlsx.writestr("xl/workbook.xml", workbook)
        xlsx.writestr("xl/_rels/workbook.xml.rels", workbook_rels)
        xlsx.writestr("xl/worksheets/sheet1.xml", worksheet_xml(rows))


def export(rows: list[dict], output_dir: Path, stem: str) -> ExportPaths:
    output_dir.mkdir(parents=True, exist_ok=True)
    paths = ExportPaths(
        json_path=output_dir / f"{stem}.json",
        csv_path=output_dir / f"{stem}.csv",
        xlsx_path=output_dir / f"{stem}.xlsx",
    )
    write_json(rows, paths.json_path)
    write_csv(rows, paths.csv_path)
    write_xlsx(rows, paths.xlsx_path)
    return paths


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="YouTube 검색 결과를 JSON, CSV, XLSX로 정리합니다."
    )
    parser.add_argument("--query", default=DEFAULT_QUERY, help="YouTube 검색어")
    parser.add_argument("--limit", type=int, default=DEFAULT_LIMIT, help="가져올 검색 결과 수")
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=Path("data"),
        help="결과 파일을 저장할 폴더",
    )
    parser.add_argument(
        "--stem",
        default=DEFAULT_OUTPUT_STEM,
        help="확장자를 제외한 결과 파일 이름",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    rows = collect_videos(query=args.query, limit=max(1, args.limit))
    paths = export(rows, output_dir=args.output_dir, stem=args.stem)

    print(f"{len(rows)}개 동영상을 정리했습니다.")
    print(f"JSON: {paths.json_path}")
    print(f"CSV:  {paths.csv_path}")
    print(f"XLSX: {paths.xlsx_path}")


if __name__ == "__main__":
    main()
