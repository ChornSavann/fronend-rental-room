import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import {
  Building2,
  User,
  Lock,
  Eye,
  EyeOff,
  Check,
  Sparkles,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Footprints,
  DoorOpen,
  Receipt,
  X,
  AlertCircle,
  Clock,
  HelpCircle,
  CornerDownLeft,
  Mail,
  CheckCircle2,
  RotateCcw,
} from "lucide-react";
import { loginUser } from "../services/userService";
import {
  forgotPassword,
  verifyOtp,
  resetPassword,
} from "../services/authService";
import { useTranslate } from "../utils/translate";
import RentScene from "../components/RentScene";
const REMEMBER_KEY = "remember_username";

const LIVE_HIGHLIGHTS = [
  {
    km: {
      label: "ស្ថានភាពបន្ទប់ជួល",
      sub: "២៤ / ២៨ បន្ទប់កំពុងជួល · ទំនេរ ៤ បន្ទប់",
    },
    en: {
      label: "Room Occupancy",
      sub: "24 / 28 rooms occupied · 4 available",
    },
    pct: 86,
  },
  {
    km: {
      label: "ការប្រមូលវិក្កយបត្រ",
      sub: "គិតទឹក-ភ្លើងស្វ័យប្រវត្តិ & កត់បង់ប្រាក់រហ័ស",
    },
    en: {
      label: "Invoice Collection",
      sub: "Auto utility meter & fast payment tracking",
    },
    pct: 92,
  },
  {
    km: {
      label: "សុវត្ថិភាពប្រព័ន្ធ",
      sub: "ការពារដោយ Token & កំណត់សិទ្ធិតាម Role",
    },
    en: {
      label: "System Security",
      sub: "Token protected & role-based access",
    },
    pct: 100,
  },
];

function RoomAndWalkerScene({ isEn, activeRoomGlow, onToggleGlow }) {
  return (
    <div
      className={`lp-scene ${activeRoomGlow ? "lit" : "dim"}`}
      onClick={onToggleGlow}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onToggleGlow()}
      title={
        isEn ? "Click to toggle room light" : "ចុចដើម្បីបើក/បិទភ្លើងបន្ទប់"
      }
    >
      <svg className="lp-scene-svg" viewBox="0 0 390 142" aria-hidden="true">
        <defs>
          <linearGradient id="roomBeamGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5eead4" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#5eead4" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="roomInteriorGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#163b36" />
            <stop offset="100%" stopColor="#0f2926" />
          </linearGradient>
          <linearGradient id="walkerJacket" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#5eead4" />
            <stop offset="100%" stopColor="#0d9488" />
          </linearGradient>
        </defs>

        <circle
          cx="236"
          cy="22"
          r="2.2"
          fill="#5eead4"
          className="lp-twinkle-1"
        />
        <circle
          cx="310"
          cy="16"
          r="1.7"
          fill="#99f6e4"
          className="lp-twinkle-2"
        />
        <circle
          cx="362"
          cy="30"
          r="2.3"
          fill="#5eead4"
          className="lp-twinkle-1"
        />

        <line
          x1="14"
          y1="118"
          x2="376"
          y2="118"
          stroke="rgba(94, 234, 212, 0.3)"
          strokeWidth="1.6"
        />
        <line
          x1="216"
          y1="118"
          x2="364"
          y2="118"
          stroke="#5eead4"
          strokeWidth="1.5"
          strokeDasharray="7 6"
          opacity="0.6"
        />

        <g transform="translate(24, 14)">
          <ellipse cx="88" cy="105" rx="78" ry="5" fill="rgba(0, 0, 0, 0.38)" />
          <rect
            x="0"
            y="4"
            width="176"
            height="98"
            rx="14"
            fill="url(#roomInteriorGrad)"
            stroke={activeRoomGlow ? "#5eead4" : "rgba(94, 234, 212, 0.35)"}
            strokeWidth="1.8"
          />
          <path
            d="M0 18 C0 10, 6 4, 14 4 L162 4 C170 4, 176 10, 176 18 L176 24 L0 24 Z"
            fill="rgba(94, 234, 212, 0.16)"
          />
          <circle cx="14" cy="14" r="3" fill="#5eead4" />
          <circle cx="24" cy="14" r="3" fill="#99f6e4" opacity="0.65" />
          <rect
            x="36"
            y="10.5"
            width="44"
            height="7"
            rx="3.5"
            fill="#5eead4"
            opacity="0.75"
          />
          <rect
            x="114"
            y="9.5"
            width="48"
            height="9"
            rx="4.5"
            fill={
              activeRoomGlow
                ? "rgba(94, 234, 212, 0.25)"
                : "rgba(255, 255, 255, 0.08)"
            }
          />
          <rect
            x="16"
            y="34"
            width="64"
            height="44"
            rx="8"
            fill={activeRoomGlow ? "rgba(94, 234, 212, 0.24)" : "#0c201e"}
            stroke="#5eead4"
            strokeWidth="1.4"
            className="lp-win-glow"
          />
          <line
            x1="48"
            y1="34"
            x2="48"
            y2="78"
            stroke="rgba(94, 234, 212, 0.45)"
            strokeWidth="1.2"
          />
          <line
            x1="16"
            y1="56"
            x2="80"
            y2="56"
            stroke="rgba(94, 234, 212, 0.45)"
            strokeWidth="1.2"
          />
          <polygon
            points="16,78 80,78 96,101 0,101"
            fill="url(#roomBeamGrad)"
            opacity={activeRoomGlow ? 1 : 0.22}
          />
          <rect
            x="108"
            y="34"
            width="46"
            height="68"
            rx="7"
            fill="#163a36"
            stroke="rgba(94, 234, 212, 0.55)"
            strokeWidth="1.4"
          />
          <rect
            x="115"
            y="42"
            width="32"
            height="24"
            rx="4"
            fill="none"
            stroke="rgba(94, 234, 212, 0.28)"
            strokeWidth="1.1"
          />
          <circle cx="146" cy="69" r="2.7" fill="#5eead4" />
        </g>

        <g className="lp-walker-path">
          <g className="lp-walker-bob">
            <ellipse
              cx="0"
              cy="43"
              rx="14"
              ry="3.5"
              fill="rgba(0, 0, 0, 0.38)"
            />
            <g className="lp-arm-back">
              <line
                x1="0"
                y1="2"
                x2="6"
                y2="16"
                stroke="#2dd4bf"
                strokeWidth="3.6"
                strokeLinecap="round"
              />
              <circle cx="6" cy="17" r="2.2" fill="#fde68a" />
            </g>
            <g className="lp-leg-back">
              <line
                x1="0"
                y1="18"
                x2="-4"
                y2="39"
                stroke="#64748b"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <path
                d="M-7 39 L2 39 C4 39, 5 41, 5 42.5 L-7 42.5 Z"
                fill="#5eead4"
              />
            </g>
            <rect
              x="-7.5"
              y="-1"
              width="15"
              height="21"
              rx="6"
              fill="url(#walkerJacket)"
              stroke="#99f6e4"
              strokeWidth="1.1"
            />
            <line
              x1="-2"
              y1="5"
              x2="4"
              y2="5"
              stroke="#0f2926"
              strokeWidth="1.5"
              strokeLinecap="round"
              opacity="0.65"
            />
            <g className="lp-leg-front">
              <line
                x1="0"
                y1="18"
                x2="4"
                y2="39"
                stroke="#e2e8f0"
                strokeWidth="4.2"
                strokeLinecap="round"
              />
              <path
                d="M1 39 L10 39 C12 39, 13 41, 13 42.5 L1 42.5 Z"
                fill="#f8fafc"
              />
            </g>
            <g className="lp-arm-front">
              <line
                x1="0"
                y1="2"
                x2="-6"
                y2="16"
                stroke="#99f6e4"
                strokeWidth="3.8"
                strokeLinecap="round"
              />
              <circle cx="-6" cy="17" r="2.3" fill="#fde68a" />
            </g>
            <circle cx="0" cy="-11" r="7.2" fill="#fde68a" />
            <path
              d="M-7.4 -12 C-7.5 -18, -1 -19.5, 4.5 -18 C7 -17.3, 7.6 -14.5, 7.2 -12 C4.5 -14, -2.5 -14, -7.4 -12 Z"
              fill="#0f2926"
              stroke="#5eead4"
              strokeWidth="1"
            />
            <circle cx="3.2" cy="-10.7" r="1.2" fill="#0f2926" />
          </g>
        </g>
      </svg>

      <div className="lp-scene-caption">
        <span>
          <Footprints size={13} color="#5eead4" />
          {isEn ? "Room & Resident Activity" : "ចលនាបន្ទប់ជួល និងអ្នកដើរ"}
        </span>
        <small>
          {activeRoomGlow
            ? isEn
              ? "Light On · Click to toggle"
              : "ភ្លើងបើក · ចុចបិទ/បើក"
            : isEn
              ? "Light Off · Click to toggle"
              : "ភ្លើងបិទ · ចុចបិទ/បើក"}
        </small>
      </div>
    </div>
  );
}

