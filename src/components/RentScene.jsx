import { Moon, Sun } from "lucide-react";

// Limbs swing only while the couple is walking (0-30% and 70-84% of the loop).
function swing(name, deg) {
  let frames = "";
  for (let p = 0, i = 0; p <= 100; p += 2, i++) {
    const walking = p < 30 || (p >= 70 && p < 84);
    frames += `${p}%{transform:rotate(${walking ? (i % 2 ? deg : -deg) : 0}deg)}`;
  }
  return `@keyframes ${name}{${frames}}`;
}

// Visible from `from` to `to`, rising slightly on entry
const pop = (name, start, from, to, end) =>
  `@keyframes ${name}{0%,${start}%{opacity:0;transform:translateY(4px)}${from}%,${to}%{opacity:1;transform:translateY(0)}${end}%,100%{opacity:0}}`;

const css = `
.rs-wrap{position:relative;border-radius:20px;padding:12px;cursor:pointer;overflow:hidden;user-select:none;background:linear-gradient(160deg,rgba(16,48,43,.88),rgba(8,25,23,.94));border:1px solid rgba(94,234,212,.22);box-shadow:0 20px 44px -20px rgba(0,0,0,.65),inset 0 1px 0 rgba(255,255,255,.08);transition:transform .35s cubic-bezier(.22,1,.36,1),border-color .3s,box-shadow .35s}
.rs-wrap.lit{border-color:rgba(94,234,212,.42);box-shadow:0 22px 48px -20px rgba(20,184,166,.45),inset 0 1px 0 rgba(94,234,212,.18)}
.rs-wrap:hover{transform:translateY(-2px);border-color:rgba(94,234,212,.65)}
.rs-wrap:focus-visible{outline:2px solid #5eead4;outline-offset:2px}
.rs-stage{border-radius:14px;overflow:hidden;background:linear-gradient(180deg,#06141a 0%,#0c2d2e 55%,#134e4a 100%);border:1px solid rgba(94,234,212,.14)}
.rs-stage svg{width:100%;height:235px;display:block}
.rs-wrap g.rs-anim,.rs-wrap rect.rs-anim,.rs-wrap path.rs-anim{animation-duration:26s;animation-iteration-count:infinite;animation-timing-function:linear}

.rs-guest{transform:translate(250px,200px);animation-name:rs-go}
.rs-l1{animation-name:rs-a}.rs-l2{animation-name:rs-b}.rs-arm-walk{animation-name:rs-c}
.rs-bow-landlady{transform-origin:0 -54px;animation-name:rs-bow-l}
.rs-bow-guest{transform-origin:0 -54px;animation-name:rs-bow-g}
.rs-sampeah{opacity:0;animation-name:rs-smp}
.rs-arm-idle{animation-name:rs-idle}
.rs-door{transform-origin:150px 135px;animation-name:rs-door}
.rs-money{opacity:0;animation-name:rs-money}
.rs-key{opacity:0;animation-name:rs-key}
.rs-spill{opacity:0;animation-name:rs-spill}
.rs-home{opacity:0;animation-name:rs-home}
.rs-done{opacity:0;transform-origin:182px 26px;animation-name:rs-done}
.rs-ask{opacity:0;animation-name:rs-ask}
.rs-hi{opacity:0;animation-name:rs-hi}
.rs-pay-txt{opacity:0;animation-name:rs-pay-txt}
.rs-key-txt{opacity:0;animation-name:rs-key-txt}

.rs-star{animation:rs-tw 2.6s ease-in-out infinite}
.rs-cloud{animation:rs-drift 18s ease-in-out infinite alternate}
.rs-moon{filter:drop-shadow(0 0 12px rgba(253,230,138,.75))}
.rs-lamp{animation:rs-tw 3.4s ease-in-out infinite}
.rs-heart-1{animation:rs-float 2.4s ease-in-out infinite}
.rs-heart-2{animation:rs-float 2.8s ease-in-out .9s infinite}
.rs-aurora{animation:rs-aurora 9s ease-in-out infinite alternate}
.rs-shoot{opacity:0;animation:rs-shoot 7s ease-in infinite}
.rs-fly{animation:rs-fly 5s ease-in-out infinite alternate}
.rs-petal{animation:rs-petal 9s linear infinite}
.rs-burst{opacity:0;animation:rs-burst 26s linear infinite}

.rs-tuk{transform:translate(600px,200px);animation-name:rs-tuk}
.rs-wheelie-1{animation:rs-wheelie-1 7s linear infinite}
.rs-wheelie-2{animation:rs-wheelie-2 8.5s linear infinite}
.rs-police{animation:rs-police 7s linear infinite}
.rs-siren-r{animation:rs-siren-r .35s steps(1) infinite}
.rs-siren-b{animation:rs-siren-b .35s steps(1) infinite}
.rs-wheelie-tilt{transform-origin:0 -12px;animation:rs-wheelie-tilt 1.4s ease-in-out infinite alternate}
.rs-lantern{animation:rs-rise 12s linear infinite}
.rs-fire{opacity:0;animation-name:rs-fire}
@keyframes rs-tuk{0%{transform:translate(640px,200px) scaleX(1)}14%,30%{transform:translate(320px,200px) scaleX(1)}31%{transform:translate(405px,200px) scaleX(-1)}46%,100%{transform:translate(720px,200px) scaleX(-1)}}
@keyframes rs-wheelie-1{0%{transform:translate(-240px,200px)}100%{transform:translate(680px,200px)}}
@keyframes rs-police{0%{transform:translate(-340px,200px)}100%{transform:translate(580px,200px)}}
@keyframes rs-wheelie-2{0%{transform:translate(680px,200px) scaleX(-1)}100%{transform:translate(-240px,200px) scaleX(-1)}}
@keyframes rs-siren-r{0%,49%{opacity:1}50%,100%{opacity:.15}}
@keyframes rs-siren-b{0%,49%{opacity:.15}50%,100%{opacity:1}}
@keyframes rs-wheelie-tilt{0%{transform:rotate(-24deg)}100%{transform:rotate(-32deg)}}
.rs-riders{animation-name:rs-riders}
@keyframes rs-riders{0%,17%{opacity:1}18%,100%{opacity:0}}
@keyframes rs-rise{0%{transform:translate(0,0);opacity:0}12%,75%{opacity:.95}100%{transform:translate(28px,-210px);opacity:0}}
@keyframes rs-fire{0%,87%{opacity:0;transform:scale(.1)}89%{opacity:1}95%{opacity:1;transform:scale(1)}99%,100%{opacity:0;transform:scale(1.2)}}
@keyframes rs-tw{50%{opacity:.28}}
@keyframes rs-drift{from{transform:translateX(-8px)}to{transform:translateX(10px)}}
@keyframes rs-float{0%{opacity:0;transform:translateY(0) scale(.7)}35%{opacity:1;transform:translateY(-10px) scale(1)}100%{opacity:0;transform:translateY(-28px) scale(.9)}}
@keyframes rs-go{0%,17%{transform:translate(350px,200px);opacity:0}18%{transform:translate(350px,200px);opacity:1}30%,70%{transform:translate(250px,200px);opacity:1}84%{transform:translate(184px,200px);opacity:1}88%,100%{transform:translate(180px,200px);opacity:0}}
@keyframes rs-bow-l{0%,31%,44%,100%{transform:rotate(0)}35%,40%{transform:rotate(-10deg)}}
@keyframes rs-bow-g{0%,31%,44%,100%{transform:rotate(0)}35%,40%{transform:rotate(-12deg)}}
@keyframes rs-idle{0%,31%,44%,100%{opacity:1}32%,43%{opacity:0}}
@keyframes rs-smp{0%,31%,44%,100%{opacity:0}32%,43%{opacity:1}}
@keyframes rs-money{0%,44%{opacity:0;transform:translate(236px,138px) scale(.85)}46%{opacity:1;transform:translate(236px,138px) scale(1)}52%{opacity:1;transform:translate(182px,114px) rotate(-12deg) scale(1.08)}56%{opacity:1;transform:translate(130px,136px) scale(.95)}58%,100%{opacity:0;transform:translate(126px,136px) scale(.8)}}
@keyframes rs-key{0%,57%{opacity:0;transform:translate(130px,140px)}59%{opacity:1;transform:translate(130px,140px)}64%{opacity:1;transform:translate(186px,110px) rotate(360deg)}69%{opacity:1;transform:translate(238px,144px) rotate(720deg)}71%,100%{opacity:0;transform:translate(244px,144px) rotate(720deg)}}
@keyframes rs-door{0%,66%{transform:scaleX(1)}73%,86%{transform:scaleX(.18)}92%,100%{transform:scaleX(1)}}
@keyframes rs-spill{0%,68%{opacity:0}74%,86%{opacity:.52}92%,100%{opacity:0}}
@keyframes rs-home{0%,87%{opacity:0}90%,98%{opacity:1}100%{opacity:0}}
@keyframes rs-done{0%,88%{opacity:0;transform:scale(.45)}91%{opacity:1;transform:scale(1.08)}93%,98%{opacity:1;transform:scale(1)}100%{opacity:0}}
${pop("rs-ask", 20, 23, 29, 31)}${pop("rs-hi", 31, 34, 43, 45)}${pop("rs-pay-txt", 44, 47, 56, 58)}${pop("rs-key-txt", 58, 60, 69, 71)}
@keyframes rs-aurora{from{transform:translateX(-30px);opacity:.3}to{transform:translateX(30px);opacity:1}}
@keyframes rs-shoot{0%{opacity:0;transform:translate(0,0)}4%{opacity:1}16%,100%{opacity:0;transform:translate(-150px,62px)}}
@keyframes rs-fly{0%{transform:translate(0,0);opacity:.2}50%{transform:translate(9px,-14px);opacity:1}100%{transform:translate(-7px,-5px);opacity:.35}}
@keyframes rs-petal{0%{transform:translate(0,0) rotate(0);opacity:0}10%,85%{opacity:.9}100%{transform:translate(-46px,230px) rotate(420deg);opacity:0}}
@keyframes rs-burst{0%,87%{opacity:0;transform:translate(0,0)}88%{opacity:1}94%{opacity:1;transform:translate(var(--dx),var(--dy)) rotate(260deg)}99%,100%{opacity:0;transform:translate(var(--dx),calc(var(--dy) + 46px)) rotate(420deg)}}
${swing("rs-a", 22)}${swing("rs-b", -22)}${swing("rs-c", -18)}

.rs-footer{display:flex;align-items:center;justify-content:flex-end;gap:10px;padding:10px 4px 2px}
.rs-pill{display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:999px;font-size:11px;font-weight:600;color:#99f6e4;background:rgba(94,234,212,.12);border:1px solid rgba(94,234,212,.25);transition:background .25s,color .25s}
.rs-wrap.lit .rs-pill{color:#fef08a;background:rgba(250,204,21,.14);border-color:rgba(250,204,21,.35)}
@media (prefers-reduced-motion:reduce){.rs-wrap *{animation:none!important}}
`;

