#!/usr/bin/env python3
"""Export strictly public DevQuest curriculum & Eval Lab data for static Vercel hosting.

Reads ONLY checked-in curriculum files (skipping curriculum/generated/) into an
ephemeral temporary SQLite database. Never touches ~/.local/share/devquest/.
"""

from __future__ import annotations

import json
import os
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BACKEND_DIR = ROOT / "backend"
OUTPUT_PATH = ROOT / "frontend" / "public" / "static-demo-data.json"


def main() -> None:
    os.environ["DEVQUEST_SKIP_GENERATED_CURRICULUM"] = "1"
    sys.path.insert(0, str(BACKEND_DIR))

    with tempfile.TemporaryDirectory(prefix="devquest_static_export_") as tmpdir:
        tmp_path = Path(tmpdir)
        os.environ["DEVQUEST_DATA_DIR"] = str(tmp_path)

        from fastapi.testclient import TestClient

        from app import config, db, eval_arena, eval_lab, main as app_main

        db_file = tmp_path / "export.db"
        config.DATA_DIR = tmp_path
        config.DB_PATH = db_file
        config.WORKSPACES_DIR = tmp_path / "workspaces"
        db.init_db(db_path=db_file, curriculum_dir=ROOT / "curriculum")

        with TestClient(app_main.app) as client:
            dashboard = client.get("/api/dashboard").json()
            tracks = client.get("/api/tracks").json()
            projects = client.get("/api/projects").json()
            skill_tree = client.get("/api/skill-tree").json()
            eval_lab_overview = client.get("/api/eval-lab").json()

            module_ids: list[str] = []
            for tech in tracks.get("technologies", []):
                for mod in tech.get("modules", []) or []:
                    if mod["id"] not in module_ids:
                        module_ids.append(mod["id"])
            for proj in projects.get("projects", []):
                if proj["id"] not in module_ids:
                    module_ids.append(proj["id"])

            modules: dict[str, dict] = {}
            for mid in module_ids:
                resp = client.get(f"/api/modules/{mid}")
                if resp.status_code == 200:
                    modules[mid] = resp.json()

        eval_keys: dict[str, dict] = {}
        for sc in eval_lab.EVAL_SCENARIOS:
            eval_keys[sc["id"]] = {
                "expected_side": sc["expected_side"],
                "key_tags": list(sc.get("key_tags", [])),
                "code_anchors": list(sc.get("code_anchors", [])),
                "reference_explanation": sc.get("reference_explanation", ""),
                "sample_followup": sc.get("sample_followup", ""),
                "senior_engineer_example": sc.get("senior_engineer_example", ""),
                "overall_example": sc.get("overall_example", ""),
                "axis_key": sc.get("axis_key", {}),
                "tech_slug": sc.get("tech_slug", "debugging"),
            }

        arena_tasks = [
            {
                "id": t["id"],
                "title": t["title"],
                "language": t["language"],
                "difficulty": t["difficulty"],
                "estimated_minutes": t["estimated_minutes"],
                "summary": t["summary"],
                "default_prompt": t["default_prompt"],
                "acceptance_criteria": list(t["acceptance_criteria"]),
                "verify_command": t["verify_command"],
                "files": dict(t["files"]),
            }
            for t in eval_arena.ARENA_TASKS
        ]

        payload = {
            "version": 1,
            "dashboard": dashboard,
            "tracks": tracks,
            "modules": modules,
            "projects": projects,
            "skillTree": skill_tree,
            "evalLab": eval_lab_overview,
            "evalKeys": eval_keys,
            "evalTagLabels": dict(eval_lab.TAG_LABELS),
            "evalArenaTasks": arena_tasks,
        }

        OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
        OUTPUT_PATH.write_text(
            json.dumps(payload, ensure_ascii=False, separators=(",", ":")),
            encoding="utf-8",
        )
        size_kb = OUTPUT_PATH.stat().st_size / 1024
        print(
            f"Exported {len(modules)} modules, {len(eval_keys)} eval scenarios, "
            f"{len(arena_tasks)} arena tasks -> {OUTPUT_PATH} ({size_kb:.1f} KB)"
        )


if __name__ == "__main__":
    main()