function MiniDial({ pct }) {
  const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
  const r = 18;
  const c = 2 * Math.PI * r;
  const arc = c * 0.75;
  const angle = -135 + 270 * (clamped / 100);

  return (
    <svg
      width="48"
      height="48"
      viewBox="0 0 52 52"
      aria-hidden="true"
      style={{ flex: "none" }}
    >
      <circle
        cx="26"
        cy="26"
        r="23.5"
        fill="rgba(16, 40, 36, 0.75)"
        stroke="rgba(94, 234, 212, 0.22)"
        strokeWidth="1"
      />
      <circle
        cx="26"
        cy="26"
        r={r}
        fill="none"
        stroke="rgba(94, 234, 212, 0.16)"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeDasharray={`${arc} ${c}`}
        transform="rotate(135 26 26)"
      />
      <circle
        cx="26"
        cy="26"
        r={r}
        fill="none"
        stroke="#5eead4"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeDasharray={`${arc * (clamped / 100)} ${c}`}
        transform="rotate(135 26 26)"
        style={{ transition: "stroke-dasharray .8s cubic-bezier(.2,.8,.2,1)" }}
      />
      <g
        style={{
          transform: `rotate(${angle}deg)`,
          transformOrigin: "26px 26px",
          transition: "transform .8s cubic-bezier(.2,.8,.2,1)",
        }}
      >
        <line
          x1="26"
          y1="26"
          x2="26"
          y2="13"
          stroke="#99f6e4"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </g>
      <circle
        cx="26"
        cy="26"
        r="2.4"
        fill="#0f2926"
        stroke="#5eead4"
        strokeWidth="1.5"
      />
      <text
        x="26"
        y="46"
        textAnchor="middle"
        fill="#e3f3ef"
        fontSize="7.5"
        fontWeight="700"
        style={{ fontFamily: "'Kantumruy Pro', system-ui, sans-serif" }}
      >
        {Math.round(clamped)}%
      </text>
    </svg>
  );
}