const SKIN = "#eab691";

function Heart({ x, y, size, className }) {
  return (
    <g transform={`translate(${x},${y}) scale(${size})`}>
      <path className={className} d="M0 3C0-3-8-5-8 1C-8 6 0 10 0 12C0 10 8 6 8 1C8-5 0-3 0 3Z" fill="#fb7185" />
    </g>
  );
}

function Leg({ className = "", pants }) {
  return (
    <g transform="translate(0,-54)">
      <g className={`rs-anim ${className}`}>
        <path d="M-6 0L6 0L4.5 50L-4.5 50Z" fill={pants} />
        <path d="M-10 48Q-10 55-3 55L6.5 55L5.5 48Z" fill="#0f172a" />
      </g>
    </g>
  );
}

// `bow` is the bow class; `walking` swings legs and arm
function Person({ shirt, pants, hair, long, walking, bow }) {
  return (
    <>
      <ellipse cx="0" cy="1" rx="22" ry="4" fill="#000" opacity=".32" />
      <Leg pants={pants} className={walking ? "rs-l2" : ""} />
      <Leg pants={pants} className={walking ? "rs-l1" : ""} />
      <g className={`rs-anim ${bow}`}>
        {long && <path d="M-12-112Q0-128 13-112L15-80Q4-74-4-84Z" fill={hair} />}
        <path d="M-4-98L4-98L4-90L-4-90Z" fill="#d49c78" />
        <path d="M-12-86Q-10-94 0-93Q11-94 12-85L10-52L-10-52Z" fill={shirt} />
        <ellipse cx="0" cy="-108" rx="11" ry="13" fill={SKIN} />
        <path d="M-12-110Q-13-124 1-123Q14-122 12-104Q9-114 4-116Q-3-111-12-110Z" fill={hair} />
        <circle cx="-5" cy="-108" r="1.5" fill="#1f2937" />
        <path d="M-8-112H-2" stroke={hair} strokeWidth="1.3" strokeLinecap="round" />
        <circle cx="-4" cy="-103" r="2.6" fill="#f08a7a" opacity=".48" />
        <path d="M-7-90Q-10-74-7-56" stroke="#fff" strokeWidth="2.5" opacity=".25" fill="none" />
        <path d="M-9-102Q-5-99-1-102" stroke="#9f4f3c" strokeWidth="1.4" fill="none" strokeLinecap="round" />
        <g className="rs-anim rs-arm-idle">
          <g className={`rs-anim ${walking ? "rs-arm-walk" : ""}`} style={{ transformOrigin: "0px -88px" }}>
            <path d="M-4-90Q4-92 5-86L7-66L1-65Z" fill={shirt} />
            <path d="M1-66L7-67L8-52L4-51Z" fill={SKIN} />
            <circle cx="6" cy="-49" r="3.6" fill={SKIN} />
          </g>
        </g>
        {/* Sampeah hands */}
        <g className="rs-anim rs-sampeah">
          <path d="M-3-88L-14-72L-10-68L3-84Z" fill={shirt} />
          <path d="M-14-72L-20-88L-15-90L-10-70Z" fill={SKIN} />
          <path d="M-21-90Q-17-98-13-90Z" fill={SKIN} stroke="#d49c78" strokeWidth=".9" />
        </g>
      </g>
    </>
  );
}

