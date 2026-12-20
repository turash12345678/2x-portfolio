import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  DiscussionBoxIcon,
  IosStatusBar,
  PaperPlaneIcon,
  QuizTabIcon,
  SeekBackward5Icon,
  SeekForward5Icon,
  SettingsGearIcon,
  TeacherInboxIcon,
  UsersJoinedIcon,
} from "@/components/TenMs/TenMsIcons";

/**
 * /10ms/problems — record-friendly legacy "problem" animations.
 * Query: ?scene=chat-flood|no-photo|blocking-poll|locked-hd&record=1
 * Keys: 1-4 scenes, R replay, Space play/pause.
 * Each scene is a deterministic 6s loop driven by `t` (seconds).
 */

type SceneId = "chat-flood" | "no-photo" | "blocking-poll" | "locked-hd";

const SCENES: { id: SceneId; sheet: string; label: string }[] = [
  { id: "chat-flood", sheet: "SHEET 02 / 19", label: "Chat Flood" },
  { id: "no-photo", sheet: "SHEET 04 / 19", label: "No Photo Input" },
  { id: "blocking-poll", sheet: "SHEET 10 / 19", label: "Blocking Polls" },
  { id: "locked-hd", sheet: "SHEET 16 / 19", label: "Locked HD Stream" },
];

const LOOP = 6;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const easeOut = (v: number) => 1 - Math.pow(1 - v, 3);
const spring = (v: number) => {
  const x = clamp01(v);
  return 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2);
};

function initialScene(): SceneId {
  if (typeof window === "undefined") return "chat-flood";
  const s = new URLSearchParams(window.location.search).get("scene");
  return SCENES.some((x) => x.id === s) ? (s as SceneId) : "chat-flood";
}

