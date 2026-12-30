import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { X, Mail, Phone, AtSign, ShieldCheck, Calendar, Languages, LogOut } from "lucide-react";
import { resolveFileUrl } from "../api/axiosClient";

function safeText(val, fallback = "-") {
  if (val === null || val === undefined || val === "") return fallback;
  if (typeof val === "object") return val.name || val.title || fallback;
  return String(val);
}

function getFileUrl(path) {
  if (typeof path !== "string" || path.trim() === "") return "";
  const resolved = resolveFileUrl(path);
  return resolved && resolved !== "#" ? resolved : "";
}

function formatJoinedDate(raw, isEn) {
  if (!raw) return "-";
  const normalized = typeof raw === "string" ? raw.replace(" ", "T") : raw;
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return String(raw);
  if (!isEn) {
    const months = ["មករា", "កុម្ភៈ", "មីនា", "មេសា", "ឧសភា", "មិថុនា", "កក្កដា", "សីហា", "កញ្ញា", "តុលា", "វិច្ឆិកា", "ធ្នូ"];
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  }
  return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

const css = `
.upm-ov{position:fixed;inset:0;z-index:99999;display:flex;padding:16px;overflow-y:auto;background:rgba(6,22,20,.6);backdrop-filter:blur(8px);font-family:'Kantumruy Pro',system-ui,sans-serif}
.upm-card{--bg:#fff;--txt:#0f2926;--muted:#66807b;--line:#e4efec;--soft:#f5faf9;--teal:#0f766e;--tint:#def2ed;--red:#b91c1c;--red-bg:#fdecec;
  position:relative;margin:auto;width:100%;max-width:440px;max-height:calc(100dvh - 32px);display:flex;flex-direction:column;overflow:hidden;background:var(--bg);color:var(--txt);border-radius:24px;box-shadow:0 32px 80px -20px rgba(4,30,26,.5);animation:upm-in .22s ease-out}
.upm-card.dark{--bg:#122623;--txt:#e9f7f4;--muted:#93b1ab;--line:rgba(255,255,255,.09);--soft:rgba(255,255,255,.04);--teal:#5eead4;--tint:rgba(94,234,212,.14);--red:#fca5a5;--red-bg:rgba(252,165,165,.13)}
.upm-card *{box-sizing:border-box}
.upm-card button:focus-visible{outline:2px solid var(--teal);outline-offset:2px}
@keyframes upm-in{from{opacity:0;transform:translateY(12px) scale(.97)}}
.upm-scroll{overflow-y:auto;min-height:0;scrollbar-width:thin;scrollbar-color:var(--line) transparent}
.upm-banner{height:84px;background:radial-gradient(circle at 85% 0%,rgba(153,246,228,.4),transparent 50%),linear-gradient(120deg,#07201d,#0f766e 70%,#14a394)}
.upm-close{position:absolute;top:12px;right:12px;z-index:1;width:34px;height:34px;border:0;border-radius:50%;display:grid;place-items:center;cursor:pointer;color:#fff;background:rgba(255,255,255,.18)}
.upm-close:hover{background:rgba(255,255,255,.32)}
.upm-head{display:flex;align-items:flex-start;gap:14px;padding:0 20px 16px}
.upm-ava-wrap{position:relative;flex:none;margin-top:-34px}
.upm-ava{width:88px;height:88px;border-radius:24px;border:4px solid var(--bg);background:linear-gradient(var(--tint),var(--tint)),var(--bg);color:var(--teal);display:grid;place-items:center;object-fit:cover;font-size:32px;font-weight:700}
.upm-dot{position:absolute;right:-1px;bottom:-1px;width:18px;height:18px;border-radius:50%;border:3px solid var(--bg);background:#10b981}
.upm-dot.off{background:#94a3b8}
.upm-id{min-width:0;flex:1;padding-top:8px;text-align:left}
.upm-id h3{margin:0;font-size:19px;font-weight:700;line-height:1.5;color:var(--txt);overflow-wrap:anywhere}
.upm-badges{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}
.upm-pill{display:inline-flex;align-items:center;gap:5px;padding:2px 10px;border-radius:99px;font-size:12px;font-weight:600;text-transform:capitalize;background:var(--tint);color:var(--teal)}
.upm-pill.off{background:var(--red-bg);color:var(--red)}
.upm-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;padding:0 16px 16px}
.upm-row{display:flex;align-items:flex-start;gap:10px;padding:10px 12px;border:1px solid var(--line);border-radius:14px;background:var(--soft);min-width:0}
.upm-row.full{grid-column:1/-1}
.upm-ico{flex:none;margin-top:2px;color:var(--teal);display:flex}
.upm-txt{min-width:0;flex:1;text-align:left}
.upm-txt small{display:block;font-size:11.5px;color:var(--muted);line-height:1.6}
.upm-txt span{display:block;font-size:13.5px;font-weight:600;line-height:1.6;overflow-wrap:anywhere}
.upm-foot{flex:none;display:flex;justify-content:flex-end;gap:10px;padding:12px 16px;border-top:1px solid var(--line)}
.upm-btn{height:42px;padding:0 20px;border:1px solid var(--line);border-radius:12px;display:inline-flex;align-items:center;justify-content:center;gap:7px;cursor:pointer;font:inherit;font-size:13.5px;font-weight:600;background:var(--bg);color:var(--txt)}
.upm-btn.danger{border-color:transparent;background:var(--red-bg);color:var(--red)}
.upm-btn:hover{filter:brightness(.96)}
@media (max-width:420px){.upm-list{grid-template-columns:minmax(0,1fr)}.upm-btn{flex:1}}
@media (prefers-reduced-motion:reduce){.upm-card{animation:none}}
`;

export default function UserProfileModal({ open, onClose, user, isDark, lang = "km", onLogout }) {
  const [imgFailed, setImgFailed] = useState(false);
  const isEn = lang === "en";
  const imageUrl = getFileUrl(user?.image || user?.avatar || user?.photo || "");

  useEffect(() => {
    setImgFailed(false);
  }, [imageUrl, open]);

  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => e.key === "Escape" && onClose?.();
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const createdLabel = useMemo(
    () => formatJoinedDate(user?.created_at || user?.createdAt || user?.joined_at || "", isEn),
    [user, isEn],
  );

  if (!open || !user) return null;

  const displayName = safeText(
    isEn
      ? user.name_en || user.full_name || user.name_kh || user.username
      : user.name_kh || user.full_name || user.name_en || user.username,
    "User",
  );
  const isActive = user.status === "active" || user.is_active === 1 || user.is_active === true;

  const rows = [
    [Languages, isEn ? "Khmer / English Name" : "ឈ្មោះខ្មែរ / អង់គ្លេស", `${safeText(user.name_kh)} · ${safeText(user.name_en || user.full_name)}`, true],
    [AtSign, isEn ? "Username" : "ឈ្មោះអ្នកប្រើប្រាស់", safeText(user.username)],
    [Phone, isEn ? "Phone" : "លេខទូរស័ព្ទ", safeText(user.phone)],
    [Mail, isEn ? "Email" : "អ៊ីមែល", safeText(user.email), true],
    [Calendar, isEn ? "Joined Date" : "កាលបរិច្ឆេទបង្កើត", createdLabel, true],
  ];

  return createPortal(
    <div className="upm-ov" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <style>{css}</style>
      <div className={`upm-card ${isDark ? "dark" : ""}`} role="dialog" aria-modal="true" aria-labelledby="upm-name">
        <button type="button" className="upm-close" onClick={onClose} aria-label={isEn ? "Close" : "បិទ"} autoFocus>
          <X size={18} />
        </button>

        <div className="upm-scroll">
          <div className="upm-banner" />

          <div className="upm-head">
            <div className="upm-ava-wrap">
              {imageUrl && !imgFailed ? (
                <img className="upm-ava" src={imageUrl} alt={displayName} onError={() => setImgFailed(true)} />
              ) : (
                <div className="upm-ava">{displayName.charAt(0).toUpperCase()}</div>
              )}
              <span className={`upm-dot ${isActive ? "" : "off"}`} aria-hidden="true" />
            </div>
            <div className="upm-id">
              <h3 id="upm-name">{displayName}</h3>
              <div className="upm-badges">
                <span className="upm-pill">
                  <ShieldCheck size={13} />
                  {safeText(user.role, "staff")}
                </span>
                <span className={`upm-pill ${isActive ? "" : "off"}`}>
                  {isActive ? (isEn ? "Active" : "សកម្ម") : isEn ? "Inactive" : "ផ្អាក"}
                </span>
              </div>
            </div>
          </div>

          <div className="upm-list">
            {rows.map(([Icon, label, value, full]) => (
              <div className={`upm-row ${full ? "full" : ""}`} key={label}>
                <span className="upm-ico">
                  <Icon size={16} />
                </span>
                <div className="upm-txt">
                  <small>{label}</small>
                  <span>{value}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="upm-foot">
          <button type="button" className="upm-btn" onClick={onClose}>
            {isEn ? "Close" : "បិទ"}
          </button>
          <button
            type="button"
            className="upm-btn danger"
            onClick={() => {
              onClose?.();
              onLogout?.();
            }}
          >
            <LogOut size={16} />
            {isEn ? "Logout" : "ចាកចេញ"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}