function Bubble({ x, width, text, className, accent = "#fff", textColor = "#0f2926" }) {
  return (
    <g className={`rs-anim ${className}`}>
      <rect x={x - width / 2} y="26" width={width} height="30" rx="15" fill={accent} style={{ filter: "drop-shadow(0 6px 12px rgba(0,0,0,.28))" }} />
      <path d={`M${x - 6} 55L${x} 64L${x + 8} 55Z`} fill={accent} />
      <text x={x} y="45" textAnchor="middle" fontSize="11" fontWeight="700" fill={textColor}>{text}</text>
    </g>
  );
}

// Stunt rider doing a wheelie
function WheelieMoto({ bikeColor, shirtColor, helmetColor }) {
  return (
    <g className="rs-wheelie-tilt">
      {/* Smoke puffs behind rear tire */}
      <circle cx="-20" cy="-8" r="5" fill="#e2e8f0" opacity=".45" />
      <circle cx="-29" cy="-11" r="3.5" fill="#cbd5e1" opacity=".3" />
      {/* Rear wheel & front wheel */}
      <circle cx="0" cy="-11" r="11" fill="#0f172a" />
      <circle cx="0" cy="-11" r="4" fill="#94a3b8" />
      <circle cx="44" cy="-11" r="10.5" fill="#0f172a" />
      <circle cx="44" cy="-11" r="3.8" fill="#94a3b8" />
      {/* Exhaust pipe & body */}
      <path d="M-10 -14L14 -20" stroke="#94a3b8" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M-2 -24L22 -24L34 -34L40 -14" stroke={bikeColor} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M-2 -26H22L32 -34H24L18 -29H2Z" fill={bikeColor} />
      {/* Handlebar & headlight */}
      <path d="M31 -38L40 -34" stroke="#e2e8f0" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="40" cy="-32" r="3" fill="#fef08a" />
      {/* Rider (ក្មេងស្ទាវ): leg, torso leaning back, arm gripping bar, head + helmet */}
      <path d="M12 -28L18 -14L8 -11" stroke="#1e293b" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M8 -28L2 -52" stroke={shirtColor} strokeWidth="11" strokeLinecap="round" />
      <path d="M6 -48L28 -39" stroke={SKIN} strokeWidth="4.2" strokeLinecap="round" />
      <path d="M5 -50L15 -45" stroke={shirtColor} strokeWidth="6.5" strokeLinecap="round" />
      <circle cx="0" cy="-63" r="8" fill={SKIN} />
      <path d="M-9 -64Q-8 -76 2 -75Q11 -74 10 -61L4 -65H-9Z" fill={helmetColor} />
      <path d="M4 -64H10" stroke="#0f172a" strokeWidth="2.2" strokeLinecap="round" />
    </g>
  );
}

