import { useEffect, useRef, useState } from "react";
import { Pause, Play, Scale } from "lucide-react";
import type { EvalSubTab } from "./evalLabConstants";
import type { createLabScene } from "./labScene";

interface LabWindowProps {
  station: EvalSubTab;
  step: number;
  allowMotion: boolean;
  readinessPct?: number;
  calibratedCount?: number;
  totalScenarios?: number;
}

const STATION_SUBTITLES: Record<EvalSubTab, string> = {
  playbook: "Think of this like being a CS lab TA: compare two AI coding assistants and prove which one really solved the bug.",
  practice: "Read what each AI actually ran in the terminal, spot mistakes or shortcuts, and compare your grading with an answer key.",
  arena: "Run two of your own local AI models blindly head-to-head on a real sandboxed Python repo, steer them live, and reveal who won.",
  dryrun: "Pick one small open-source repo, check the 6 safety rules, and write 3 clear pass/fail goals before a live session.",
};

export function LabWindow({
  station,
  step,
  allowMotion,
  readinessPct = 0,
  calibratedCount = 0,
  totalScenarios = 6,
}: LabWindowProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<ReturnType<typeof createLabScene> | null>(null);
  const [off, setOff] = useState(() => window.localStorage?.getItem("eval-lab-motion") === "off");
  const [reduced, setReduced] = useState(
    () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
  );
  const motion = allowMotion && !off && !reduced;
  const location = useRef({ station, step, motion });
  location.current = { station, step, motion };

  useEffect(() => {
    const query = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const change = () => setReduced(!!query?.matches);
    query?.addEventListener?.("change", change);
    return () => query?.removeEventListener?.("change", change);
  }, []);

  useEffect(() => {
    const el = canvas.current;
    if (!el || !window.WebGL2RenderingContext) return;
    let cancelled = false;
    const fallback = () => {
      el.hidden = true;
      engine.current?.dispose();
      engine.current = null;
    };
    el.addEventListener("webglcontextlost", fallback);
    import("./labScene")
      .then(({ createLabScene }) => {
        if (cancelled) return;
        engine.current = createLabScene(el);
        engine.current.move(location.current.station, location.current.step, location.current.motion);
        el.hidden = false;
      })
      .catch(fallback);
    return () => {
      cancelled = true;
      el.removeEventListener("webglcontextlost", fallback);
      fallback();
    };
  }, []);

  useEffect(() => engine.current?.move(station, step, motion), [station, step, motion]);

  return (
    <div className="lab-window">
      <canvas hidden ref={canvas} aria-hidden="true" />
      <div className="lab-window-overlay">
        <div className="lab-window-title-card">
          <div className="lab-window-kicker">
            <Scale size={13} aria-hidden="true" />
            <span>Zero-Stakes Practice Sandbox</span>
          </div>
          <h2>AI Code Eval Lab</h2>
          <p className="lab-window-subtitle">{STATION_SUBTITLES[station]}</p>
        </div>

        <div className="lab-window-right">
          <div className="lab-window-readiness" title="Your Eval Lab readiness progress">
            <div className="lab-window-readiness-top">
              <span>Readiness</span>
              <strong>{readinessPct}%</strong>
            </div>
            <div className="lab-window-readiness-track" aria-hidden="true">
              <div className="lab-window-readiness-fill" style={{ width: `${readinessPct}%` }} />
            </div>
            <small>
              {calibratedCount}/{totalScenarios} practice reviews done
            </small>
          </div>

          <button
            type="button"
            className="lab-motion"
            aria-pressed={!motion}
            disabled={!allowMotion || reduced}
            onClick={() => {
              window.localStorage?.setItem("eval-lab-motion", off ? "on" : "off");
              setOff(!off);
            }}
          >
            {motion ? <Pause size={12} aria-hidden="true" /> : <Play size={12} aria-hidden="true" />}
            <span>Motion {motion ? "on" : "off"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