export default function TenMsProblems() {
  const [scene, setScene] = useState<SceneId>(initialScene);
  const startT =
    typeof window !== "undefined"
      ? Number(new URLSearchParams(window.location.search).get("t"))
      : NaN;
  const [playing, setPlaying] = useState(!Number.isFinite(startT));
  const [t, setT] = useState(Number.isFinite(startT) ? startT % LOOP : 0);
  const [controlsVisible, setControlsVisible] = useState(true);
  const record =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("record") === "1";
  const rafRef = useRef<number>(0);
  const lastRef = useRef<number>(0);
  const idleRef = useRef<number>(0);

  useEffect(() => {
    if (!playing) return;
    lastRef.current = performance.now();
    const tick = (now: number) => {
      const dt = (now - lastRef.current) / 1000;
      lastRef.current = now;
      setT((prev) => (prev + dt) % LOOP);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [playing, scene]);

  const goScene = useCallback((id: SceneId) => {
    setScene(id);
    setT(0);
    setPlaying(true);
    const url = new URL(window.location.href);
    url.searchParams.set("scene", id);
    window.history.replaceState(null, "", url.toString());
  }, []);

  const replay = useCallback(() => {
    setT(0);
    setPlaying(true);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key >= "1" && e.key <= "4") goScene(SCENES[Number(e.key) - 1].id);
      else if (e.key.toLowerCase() === "r") replay();
      else if (e.key === " ") {
        e.preventDefault();
        setPlaying((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goScene, replay]);

  const pokeControls = useCallback(() => {
    setControlsVisible(true);
    window.clearTimeout(idleRef.current);
    idleRef.current = window.setTimeout(() => setControlsVisible(false), 2600);
  }, []);

  useEffect(() => {
    pokeControls();
    return () => window.clearTimeout(idleRef.current);
  }, [pokeControls]);

  const meta = SCENES.find((s) => s.id === scene)!;
  const landscape = scene === "locked-hd";

  return (
    <div className="tprob-root" onMouseMove={pokeControls} onTouchStart={pokeControls}>
      <style>{CSS}</style>
      <div className="tprob-ocean" aria-hidden />
      <div className="tprob-label" key={scene}>
        {meta.sheet} · {meta.label}
      </div>

      <div
        className="tprob-stage"
        onClick={replay}
        role="button"
        aria-label="Replay scene"
        title="Click to replay"
      >
        <div className={`tprob-phone ${landscape ? "is-landscape" : ""}`}>
          <div className="tprob-screen">
            {scene === "chat-flood" && <ChatFlood t={t} />}
            {scene === "no-photo" && <NoPhoto t={t} />}
            {scene === "blocking-poll" && <BlockingPoll t={t} />}
            {scene === "locked-hd" && <LockedHd t={t} />}
          </div>
        </div>
      </div>

      {!record && (
        <div className={`tprob-controls ${controlsVisible ? "" : "is-hidden"}`}>
          {SCENES.map((s, i) => (
            <button
              key={s.id}
              className={s.id === scene ? "is-active" : ""}
              onClick={() => goScene(s.id)}
            >
              {i + 1} · {s.label}
            </button>
          ))}
          <span className="tprob-sep" />
          <button onClick={() => setPlaying((p) => !p)}>{playing ? "Pause" : "Play"}</button>
          <button onClick={replay}>Replay</button>
        </div>
      )}
    </div>
  );
}

/* ---------------- shared chrome ---------------- */

function ClassHeader({ badge }: { badge?: number }) {
  return (
    <>
      <IosStatusBar />
      <div className="tprob-video-strip">
        <div className="tprob-board-mini">
          <strong>Right Forms of Verb</strong>
          <span>He goes to school every day.</span>
        </div>
        <span className="tprob-live">● LIVE</span>
        <span className="tprob-joined">
          <UsersJoinedIcon /> 211
        </span>
        <div className="tprob-teacher-dot">ND</div>
      </div>
      <div className="tprob-tabs">
        <span>
          <TeacherInboxIcon size={19} /> Teacher Inbox
        </span>
        <span className="is-active">
          <DiscussionBoxIcon size={19} /> Discussion
          {badge !== undefined && badge > 0 && (
            <em className="tprob-badge">{badge > 99 ? "99+" : badge}</em>
          )}
        </span>
        <span>
          <QuizTabIcon size={19} /> Quiz
        </span>
      </div>
    </>
  );
}

function Composer({ children, plusState }: { children: React.ReactNode; plusState?: string }) {
  return (
    <div className="tprob-composer">
      <span className={`tprob-plus ${plusState ?? ""}`}>+</span>
      <div className="tprob-input">{children}</div>
      <span className="tprob-send">
        <PaperPlaneIcon size={15} />
      </span>
    </div>
  );
}

/* ---------------- 1 · Chat Flood ---------------- */

const FLOOD = [
  ["Rafi", "How is the josss!!"],
  ["Nusrat", "Vaiya… ektu side e jan"],
  ["Arif", "answer ta ki B hobe??"],
  ["Mim", "board dekha jay na"],
  ["Tanvir", "sir abar bolen please"],
  ["Sadia", "ami bujhlam na 😭"],
  ["Hasan", "B B B B"],
  ["Priya", "sound ashtese na"],
  ["Rifat", "next slide please"],
  ["Joya", "sir sir sir"],
  ["Nabil", "exam kobe??"],
  ["Faria", "handwriting bujha jay na"],
  ["Shakib", "A hobe mone hoy"],
  ["Tania", "please repeat"],
  ["Imran", "net slow amar"],
  ["Lamia", "sir question chilo"],
  ["Ovi", "🔥🔥🔥"],
  ["Ruma", "abar explain koren"],
];

function ChatFlood({ t }: { t: number }) {
  const doubtIn = spring(seg(t, 0.5, 0.95));
  const floodCount = Math.floor(seg(t, 1.35, 5.1) * FLOOD.length);
  const badge = Math.floor(seg(t, 1.35, 5.4) * 147);
  const scroll = easeOut(seg(t, 1.5, 5.2)) * 430;
  const doubtOpacity = 1 - seg(t, 3.4, 4.6) * 0.75;

  return (
    <div className="tprob-app">
      <ClassHeader badge={badge} />
      <div className="tprob-feed-wrap">
        <div className="tprob-feed" style={{ transform: `translateY(${-scroll}px)` }}>
          <div
            className="tprob-msg is-you"
            style={{
              opacity: doubtIn,
              transform: `translateY(${(1 - doubtIn) * 26}px) scale(${0.92 + doubtIn * 0.08})`,
            }}
          >
            <small>You · doubt</small>
            Sir, “He ___ to school” — ekhane goes hobe keno, bujhlam na?
          </div>
          {FLOOD.slice(0, floodCount).map(([name, text], i) => {
            const local = seg(t, 1.35 + i * 0.2, 1.62 + i * 0.2);
            return (
              <div
                key={i}
                className="tprob-msg"
                style={{
                  opacity: local,
                  transform: `translateY(${(1 - spring(local)) * 34}px)`,
                }}
              >
                <small>{name}</small>
                {text}
              </div>
            );
          })}
        </div>
        <div className="tprob-flood-rate" style={{ opacity: seg(t, 1.6, 2.1) }}>
          {Math.min(15, Math.floor(seg(t, 1.4, 3) * 15))} msg/sec
        </div>
        <div className="tprob-lost" style={{ opacity: seg(t, 4.7, 5.25) }}>
          doubt buried ↑
        </div>
      </div>
      <Composer>
        <span className="tprob-placeholder">Message…</span>
      </Composer>
    </div>
  );
}

/* ---------------- 2 · No Photo Input ---------------- */

function NoPhoto({ t }: { t: number }) {
  const formula = "x² + 5x + 6 = 0, factorise kore den sir";
  const typed = Math.floor(seg(t, 0.7, 2.7) * formula.length);
  const garbled = t > 3.9;
  const shown = garbled ? "x2 + 5x + 6 = 0 factorise kore den sir" : formula.slice(0, typed);
  const shake = (t > 3.0 && t < 3.55) || (t > 4.55 && t < 5.05);
  const sent = seg(t, 4.15, 4.55);

  return (
    <div className="tprob-app">
      <ClassHeader />
      <div className="tprob-feed-wrap">
        <div className="tprob-msg">
          <small>Teacher</small>
          Karo doubt thakle ekhane likho.
        </div>
        <div
          className="tprob-msg is-you"
          style={{
            opacity: sent,
            transform: `translateY(${(1 - spring(sent)) * 30}px)`,
            marginTop: 14,
          }}
        >
          <small>You</small>
          x2 + 5x + 6 = 0 factorise kore den sir
          <span className="tprob-garbled-note">² symbol lost</span>
        </div>
        <div className="tprob-no-attach" style={{ opacity: seg(t, 3.0, 3.4) }}>
          <span className={shake ? "is-shaking" : ""}>＋</span>
          no photo / file option
        </div>
      </div>
      <Composer plusState={`is-disabled ${shake ? "is-shaking" : ""}`}>
        {t < 4.15 ? (
          <span>
            {shown}
            <i className="tprob-caret" />
          </span>
        ) : (
          <span className="tprob-placeholder">Message…</span>
        )}
      </Composer>
    </div>
  );
}

/* ---------------- 3 · Blocking Poll ---------------- */

function BlockingPoll({ t }: { t: number }) {
  const modal = spring(seg(t, 1.45, 2.05));
  const remain = Math.max(0, 30 - Math.floor(seg(t, 2.1, 5.9) * 12));
  const picked = t > 3.6;

  return (
    <div className="tprob-app">
      <IosStatusBar />
      <div className="tprob-full-board">
        <span className="tprob-live">● LIVE · 00:11:23</span>
        <h3>Right Forms of Verb</h3>
        <p>
          He <b>goes</b> to school every day.
        </p>
        <p>
          They <b>were playing</b> football.
        </p>
        <p className="is-dim">Rule 4 · 3rd person singular → verb + s/es</p>
        <div className="tprob-teacher-card">
          <span>ND</span> Nayeem Durjoy
        </div>
      </div>

      <div
        className="tprob-poll-modal"
        style={{
          opacity: clamp01(modal),
          transform: `translateY(${(1 - modal) * 105}%)`,
        }}
      >
        <div className="tprob-poll-head">
          <strong>Live Poll · Quiz 1</strong>
          <em>0:{String(remain).padStart(2, "0")}</em>
        </div>
        <p>Which is correct? “He ___ to school.”</p>
        {["A · go", "B · goes", "C · going", "D · gone"].map((opt, i) => (
          <button key={opt} className={picked && i === 1 ? "is-picked" : ""}>
            {opt}
          </button>
        ))}
        <div className="tprob-poll-bar">
          <i style={{ width: `${100 - seg(t, 2.1, 5.9) * 40}%` }} />
        </div>
        <small>Board hidden behind poll</small>
      </div>
    </div>
  );
}

/* ---------------- 4 · Locked HD ---------------- */

function LockedHd({ t }: { t: number }) {
  const tapShake = (t > 2.1 && t < 2.6) || (t > 4.1 && t < 4.6);
  const stutter = Math.sin(t * 22) > 0.55 && t > 1.2;
  const progress = 34 + seg(t, 0, 1.2) * 4 + seg(t, 5.2, 6) * 1;

  return (
    <div className="tprob-player">
      <div
        className="tprob-player-board"
        style={{
          filter: stutter ? "blur(2.5px) saturate(.65)" : "blur(1.2px) saturate(.8)",
          transform: `scale(${stutter ? 1.012 : 1})`,
        }}
      >
        <h3>Cardiac Circle</h3>
        <p>Right Forms of Verb · Live Class</p>
        <p className="is-dim">He goes to school every day.</p>
      </div>
      <div className="tprob-player-top">
        <span className="tprob-live">● LIVE</span>
        <span className="tprob-joined">
          <UsersJoinedIcon /> 211
        </span>
        <span className="tprob-3g">3G</span>
        <span className={`tprob-hd-lock ${tapShake ? "is-shaking" : ""}`}>🔒 1080p HD</span>
      </div>
      <div className="tprob-spinner" style={{ opacity: seg(t, 1.1, 1.5) }} />
      <div className="tprob-buffering" style={{ opacity: seg(t, 1.5, 1.9) }}>
        Buffering… no 360p option
      </div>
      <div className="tprob-seek-row">
        <SeekBackward5Icon size={30} />
        <SeekForward5Icon size={30} />
      </div>
      <div className="tprob-player-bottom">
        <span>Nayeem Durjoy</span>
        <span className={`tprob-gear ${tapShake ? "is-shaking" : ""}`}>
          <SettingsGearIcon size={20} />
        </span>
      </div>
      <div className="tprob-progress">
        <i style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}

/* ---------------- styles ---------------- */

const CSS = `
.tprob-root{position:fixed;inset:0;overflow:hidden;background:#04121f;color:#fff;
 font-family:Inter,"Noto Sans Bengali",system-ui,sans-serif}
.tprob-ocean{position:absolute;inset:-25%;
 background:
  radial-gradient(55% 45% at 22% 28%,rgba(0,196,87,.34),transparent 65%),
  radial-gradient(60% 50% at 82% 72%,rgba(0,119,255,.42),transparent 65%),
  radial-gradient(45% 40% at 62% 18%,rgba(0,224,196,.26),transparent 60%),
  linear-gradient(135deg,#03101d,#06283d 48%,#031a24);
 animation:tprob-drift 14s ease-in-out infinite alternate}
@keyframes tprob-drift{from{transform:translate(-2.5%,-1.5%) scale(1)}
 to{transform:translate(2.5%,2%) scale(1.07)}}
.tprob-label{position:absolute;top:26px;left:50%;transform:translateX(-50%);z-index:5;
 font-size:12px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;
 color:rgba(255,255,255,.78);white-space:nowrap;animation:tprob-label-in .7s cubic-bezier(.34,1.32,.64,1)}
@keyframes tprob-label-in{from{opacity:0;transform:translate(-50%,-10px)}}
.tprob-stage{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;
 cursor:pointer;padding:64px 20px 84px;box-sizing:border-box}
.tprob-phone{position:relative;width:min(372px,88vw,calc((100dvh - 170px)*.462));
 aspect-ratio:393/852;background:#0b0b0d;border-radius:52px;padding:11px;box-sizing:border-box;
 box-shadow:0 44px 110px rgba(0,0,0,.62),0 0 0 1px rgba(255,255,255,.16),inset 0 0 0 2px #26262b;
 animation:tprob-phone-in .8s cubic-bezier(.34,1.32,.64,1)}
.tprob-phone.is-landscape{width:min(820px,94vw,calc((100dvh - 170px)*2.165));aspect-ratio:852/393;border-radius:44px}
@keyframes tprob-phone-in{from{opacity:0;transform:translateY(44px) scale(.96)}}
.tprob-screen{position:relative;width:100%;height:100%;border-radius:42px;overflow:hidden;background:#f4f6f5;color:#17211b}
.is-landscape .tprob-screen{border-radius:34px}
.tprob-app{position:absolute;inset:0;display:flex;flex-direction:column;background:#eef3f0}
.tprob-video-strip{position:relative;height:27%;flex:none;background:linear-gradient(150deg,#123524,#071a12);color:#fff;padding:14px 16px;box-sizing:border-box}
.tprob-board-mini{max-width:70%}.tprob-board-mini strong{display:block;font-size:min(16px,2.25dvh);letter-spacing:-.02em;white-space:nowrap}
.tprob-board-mini span{font-size:12.5px;color:rgba(255,255,255,.78)}
.tprob-live{position:absolute;top:12px;right:14px;background:#e62117;color:#fff;font-size:10px;
 font-weight:700;padding:4px 8px;border-radius:99px;letter-spacing:.06em}
.tprob-joined{position:absolute;top:40px;right:14px;background:rgba(0,0,0,.42);color:#fff;
 font-size:10.5px;font-weight:600;padding:4px 8px;border-radius:99px;display:inline-flex;gap:4px;align-items:center}
.tprob-teacher-dot{position:absolute;right:16px;bottom:14px;width:42px;height:42px;border-radius:50%;
 background:#00c457;color:#fff;display:grid;place-items:center;font-weight:700;font-size:13px;border:2px solid #fff}
.tprob-tabs{position:relative;flex:none;display:grid;grid-template-columns:1.18fr 1.18fr .64fr;overflow:hidden;background:#fff;border-bottom:1px solid #e2e8e4;
 font-size:min(12.5px,1.75dvh);font-weight:600;color:#677185;white-space:nowrap}
.tprob-tabs>span{flex:1;display:flex;align-items:center;justify-content:center;gap:4px;padding:12px 1px;position:relative;min-width:0}.tprob-tabs svg{width:17px;height:17px;flex:none}
.tprob-tabs>span.is-active{padding-right:30px;color:#00a63d;box-shadow:inset 0 -3px 0 #00c457}
.tprob-badge{position:absolute;top:3px;right:0;font-style:normal;background:#e62117;color:#fff;border-radius:99px;font-size:10px;
 padding:2px 6px;font-weight:700;animation:tprob-pop .35s cubic-bezier(.34,1.32,.64,1)}
@keyframes tprob-pop{from{transform:scale(.4)}}
.tprob-feed-wrap{position:relative;flex:1;overflow:hidden;padding:14px 14px 8px;box-sizing:border-box}
.tprob-feed{display:flex;flex-direction:column;gap:9px;will-change:transform}
.tprob-msg{background:#fff;border-radius:16px 16px 16px 5px;padding:9px 12px;font-size:13.5px;
 line-height:1.42;max-width:82%;box-shadow:0 2px 10px rgba(15,45,30,.07)}
.tprob-msg small{display:block;font-size:10.5px;font-weight:700;color:#00a63d;margin-bottom:2px}
.tprob-msg.is-you{align-self:flex-end;background:#d9f7e5;border-radius:16px 16px 5px 16px}
.tprob-msg.is-you small{color:#007a35}
.tprob-flood-rate{position:absolute;top:10px;right:12px;background:#17211b;color:#fff;font-size:11px;
 font-weight:700;border-radius:99px;padding:5px 9px}
.tprob-lost{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);background:#e62117;
 color:#fff;font-size:11.5px;font-weight:700;border-radius:99px;padding:6px 11px;white-space:nowrap}
.tprob-composer{flex:none;display:flex;align-items:center;gap:9px;padding:10px 12px 20px;background:#fff;border-top:1px solid #e2e8e4}
.tprob-plus{width:34px;height:34px;flex:none;border-radius:50%;background:#eef3f0;display:grid;place-items:center;font-size:21px;color:#405047}
.tprob-plus.is-disabled{opacity:.38;text-decoration:line-through}
.tprob-input{flex:1;min-height:38px;border:1px solid #dbe4de;border-radius:99px;padding:9px 14px;
 box-sizing:border-box;font-size:13.5px;background:#f8faf9;overflow:hidden;white-space:nowrap}
.tprob-placeholder{color:#93a198}
.tprob-send{width:36px;height:36px;flex:none;border-radius:50%;background:#00c457;color:#fff;display:grid;place-items:center}
.tprob-caret{display:inline-block;width:2px;height:15px;background:#00a63d;margin-left:2px;vertical-align:-2px;animation:tprob-blink .8s steps(1) infinite}
@keyframes tprob-blink{50%{opacity:0}}
.is-shaking{animation:tprob-shake .45s ease-in-out}
@keyframes tprob-shake{20%,60%{transform:translateX(-4px)}40%,80%{transform:translateX(4px)}}
.tprob-garbled-note{display:block;margin-top:5px;font-size:10.5px;font-weight:700;color:#c62828}
.tprob-no-attach{margin-top:22px;display:flex;align-items:center;gap:9px;justify-content:center;
 color:#7a2b22;font-size:12.5px;font-weight:700}
.tprob-no-attach span{width:34px;height:34px;border-radius:50%;border:2px dashed #d98a7d;display:grid;place-items:center;font-size:19px}
.tprob-full-board{position:relative;flex:1;background:linear-gradient(155deg,#f8fbf8,#e7f2ea);padding:58px 24px 24px;box-sizing:border-box}
.tprob-full-board .tprob-live{top:48px}
.tprob-full-board h3{font-size:27px;letter-spacing:-.03em;margin:0 0 22px}
.tprob-full-board p{font-size:17px;margin:0 0 15px}
.tprob-full-board b{color:#00a63d}
.tprob-full-board .is-dim{color:#677185;font-size:13.5px}
.tprob-teacher-card{position:absolute;left:24px;bottom:28px;display:flex;align-items:center;gap:9px;font-weight:650;font-size:13.5px}
.tprob-teacher-card span{width:40px;height:40px;border-radius:50%;background:#00c457;color:#fff;display:grid;place-items:center;font-size:12px}
.tprob-poll-modal{position:absolute;inset:0;background:#fff;z-index:4;padding:64px 24px 30px;
 box-sizing:border-box;display:flex;flex-direction:column;gap:12px;will-change:transform}
.tprob-poll-head{display:flex;justify-content:space-between;align-items:center}
.tprob-poll-head strong{font-size:min(19px,3dvh);white-space:nowrap;letter-spacing:-.02em}
.tprob-poll-head em{font-style:normal;background:#fff1f0;color:#c62828;font-weight:700;border-radius:99px;padding:5px 10px;font-size:13px}
.tprob-poll-modal>p{font-size:16px;margin:8px 0 6px}
.tprob-poll-modal button{text-align:left;font:inherit;font-size:15px;font-weight:600;background:#f4f7f5;
 border:1.5px solid #dfe7e1;border-radius:15px;padding:15px 16px;color:#17211b;transition:all .25s}
.tprob-poll-modal button.is-picked{background:#d9f7e5;border-color:#00c457;color:#007a35;transform:scale(1.02)}
.tprob-poll-bar{height:6px;border-radius:99px;background:#e6ece8;overflow:hidden;margin-top:8px}
.tprob-poll-bar i{display:block;height:100%;background:#e62117;border-radius:99px}
.tprob-poll-modal small{text-align:center;color:#93a198;font-weight:600;margin-top:auto}
.tprob-player{position:absolute;inset:0;background:#071a12;color:#fff;overflow:hidden}
.tprob-player-board{position:absolute;inset:0;padding:64px 58px;background:linear-gradient(140deg,#1d5c3d,#0a2a1b 70%);transition:filter .12s}
.tprob-player-board h3{font-size:38px;letter-spacing:-.035em;margin:0 0 12px}
.tprob-player-board p{font-size:17px;color:rgba(255,255,255,.85);margin:0 0 9px}
.tprob-player-board .is-dim{color:rgba(255,255,255,.55)}
.tprob-player-top{position:absolute;top:18px;left:22px;right:22px;display:flex;gap:8px;align-items:center}
.tprob-player-top .tprob-live,.tprob-player-top .tprob-joined{position:static}
.tprob-3g{background:#fff;color:#17211b;font-size:11px;font-weight:800;border-radius:7px;padding:4px 7px}
.tprob-hd-lock{margin-left:auto;background:rgba(0,0,0,.55);border:1px solid rgba(255,255,255,.35);
 font-size:12px;font-weight:700;border-radius:99px;padding:6px 11px}
.tprob-spinner{position:absolute;left:50%;top:46%;width:58px;height:58px;margin:-29px;border-radius:50%;
 border:5px solid rgba(255,255,255,.22);border-top-color:#fff;animation:tprob-spin .85s linear infinite}
@keyframes tprob-spin{to{transform:rotate(360deg)}}
.tprob-buffering{position:absolute;left:0;right:0;top:calc(46% + 46px);text-align:center;font-size:13.5px;font-weight:650;color:rgba(255,255,255,.9)}
.tprob-seek-row{position:absolute;left:50%;top:46%;transform:translate(-50%,-50%);display:flex;gap:230px;opacity:.55}
.tprob-player-bottom{position:absolute;left:22px;right:22px;bottom:24px;display:flex;justify-content:space-between;align-items:center;font-size:13.5px;font-weight:650}
.tprob-gear{width:38px;height:38px;border-radius:50%;background:rgba(0,0,0,.45);display:grid;place-items:center}
.tprob-progress{position:absolute;left:0;right:0;bottom:0;height:5px;background:rgba(255,255,255,.25)}
.tprob-progress i{display:block;height:100%;background:#e62117}
.tprob-controls{position:absolute;left:50%;bottom:22px;transform:translateX(-50%);z-index:6;
 display:flex;gap:7px;align-items:center;background:rgba(4,18,28,.72);backdrop-filter:blur(14px);
 border:1px solid rgba(255,255,255,.16);border-radius:99px;padding:7px;transition:opacity .45s,transform .45s;max-width:96vw;overflow-x:auto}
.tprob-controls.is-hidden{opacity:0;pointer-events:none;transform:translate(-50%,10px)}
.tprob-controls button{font:inherit;font-size:12px;font-weight:650;color:rgba(255,255,255,.82);
 background:transparent;border:0;border-radius:99px;padding:8px 12px;cursor:pointer;white-space:nowrap}
.tprob-controls button:hover{background:rgba(255,255,255,.12);color:#fff}
.tprob-controls button.is-active{background:#00c457;color:#fff}
.tprob-sep{width:1px;height:20px;background:rgba(255,255,255,.2);flex:none}
@media (max-width:640px){.tprob-player-board{padding:44px 26px}.tprob-player-board h3{font-size:24px}.tprob-player-board p{font-size:12px}.tprob-seek-row{gap:44vw}.tprob-buffering{font-size:11.5px;top:calc(46% + 38px)}.tprob-spinner{width:42px;height:42px;margin:-21px}.tprob-player-bottom{bottom:14px;font-size:11.5px}.tprob-player-top{top:12px;left:14px;right:14px}}
@media (max-height:820px){.tprob-tabs svg{display:none}.tprob-tabs{font-size:11px}}
@media (max-width:640px){.tprob-player-board p{display:none}.tprob-player-bottom span:first-child{display:none}.tprob-spinner{top:42%}.tprob-buffering{top:64%}.tprob-seek-row{top:42%}}
@media (prefers-reduced-motion:reduce){.tprob-ocean,.tprob-phone,.tprob-label{animation:none}}
`;