// Police officer chasing on motorcycle with flashing red/blue siren
function PoliceMoto({ label }) {
  return (
    <g>
      {/* Siren glow */}
      <circle className="rs-siren-r" cx="-2" cy="-42" r="14" fill="#ef4444" opacity=".45" />
      <circle className="rs-siren-b" cx="4" cy="-42" r="14" fill="#3b82f6" opacity=".45" />
      {/* Wheels */}
      <circle cx="0" cy="-11" r="11" fill="#0f172a" />
      <circle cx="0" cy="-11" r="4" fill="#cbd5e1" />
      <circle cx="44" cy="-11" r="11" fill="#0f172a" />
      <circle cx="44" cy="-11" r="4" fill="#cbd5e1" />
      {/* Bike body (white & police blue) */}
      <path d="M-4 -24H24L36 -34L42 -14" stroke="#f8fafc" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M-4 -26H24L34 -34H24L18 -29H0Z" fill="#1d4ed8" />
      {/* Flashing siren lights */}
      <rect className="rs-siren-r" x="-4" y="-42" width="5" height="6" rx="2" fill="#ef4444" />
      <rect className="rs-siren-b" x="2" y="-42" width="5" height="6" rx="2" fill="#3b82f6" />
      <path d="M-1 -28V-36" stroke="#cbd5e1" strokeWidth="2.5" />
      {/* Handlebar & headlight */}
      <path d="M31 -38L41 -34" stroke="#e2e8f0" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="42" cy="-32" r="3.2" fill="#fef08a" />
      {/* Police Officer */}
      <path d="M14 -28L20 -14L10 -11" stroke="#0f172a" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M12 -28L10 -52" stroke="#1e40af" strokeWidth="12" strokeLinecap="round" />
      <path d="M12 -48L32 -39" stroke={SKIN} strokeWidth="4.2" strokeLinecap="round" />
      <path d="M11 -50L21 -45" stroke="#1e40af" strokeWidth="6.5" strokeLinecap="round" />
      <circle cx="10" cy="-63" r="8" fill={SKIN} />
      {/* White police helmet */}
      <path d="M1 -64Q2 -76 12 -75Q21 -74 20 -61L14 -65H1Z" fill="#f8fafc" stroke="#1e40af" strokeWidth="1.2" />
      <path d="M14 -64H20" stroke="#0f172a" strokeWidth="2.2" strokeLinecap="round" />
      {/* Small callout */}
      <rect x="-12" y="-98" width="54" height="17" rx="8.5" fill="#ef4444" />
      <text x="15" y="-86" textAnchor="middle" fontSize="9" fontWeight="700" fill="#fff">{label}</text>
    </g>
  );
}

