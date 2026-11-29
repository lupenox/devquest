"""Materialize a blind review copy without exposing the arena's grading state."""
import errno
import json
import os
import shlex
import shutil
import subprocess
import tempfile
from pathlib import Path

from . import config
from .eval_arena import ARENA_TASK_BY_ID
from .terminal_launcher import launch_terminal_nvim, validate_workspace_target


def open_review(conn, session_id: str, turn: int, editor: str) -> dict:
    row = conn.execute("SELECT * FROM eval_arena_sessions WHERE id = ?", (session_id,)).fetchone()
    if row is None:
        raise KeyError(session_id)
    root = config.WORKSPACES_DIR.expanduser().resolve()
    root.mkdir(parents=True, exist_ok=True)
    folder = root / f"{row['id']}-turn-{turn}"
    if folder.parent != root or folder.is_symlink() or turn < 1 or turn > row["turn_count"]:
        raise ValueError("Invalid review workspace or turn.")
    if not folder.exists():
        if turn != row["turn_count"]:
            raise ValueError("This turn has advanced. Refresh to review the current turn.")
        task = ARENA_TASK_BY_ID[row["task_id"]]
        base = json.loads(row["base_files_json"])
        with tempfile.TemporaryDirectory(dir=root) as staging:
            snapshot = Path(staging) / "snapshot"
            snapshot.mkdir()
            for side in ("baseline", "A", "B"):
                files = base if side == "baseline" else json.loads(row[f"state_{side.lower()}_json"])["files"]
                for name, content in files.items():
                    path = Path(name)
                    if path.is_absolute() or ".." in path.parts or not path.parts:
                        raise ValueError("Invalid exercise filename.")
                    target = snapshot / side / path
                    target.parent.mkdir(parents=True, exist_ok=True)
                    target.write_text(content, encoding="utf-8")
            brief = [f"# {task['title']}", task["summary"], "## Acceptance criteria",
                     "\n".join("- " + item for item in task["acceptance_criteria"]),
                     "## Review", f"Compare A and B with baseline. Run `{task['verify_command']}` from each folder.",
                     "Check whether either attempt changed a test. Record the command, result, and deciding evidence in your browser verdict."]
            (snapshot / "Assignment.md").write_text("\n\n".join(brief) + "\n", encoding="utf-8")
            try:
                snapshot.rename(folder)
            except OSError as exc:
                if exc.errno not in (errno.EEXIST, errno.ENOTEMPTY):
                    raise
    folder, _, _ = validate_workspace_target(folder, "Assignment.md")
    command = (f"cd {shlex.quote(str(folder))} && nvim Assignment.md" if editor == "neovim"
               else f"code --new-window {shlex.quote(str(folder))}")
    launched = False
    if editor == "neovim" and shutil.which("nvim"):
        launched = launch_terminal_nvim(folder, "Assignment.md", command)["launched"]
    elif editor == "vscode" and shutil.which("code") and (os.getenv("DISPLAY") or os.getenv("WAYLAND_DISPLAY")):
        try:
            subprocess.Popen(["code", "--new-window", str(folder)], start_new_session=True,
                             stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            launched = True
        except OSError:
            pass
    return {"launched": launched, "workspace": str(folder), "command": command}