const css = `
@import url('https://fonts.googleapis.com/css2?family=Kantumruy+Pro:wght@400;500;600;700&display=swap');

.lp {
  --bg: #eef7f4;
  --card: #ffffff;
  --fill: #f4faf8;
  --line: #d4e6e1;
  --ink: #12413c;
  --muted: #64847f;
  --teal: #0f766e;
  --teal-2: #14b8a6;
  --teal-hover: #0b5f58;
  --teal-soft: #cdebe4;
  --mint: #5eead4;
  --panel: #0b211f;
  --danger: #c8483a;
  --danger-bg: #fdeceb;
  --warn: #b7791f;
  --warn-bg: #fef7e6;
  --ease: cubic-bezier(.22, 1, .36, 1);
  --mx: 0; --my: 0;
  width: 100%;
  min-height: 100vh;
  display: grid;
  grid-template-columns: 1.08fr 1fr;
  font-family: 'Kantumruy Pro', system-ui, sans-serif;
  color: var(--ink);
  background: var(--bg);
  text-align: left;
  overflow: hidden;
}
.lp *, .lp *::before, .lp *::after { box-sizing: border-box; }
.lp h1, .lp h2, .lp p, .lp label { text-align: left; letter-spacing: normal; margin: 0; }

.lp-rise { opacity: 0; animation: lp-rise .7s var(--ease) forwards; animation-delay: var(--d, 0s); }
@keyframes lp-rise { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }

/* Left Brand Side */
.lp-brand {
  position: relative; overflow: hidden; isolation: isolate;
  background: linear-gradient(160deg, #081a18 0%, var(--panel) 50%, #11332f 100%);
  color: #e3f3ef;
  padding: 36px 48px;
  display: flex; flex-direction: column; justify-content: space-between; gap: 18px;
}
.lp-aurora { position: absolute; inset: 0; z-index: -1; pointer-events: none; }
.lp-blob {
  position: absolute; border-radius: 50%; filter: blur(52px); opacity: .55;
  transition: transform .6s var(--ease); will-change: transform;
}
.lp-blob.b1 {
  width: 380px; height: 380px; left: -90px; top: -80px;
  background: radial-gradient(circle, #14b8a6, transparent 68%);
  transform: translate(calc(var(--mx) * 26px), calc(var(--my) * 20px));
  animation: lp-drift-a 16s ease-in-out infinite alternate;
}
.lp-blob.b2 {
  width: 340px; height: 340px; right: -110px; top: 32%;
  background: radial-gradient(circle, #0ea5e9, transparent 68%); opacity: .32;
  transform: translate(calc(var(--mx) * -30px), calc(var(--my) * -18px));
  animation: lp-drift-b 19s ease-in-out infinite alternate;
}
.lp-blob.b3 {
  width: 300px; height: 300px; left: 18%; bottom: -120px;
  background: radial-gradient(circle, #5eead4, transparent 68%); opacity: .38;
  transform: translate(calc(var(--mx) * 20px), calc(var(--my) * -24px));
  animation: lp-drift-a 22s ease-in-out infinite alternate-reverse;
}
@keyframes lp-drift-a { to { margin: 40px 0 0 50px; } }
@keyframes lp-drift-b { to { margin: -50px 30px 0 0; } }
.lp-grid {
  position: absolute; inset: 0; z-index: -1; pointer-events: none;
  background-image:
    linear-gradient(rgba(94,234,212,.07) 1px, transparent 1px),
    linear-gradient(90deg, rgba(94,234,212,.07) 1px, transparent 1px);
  background-size: 38px 38px;
  -webkit-mask-image: radial-gradient(ellipse at 30% 20%, #000 10%, transparent 72%);
  mask-image: radial-gradient(ellipse at 30% 20%, #000 10%, transparent 72%);
}
.lp-orbit {
  position: absolute; right: -140px; bottom: -150px; width: 420px; height: 420px;
  border-radius: 50%; border: 1px dashed rgba(94,234,212,.22); pointer-events: none;
  animation: lp-orbit-rot 40s linear infinite;
}
.lp-orbit-dot {
  position: absolute; top: 20px; left: 50%; width: 8px; height: 8px; margin-left: -4px;
  border-radius: 50%; background: var(--mint); box-shadow: 0 0 14px var(--mint);
}
@keyframes lp-orbit-rot { to { transform: rotate(360deg); } }

.lp-logo { display: flex; align-items: center; gap: 12px; font-weight: 700; font-size: 16px; color: #fff; }
.lp-logo-badge {
  width: 40px; height: 40px; border-radius: 12px; display: grid; place-items: center;
  background: linear-gradient(135deg, rgba(94,234,212,.28), rgba(94,234,212,.08));
  border: 1px solid rgba(94,234,212,.4); color: var(--mint);
  box-shadow: 0 6px 18px -6px rgba(94,234,212,.5);
}

.lp-hero h1 {
  font-weight: 700; font-size: clamp(24px, 2.6vw, 35px); line-height: 1.36;
  color: #fff; max-width: 18em; margin-bottom: 12px;
}
.lp-hero h1 em {
  font-style: normal;
  background: linear-gradient(90deg, #5eead4, #99f6e4 60%, #7dd3fc);
  -webkit-background-clip: text; background-clip: text; color: transparent;
}
.lp-hero p { color: #9ec0b9; line-height: 1.75; max-width: 35em; font-size: 14px; }
.lp-chips { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 16px; }
.lp-chip {
  display: inline-flex; align-items: center; gap: 7px; padding: 6px 12px 6px 9px;
  border-radius: 999px; font-size: 12.5px; font-weight: 600; color: #d6efe9;
  background: rgba(255,255,255,.06); border: 1px solid rgba(94,234,212,.2);
  backdrop-filter: blur(6px); transition: background .2s, transform .2s var(--ease);
}
.lp-chip:hover { background: rgba(94,234,212,.14); transform: translateY(-2px); }
.lp-chip svg { color: var(--mint); }

.lp-scene {
  position: relative; border-radius: 18px; padding: 10px 14px 12px; cursor: pointer;
  background: linear-gradient(180deg, rgba(20,49,44,.78), rgba(14,36,33,.78));
  border: 1px solid rgba(94,234,212,.24);
  backdrop-filter: blur(8px);
  transition: border-color .25s, box-shadow .35s var(--ease), transform .35s var(--ease);
}
.lp-scene.lit { box-shadow: 0 18px 40px -18px rgba(94,234,212,.35); }
.lp-scene:hover { border-color: rgba(94,234,212,.55); transform: translateY(-2px); }
.lp-scene:focus-visible { outline: 2px solid var(--mint); outline-offset: 2px; }
.lp-scene-svg { width: 100%; height: 124px; display: block; }
.lp-win-glow { animation: lp-win-pulse 3.2s ease-in-out infinite; }
@keyframes lp-win-pulse { 0%, 100% { opacity: .84; } 50% { opacity: 1; } }
.lp-twinkle-1 { animation: lp-twinkle 2.4s ease-in-out infinite; }
.lp-twinkle-2 { animation: lp-twinkle 3.1s ease-in-out .9s infinite; }
@keyframes lp-twinkle { 0%, 100% { opacity: .25; } 50% { opacity: 1; } }

.lp-walker-path { animation: lp-walk-across 10s linear infinite; }
@keyframes lp-walk-across {
  0%   { transform: translate(224px, 75px) scaleX(1); }
  47%  { transform: translate(356px, 75px) scaleX(1); }
  50%  { transform: translate(356px, 75px) scaleX(-1); }
  97%  { transform: translate(224px, 75px) scaleX(-1); }
  100% { transform: translate(224px, 75px) scaleX(1); }
}
.lp-walker-bob { animation: lp-bob .48s ease-in-out infinite; }
@keyframes lp-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-2.4px); } }
.lp-leg-front { transform-origin: 0 18px; animation: lp-swing-a .48s ease-in-out infinite; }
.lp-leg-back { transform-origin: 0 18px; animation: lp-swing-b .48s ease-in-out infinite; }
.lp-arm-front { transform-origin: 0 2px; animation: lp-swing-b .48s ease-in-out infinite; }
.lp-arm-back { transform-origin: 0 2px; animation: lp-swing-a .48s ease-in-out infinite; }
@keyframes lp-swing-a { 0%, 100% { transform: rotate(-22deg); } 50% { transform: rotate(22deg); } }
@keyframes lp-swing-b { 0%, 100% { transform: rotate(22deg); } 50% { transform: rotate(-22deg); } }

.lp-scene-caption {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  font-size: 12px; color: #9ec0b9; margin-top: 2px; padding: 0 2px;
}
.lp-scene-caption span { display: inline-flex; align-items: center; gap: 5px; font-weight: 600; color: #e3f3ef; }
.lp-scene-caption small { color: var(--mint); font-size: 11px; }

.lp-live-box {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 12px 14px; border-radius: 16px;
  background: rgba(23,58,54,.66); backdrop-filter: blur(10px);
  border: 1px solid rgba(94,234,212,.22);
}
.lp-live-left { display: flex; align-items: center; gap: 12px; min-width: 0; }
.lp-live-text b { display: flex; align-items: center; gap: 6px; font-size: 13.5px; font-weight: 700; color: #fff; }
.lp-live-text span { display: block; font-size: 12px; color: #9ec0b9; margin-top: 2px; }
.lp-live-text { animation: lp-fade .5s var(--ease); }
@keyframes lp-fade { from { opacity: 0; transform: translateX(8px); } to { opacity: 1; transform: none; } }
.lp-dots { display: flex; align-items: center; gap: 6px; flex: none; }
.lp-dot-btn {
  width: 8px; height: 8px; padding: 0; border: 0; border-radius: 999px; cursor: pointer;
  background: rgba(158,192,185,.35); transition: width .3s var(--ease), background .3s;
}
.lp-dot-btn.on { width: 22px; background: var(--mint); }

/* Right Form Side */
.lp-form-wrap {
  position: relative; display: grid; place-items: center; padding: 28px 24px; isolation: isolate;
  background:
    radial-gradient(circle at 85% 10%, rgba(20,184,166,.18), transparent 44%),
    radial-gradient(circle at 10% 90%, rgba(14,165,233,.12), transparent 42%),
    var(--bg);
}
.lp-card {
  position: relative; width: 100%; max-width: 452px; padding: 28px 30px 24px; border-radius: 26px;
  background: rgba(255,255,255,.88); backdrop-filter: blur(18px);
  border: 1px solid rgba(255,255,255,.95);
  box-shadow:
    0 1px 0 rgba(255,255,255,.95) inset,
    0 32px 64px -26px rgba(15,118,110,.30),
    0 10px 24px -14px rgba(18,65,60,.12);
  animation: lp-card-in .8s var(--ease) both;
}
.lp-card::before {
  content: ''; position: absolute; inset: -1px; border-radius: inherit; padding: 1px; pointer-events: none;
  background: linear-gradient(145deg, rgba(94,234,212,.85), rgba(15,118,110,.1) 45%, rgba(94,234,212,.4));
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor; mask-composite: exclude;
}
@keyframes lp-card-in { from { opacity: 0; transform: translateY(24px) scale(.98); } to { opacity: 1; transform: none; } }

.lp-card-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 18px; }
.lp-brand-mini { display: flex; align-items: center; gap: 10px; }
.lp-mark {
  width: 42px; height: 42px; border-radius: 13px; display: grid; place-items: center; color: #fff;
  background: linear-gradient(135deg, var(--teal), var(--teal-2));
  box-shadow: 0 10px 22px -8px rgba(15,118,110,.6);
}
.lp-status {
  display: inline-flex; align-items: center; gap: 5px;
  padding: 3px 9px; border-radius: 999px; font-size: 11px; font-weight: 600;
  color: var(--teal); background: #e6f7f3; border: 1px solid #bde6dc;
}
.lp-status-dot {
  width: 6px; height: 6px; border-radius: 50%; background: #10b981;
  box-shadow: 0 0 0 0 rgba(16,185,129,.6);
  animation: lp-ping 2s infinite;
}
@keyframes lp-ping {
  0% { box-shadow: 0 0 0 0 rgba(16,185,129,.55); }
  70% { box-shadow: 0 0 0 6px rgba(16,185,129,0); }
  100% { box-shadow: 0 0 0 0 rgba(16,185,129,0); }
}

.lp-seg {
  position: relative; display: inline-grid; grid-template-columns: 1fr 1fr; padding: 3px;
  border-radius: 11px; background: var(--fill); border: 1px solid var(--line);
}
.lp-seg::before {
  content: ''; position: absolute; top: 3px; bottom: 3px; left: 3px; width: calc(50% - 3px);
  border-radius: 8px; background: var(--card); box-shadow: 0 2px 6px rgba(18,65,60,.14);
  transition: transform .35s var(--ease);
}
.lp-seg[data-lang="en"]::before { transform: translateX(100%); }
.lp-seg button {
  position: relative; z-index: 1; min-width: 50px; height: 28px; padding: 0 10px; border: 0; border-radius: 8px;
  background: transparent; color: var(--muted); font: inherit; font-size: 12px; font-weight: 700; cursor: pointer;
  transition: color .25s;
}
.lp-seg button.on { color: var(--teal); }
.lp-seg button:focus-visible { outline: 2px solid var(--teal); outline-offset: 1px; }

.lp-heading-row {
  display: flex; align-items: flex-end; justify-content: space-between; gap: 10px; margin-bottom: 6px;
}
.lp-card h2 { font-size: 26px; font-weight: 700; line-height: 1.25; color: var(--ink); }
.lp-clock {
  display: inline-flex; align-items: center; gap: 5px; font-size: 11.5px; font-weight: 600;
  color: var(--muted); background: var(--fill); padding: 4px 9px; border-radius: 8px; border: 1px solid var(--line);
}
.lp-sub { margin-top: 2px !important; margin-bottom: 20px !important; color: var(--muted); font-size: 13.5px; line-height: 1.6; }

/* Inline Error / Info Banner */
.lp-alert {
  display: flex; align-items: flex-start; gap: 9px;
  padding: 10px 12px; border-radius: 12px; margin-bottom: 16px;
  background: var(--danger-bg); border: 1px solid rgba(200,72,58,.25);
  color: var(--danger); font-size: 12.5px; font-weight: 600; line-height: 1.45;
  animation: lp-fade .3s var(--ease);
}
.lp-alert svg { flex: none; margin-top: 1px; }
.lp-alert.ok {
  background: #e6f7f3; border-color: #99f6e4; color: var(--teal);
}

/* Inputs */
.lp-field { margin-bottom: 15px; }
.lp-input {
  position: relative; display: flex; align-items: center; height: 58px; border-radius: 15px;
  background: var(--fill); border: 1.5px solid var(--line);
  transition: background .2s, border-color .2s, box-shadow .25s var(--ease);
}
.lp-input:hover { background: #edf7f4; border-color: #bcd9d1; }
.lp-input:focus-within {
  background: var(--card); border-color: var(--teal);
  box-shadow: 0 0 0 4px rgba(15,118,110,.12), 0 10px 22px -16px rgba(15,118,110,.45);
}
.lp-input.err { background: var(--danger-bg); border-color: var(--danger); animation: lp-shake .35s ease; }
.lp-input.err:focus-within { box-shadow: 0 0 0 4px rgba(200,72,58,.14); }
@keyframes lp-shake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-5px); } 75% { transform: translateX(5px); } }

.lp-lead { width: 46px; display: grid; place-items: center; color: var(--muted); flex: none; transition: color .2s, transform .25s var(--ease); }
.lp-input:focus-within .lp-lead { color: var(--teal); transform: scale(1.06); }
.lp-input input {
  flex: 1; min-width: 0; height: 100%; border: 0; outline: 0; background: transparent; box-shadow: none;
  padding: 20px 4px 2px 0; font: inherit; font-size: 14.5px; font-weight: 500; color: var(--ink);
}
.lp-input input::placeholder { color: transparent; transition: color .2s; }
.lp-input input:focus::placeholder { color: #94afa9; }
.lp-input label {
  position: absolute; left: 46px; top: 50%; transform: translateY(-50%); pointer-events: none;
  font-size: 14px; font-weight: 500; color: var(--muted);
  transition: top .2s var(--ease), transform .2s var(--ease), font-size .2s var(--ease), color .2s;
}
.lp-input input:focus ~ label,
.lp-input input:not(:placeholder-shown) ~ label {
  top: 9px; transform: none; font-size: 11px; font-weight: 700; color: var(--teal);
}
.lp-input.err input ~ label { color: var(--danger) !important; }

.lp-icon-btn {
  border: 0; background: transparent; cursor: pointer; flex: none; width: 42px; height: 100%;
  display: grid; place-items: center; color: var(--muted); border-radius: 0 13px 13px 0; padding: 0;
  transition: color .2s;
}
.lp-icon-btn:hover { color: var(--teal); }
.lp-icon-btn:focus-visible { outline: 2px solid var(--teal); outline-offset: -3px; }

.lp-meta-row {
  display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 6px;
}
.lp-msg, .lp-warn, .lp-hint {
  margin: 0 !important; font-size: 11.5px; font-weight: 500;
  display: inline-flex; align-items: center; gap: 4px; animation: lp-fade .25s var(--ease);
}
.lp-msg { color: var(--danger); }
.lp-warn { color: var(--warn); background: var(--warn-bg); padding: 2px 7px; border-radius: 6px; }
.lp-hint { color: var(--muted); margin-left: auto !important; }
.lp-hint.ok { color: var(--teal); font-weight: 600; }

.lp-row { display: flex; justify-content: space-between; align-items: center; margin: 6px 0 20px; font-size: 13px; }
.lp-check { display: flex; align-items: center; gap: 9px; cursor: pointer; color: var(--ink); user-select: none; font-weight: 500; }
.lp-check input { position: absolute; opacity: 0; width: 0; height: 0; }
.lp-box {
  width: 19px; height: 19px; border-radius: 6px; flex: none; display: grid; place-items: center;
  border: 1.5px solid #9ab5b0; background: var(--card);
  transition: background .2s, border-color .2s, transform .25s var(--ease);
}
.lp-box svg { opacity: 0; transform: scale(.4) rotate(-20deg); transition: all .28s var(--ease); }
.lp-check:hover .lp-box { border-color: var(--teal); }
.lp-check input:checked + .lp-box { background: var(--teal); border-color: var(--teal); transform: scale(1.06); }
.lp-check input:checked + .lp-box svg { opacity: 1; transform: none; }
.lp-check input:focus-visible + .lp-box { outline: 2px solid var(--teal); outline-offset: 2px; }
.lp-link {
  background: none; border: 0; padding: 0; font: inherit; font-weight: 600; color: var(--teal); cursor: pointer;
  background-image: linear-gradient(currentColor, currentColor); background-repeat: no-repeat;
  background-size: 0 1.5px; background-position: 0 100%; transition: background-size .3s var(--ease), color .2s;
}
.lp-link:hover { color: var(--teal-hover); background-size: 100% 1.5px; }

.lp-submit {
  position: relative; overflow: hidden; width: 100%; height: 52px; border: 0; border-radius: 14px;
  background: linear-gradient(135deg, var(--teal), var(--teal-2)); background-size: 140% 100%; background-position: 0 0;
  color: #fff; font: inherit; font-weight: 700; font-size: 15.5px; cursor: pointer;
  display: flex; align-items: center; justify-content: center; gap: 9px;
  box-shadow: 0 14px 28px -12px rgba(15,118,110,.65);
  transition: transform .2s var(--ease), box-shadow .25s var(--ease), background-position .4s var(--ease);
}
.lp-submit::after {
  content: ''; position: absolute; top: 0; left: -120%; width: 55%; height: 100%; pointer-events: none;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,.28), transparent);
  animation: lp-shine 4.5s ease-in-out infinite;
}
@keyframes lp-shine { 0%, 62% { left: -120%; } 100% { left: 150%; } }
.lp-submit:hover:not(:disabled) {
  transform: translateY(-2px); background-position: 100% 0;
  box-shadow: 0 18px 34px -12px rgba(15,118,110,.7);
}
.lp-submit:hover:not(:disabled) .lp-arr { transform: translateX(4px); }
.lp-arr { transition: transform .25s var(--ease); }
.lp-submit:active:not(:disabled) { transform: translateY(0) scale(.985); }
.lp-submit:disabled { opacity: .75; cursor: not-allowed; }
.lp-kbd {
  display: inline-flex; align-items: center; gap: 2px;
  position: absolute; right: 14px; padding: 2px 6px; border-radius: 6px;
  background: rgba(255,255,255,.18); font-size: 10.5px; font-weight: 600;
}
.lp-spin {
  width: 18px; height: 18px; border: 2.2px solid rgba(255,255,255,.35); border-top-color: #fff;
  border-radius: 50%; animation: lp-rot .7s linear infinite;
}
@keyframes lp-rot { to { transform: rotate(360deg); } }

/* 6-Box OTP Input */
.lp-otp-label {
  display: block;
  font-size: 12px;
  font-weight: 700;
  color: var(--teal);
  margin-bottom: 8px !important;
  transition: color .2s;
}
.lp-otp-label.err {
  color: var(--danger);
}
.lp-otp-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 8px;
}
.lp-otp-grid.err {
  animation: lp-shake .35s ease;
}
.lp-otp-box {
  width: 100%;
  height: 54px;
  border-radius: 14px;
  border: 1.5px solid var(--line);
  background: var(--fill);
  color: var(--ink);
  font: inherit;
  font-size: 20px;
  font-weight: 700;
  text-align: center;
  outline: none;
  transition: background .2s, border-color .2s, box-shadow .25s var(--ease), transform .15s var(--ease), color .2s;
}
.lp-otp-box:hover:not(:disabled) {
  background: #edf7f4;
  border-color: #bcd9d1;
}
.lp-otp-box:focus {
  background: var(--card);
  border-color: var(--teal);
  box-shadow: 0 0 0 4px rgba(15,118,110,.14);
  transform: translateY(-1px);
}
.lp-otp-box.filled {
  background: var(--card);
  border-color: rgba(15,118,110,.55);
}
.lp-otp-box.err {
  background: var(--danger-bg);
  border-color: var(--danger);
  color: var(--danger);
}
.lp-otp-box.err:focus {
  background: var(--danger-bg);
  border-color: var(--danger);
  box-shadow: 0 0 0 4px rgba(200,72,58,.18);
}
.lp-otp-box:disabled {
  opacity: .7;
  cursor: not-allowed;
}
.lp-otp-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 10px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--teal);
}

.lp-reset-meta {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  margin: 8px 0 16px; font-size: 12.5px; color: var(--muted);
}
.lp-back-row {
  margin-top: 14px; display: flex; justify-content: center;
}
.lp-back-btn {
  display: inline-flex; align-items: center; gap: 6px;
  border: 0; background: transparent; color: var(--muted);
  font: inherit; font-size: 13px; font-weight: 600; cursor: pointer;
}
.lp-back-btn:hover { color: var(--teal); }
.lp-done-box {
  text-align: center; padding: 12px 6px 6px;
}
.lp-done-icon {
  width: 54px; height: 54px; border-radius: 16px; margin: 0 auto 12px;
  display: grid; place-items: center;
  background: #e6f7f3; color: var(--teal); border: 1px solid #99f6e4;
}
.lp-done-box h3 { margin: 0 0 6px; font-size: 19px; color: var(--ink); }
.lp-done-box p { text-align: center !important; color: var(--muted); font-size: 13px; margin-bottom: 18px !important; }

.lp-divider {
  display: flex; align-items: center; gap: 10px; margin: 18px 0 12px;
  color: var(--muted); font-size: 11px; font-weight: 600;
}
.lp-divider::before, .lp-divider::after {
  content: ''; flex: 1; height: 1px; background: var(--line);
}

.lp-footer-actions {
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
}
.lp-secure {
  display: inline-flex; align-items: center; gap: 5px; font-size: 11.8px; color: var(--muted); font-weight: 500;
}
.lp-secure svg { color: var(--teal); }
.lp-help-btn {
  display: inline-flex; align-items: center; gap: 4px; border: 0; background: transparent;
  color: var(--teal); font: inherit; font-size: 11.8px; font-weight: 600; cursor: pointer; padding: 2px 4px;
}
.lp-help-btn:hover { text-decoration: underline; }
.lp-foot {
  margin-top: 12px !important; font-size: 11px; color: var(--muted); text-align: center !important; opacity: .8;
}

@media (max-width: 860px) {
  .lp { grid-template-columns: 1fr; }
  .lp-brand { padding: 20px 22px; gap: 10px; }
  .lp-scene, .lp-live-box, .lp-hero p, .lp-chips, .lp-orbit { display: none; }
  .lp-hero h1 { font-size: 20px; margin: 0; }
  .lp-form-wrap { align-items: start; padding-top: 22px; }
  .lp-card { padding: 24px 20px 22px; border-radius: 22px; }
  .lp-kbd { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .lp *, .lp *::before, .lp *::after { animation: none !important; transition: none !important; }
  .lp-rise { opacity: 1; }
}
`;