const STARS = [
  [-120, -18], [-82, 24], [-46, -12], [-20, 48], [-95, 76], [-32, 92], [14, -14], [46, -24], [240, -8], [270, -20],
  [310, 14], [388, 40], [292, 56], [372, 76], [425, -16], [462, 18], [495, -8], [520, 46], [448, 68], [505, 88],
];

export default function RentScene({ isEn, activeRoomGlow, onToggleGlow }) {
  const t = (en, km) => (isEn ? en : km);
  return (
    <div
      className={`rs-wrap ${activeRoomGlow ? "lit" : "dim"}`}
      onClick={onToggleGlow}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onToggleGlow()}
      aria-label={t("Toggle room light", "បើក ឬបិទភ្លើងបន្ទប់")}
    >
      <style>{css}</style>
      <div className="rs-stage">
        <svg viewBox="-140 -36 680 254" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            {[
              ["rsSky", ["#06141a", "#0c2d2e", "#134e4a"]],
              ["rsWall", ["#fbf0dc", "#d8b98f"]],
              ["rsRoof", ["#fb7185", "#be123c"]],
              ["rsGround", ["#0f2f2b", "#061816"]],
            ].map(([id, colors]) => (
              <linearGradient key={id} id={id} x1="0" y1="0" x2={id === "rsWall" ? 1 : 0} y2="1">
                {colors.map((c, i) => (
                  <stop key={c} offset={i / (colors.length - 1)} stopColor={c} />
                ))}
              </linearGradient>
            ))}
            <linearGradient id="rsSpillGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fde68a" stopOpacity=".85" />
              <stop offset="1" stopColor="#fde68a" stopOpacity="0" />
            </linearGradient>
            <radialGradient id="rsMoonHalo">
              <stop offset="0" stopColor="#fde68a" stopOpacity=".4" />
              <stop offset="1" stopColor="#fde68a" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Sky and ground */}
          <rect x="-300" y="-40" width="1000" height="240" fill="url(#rsSky)" />
          <rect x="-300" y="198" width="1000" height="40" fill="url(#rsGround)" />
          <rect x="-300" y="199" width="1000" height="2.5" fill="#5eead4" opacity=".4" />

          {/* Aurora */}
          <g className="rs-aurora" fill="none" strokeLinecap="round">
            <path d="M-170 46C-40-30 90 70 220 14S440-20 570 40" stroke="#2dd4bf" strokeWidth="18" opacity=".2" />
            <path d="M-170 66C-20 4 110 92 260 40S450 20 570 72" stroke="#a78bfa" strokeWidth="11" opacity=".22" />
          </g>

          {/* Moon */}
          <circle cx="358" cy="-4" r="34" fill="url(#rsMoonHalo)" />
          <circle className="rs-moon" cx="358" cy="-4" r="14" fill="#fef08a" />

          {/* Clouds */}
          <g className="rs-cloud" opacity=".16" fill="#99f6e4">
            <path d="M-95 28Q-80 14-60 22Q-42 12-24 28Z" />
            <path d="M250 18Q262 6 278 14Q292 6 306 18Z" />
            <path d="M430 34Q446 20 464 28Q480 18 498 34Z" />
          </g>

          {/* Stars and shooting star */}
          {STARS.map(([x, y], i) => (
            <circle key={i} className="rs-star" style={{ animationDelay: `${(i % 8) * 0.32}s` }} cx={x} cy={y} r={i % 3 === 0 ? 2 : i % 2 === 0 ? 1.5 : 1.1} fill="#e6fffa" />
          ))}
          <g className="rs-shoot">
            <path d="M330-24L356-35" stroke="#e6fffa" strokeWidth="2" strokeLinecap="round" />
            <circle cx="330" cy="-24" r="2" fill="#fff" />
          </g>

          {/* Sky lanterns */}
          {[-90, -30, 265, 410, 480].map((x, i) => (
            <g key={x} transform={`translate(${x},170)`}>
              <g className="rs-lantern" style={{ animationDelay: `${-i * 2.6}s` }}>
                <circle r="16" fill="#fbbf24" opacity=".18" />
                <path d="M-6 -9H6L9 7H-9Z" fill="#fdba74" />
                <ellipse cy="7" rx="6" ry="2.5" fill="#fef08a" />
              </g>
            </g>
          ))}

          {/* Fireworks on move-in */}
          {[[-50, 30, "#fde68a"], [300, 14, "#fb7185"], [420, 50, "#5eead4"]].map(([x, y, color]) => (
            <g key={x} transform={`translate(${x},${y})`}>
              <g className="rs-anim rs-fire" stroke={color} strokeWidth="2.5" strokeLinecap="round">
                {Array.from({ length: 12 }, (_, i) => (
                  <path key={i} d="M0 -12V-30" transform={`rotate(${i * 30})`} />
                ))}
              </g>
            </g>
          ))}

          {/* Skyline */}
          <path d="M-160 200V142H-125V120H-90V152H-58V116H-24V146H20V200Z" fill="#0a2e2a" opacity=".75" />
          <path d="M250 200V132H278V112H308V146H332V96H364V126H404V148H442V108H476V136H540V200Z" fill="#0a2e2a" opacity=".85" />

          {/* Angkor Wat */}
          <path
            fill="#0f3d38"
            stroke="#5eead4"
            strokeOpacity=".35"
            d="M246 200V178H258V156Q258 140 265 130Q272 140 272 156V178H280V140Q280 122 289 108Q298 122 298 140V168H300V124Q300 100 312 80Q324 100 324 124V168H326V140Q326 122 335 108Q344 122 344 140V178H352V156Q352 140 359 130Q366 140 366 156V178H378V200Z"
          />

          {/* House */}
          <rect x="20" y="16" width="220" height="184" rx="8" fill="url(#rsWall)" />
          <path d="M4 24L130-28L256 24Z" fill="url(#rsRoof)" />
          <path d="M6 22L130-24L254 22" fill="none" stroke="#fecdd3" strokeWidth="1.5" opacity=".45" />
          <rect x="20" y="58" width="220" height="6" fill="#b08a5c" />
          {[36, 90, 144, 198].map((x, i) => (
            <g key={x}>
              <rect x={x} y="24" width="30" height="28" rx="5" fill={activeRoomGlow && i !== 2 ? "#fde68a" : "#1e3a38"} stroke="#7c5a3a" strokeWidth="2" />
              <path d={`M${x + 15} 24V52`} stroke="#7c5a3a" strokeWidth="1.5" />
            </g>
          ))}
          <rect className="rs-anim rs-home" x="144" y="24" width="30" height="28" rx="5" fill="#fde68a" />
          <rect x="36" y="68" width="46" height="46" rx="7" fill={activeRoomGlow ? "#fde68a" : "#0c201e"} stroke="#99f6e4" strokeWidth="2.2" />
          <path d="M59 68V114M36 91H82" stroke="#99f6e4" strokeWidth="1.5" />

          {/* Street lamp */}
          <path d="M384 200V104Q384 94 372 94" stroke="#94a3b8" strokeWidth="3.5" fill="none" />
          <path className="rs-lamp" d="M372 98L344 198H398Z" fill="#fde68a" opacity=".16" />
          <circle cx="371" cy="97" r="5" fill="#fef08a" />

          {/* Plants */}
          {[44, 72, 228].map((x) => (
            <g key={x}>
              <circle cx={x - 5} cy="180" r="8" fill="#0d9488" />
              <circle cx={x + 5} cy="178" r="9" fill="#14b8a6" />
              <path d={`M${x - 9} 184H${x + 9}L${x + 6} 200H${x - 6}Z`} fill="#c2673f" />
            </g>
          ))}

          {/* Door */}
          <rect x="150" y="70" width="64" height="130" fill={activeRoomGlow ? "#fcd34d" : "#061513"} />
          <g className="rs-anim rs-door">
            <rect x="150" y="70" width="64" height="130" fill="#8a5a3b" />
            <rect x="159" y="82" width="46" height="46" rx="4" fill="none" stroke="#6b4226" strokeWidth="2" />
            <rect x="159" y="140" width="46" height="48" rx="4" fill="none" stroke="#6b4226" strokeWidth="2" />
            <circle cx="204" cy="136" r="3.5" fill="#fcd34d" />
          </g>
          <rect x="150" y="70" width="64" height="130" fill="none" stroke="#99f6e4" strokeWidth="3" />
          <rect x="152" y="48" width="60" height="18" rx="9" fill="#0f2926" opacity=".82" />
          <text x="182" y="61" textAnchor="middle" fontSize="10" fontWeight="700" fill="#99f6e4">{t("Room 101", "បន្ទប់ ១០១")}</text>
          <path className="rs-anim rs-spill" d="M150 200H214L268 216H120Z" fill="url(#rsSpillGrad)" />

          {/* Two stunt motorbike riders (ក្មេងស្ទាវបង្ហោះម៉ូតូ ២ គ្រឿង) */}
          <g className="rs-wheelie-1">
            <WheelieMoto bikeColor="#ef4444" shirtColor="#facc15" helmetColor="#111827" />
          </g>
          <g className="rs-police">
            <PoliceMoto label={t("STOP!", "ឈប់សិន!")} />
          </g>
          <g className="rs-wheelie-2">
            <WheelieMoto bikeColor="#06b6d4" shirtColor="#f43f5e" helmetColor="#f8fafc" />
          </g>

          {/* Landlady */}
          <g transform="translate(120,200) scale(-1,1)">
            <Person shirt="#a78bfa" pants="#334155" hair="#2b1a12" long bow="rs-bow-landlady" />
          </g>

          {/* Tuk-tuk */}
          <g className="rs-anim rs-tuk">
            <path d="M22 -78Q60 -92 100 -76L98 -70H24Z" fill="#dc2626" />
            <path d="M30 -70V-30M92 -70V-26" stroke="#e2e8f0" strokeWidth="3" />
            {/* Passengers, hidden once they get off */}
            <g className="rs-anim rs-riders">
              {[[50, "#38bdf8", "#111827"], [76, "#fb7185", "#3b1d14"]].map(([x, shirt, hair]) => (
                <g key={x} transform={`translate(${x},0)`}>
                  <path d="M0 -30V-48" stroke={shirt} strokeWidth="16" strokeLinecap="round" />
                  <circle cx="0" cy="-60" r="9" fill={SKIN} />
                  <path d="M-10 -61Q-9 -73 1 -72Q11 -71 10 -56Q7 -66 -10 -61Z" fill={hair} />
                  <circle cx="-4" cy="-60" r="1.3" fill="#1f2937" />
                  <path d="M-6 -55Q-3 -53 0 -55" stroke="#9f4f3c" strokeWidth="1.2" fill="none" />
                </g>
              ))}
            </g>
            <path d="M24 -36H96Q104 -36 104 -24V-14H24Z" fill="#2563eb" />
            <path d="M24 -26H104" stroke="#fde047" strokeWidth="3" />
            <path d="M24 -18L4 -20L-4 -40H6M-4 -40L-8 -12" stroke="#cbd5e1" strokeWidth="4" fill="none" />
            {/* Driver (តាកុង): leg, body, head, helmet, arm on handlebar */}
            <path d="M16 -30L0 -32L-2 -16" stroke="#1e293b" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M16 -32L11 -55" stroke="#f97316" strokeWidth="15" strokeLinecap="round" />
            <circle cx="9" cy="-69" r="10" fill={SKIN} />
            <path d="M-2 -70Q-1 -84 10 -83Q21 -82 20 -68L14 -72H0Z" fill="#facc15" />
            <circle cx="4" cy="-68" r="1.5" fill="#1f2937" />
            <path d="M2 -63Q5 -61 8 -63" stroke="#9f4f3c" strokeWidth="1.3" fill="none" />
            <path d="M11 -53L4 -43L-5 -41" stroke={SKIN} strokeWidth="5" strokeLinecap="round" fill="none" />
            <path d="M12 -55L6 -46" stroke="#f97316" strokeWidth="7" strokeLinecap="round" />
            {[-8, 84].map((x) => (
              <g key={x}>
                <circle cx={x} cy="-11" r="11" fill="#0f172a" />
                <circle cx={x} cy="-11" r="4" fill="#94a3b8" />
              </g>
            ))}
          </g>

          {/* Couple with suitcase */}
          <g className="rs-anim rs-guest">
            <path d="M40-52L54-40" stroke="#cbd5e1" strokeWidth="2.5" />
            <rect x="48" y="-40" width="24" height="34" rx="5" fill="#f59e0b" />
            <path d="M55-40V-6M65-40V-6" stroke="#b45309" strokeWidth="1.5" />
            <circle cx="53" cy="-3" r="3" fill="#0f172a" />
            <circle cx="67" cy="-3" r="3" fill="#0f172a" />
            <Heart x={14} y={-136} size={0.85} className="rs-heart-1" />
            <Heart x={26} y={-148} size={0.65} className="rs-heart-2" />
            <g transform="translate(26,0)">
              <Person shirt="#fb7185" pants="#334155" hair="#3b1d14" long walking bow="rs-bow-guest" />
            </g>
            <Person shirt="#38bdf8" pants="#1e3a8a" hair="#111827" walking bow="rs-bow-guest" />
          </g>

          {/* Money */}
          <g className="rs-anim rs-money">
            <rect x="-14" y="-8" width="28" height="16" rx="3" fill="#10b981" stroke="#047857" strokeWidth="1.5" />
            <circle r="4" fill="#d1fae5" />
            <text y="3" textAnchor="middle" fontSize="7" fontWeight="800" fill="#065f46">$</text>
          </g>

          {/* Key */}
          <g className="rs-anim rs-key">
            <circle r="6" fill="none" stroke="#fbbf24" strokeWidth="3" />
            <path d="M6 0H19M14 0V6M18 0V5" stroke="#fbbf24" strokeWidth="3" />
          </g>

          {/* Frangipani petals */}
          {[30, 96, 262, 330, 420].map((x, i) => (
            <g key={x} transform={`translate(${x},-20)`}>
              <g className="rs-petal" style={{ animationDelay: `${-i * 1.9}s` }}>
                {[0, 72, 144, 216, 288].map((r) => (
                  <ellipse key={r} cy="-3.4" rx="2.3" ry="3.6" fill="#fff7ed" transform={`rotate(${r})`} />
                ))}
                <circle r="1.8" fill="#fbbf24" />
              </g>
            </g>
          ))}

          {/* Fireflies */}
          {[[18, 160], [96, 186], [258, 128], [352, 168], [412, 140]].map(([x, y], i) => (
            <g key={x} transform={`translate(${x},${y})`}>
              <g className="rs-fly" style={{ animationDelay: `${-i * 1.1}s` }}>
                <circle r="5" fill="#d9f99d" opacity=".22" />
                <circle r="1.8" fill="#ecfccb" />
              </g>
            </g>
          ))}

          {/* Confetti */}
          <g transform="translate(182,40)">
            {Array.from({ length: 18 }, (_, i) => {
              const a = (i / 18) * Math.PI * 2;
              const d = i % 2 ? 62 : 96;
              return (
                <rect
                  key={i}
                  className="rs-burst"
                  x="-2.5" y="-4" width="5" height="8" rx="1"
                  fill={["#fde68a", "#fb7185", "#5eead4", "#a78bfa"][i % 4]}
                  style={{ "--dx": `${Math.cos(a) * d}px`, "--dy": `${Math.sin(a) * d * 0.6}px` }}
                />
              );
            })}
          </g>

          {/* Moved in badge */}
          <g className="rs-anim rs-done">
            <rect x="108" y="12" width="148" height="28" rx="14" fill="#10b981" style={{ filter: "drop-shadow(0 6px 12px rgba(16,185,129,.45))" }} />
            <text x="182" y="30" textAnchor="middle" fontSize="11.2" fontWeight="700" fill="#fff">{t("✓ Moved in ♥", "✓ ចូលស្នាក់នៅហើយ ♥")}</text>
          </g>

          {/* Speech bubbles */}
          <Bubble x={306} width={162} className="rs-ask" text={t("Any room for a couple?", "មានបន្ទប់សម្រាប់គូសង្សាទេ?")} />
          <Bubble x={112} width={142} className="rs-hi" text={t("Hello! Welcome!", "ជម្រាបសួរ! សូមស្វាគមន៍")} />
          <Bubble x={300} width={150} className="rs-pay-txt" accent="#d1fae5" textColor="#065f46" text={t("Here is the deposit!", "នេះប្រាក់កក់បន្ទប់!")} />
          <Bubble x={112} width={140} className="rs-key-txt" accent="#fef3c7" textColor="#92400e" text={t("Here is your key!", "នេះសោរបន្ទប់!")} />
        </svg>
      </div>

      <div className="rs-footer">
        <span className="rs-pill">
          {activeRoomGlow ? <Sun size={12} /> : <Moon size={12} />}
          {activeRoomGlow ? t("Light On", "ភ្លើងបើក") : t("Light Off", "ភ្លើងបិទ")}
        </span>
      </div>
    </div>
  );
}