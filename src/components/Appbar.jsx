import { useEffect, useMemo, useRef, useState } from "react";
import {
  Menu,
  Moon,
  Sun,
  LogOut,
  ChevronDown,
  Mail,
  Phone,
  AtSign,
  ShieldCheck,
  Calendar,
  Languages,
  User,
  X,
  Bell,
  BellOff,
  CheckCheck,
  Clock,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import axiosClient, { resolveFileUrl } from "../api/axiosClient";
import { useTranslate, formatDateAndTime } from "../utils/translate";
import UserProfileModal from '../components/UserProfileModal';
function safeRoleText(role, fallback = "staff") {
  if (!role) return fallback;
  if (typeof role === "object") return role.name || role.title || fallback;
  return String(role);
}

function safeText(val, fallback = "-") {
  if (val === null || val === undefined || val === "") return fallback;
  if (typeof val === "object") return val.name || val.title || fallback;
  return String(val);
}

function readStoredUser() {
  try {
    const raw = localStorage.getItem("user");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.user ?? parsed ?? null;
  } catch {
    return null;
  }
}

function getFileUrl(path) {
  if (typeof path !== "string" || path.trim() === "") return "";
  const resolved = resolveFileUrl(path);
  return resolved && resolved !== "#" ? resolved : "";
}

function CambodiaFlag() {
  return (
    <svg
      width="18"
      height="12"
      viewBox="0 0 30 20"
      aria-hidden="true"
      style={{ borderRadius: 2, flex: "none", display: "block" }}
    >
      <rect width="30" height="20" fill="#032EA1" />
      <rect y="5" width="30" height="10" fill="#E00025" />
      <path
        d="M9 14h12v-1.2h-1.2v-2h-1.5V9.2h-1.1V7.6h-1V6.5h-2.4v1.1h-1v1.6h-1.1v1.6H10.2v2H9V14Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

function UsUkFlag() {
  return (
    <svg
      width="18"
      height="12"
      viewBox="0 0 30 20"
      aria-hidden="true"
      style={{ borderRadius: 2, flex: "none", display: "block" }}
    >
      <rect width="30" height="20" fill="#B22234" />
      <rect y="2.8" width="30" height="2.2" fill="#FFFFFF" />
      <rect y="7.2" width="30" height="2.2" fill="#FFFFFF" />
      <rect y="11.6" width="30" height="2.2" fill="#FFFFFF" />
      <rect y="16" width="30" height="2.2" fill="#FFFFFF" />
      <rect width="13" height="11" fill="#3C3B6E" />
      <circle cx="3.5" cy="3" r="0.8" fill="#FFFFFF" />
      <circle cx="6.5" cy="3" r="0.8" fill="#FFFFFF" />
      <circle cx="9.5" cy="3" r="0.8" fill="#FFFFFF" />
      <circle cx="5" cy="5.5" r="0.8" fill="#FFFFFF" />
      <circle cx="8" cy="5.5" r="0.8" fill="#FFFFFF" />
      <circle cx="3.5" cy="8" r="0.8" fill="#FFFFFF" />
      <circle cx="6.5" cy="8" r="0.8" fill="#FFFFFF" />
      <circle cx="9.5" cy="8" r="0.8" fill="#FFFFFF" />
    </svg>
  );
}

function Avatar({ url, failed, onFail, name, initial, className = "" }) {
  return url && !failed ? (
    <img
      className={`ab-avatar ${className}`}
      src={url}
      alt={String(name)}
      onError={onFail}
    />
  ) : (
    <div className={`ab-avatar ${className}`}>{initial}</div>
  );
}

const css = `
@import url('https://fonts.googleapis.com/css2?family=Kantumruy+Pro:wght@400;500;600;700&display=swap');

.ab {
  --bg: rgba(255,255,255,.92);
  --ink: #1e293b;
  --muted: #64748b;
  --line: #e2e8f0;
  --fill: #f1f5f9;
  --fill-h: #e2e8f0;
  --teal: #0f766e;
  --teal-soft: #e6f6f3;
  --amber: #b45309;
  --amber-soft: #fef3c7;
  --pop: #ffffff;
  --danger: #dc2626;
  --danger-bg: #fee2e2;
  --online: #10b981;
  --shadow: 0 14px 34px -8px rgba(15, 23, 42, .14), 0 2px 6px rgba(15, 23, 42, .05);

  position: sticky;
  top: 0;
  z-index: 40;
  height: 64px;
  padding: 0 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  background: var(--bg);
  color: var(--ink);
  border-bottom: 1px solid var(--line);
  -webkit-backdrop-filter: saturate(1.5) blur(12px);
  backdrop-filter: saturate(1.5) blur(12px);
  font-family: 'Kantumruy Pro', system-ui, sans-serif;
  text-align: left;
  transition: background-color .2s ease, border-color .2s ease;
}

.ab.dark {
  --bg: rgba(21, 27, 32, .92);
  --ink: #f1f5f9;
  --muted: #94a3b8;
  --line: rgba(255, 255, 255, .1);
  --fill: rgba(255, 255, 255, .07);
  --fill-h: rgba(255, 255, 255, .12);
  --teal: #5eead4;
  --teal-soft: rgba(94, 234, 212, .14);
  --amber: #fcd34d;
  --amber-soft: rgba(252, 211, 77, .14);
  --pop: #1e252b;
  --danger: #fca5a5;
  --danger-bg: rgba(252, 165, 165, .14);
  --online: #34d399;
  --shadow: 0 18px 40px -10px rgba(0, 0, 0, .55);
}

.ab *, .ab *::before, .ab *::after { box-sizing: border-box; }
:where(.ab) button { font: inherit; color: inherit; }
.ab button:focus-visible { outline: 2px solid var(--teal); outline-offset: 2px; }

.ab-left { display: flex; align-items: center; gap: 14px; min-width: 0; }
.ab-right { display: flex; align-items: center; gap: 10px; }

/* Menu toggle */
.ab-menu-btn {
  width: 38px; height: 38px; border: 1px solid var(--line); border-radius: 10px; padding: 0;
  background: var(--pop); color: var(--ink); cursor: pointer;
  display: grid; place-items: center;
  transition: background .15s, color .15s, border-color .15s;
}
.ab-menu-btn:hover {
  background: var(--teal-soft);
  border-color: var(--teal);
  color: var(--teal);
}

/* Date + live clock */
.ab-date { display: flex; flex-direction: column; gap: 2px; line-height: 1.25; min-width: 0; }
.ab-date b { font-size: 14px; font-weight: 700; color: var(--ink); }
.ab-date-sub { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--muted); }
.ab-time {
  display: inline-flex; align-items: center; gap: 5px;
  padding: 2px 8px; border-radius: 999px;
  background: var(--teal-soft); color: var(--teal);
  font-size: 11.5px; font-weight: 600;
  font-variant-numeric: tabular-nums; white-space: nowrap;
}
.ab-live-dot {
  width: 6px; height: 6px; border-radius: 50%; background: var(--teal);
  animation: ab-blink 1.6s ease-in-out infinite;
}
@keyframes ab-blink { 0%, 100% { opacity: 1; } 50% { opacity: .35; } }

/* Tool cluster: language, notifications, theme */
.ab-tools {
  display: flex; align-items: center; gap: 2px; padding: 3px;
  background: var(--fill); border: 1px solid var(--line); border-radius: 12px;
}
.ab-icon {
  position: relative; width: 34px; height: 34px; border: 0; border-radius: 9px; padding: 0;
  background: transparent; color: var(--ink); cursor: pointer;
  display: grid; place-items: center;
  transition: background .15s, color .15s, box-shadow .15s;
}
.ab-icon:hover, .ab-icon[aria-expanded="true"] {
  background: var(--pop); color: var(--teal);
  box-shadow: 0 1px 3px rgba(0, 0, 0, .08);
}
.ab-lang {
  height: 34px; padding: 0 10px 0 8px; border: 0; border-radius: 9px;
  background: transparent; color: var(--ink); cursor: pointer;
  display: inline-flex; align-items: center; gap: 6px;
  font-size: 12px; font-weight: 600;
  transition: background .15s, color .15s, box-shadow .15s;
}
.ab-lang:hover {
  background: var(--pop); color: var(--teal);
  box-shadow: 0 1px 3px rgba(0, 0, 0, .08);
}
.ab-tools-sep { width: 1px; height: 18px; background: var(--line); margin: 0 2px; }

.ab-badge-dot {
  position: absolute; top: 1px; right: 1px;
  min-width: 16px; height: 16px; padding: 0 4px;
  border-radius: 999px; background: var(--danger); color: #fff;
  box-shadow: 0 0 0 2px var(--fill);
  font-size: 10px; font-weight: 700; line-height: 16px; text-align: center;
}
.ab.dark .ab-badge-dot { color: #0f172a; }

/* Popovers */
.ab-notif, .ab-user { position: relative; }
.ab-pop {
  position: absolute; right: 0; top: calc(100% + 10px);
  background: var(--pop); border: 1px solid var(--line); border-radius: 14px;
  box-shadow: var(--shadow); overflow: hidden;
  animation: ab-in .15s ease-out; transform-origin: top right;
}
@keyframes ab-in {
  from { opacity: 0; transform: translateY(-6px) scale(.98); }
  to { opacity: 1; transform: none; }
}

/* Notifications */
.ab-notif-menu { width: 340px; max-width: calc(100vw - 24px); }
.ab-notif-head {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding: 12px 14px; border-bottom: 1px solid var(--line);
}
.ab-notif-head b { font-size: 13.5px; font-weight: 700; display: inline-flex; align-items: center; gap: 6px; }
.ab-count {
  padding: 1px 7px; border-radius: 999px;
  background: var(--teal); color: #fff; font-size: 11px; font-weight: 700;
}
.ab.dark .ab-count { color: #062f2a; }
.ab-notif-btn {
  display: inline-flex; align-items: center; gap: 4px;
  border: 0; background: transparent; color: var(--teal);
  font-size: 12px; font-weight: 600; cursor: pointer; padding: 4px 8px; border-radius: 8px;
}
.ab-notif-btn:hover { background: var(--fill); }
.ab-notif-list { max-height: 320px; overflow-y: auto; padding: 6px; display: flex; flex-direction: column; gap: 2px; }
.ab-notif-item {
  width: 100%; border: 0; border-radius: 10px; padding: 9px 10px;
  background: transparent; cursor: pointer; text-align: left;
  display: flex; align-items: flex-start; gap: 10px; transition: background .15s;
}
.ab-notif-item:hover { background: var(--fill); }
.ab-notif-item.unread { background: var(--teal-soft); }
.ab-notif-ico {
  width: 32px; height: 32px; border-radius: 9px; flex: none;
  display: grid; place-items: center; background: var(--fill); color: var(--muted);
}
.ab-notif-item.unread .ab-notif-ico { background: var(--teal); color: #fff; }
.ab.dark .ab-notif-item.unread .ab-notif-ico { color: #062f2a; }
.ab-notif-body { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 2px; }
.ab-notif-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.ab-notif-title { font-size: 12.5px; font-weight: 700; }
.ab-notif-time { font-size: 11px; color: var(--muted); white-space: nowrap; }
.ab-notif-msg { font-size: 12px; color: var(--muted); line-height: 1.4; }
.ab-notif-empty {
  padding: 28px 12px; text-align: center; font-size: 12.5px; color: var(--muted);
  display: flex; flex-direction: column; align-items: center; gap: 8px;
}

/* User profile */
.ab-trigger {
  display: flex; align-items: center; gap: 9px;
  padding: 3px 11px 3px 3px; border: 1px solid var(--line); border-radius: 999px;
  background: var(--pop); cursor: pointer; text-align: left;
  transition: background .15s, border-color .15s, box-shadow .15s;
}
.ab-trigger:hover, .ab-trigger[aria-expanded="true"] {
  border-color: var(--teal); box-shadow: 0 0 0 3px var(--teal-soft);
}
.ab-ava { position: relative; flex: none; display: block; }
.ab-ava::after {
  content: ''; position: absolute; right: 0; bottom: 0;
  width: 9px; height: 9px; border-radius: 50%;
  background: var(--online); box-shadow: 0 0 0 2px var(--pop);
}
.ab-avatar {
  width: 34px; height: 34px; border-radius: 50%; flex: none; object-fit: cover;
  display: grid; place-items: center;
  background: var(--teal-soft); color: var(--teal); font-weight: 700; font-size: 13.5px;
}
.ab-who { line-height: 1.25; min-width: 0; }
.ab-who b {
  display: block; font-size: 13px; font-weight: 700;
  max-width: 135px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.ab-role {
  display: inline-block; padding: 0 7px; border-radius: 999px;
  font-size: 10.5px; font-weight: 600; text-transform: capitalize;
  background: var(--amber-soft); color: var(--amber);
}
.ab-chev { color: var(--muted); transition: transform .2s; flex: none; }
.ab-trigger[aria-expanded="true"] .ab-chev { transform: rotate(180deg); }

.ab-menu { width: 265px; padding-bottom: 6px; }
.ab-head {
  display: flex; align-items: center; gap: 11px; padding: 14px;
  border-bottom: 1px solid var(--line); margin-bottom: 6px;
}
.ab-head .ab-avatar { width: 42px; height: 42px; font-size: 17px; }
.ab-head b { display: block; font-size: 14px; }
.ab-mail { display: flex; align-items: center; gap: 5px; font-size: 12px; color: var(--muted); margin-top: 2px; word-break: break-all; }
.ab-item {
  width: calc(100% - 12px); margin: 0 6px 2px; display: flex; align-items: center; gap: 9px;
  padding: 9px 10px; border: 0; border-radius: 9px; background: transparent;
  cursor: pointer; font-size: 13px; font-weight: 600; text-align: left;
  transition: background .15s;
}
.ab-item:hover { background: var(--fill); }
.ab-item.danger { color: var(--danger); }
.ab-item.danger:hover { background: var(--danger-bg); }

/* Profile Modal */
.ab-modal-ov {
  position: fixed; inset: 0; z-index: 80;
  background: rgba(10, 26, 24, .52);
  backdrop-filter: blur(4px);
  display: grid; place-items: center; padding: 16px;
}
.ab-modal {
  width: 100%; max-width: 420px;
  background: var(--pop); color: var(--ink);
  border: 1px solid var(--line); border-radius: 20px;
  box-shadow: var(--shadow); overflow: hidden;
  animation: ab-in .16s ease-out;
}
.ab-modal-banner {
  height: 84px;
  background: linear-gradient(135deg, #0b211f 0%, #0f766e 60%, #14b8a6 100%);
  padding: 12px 14px; display: flex; justify-content: flex-end; align-items: flex-start;
}
.ab-modal-close {
  width: 32px; height: 32px; border-radius: 10px;
  border: 1px solid rgba(255,255,255,.28);
  background: rgba(11, 33, 31, .45); color: #fff;
  display: grid; place-items: center; cursor: pointer;
}
.ab-modal-close:hover { background: rgba(11, 33, 31, .75); }
.ab-modal-head {
  padding: 0 20px 14px; margin-top: -38px;
  display: flex; align-items: flex-end; gap: 14px;
}
.ab-modal-head .ab-avatar {
  width: 74px; height: 74px; font-size: 26px; border-radius: 20px;
  border: 3px solid var(--pop); box-shadow: 0 8px 20px rgba(0,0,0,.15);
}
.ab-modal-id { min-width: 0; flex: 1; padding-bottom: 2px; }
.ab-modal-id h3 { margin: 0; font-size: 18px; font-weight: 700; line-height: 1.25; }
.ab-modal-badges { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
.ab-pill {
  display: inline-flex; align-items: center; gap: 5px;
  padding: 2px 9px; border-radius: 999px; font-size: 11.5px; font-weight: 600;
  text-transform: capitalize;
}
.ab-pill.role { background: var(--amber-soft); color: var(--amber); }
.ab-pill.on { background: var(--teal-soft); color: var(--teal); }
.ab-pill.off { background: var(--danger-bg); color: var(--danger); }
.ab-modal-body { padding: 4px 20px 18px; display: flex; flex-direction: column; gap: 8px; }
.ab-info-row {
  display: flex; align-items: center; gap: 11px;
  padding: 10px 12px; border-radius: 12px;
  background: var(--fill); border: 1px solid var(--line);
}
.ab-info-row svg { color: var(--teal); flex: none; }
.ab-info-row small { display: block; font-size: 11px; color: var(--muted); }
.ab-info-row span { display: block; font-size: 13.5px; font-weight: 600; word-break: break-all; }
.ab-modal-foot {
  display: flex; justify-content: space-between; align-items: center; gap: 10px;
  padding: 12px 20px; border-top: 1px solid var(--line); background: var(--fill);
}
.ab-modal-btn {
  height: 36px; padding: 0 14px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--pop); color: var(--ink); font-size: 13px; font-weight: 600;
  cursor: pointer; display: inline-flex; align-items: center; gap: 7px;
}
.ab-modal-btn.danger { border-color: transparent; background: var(--danger-bg); color: var(--danger); }

@media (max-width: 860px) {
  .ab { padding: 0 12px; gap: 8px; }
  .ab-who, .ab-chev { display: none; }
  .ab-trigger { padding: 3px; }
  .ab-right { gap: 8px; }
}
@media (max-width: 560px) {
  .ab-date-sub > span:not(.ab-time), .ab-date b { display: none; }
  .ab-lang span { display: none; }
  .ab-lang { padding: 0 8px; }
}
@media (prefers-reduced-motion: reduce) {
  .ab * { transition: none !important; animation: none !important; }
}
`;

export default function Appbar({
  onToggleSidebar,
  isDark,
  onToggleTheme,
  user,
  notifications,
}) {
  const navigate = useNavigate();
  const { lang, toggleLang, t, dict, p } = useTranslate("appbar");
  const isEn = lang === "en";

  const hasExternalNotifs =
    Array.isArray(notifications) && notifications.length > 0;
  const fallbackUserLabel = p.defaultUser || "User";
  const fallbackRoleLabel = p.defaultRole || "staff";

  const [storedUser, setStoredUser] = useState(() => readStoredUser());
  const [imgError, setImgError] = useState(false);
  const [open, setOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [readIds, setReadIds] = useState(() => new Set());

  const menuRef = useRef(null);
  const notifRef = useRef(null);

  useEffect(() => {
    const syncUser = () => setStoredUser(readStoredUser());
    window.addEventListener("storage", syncUser);
    window.addEventListener("auth-user-updated", syncUser);
    return () => {
      window.removeEventListener("storage", syncUser);
      window.removeEventListener("auth-user-updated", syncUser);
    };
  }, []);

  const currentUser = user || storedUser;

  const items = useMemo(() => {
    const source = hasExternalNotifs ? notifications : dict.notifItems || [];
    return source.map((n) => ({
      ...n,
      read: Boolean(n.read || readIds.has(n.id)),
    }));
  }, [hasExternalNotifs, notifications, dict.notifItems, readIds]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const dateTime = useMemo(() => formatDateAndTime(now, lang), [now, lang]);

  const rawName = isEn
    ? currentUser?.name_en ||
      currentUser?.full_name ||
      currentUser?.name_kh ||
      currentUser?.username
    : currentUser?.name_kh ||
      currentUser?.full_name ||
      currentUser?.name_en ||
      currentUser?.username;

  const displayName =
    typeof rawName === "object" && rawName !== null
      ? rawName.name || fallbackUserLabel
      : rawName || fallbackUserLabel;

  const displayRole = safeRoleText(currentUser?.role, fallbackRoleLabel);
  const email = typeof currentUser?.email === "string" ? currentUser.email : "";

  const rawImage =
    currentUser?.image ||
    currentUser?.avatar ||
    currentUser?.photo ||
    currentUser?.profile_image ||
    "";
  const imageUrl = getFileUrl(rawImage);

  const unreadCount = items.filter((n) => !n.read).length;

  useEffect(() => {
    setImgError(false);
  }, [imageUrl, profileOpen]);

  useEffect(() => {
    if (!open && !notifOpen && !profileOpen) return undefined;
    const onDown = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target))
        setOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target))
        setNotifOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, notifOpen, profileOpen]);

  function handleMarkAllRead() {
    setReadIds(new Set(items.map((n) => n.id)));
  }

  function handleSelectNotification(item) {
    setReadIds((prev) => new Set(prev).add(item.id));
    setNotifOpen(false);
    if (item.to) {
      navigate(item.to);
    }
  }

  async function handleLogout() {
    setOpen(false);
    setProfileOpen(false);
    const { isConfirmed } = await Swal.fire({
      title: t("logoutTitle"),
      text: t("logoutText"),
      icon: "question",
      showCancelButton: true,
      confirmButtonText: t("logoutConfirm"),
      cancelButtonText: t("cancel"),
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#0f766e",
    });
    if (!isConfirmed) return;

    const refreshToken = localStorage.getItem("refresh_token");
    try {
      await axiosClient.post("/auth/logout", { refreshToken });
    } catch {
      // ignore logout error
    } finally {
      localStorage.removeItem("auth_token");
      localStorage.removeItem("refresh_token");
      localStorage.removeItem("user");
      setStoredUser(null);
      window.dispatchEvent(new Event("auth-user-updated"));
      navigate("/login");
    }
  }

  const initial = String(displayName).charAt(0).toUpperCase();
  const avatarProps = {
    url: imageUrl,
    failed: imgError,
    onFail: () => setImgError(true),
    name: displayName,
    initial,
  };

  const isActive =
    currentUser?.status === "active" ||
    currentUser?.is_active === 1 ||
    currentUser?.is_active === true;

  const createdLabel = currentUser?.created_at
    ? new Date(currentUser.created_at).toLocaleDateString(
        isEn ? "en-US" : "km-KH",
        {
          year: "numeric",
          month: "short",
          day: "numeric",
        },
      )
    : "-";

  return (
    <header className={`ab ${isDark ? "dark" : ""}`}>
      <style>{css}</style>

      <div className="ab-left">
        <button
          className="ab-menu-btn"
          onClick={onToggleSidebar}
          aria-label={t("toggleSidebar")}
        >
          <Menu size={18} strokeWidth={1.9} />
        </button>
        <div className="ab-date">
          <b>{dateTime.weekday}</b>
          <div className="ab-date-sub">
            <span>{dateTime.fullDate}</span>
            <span className="ab-time">
              <span className="ab-live-dot" aria-hidden="true" />
              <Clock size={11.5} />
              {dateTime.timeText}
            </span>
          </div>
        </div>
      </div>

      <div className="ab-right">
        <div className="ab-tools">
          <button
            type="button"
            className="ab-lang"
            onClick={toggleLang}
            title={t("switchLanguage")}
            aria-label={t("switchLanguage")}
          >
            {lang === "km" ? <CambodiaFlag /> : <UsUkFlag />}
            <span>
              {lang === "km" ? p.langKm || "ខ្មែរ" : p.langEn || "EN"}
            </span>
          </button>

          <span className="ab-tools-sep" />

          <div className="ab-notif" ref={notifRef}>
            <button
              type="button"
              className="ab-icon"
              onClick={() => {
                setNotifOpen((v) => !v);
                setOpen(false);
              }}
              aria-haspopup="menu"
              aria-expanded={notifOpen}
              title={t("notifications")}
              aria-label={t("notifications")}
            >
              <Bell size={17} strokeWidth={1.9} />
              {unreadCount > 0 && (
                <span className="ab-badge-dot">{unreadCount}</span>
              )}
            </button>

            {notifOpen && (
              <div className="ab-pop ab-notif-menu" role="menu">
                <div className="ab-notif-head">
                  <b>
                    {t("notifications")}
                    {unreadCount > 0 && (
                      <span className="ab-count">
                        {unreadCount} {t("newLabel")}
                      </span>
                    )}
                  </b>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      className="ab-notif-btn"
                      onClick={handleMarkAllRead}
                    >
                      <CheckCheck size={14} />
                      {t("markAllRead")}
                    </button>
                  )}
                </div>

                <div className="ab-notif-list">
                  {items.length > 0 ? (
                    items.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        role="menuitem"
                        className={`ab-notif-item ${!n.read ? "unread" : ""}`}
                        onClick={() => handleSelectNotification(n)}
                      >
                        <span className="ab-notif-ico">
                          <Bell size={15} />
                        </span>
                        <span className="ab-notif-body">
                          <span className="ab-notif-top">
                            <span className="ab-notif-title">{n.title}</span>
                            <span className="ab-notif-time">
                              {n.timeAgo || dateTime.timeText}
                            </span>
                          </span>
                          <span className="ab-notif-msg">{n.message}</span>
                        </span>
                      </button>
                    ))
                  ) : (
                    <div className="ab-notif-empty">
                      <BellOff size={22} />
                      {t("noNotifications")}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            className="ab-icon"
            onClick={onToggleTheme}
            title={t("switchTheme")}
            aria-label={t("switchTheme")}
          >
            {isDark ? (
              <Sun size={17} strokeWidth={1.9} />
            ) : (
              <Moon size={17} strokeWidth={1.9} />
            )}
          </button>
        </div>

        <div className="ab-user" ref={menuRef}>
          <button
            type="button"
            className="ab-trigger"
            onClick={() => {
              setOpen((v) => !v);
              setNotifOpen(false);
            }}
            aria-haspopup="menu"
            aria-expanded={open}
          >
            <span className="ab-ava">
              <Avatar {...avatarProps} />
            </span>
            <span className="ab-who">
              <b>{String(displayName)}</b>
              <span className="ab-role">{displayRole}</span>
            </span>
            <ChevronDown size={15} className="ab-chev" />
          </button>

          {open && (
            <div className="ab-pop ab-menu" role="menu">
              <div className="ab-head">
                <span className="ab-ava">
                  <Avatar {...avatarProps} />
                </span>
                <div style={{ minWidth: 0 }}>
                  <b>{String(displayName)}</b>
                  <span className="ab-role">{displayRole}</span>
                  {email ? (
                    <span className="ab-mail">
                      <Mail size={12} />
                      {email}
                    </span>
                  ) : null}
                </div>
              </div>
              <button
                type="button"
                className="ab-item"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  setProfileOpen(true);
                }}
              >
                <User size={16} />
                {isEn ? "View Profile" : "មើលព័ត៌មានគណនី"}
              </button>
              <button
                type="button"
                className="ab-item danger"
                role="menuitem"
                onClick={handleLogout}
              >
                <LogOut size={16} />
                {t("logout")}
              </button>
            </div>
          )}
        </div>
      </div>

      <UserProfileModal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        user={currentUser && { ...currentUser, image: rawImage }}
        isDark={isDark}
        lang={lang}
        onLogout={handleLogout}
      />
    </header>
  );
}