export default function LoginPage() {
  const navigate = useNavigate();
  const { lang, toggleLang } = useTranslate();
  const isEn = lang === "en";

  const [mode, setMode] = useState("login"); // "login" | "forgot"
  const [resetStep, setResetStep] = useState(1); // 1: email, 2: otp, 3: new password, 4: done

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [remember, setRemember] = useState(false);
  const [capsOn, setCapsOn] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [touched, setTouched] = useState({});
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const [formNotice, setFormNotice] = useState("");

  // Forgot password states
  const [resetEmail, setResetEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpError, setOtpError] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPw, setShowNewPw] = useState(false);
  const [resendLeft, setResendLeft] = useState(0);

  const [slideIdx, setSlideIdx] = useState(0);
  const [activeRoomGlow, setActiveRoomGlow] = useState(true);
  const [nowTime, setNowTime] = useState(() =>
    new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
  );

  const rootRef = useRef(null);
  const rafRef = useRef(0);
  const usernameInputRef = useRef(null);
  const otpRefs = useRef([]);
  const lastVerifiedOtpRef = useRef("");

  const otpDigits = Array.from({ length: 6 }, (_, i) => otpCode[i] || "");

  function handlePointerMove(e) {
    if (rafRef.current) return;
    const { clientX, clientY } = e;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = 0;
      const el = rootRef.current;
      if (!el) return;
      el.style.setProperty(
        "--mx",
        ((clientX / window.innerWidth) * 2 - 1).toFixed(3),
      );
      el.style.setProperty(
        "--my",
        ((clientY / window.innerHeight) * 2 - 1).toFixed(3),
      );
    });
  }

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  useEffect(() => {
    const id = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % LIVE_HIGHLIGHTS.length);
    }, 3600);
    const clockId = setInterval(() => {
      setNowTime(
        new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      );
    }, 30000);
    return () => {
      clearInterval(id);
      clearInterval(clockId);
    };
  }, []);

  useEffect(() => {
    if (resendLeft <= 0) return undefined;
    const t = setTimeout(() => setResendLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendLeft]);

  useEffect(() => {
    if (localStorage.getItem("auth_token")) {
      navigate("/dashboard", { replace: true });
      return;
    }
    const saved = localStorage.getItem(REMEMBER_KEY);
    if (saved) {
      setUsername(saved);
      setRemember(true);
    }
  }, [navigate]);

  function openForgotMode() {
    setMode("forgot");
    setResetStep(1);
    setFormError("");
    setFormNotice("");
    setOtpCode("");
    setOtpError(false);
    lastVerifiedOtpRef.current = "";
    setNewPassword("");
    setConfirmPassword("");
  }

  function backToLogin() {
    setMode("login");
    setResetStep(1);
    setFormError("");
    setFormNotice("");
    setOtpError(false);
    setSubmitted(false);
    lastVerifiedOtpRef.current = "";
  }

  async function verifyOtpCode(codeToVerify) {
    const cleanCode = (codeToVerify || "").trim();
    if (cleanCode.length < 6) {
      setOtpError(true);
      setFormError(
        isEn
          ? "Please enter the 6-digit OTP code"
          : "សូមបញ្ចូលលេខកូដ OTP ៦ ខ្ទង់",
      );
      return;
    }
    if (loading || lastVerifiedOtpRef.current === cleanCode) return;

    lastVerifiedOtpRef.current = cleanCode;
    setOtpError(false);
    setFormError("");
    setFormNotice("");
    setLoading(true);
    try {
      await verifyOtp({
        email: resetEmail.trim(),
        otp: cleanCode,
      });
      setResetStep(3);
    } catch (err) {
      lastVerifiedOtpRef.current = "";
      setOtpError(true);
      setFormError(
        err?.response?.data?.message ||
          err?.message ||
          (isEn
            ? "Invalid or expired OTP code"
            : "លេខកូដ OTP មិនត្រឹមត្រូវ ឬផុតកំណត់"),
      );
    } finally {
      setLoading(false);
    }
  }

  function handleOtpChange(index, value) {
    const clean = value.replace(/\D/g, "");
    if (!clean) {
      const next = [...otpDigits];
      next[index] = "";
      setOtpCode(next.join(""));
      setOtpError(false);
      lastVerifiedOtpRef.current = "";
      return;
    }

    const next = [...otpDigits];
    let cursor = index;
    for (const ch of clean.slice(0, 6 - index)) {
      next[cursor] = ch;
      cursor += 1;
    }
    const joined = next.join("").slice(0, 6);
    setOtpCode(joined);
    setOtpError(false);
    if (formError) setFormError("");
    if (joined.length < 6) lastVerifiedOtpRef.current = "";

    const focusIdx = Math.min(index + clean.length, 5);
    otpRefs.current[focusIdx]?.focus();

    if (joined.length === 6) {
      verifyOtpCode(joined);
    }
  }

  function handleOtpKeyDown(index, e) {
    if (e.key === "Backspace") {
      setOtpError(false);
      lastVerifiedOtpRef.current = "";
      if (otpDigits[index]) {
        const next = [...otpDigits];
        next[index] = "";
        setOtpCode(next.join(""));
      } else if (index > 0) {
        const next = [...otpDigits];
        next[index - 1] = "";
        setOtpCode(next.join(""));
        otpRefs.current[index - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  }

  function handleOtpPaste(e) {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);
    if (!pasted) return;
    setOtpCode(pasted);
    setOtpError(false);
    if (formError) setFormError("");
    if (pasted.length < 6) lastVerifiedOtpRef.current = "";

    const focusIdx = Math.min(pasted.length, 6) - 1;
    if (focusIdx >= 0) otpRefs.current[focusIdx]?.focus();

    if (pasted.length === 6) {
      verifyOtpCode(pasted);
    }
  }

  const usernameError =
    (submitted || touched.username) && !username.trim()
      ? isEn
        ? "Please enter your username"
        : "សូមបញ្ចូលឈ្មោះអ្នកប្រើប្រាស់ (username)"
      : "";

  const passwordError =
    (submitted || (touched.password && password)) && password.length < 6
      ? password
        ? isEn
          ? "Password must be at least 6 characters"
          : "Password ត្រូវមានយ៉ាងតិច ៦ តួអក្សរ"
        : isEn
          ? "Please enter your password"
          : "សូមបញ្ចូល password"
      : "";

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitted(true);
    setFormError("");
    if (!username.trim() || password.length < 6) return;

    setLoading(true);
    try {
      const res = await loginUser({ username: username.trim(), password });
      const payload = res?.data || res || {};
      const user = payload.user || payload;
      const token =
        res?.token ||
        payload?.token ||
        (user?.id ? `session-${user.id}` : "session-active");
      const refreshToken = res?.refreshToken || payload?.refreshToken;

      localStorage.setItem("auth_token", token);
      if (refreshToken) localStorage.setItem("refresh_token", refreshToken);
      if (user) localStorage.setItem("user", JSON.stringify(user));

      if (remember) localStorage.setItem(REMEMBER_KEY, username.trim());
      else localStorage.removeItem(REMEMBER_KEY);

      const displayName = user?.full_name || user?.username || username.trim();
      await Swal.fire({
        icon: "success",
        title: isEn ? "Login successful" : "ចូលប្រើប្រាស់ជោគជ័យ",
        text: isEn
          ? `Welcome back, ${displayName}`
          : `សូមស្វាគមន៍ ${displayName}`,
        timer: 900,
        showConfirmButton: false,
      });
      navigate("/dashboard");
    } catch (err) {
      const msg =
        err?.message ||
        (isEn
          ? "Invalid username or password"
          : "ឈ្មោះអ្នកប្រើប្រាស់ ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវ");
      setFormError(msg);
      Swal.fire({
        icon: "error",
        title: isEn ? "Login failed" : "ចូលមិនបាន",
        text: msg,
        confirmButtonColor: "#0f766e",
      });
    } finally {
      setLoading(false);
    }
  }

  async function handleSendOtp(e) {
    e?.preventDefault?.();
    setFormError("");
    setFormNotice("");
    const email = resetEmail.trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFormError(
        isEn
          ? "Please enter a valid email address"
          : "សូមបញ្ចូលអាសយដ្ឋាន Email ឲ្យត្រឹមត្រូវ",
      );
      return;
    }
    setLoading(true);
    try {
      await forgotPassword(email);
      setOtpCode("");
      setOtpError(false);
      lastVerifiedOtpRef.current = "";
      setResetStep(2);
      setResendLeft(60);
      setFormNotice(
        isEn
          ? `Verification code sent to ${email}`
          : `បានផ្ញើលេខកូដ OTP ទៅកាន់ ${email}`,
      );
      setTimeout(() => otpRefs.current[0]?.focus(), 50);
    } catch (err) {
      setFormError(
        err?.response?.data?.message ||
          err?.message ||
          (isEn ? "Failed to send reset code" : "មិនអាចផ្ញើលេខកូដបានទេ"),
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPassword(e) {
    e.preventDefault();
    setFormError("");
    if (newPassword.length < 6) {
      setFormError(
        isEn
          ? "Password must be at least 6 characters"
          : "ពាក្យសម្ងាត់ត្រូវមានយ៉ាងតិច ៦ តួអក្សរ",
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setFormError(
        isEn ? "Passwords do not match" : "ពាក្យសម្ងាត់បញ្ជាក់មិនដូចគ្នាទេ",
      );
      return;
    }
    setLoading(true);
    try {
      await resetPassword({
        email: resetEmail.trim(),
        otp: otpCode.trim(),
        new_password: newPassword,
      });
      setResetStep(4);
    } catch (err) {
      setFormError(
        err?.response?.data?.message ||
          err?.message ||
          (isEn
            ? "Failed to reset password"
            : "មិនអាចកំណត់ពាក្យសម្ងាត់ថ្មីបានទេ"),
      );
    } finally {
      setLoading(false);
    }
  }

  const currentHighlight = LIVE_HIGHLIGHTS[slideIdx];
  const highlightText = isEn ? currentHighlight.en : currentHighlight.km;

  return (
    <div className="lp" ref={rootRef} onMouseMove={handlePointerMove}>
      <style>{css}</style>

      <aside className="lp-brand">
        <div className="lp-aurora" aria-hidden="true">
          <span className="lp-blob b1" />
          <span className="lp-blob b2" />
          <span className="lp-blob b3" />
        </div>
        <div className="lp-grid" aria-hidden="true" />
        <div className="lp-orbit" aria-hidden="true">
          <span className="lp-orbit-dot" />
        </div>

        <div className="lp-logo lp-rise" style={{ "--d": ".05s" }}>
          <span className="lp-logo-badge">
            <Building2 size={19} />
          </span>
          <span>{isEn ? "Rental Management" : "គ្រប់គ្រងបន្ទប់ជួល"}</span>
        </div>

        <div className="lp-hero lp-rise" style={{ "--d": ".15s" }}>
          <h1>
            {isEn ? (
              <>
                Manage Rooms, Tenants & Invoices <em>Effortlessly</em>
              </>
            ) : (
              <>
                គ្រប់គ្រងបន្ទប់ជួល អ្នកជួល និងវិក្កយបត្រ <em>បានងាយស្រួល</em>
              </>
            )}
          </h1>
          <p>
            {isEn
              ? "Manage room types, rental rooms, contracts, water & electric meters, monthly invoices, and payments in one place."
              : "គ្រប់គ្រងប្រភេទបន្ទប់ បន្ទប់ជួល កិច្ចសន្យា កុងទ័រទឹក-ភ្លើង វិក្កយបត្រប្រចាំខែ និងការទូទាត់ នៅក្នុងប្រព័ន្ធតែមួយ។"}
          </p>
          <div className="lp-chips">
            <span className="lp-chip">
              <DoorOpen size={14} />
              {isEn ? "Rooms" : "បន្ទប់"}
            </span>
            <span className="lp-chip">
              <Receipt size={14} />
              {isEn ? "Invoices" : "វិក្កយបត្រ"}
            </span>
            <span className="lp-chip">
              <ShieldCheck size={14} />
              {isEn ? "Secure" : "សុវត្ថិភាព"}
            </span>
          </div>
        </div>

        <div className="lp-rise" style={{ "--d": ".3s" }}>
          <RentScene
            isEn={isEn}
            activeRoomGlow={activeRoomGlow}
            onToggleGlow={() => setActiveRoomGlow((v) => !v)}
          />
        </div>
        <div className="lp-live-box lp-rise" style={{ "--d": ".42s" }}>
          <div className="lp-live-left">
            <MiniDial pct={currentHighlight.pct} />
            <div className="lp-live-text" key={slideIdx}>
              <b>
                {slideIdx === 2 ? (
                  <ShieldCheck size={14} color="#5eead4" />
                ) : (
                  <Sparkles size={14} color="#5eead4" />
                )}
                {highlightText.label}
              </b>
              <span>{highlightText.sub}</span>
            </div>
          </div>

          <div className="lp-dots" role="tablist" aria-label="Highlights">
            {LIVE_HIGHLIGHTS.map((_, idx) => (
              <button
                key={idx}
                type="button"
                className={`lp-dot-btn ${slideIdx === idx ? "on" : ""}`}
                aria-label={`Highlight ${idx + 1}`}
                aria-selected={slideIdx === idx}
                onClick={() => setSlideIdx(idx)}
              />
            ))}
          </div>
        </div>
      </aside>

      <main className="lp-form-wrap">
        <div className="lp-card">
          <div className="lp-card-top lp-rise" style={{ "--d": ".12s" }}>
            <div className="lp-brand-mini">
              <span className="lp-mark" aria-hidden="true">
                <Building2 size={20} />
              </span>
              <span className="lp-status">
                <span className="lp-status-dot" />
                {isEn ? "System Online" : "ប្រព័ន្ធដំណើរការ"}
              </span>
            </div>

            <div
              className="lp-seg"
              data-lang={isEn ? "en" : "km"}
              role="group"
              aria-label="Language"
            >
              <button
                type="button"
                className={!isEn ? "on" : ""}
                aria-pressed={!isEn}
                onClick={() => isEn && toggleLang()}
              >
                ខ្មែរ
              </button>
              <button
                type="button"
                className={isEn ? "on" : ""}
                aria-pressed={isEn}
                onClick={() => !isEn && toggleLang()}
              >
                EN
              </button>
            </div>
          </div>

          {mode === "login" ? (
            <>
              <div className="lp-heading-row lp-rise" style={{ "--d": ".18s" }}>
                <h2>{isEn ? "Sign In" : "ចូលប្រើប្រាស់"}</h2>
                <span className="lp-clock">
                  <Clock size={12} />
                  {nowTime}
                </span>
              </div>
              <p className="lp-sub lp-rise" style={{ "--d": ".24s" }}>
                {isEn
                  ? "Enter your account credentials to manage rental rooms"
                  : "សូមបញ្ចូលគណនីរបស់អ្នក ដើម្បីចូលប្រើប្រាស់ប្រព័ន្ធ"}
              </p>

              {formError && (
                <div className="lp-alert" role="alert">
                  <AlertCircle size={16} />
                  <span>{formError}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate>
                <div className="lp-field lp-rise" style={{ "--d": ".3s" }}>
                  <div className={`lp-input ${usernameError ? "err" : ""}`}>
                    <span className="lp-lead">
                      <User size={18} />
                    </span>
                    <input
                      ref={usernameInputRef}
                      id="username"
                      type="text"
                      autoComplete="username"
                      value={username}
                      onChange={(e) => {
                        setUsername(e.target.value);
                        if (formError) setFormError("");
                      }}
                      onBlur={() =>
                        setTouched((t) => ({ ...t, username: true }))
                      }
                      placeholder="dara"
                      aria-invalid={!!usernameError}
                    />
                    <label htmlFor="username">
                      {isEn ? "Username" : "ឈ្មោះអ្នកប្រើប្រាស់"}
                    </label>
                    {username && (
                      <button
                        type="button"
                        className="lp-icon-btn"
                        onClick={() => {
                          setUsername("");
                          usernameInputRef.current?.focus();
                        }}
                        aria-label={isEn ? "Clear username" : "លុប username"}
                      >
                        <X size={16} />
                      </button>
                    )}
                  </div>
                  {usernameError && (
                    <div className="lp-meta-row">
                      <p className="lp-msg" role="alert">
                        <AlertCircle size={12} />
                        {usernameError}
                      </p>
                    </div>
                  )}
                </div>

                <div className="lp-field lp-rise" style={{ "--d": ".36s" }}>
                  <div className={`lp-input ${passwordError ? "err" : ""}`}>
                    <span className="lp-lead">
                      <Lock size={18} />
                    </span>
                    <input
                      id="password"
                      type={showPw ? "text" : "password"}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (formError) setFormError("");
                      }}
                      onBlur={() =>
                        setTouched((t) => ({ ...t, password: true }))
                      }
                      onKeyUp={(e) =>
                        setCapsOn(e.getModifierState?.("CapsLock") || false)
                      }
                      placeholder={
                        isEn ? "Enter password" : "បញ្ចូលពាក្យសម្ងាត់"
                      }
                      aria-invalid={!!passwordError}
                    />
                    <label htmlFor="password">
                      {isEn ? "Password" : "ពាក្យសម្ងាត់"}
                    </label>
                    <button
                      type="button"
                      className="lp-icon-btn"
                      onClick={() => setShowPw((v) => !v)}
                      aria-label={
                        showPw
                          ? isEn
                            ? "Hide password"
                            : "លាក់ពាក្យសម្ងាត់"
                          : isEn
                            ? "Show password"
                            : "បង្ហាញពាក្យសម្ងាត់"
                      }
                    >
                      {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  {(passwordError || capsOn || password.length > 0) && (
                    <div className="lp-meta-row">
                      {passwordError && (
                        <p className="lp-msg" role="alert">
                          <AlertCircle size={12} />
                          {passwordError}
                        </p>
                      )}
                      {capsOn && (
                        <p className="lp-warn">
                          {isEn ? "Caps Lock is on" : "Caps Lock កំពុងបើក"}
                        </p>
                      )}
                      {password.length > 0 && !passwordError && (
                        <p
                          className={`lp-hint ${password.length >= 6 ? "ok" : ""}`}
                        >
                          {password.length}/6+ {isEn ? "chars" : "តួអក្សរ"}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <div className="lp-row lp-rise" style={{ "--d": ".42s" }}>
                  <label className="lp-check">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                    />
                    <span className="lp-box">
                      <Check size={12} color="#fff" strokeWidth={3.5} />
                    </span>
                    {isEn ? "Remember username" : "ចងចាំ username"}
                  </label>
                  <button
                    type="button"
                    className="lp-link"
                    onClick={openForgotMode}
                  >
                    {isEn ? "Forgot password?" : "ភ្លេចពាក្យសម្ងាត់?"}
                  </button>
                </div>

                <div className="lp-rise" style={{ "--d": ".48s" }}>
                  <button
                    type="submit"
                    className="lp-submit"
                    disabled={loading}
                  >
                    {loading && <span className="lp-spin" aria-hidden="true" />}
                    <span>
                      {loading
                        ? isEn
                          ? "Signing in..."
                          : "កំពុងចូលប្រើប្រាស់..."
                        : isEn
                          ? "Sign In"
                          : "ចូលប្រើប្រាស់"}
                    </span>
                    {!loading && <ArrowRight size={17} className="lp-arr" />}
                    {!loading && (
                      <span className="lp-kbd" aria-hidden="true">
                        <CornerDownLeft size={10} />
                      </span>
                    )}
                  </button>
                </div>
              </form>
            </>
          ) : (
            <>
              <div className="lp-heading-row">
                <h2>{isEn ? "Reset Password" : "កំណត់ពាក្យសម្ងាត់ថ្មី"}</h2>
                <span className="lp-clock">
                  <Mail size={12} />
                  Email
                </span>
              </div>
              <p className="lp-sub">
                {resetStep === 1 &&
                  (isEn
                    ? "Enter your registered email to receive a reset OTP"
                    : "បញ្ចូល Email ដែលបានចុះឈ្មោះ ដើម្បីទទួលលេខកូដ OTP")}
                {resetStep === 2 &&
                  (isEn
                    ? "Enter the 6-digit code to continue automatically"
                    : "វាយលេខកូដ OTP ៦ ខ្ទង់ ដើម្បីចូលប្ដូរពាក្យសម្ងាត់ស្វ័យប្រវត្តិ")}
                {resetStep === 3 &&
                  (isEn
                    ? "Create a new password for your account"
                    : "បង្កើតពាក្យសម្ងាត់ថ្មីសម្រាប់គណនីរបស់អ្នក")}
                {resetStep === 4 &&
                  (isEn
                    ? "Your password has been updated"
                    : "ពាក្យសម្ងាត់របស់អ្នកត្រូវបានផ្លាស់ប្តូរជោគជ័យ")}
              </p>

              {formError && (
                <div className="lp-alert" role="alert">
                  <AlertCircle size={16} />
                  <span>{formError}</span>
                </div>
              )}
              {formNotice && !formError && (
                <div className="lp-alert ok" role="status">
                  <CheckCircle2 size={16} />
                  <span>{formNotice}</span>
                </div>
              )}

              {resetStep === 1 && (
                <form onSubmit={handleSendOtp} noValidate>
                  <div className="lp-field">
                    <div className="lp-input">
                      <span className="lp-lead">
                        <Mail size={18} />
                      </span>
                      <input
                        id="reset-email"
                        type="email"
                        autoComplete="email"
                        value={resetEmail}
                        onChange={(e) => setResetEmail(e.target.value)}
                        placeholder="name@example.com"
                      />
                      <label htmlFor="reset-email">
                        {isEn ? "Email address" : "អាសយដ្ឋាន Email"}
                      </label>
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="lp-submit"
                    disabled={loading}
                  >
                    {loading && <span className="lp-spin" aria-hidden="true" />}
                    <span>
                      {loading
                        ? isEn
                          ? "Sending..."
                          : "កំពុងផ្ញើ..."
                        : isEn
                          ? "Send OTP Code"
                          : "ផ្ញើលេខកូដ OTP"}
                    </span>
                    {!loading && <ArrowRight size={17} className="lp-arr" />}
                  </button>
                </form>
              )}

              {resetStep === 2 && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    verifyOtpCode(otpCode);
                  }}
                  noValidate
                >
                  <div className="lp-field">
                    <label
                      className={`lp-otp-label ${otpError ? "err" : ""}`}
                      htmlFor="reset-otp-0"
                    >
                      {isEn ? "6-digit OTP Code" : "លេខកូដ OTP ៦ ខ្ទង់"}
                    </label>
                    <div
                      className={`lp-otp-grid ${otpError ? "err" : ""}`}
                      onPaste={handleOtpPaste}
                    >
                      {otpDigits.map((digit, idx) => (
                        <input
                          key={idx}
                          ref={(el) => {
                            otpRefs.current[idx] = el;
                          }}
                          id={idx === 0 ? "reset-otp-0" : undefined}
                          type="text"
                          inputMode="numeric"
                          autoComplete={idx === 0 ? "one-time-code" : "off"}
                          maxLength={1}
                          value={digit}
                          disabled={loading}
                          onChange={(e) => handleOtpChange(idx, e.target.value)}
                          onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                          className={`lp-otp-box ${digit ? "filled" : ""} ${otpError ? "err" : ""}`}
                          aria-label={`OTP digit ${idx + 1}`}
                          aria-invalid={otpError}
                        />
                      ))}
                    </div>
                    {loading && (
                      <div className="lp-otp-status" role="status">
                        <span
                          className="lp-spin"
                          style={{
                            borderColor: "rgba(15,118,110,.25)",
                            borderTopColor: "#0f766e",
                            width: 14,
                            height: 14,
                          }}
                        />
                        <span>
                          {isEn
                            ? "Verifying OTP..."
                            : "កំពុងផ្ទៀងផ្ទាត់ OTP..."}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="lp-reset-meta">
                    <span>{resetEmail}</span>
                    <button
                      type="button"
                      className="lp-link"
                      disabled={resendLeft > 0 || loading}
                      onClick={() => handleSendOtp()}
                    >
                      <RotateCcw
                        size={12}
                        style={{ verticalAlign: "-1px", marginRight: 4 }}
                      />
                      {resendLeft > 0
                        ? isEn
                          ? `Resend in ${resendLeft}s`
                          : `ផ្ញើម្ដងទៀតក្នុង ${resendLeft}s`
                        : isEn
                          ? "Resend OTP"
                          : "ផ្ញើ OTP ម្ដងទៀត"}
                    </button>
                  </div>
                </form>
              )}

              {resetStep === 3 && (
                <form onSubmit={handleResetPassword} noValidate>
                  <div className="lp-field">
                    <div className="lp-input">
                      <span className="lp-lead">
                        <Lock size={18} />
                      </span>
                      <input
                        id="new-password"
                        type={showNewPw ? "text" : "password"}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="New password"
                      />
                      <label htmlFor="new-password">
                        {isEn ? "New Password" : "ពាក្យសម្ងាត់ថ្មី"}
                      </label>
                      <button
                        type="button"
                        className="lp-icon-btn"
                        onClick={() => setShowNewPw((v) => !v)}
                      >
                        {showNewPw ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>
                  <div className="lp-field">
                    <div className="lp-input">
                      <span className="lp-lead">
                        <Lock size={18} />
                      </span>
                      <input
                        id="confirm-password"
                        type={showNewPw ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Confirm password"
                      />
                      <label htmlFor="confirm-password">
                        {isEn ? "Confirm Password" : "បញ្ជាក់ពាក្យសម្ងាត់ថ្មី"}
                      </label>
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="lp-submit"
                    disabled={loading}
                  >
                    {loading && <span className="lp-spin" aria-hidden="true" />}
                    <span>
                      {loading
                        ? isEn
                          ? "Saving..."
                          : "កំពុងរក្សាទុក..."
                        : isEn
                          ? "Reset Password"
                          : "រក្សាទុកពាក្យសម្ងាត់ថ្មី"}
                    </span>
                    {!loading && <ArrowRight size={17} className="lp-arr" />}
                  </button>
                </form>
              )}

              {resetStep === 4 && (
                <div className="lp-done-box">
                  <div className="lp-done-icon">
                    <CheckCircle2 size={28} />
                  </div>
                  <h3>
                    {isEn
                      ? "Password Reset Complete"
                      : "កំណត់ពាក្យសម្ងាត់រួចរាល់"}
                  </h3>
                  <p>
                    {isEn
                      ? "You can now sign in with your new password."
                      : "ឥឡូវនេះអ្នកអាចចូលប្រើប្រាស់ដោយប្រើពាក្យសម្ងាត់ថ្មីបានហើយ។"}
                  </p>
                  <button
                    type="button"
                    className="lp-submit"
                    onClick={backToLogin}
                  >
                    <span>
                      {isEn ? "Back to Sign In" : "ត្រឡប់ទៅចូលប្រើប្រាស់"}
                    </span>
                  </button>
                </div>
              )}

              {resetStep !== 4 && (
                <div className="lp-back-row">
                  <button
                    type="button"
                    className="lp-back-btn"
                    onClick={backToLogin}
                  >
                    <ArrowLeft size={15} />
                    {isEn ? "Back to Sign In" : "ត្រឡប់ទៅចូលប្រើប្រាស់"}
                  </button>
                </div>
              )}
            </>
          )}

          <div className="lp-divider lp-rise" style={{ "--d": ".54s" }}>
            {isEn ? "SECURITY & SUPPORT" : "សុវត្ថិភាព និងជំនួយ"}
          </div>

          <div className="lp-footer-actions lp-rise" style={{ "--d": ".58s" }}>
            <span className="lp-secure">
              <ShieldCheck size={14} />
              {isEn
                ? "Protected · Role-based access"
                : "សុវត្ថិភាព · សិទ្ធិតាម Role"}
            </span>
            <button
              type="button"
              className="lp-help-btn"
              onClick={openForgotMode}
            >
              <HelpCircle size={13} />
              {isEn ? "Need help?" : "ត្រូវការជំនួយ?"}
            </button>
          </div>

          <p className="lp-foot lp-rise" style={{ "--d": ".62s" }}>
            © {new Date().getFullYear()}{" "}
            {isEn ? "Rental Management System" : "ប្រព័ន្ធគ្រប់គ្រងបន្ទប់ជួល"}
          </p>
        </div>
      </main>
    </div>
  );
}
