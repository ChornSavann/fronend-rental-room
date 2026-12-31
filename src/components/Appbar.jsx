import { useEffect, useMemo, useRef, useState } from "react";
import {
  Menu,
  Moon,
  Sun,
  LogOut,
  ChevronDown,
  Mail,
  User,
  Bell,
  BellOff,
  CheckCheck,
  Clock,
  Wifi,
  WifiOff,
  Search,
  X,
  RefreshCw,
  Eye,
  EyeOff,
  Lock,
  Plus,
  Maximize2,
  Minimize2,
  FileText,
  CreditCard,
  UserPlus,
  Wallet,
  AlertTriangle,
  DoorOpen,
  FileSignature,
  DollarSign,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import axiosClient, { resolveFileUrl } from "../api/axiosClient";
import { useTranslate, formatDateAndTime } from "../utils/translate";
import UserProfileModal from "../components/UserProfileModal";
import wifiService from "../services/wifiService";
import notificationService from "../services/notificationService";
import { listContracts } from "../services/contractService";
import { listTenantRoomDetails } from "../services/tenantRoomDetailService";
function safeRoleText(role, fallback = "staff") {
  if (!role) return fallback;
  if (typeof role === "object") return role.name || role.title || fallback;
  return String(role);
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

function readStoredExchangeRate(fallback = 4100) {
  try {
    const v = Number(localStorage.getItem("exchange_rate"));
    return Number.isFinite(v) && v > 0 ? v : fallback;
  } catch {
    return fallback;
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

function TelegramIcon({ size = 15 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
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
  --telegram: #229ED9;
  --shadow: 0 14px 34px -8px rgba(15, 23, 42, .14), 0 2px 6px rgba(15, 23, 42, .05);

  position: sticky;
  top: 0;
  z-index: 40;
  height: 64px;
  padding: 0 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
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
  --bg: rgba(15, 33, 30, .92);
  --ink: #f1f5f9;
  --muted: #8aa39e;
  --line: rgba(94, 234, 212, .14);
  --fill: rgba(255, 255, 255, .06);
  --fill-h: rgba(255, 255, 255, .11);
  --teal: #5eead4;
  --teal-soft: rgba(94, 234, 212, .14);
  --amber: #fcd34d;
  --amber-soft: rgba(252, 211, 77, .14);
  --pop: #132925;
  --danger: #fca5a5;
  --danger-bg: rgba(252, 165, 165, .14);
  --online: #34d399;
  --telegram: #38bdf8;
  --shadow: 0 18px 40px -10px rgba(0, 0, 0, .55);
}

.ab *, .ab *::before, .ab *::after { box-sizing: border-box; }
:where(.ab) button, :where(.ab) a { font: inherit; color: inherit; }
.ab button:focus-visible, .ab a:focus-visible { outline: 2px solid var(--teal); outline-offset: 2px; }

/* Custom Thin & Modern Scrollbar */
.ab-notif-list,
.ab-wifi-list,
.ab-search-menu {
  scrollbar-width: thin;
  scrollbar-color: rgba(100, 116, 139, 0.3) transparent;
}
.ab.dark .ab-notif-list,
.ab.dark .ab-wifi-list,
.ab.dark .ab-search-menu {
  scrollbar-color: rgba(94, 234, 212, 0.25) transparent;
}
.ab-notif-list::-webkit-scrollbar,
.ab-wifi-list::-webkit-scrollbar,
.ab-search-menu::-webkit-scrollbar {
  width: 5px;
  height: 5px;
}
.ab-notif-list::-webkit-scrollbar-track,
.ab-wifi-list::-webkit-scrollbar-track,
.ab-search-menu::-webkit-scrollbar-track {
  background: transparent;
}
.ab-notif-list::-webkit-scrollbar-thumb,
.ab-wifi-list::-webkit-scrollbar-thumb,
.ab-search-menu::-webkit-scrollbar-thumb {
  background: rgba(100, 116, 139, 0.28);
  border-radius: 999px;
}
.ab-notif-list::-webkit-scrollbar-thumb:hover,
.ab-wifi-list::-webkit-scrollbar-thumb:hover,
.ab-search-menu::-webkit-scrollbar-thumb:hover {
  background: rgba(100, 116, 139, 0.5);
}
.ab.dark .ab-notif-list::-webkit-scrollbar-thumb,
.ab.dark .ab-wifi-list::-webkit-scrollbar-thumb,
.ab.dark .ab-search-menu::-webkit-scrollbar-thumb {
  background: rgba(94, 234, 212, 0.22);
}
.ab.dark .ab-notif-list::-webkit-scrollbar-thumb:hover,
.ab.dark .ab-wifi-list::-webkit-scrollbar-thumb:hover,
.ab.dark .ab-search-menu::-webkit-scrollbar-thumb:hover {
  background: rgba(94, 234, 212, 0.4);
}

.ab-left { display: flex; align-items: center; gap: 12px; min-width: 0; flex-shrink: 0; }
.ab-center { display: flex; align-items: center; gap: 8px; flex: 1; justify-content: center; min-width: 0; }
.ab-right { display: flex; align-items: center; gap: 10px; flex-shrink: 0; }

/* Search box + dropdown (Fixed & Clean) */
.ab-search-wrap {
  position: relative;
  flex: 1;
  max-width: 310px;
  min-width: 150px;
}
.ab-search {
  position: relative;
  display: flex;
  align-items: center;
}
.ab-search-ico {
  position: absolute;
  left: 12px;
  color: var(--muted);
  pointer-events: none;
  z-index: 2;
}
.ab-search input {
  width: 100%;
  height: 36px;
  padding: 0 58px 0 36px !important;
  margin: 0 !important;
  border: 1px solid var(--line) !important;
  border-radius: 10px !important;
  background: var(--fill) !important;
  color: var(--ink) !important;
  font: inherit;
  font-size: 12.5px !important;
  line-height: 36px !important;
  outline: none !important;
  box-shadow: none !important;
  transition: border-color .15s, background .15s, box-shadow .15s;
}
.ab-search input::placeholder {
  color: var(--muted);
  opacity: 0.9;
}
.ab-search input:focus {
  border-color: var(--teal) !important;
  background: var(--pop) !important;
  box-shadow: 0 0 0 3px var(--teal-soft) !important;
}
.ab-search-kbd {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  height: 20px;
  padding: 0 6px;
  border-radius: 5px;
  font-size: 10px;
  font-weight: 600;
  line-height: 18px;
  color: var(--muted);
  background: var(--pop);
  border: 1px solid var(--line);
  pointer-events: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  white-space: nowrap;
}
.ab-search-clear {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  width: 22px;
  height: 22px;
  border: 0;
  border-radius: 6px;
  background: var(--fill-h);
  color: var(--muted);
  display: grid;
  place-items: center;
  cursor: pointer;
  padding: 0;
}
.ab-search-clear:hover { color: var(--ink); }

.ab-search-menu {
  left: 0; right: 0; width: 100%; min-width: 260px; max-height: 280px;
  overflow-y: auto; padding: 6px;
}
.ab-search-item {
  width: 100%; border: 0; border-radius: 9px; padding: 8px 10px;
  background: transparent; color: var(--ink); cursor: pointer;
  display: flex; align-items: center; gap: 9px; text-align: left;
  font-size: 12.5px; transition: background .12s;
}
.ab-search-item:hover { background: var(--teal-soft); }
.ab-search-item-ico {
  width: 28px; height: 28px; border-radius: 8px; flex: none;
  background: var(--fill); color: var(--teal); display: grid; place-items: center;
}
.ab-search-item-meta { min-width: 0; flex: 1; }
.ab-search-item-meta b { display: block; font-size: 12.5px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ab-search-item-meta span { display: block; font-size: 11px; color: var(--muted); }
.ab-search-empty { padding: 14px 10px; text-align: center; font-size: 12px; color: var(--muted); }

/* Quick Action + (Clean & Minimal) */
.ab-quick-wrap { position: relative; flex: none; }
.ab-quick-btn {
  width: 36px;
  height: 36px;
  border: 1px solid rgba(15, 118, 110, 0.18);
  border-radius: 10px;
  padding: 0;
  background: var(--teal-soft);
  color: var(--teal);
  cursor: pointer;
  display: grid;
  place-items: center;
  box-shadow: none;
  transition: all 0.18s ease;
}
.ab.dark .ab-quick-btn {
  border-color: rgba(94, 234, 212, 0.22);
  background: rgba(94, 234, 212, 0.12);
  color: #5eead4;
}
.ab-quick-btn:hover,
.ab-quick-btn[aria-expanded="true"] {
  background: var(--teal);
  border-color: var(--teal);
  color: #ffffff;
  box-shadow: 0 4px 12px rgba(15, 118, 110, 0.22);
  transform: translateY(-1px);
}
.ab.dark .ab-quick-btn:hover,
.ab.dark .ab-quick-btn[aria-expanded="true"] {
  background: #5eead4;
  border-color: #5eead4;
  color: #062f2a;
}
.ab-quick-menu { width: 220px; padding: 6px; left: 0; right: auto; transform-origin: top left; }
.ab-quick-item {
  width: 100%; border: 0; border-radius: 9px; padding: 9px 10px;
  background: transparent; color: var(--ink); cursor: pointer;
  display: flex; align-items: center; gap: 9px; text-align: left;
  font-size: 12.5px; font-weight: 600; transition: background .12s;
}
.ab-quick-item:hover { background: var(--teal-soft); color: var(--teal); }

/* Exchange Rate Badge */
.ab-rate-wrap { position: relative; }
.ab-rate-pill {
  height: 30px; padding: 0 9px; border-radius: 9px;
  border: 1px solid var(--line); background: var(--pop);
  color: var(--teal); font-size: 11.5px; font-weight: 700;
  display: inline-flex; align-items: center; gap: 4px;
  cursor: pointer; white-space: nowrap; font-variant-numeric: tabular-nums;
  transition: border-color .15s, background .15s;
}
.ab-rate-pill:hover { border-color: var(--teal); background: var(--teal-soft); }
.ab-rate-menu { width: 220px; padding: 12px; }
.ab-rate-menu label { display: block; font-size: 12px; font-weight: 700; margin-bottom: 6px; }
.ab-rate-menu input {
  width: 100%; height: 34px; padding: 0 10px; border-radius: 8px;
  border: 1px solid var(--line); background: var(--fill); color: var(--ink);
  font: inherit; font-size: 13px; font-weight: 600; outline: none; margin-bottom: 8px;
}
.ab-rate-menu input:focus { border-color: var(--teal); }

/* Menu toggle */
.ab-menu-btn {
  width: 38px; height: 38px; border: 1px solid var(--line); border-radius: 10px; padding: 0;
  background: var(--pop); color: var(--ink); cursor: pointer;
  display: grid; place-items: center;
  transition: background .15s, color .15s, border-color .15s;
}
.ab-menu-btn:hover { background: var(--teal-soft); border-color: var(--teal); color: var(--teal); }

/* Date + live clock */
.ab-date { display: flex; flex-direction: column; gap: 2px; line-height: 1.25; min-width: 0; }
.ab-date b { font-size: 14px; font-weight: 700; color: var(--ink); }
.ab-date-sub { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--muted); }
.ab-time {
  display: inline-flex; align-items: center; gap: 5px; padding: 2px 8px; border-radius: 999px;
  background: var(--teal-soft); color: var(--teal);
  font-size: 11.5px; font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap;
}
.ab-live-dot {
  width: 6px; height: 6px; border-radius: 50%; background: var(--teal);
  animation: ab-blink 1.6s ease-in-out infinite;
}
@keyframes ab-blink { 0%, 100% { opacity: 1; } 50% { opacity: .35; } }
.ab-spin { animation: ab-spin 1s linear infinite; }
@keyframes ab-spin { to { transform: rotate(360deg); } }

/* Tool cluster */
.ab-tools {
  display: flex; align-items: center; gap: 4px; padding: 3px;
  background: var(--fill); border: 1px solid var(--line); border-radius: 12px;
}
.ab-icon {
  position: relative; width: 34px; height: 34px; border: 0; border-radius: 9px; padding: 0;
  background: transparent; color: var(--ink); cursor: pointer; text-decoration: none;
  display: grid; place-items: center;
  transition: background .15s, color .15s, box-shadow .15s;
}
.ab-icon:hover, .ab-icon[aria-expanded="true"] {
  background: var(--pop); color: var(--teal); box-shadow: 0 1px 3px rgba(0, 0, 0, .08);
}

/* Wi-Fi & Server Sync */
.ab-status-pill {
  height: 30px; padding: 0 10px 0 8px; border-radius: 9px;
  display: inline-flex; align-items: center; gap: 6px;
  font-size: 12px; font-weight: 600; text-decoration: none;
  border: 1px solid transparent; cursor: pointer; white-space: nowrap;
  transition: all 0.15s ease;
}
.ab-wifi.online {
  background: rgba(16, 185, 129, 0.12);
  border-color: rgba(16, 185, 129, 0.35);
  color: #059669;
}
.ab.dark .ab-wifi.online {
  background: rgba(52, 211, 153, 0.14);
  border-color: rgba(52, 211, 153, 0.3);
  color: #34d399;
}
.ab-wifi.offline {
  background: var(--danger-bg);
  border-color: rgba(220, 38, 38, 0.35);
  color: var(--danger);
}
.ab-api-dot {
  width: 7px; height: 7px; border-radius: 50%; flex: none;
  background: var(--online);
}
.ab-api-dot.down { background: var(--danger); }

/* Wi-Fi Popover */
.ab-wifi-wrap { position: relative; }
.ab-wifi-menu { width: 320px; max-width: calc(100vw - 24px); padding: 12px; }
.ab-wifi-head {
  display: flex; align-items: center; justify-content: space-between;
  padding-bottom: 10px; margin-bottom: 10px; border-bottom: 1px solid var(--line);
}
.ab-wifi-head b { font-size: 13.5px; font-weight: 700; display: flex; align-items: center; gap: 7px; }
.ab-wifi-status { font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 999px; }
.ab-wifi-status.on { background: rgba(16, 185, 129, 0.14); color: #059669; }
.ab-wifi-status.off { background: var(--danger-bg); color: var(--danger); }
.ab.dark .ab-wifi-status.on { color: #34d399; }
.ab-wifi-server {
  display: flex; align-items: center; justify-content: space-between;
  padding: 6px 10px; margin-bottom: 10px; border-radius: 8px;
  background: var(--fill); font-size: 11.5px; color: var(--muted);
}
.ab-wifi-list {
  max-height: 200px; overflow-y: auto; display: flex; flex-direction: column; gap: 4px;
  margin-bottom: 10px;
}
.ab-wifi-item {
  width: 100%; border: 1px solid var(--line); border-radius: 10px; padding: 8px 10px;
  background: var(--fill); color: var(--ink); cursor: pointer;
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  text-align: left; font-size: 12.5px; transition: border-color .15s, background .15s;
}
.ab-wifi-item:hover { background: var(--fill-h); }
.ab-wifi-item.active { border-color: var(--teal); background: var(--teal-soft); }
.ab-wifi-item-name { display: flex; align-items: center; gap: 7px; font-weight: 600; min-width: 0; }
.ab-wifi-item-name span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ab-wifi-sig { font-size: 11px; color: var(--muted); white-space: nowrap; }
.ab-wifi-form {
  padding: 10px; border-radius: 10px; background: var(--fill);
  border: 1px solid var(--teal); margin-bottom: 10px;
  display: flex; flex-direction: column; gap: 8px;
}
.ab-wifi-form input {
  width: 100%; height: 34px; padding: 0 10px; border-radius: 8px;
  border: 1px solid var(--line); background: var(--pop); color: var(--ink);
  font: inherit; font-size: 12.5px; outline: none;
}
.ab-wifi-form input:focus { border-color: var(--teal); }
.ab-wifi-pass-wrap { position: relative; display: flex; align-items: center; }
.ab-wifi-pass-wrap input { padding-right: 34px; }
.ab-wifi-eye {
  position: absolute; right: 6px; width: 24px; height: 24px; border: 0;
  border-radius: 6px; background: transparent; color: var(--muted);
  display: grid; place-items: center; cursor: pointer; padding: 0;
}
.ab-wifi-eye:hover { color: var(--ink); background: var(--fill); }
.ab-wifi-err { font-size: 11.5px; color: var(--danger); }
.ab-wifi-empty { padding: 16px 8px; text-align: center; font-size: 12px; color: var(--muted); }
.ab-wifi-btn {
  width: 100%; height: 34px; border: 0; border-radius: 9px;
  background: var(--teal); color: #fff; font-size: 12.5px; font-weight: 600;
  cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  transition: opacity .15s;
}
.ab-wifi-btn:disabled { opacity: 0.6; cursor: not-allowed; }
.ab-wifi-btn:hover:not(:disabled) { opacity: 0.9; }
.ab.dark .ab-wifi-btn { color: #062f2a; }
.ab-wifi-btn.ghost { background: var(--fill); color: var(--ink); border: 1px solid var(--line); }
.ab-wifi-btn.ghost:hover:not(:disabled) { background: var(--fill-h); }

.ab-tg {
  background: rgba(34, 158, 217, 0.12);
  border-color: rgba(34, 158, 217, 0.35);
  color: #0284c7;
}
.ab-tg:hover { background: #229ED9; color: #ffffff; border-color: #229ED9; }
.ab.dark .ab-tg {
  background: rgba(56, 189, 248, 0.14);
  border-color: rgba(56, 189, 248, 0.3);
  color: #38bdf8;
}
.ab.dark .ab-tg:hover { background: #0284c7; color: #ffffff; }

.ab-lang {
  height: 34px; padding: 0 10px 0 8px; border: 0; border-radius: 9px;
  background: transparent; color: var(--ink); cursor: pointer;
  display: inline-flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 600;
  transition: background .15s, color .15s, box-shadow .15s;
}
.ab-lang:hover { background: var(--pop); color: var(--teal); box-shadow: 0 1px 3px rgba(0, 0, 0, .08); }
.ab-tools-sep { width: 1px; height: 18px; background: var(--line); margin: 0 2px; }

.ab-badge-dot {
  position: absolute; top: 1px; right: 1px; min-width: 16px; height: 16px; padding: 0 4px;
  border-radius: 999px; background: var(--danger); color: #fff;
  box-shadow: 0 0 0 2px var(--fill); font-size: 10px; font-weight: 700; line-height: 16px; text-align: center;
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
  display: inline-flex; align-items: center; gap: 4px; border: 0; background: transparent;
  color: var(--teal); font-size: 12px; font-weight: 600; cursor: pointer; padding: 4px 8px; border-radius: 8px;
}
.ab-notif-btn:hover { background: var(--fill); }
.ab-notif-list { max-height: 320px; overflow-y: auto; padding: 6px; display: flex; flex-direction: column; gap: 2px; }
.ab-notif-item {
  width: 100%; border: 0; border-radius: 10px; padding: 9px 10px; background: transparent;
  cursor: pointer; text-align: left; display: flex; align-items: flex-start; gap: 10px; transition: background .15s;
}
.ab-notif-item:hover { background: var(--fill); }
.ab-notif-item.unread { background: var(--teal-soft); }
.ab-notif-ico {
  width: 32px; height: 32px; border-radius: 9px; flex: none;
  display: grid; place-items: center; background: var(--fill); color: var(--muted);
}
.ab-notif-ico.overdue { background: var(--danger-bg); color: var(--danger); }
.ab-notif-ico.contract { background: var(--amber-soft); color: var(--amber); }
.ab-notif-ico.vacant { background: var(--teal-soft); color: var(--teal); }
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
  content: ''; position: absolute; right: 0; bottom: 0; width: 9px; height: 9px;
  border-radius: 50%; background: var(--online); box-shadow: 0 0 0 2px var(--pop);
}
.ab-avatar {
  width: 34px; height: 34px; border-radius: 50%; flex: none; object-fit: cover;
  display: grid; place-items: center; background: var(--teal-soft); color: var(--teal);
  font-weight: 700; font-size: 13.5px;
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
  cursor: pointer; font-size: 13px; font-weight: 600; text-align: left; transition: background .15s;
}
.ab-item:hover { background: var(--fill); }
.ab-item.danger { color: var(--danger); }
.ab-item.danger:hover { background: var(--danger-bg); }

@media (max-width: 1180px) {
  .ab-rate-pill { display: none; }
}
@media (max-width: 1024px) {
  .ab-search-kbd { display: none; }
  .ab-search input { padding-right: 30px !important; }
}
@media (max-width: 860px) {
  .ab { padding: 0 12px; gap: 8px; }
  .ab-who, .ab-chev { display: none; }
  .ab-trigger { padding: 3px; }
  .ab-right { gap: 8px; }
}
@media (max-width: 640px) {
  .ab-status-pill span, .ab-center { display: none; }
  .ab-status-pill { padding: 0 8px; }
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
  telegramUrl = "https://t.me/chorn_savann",
  searchQuery,
  onSearch,
  searchResults = [],
  quickActions,
  exchangeRate: exchangeRateProp,
  onChangeExchangeRate,
  apiOnline: apiOnlineProp,
}) {
  const navigate = useNavigate();
  const { lang, toggleLang, t, dict, p } = useTranslate("appbar");
  const isEn = lang === "en";

  const hasExternalNotifs =
    Array.isArray(notifications) && notifications.length > 0;
  const hasExternalSearch = typeof onSearch === "function";
  const fallbackUserLabel = p.defaultUser || "User";
  const fallbackRoleLabel = p.defaultRole || "staff";

  const [storedUser, setStoredUser] = useState(() => readStoredUser());
  const [imgError, setImgError] = useState(false);
  const [open, setOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [wifiOpen, setWifiOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [rateOpen, setRateOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [readIds, setReadIds] = useState(() => new Set());
  const [localSearch, setLocalSearch] = useState("");
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );
  const [apiOnline, setApiOnline] = useState(true);

  // Auto-search state using contractService
  const [autoResults, setAutoResults] = useState([]);
  const [autoSearching, setAutoSearching] = useState(false);

  // Real notifications state from notificationService
  const [apiNotifs, setApiNotifs] = useState([]);
  const [notifLoading, setNotifLoading] = useState(false);

  // Exchange rate state
  const [rate, setRate] = useState(() =>
    exchangeRateProp != null ? exchangeRateProp : readStoredExchangeRate(4100),
  );
  const [rateInput, setRateInput] = useState(String(rate));

  // Real Wi-Fi state from wifiService
  const [networks, setNetworks] = useState([]);
  const [currentWifi, setCurrentWifi] = useState(null);
  const [wifiLoading, setWifiLoading] = useState(false);
  const [wifiError, setWifiError] = useState("");
  const [selectedSsid, setSelectedSsid] = useState("");
  const [wifiPassword, setWifiPassword] = useState("");
  const [showWifiPass, setShowWifiPass] = useState(false);
  const [connecting, setConnecting] = useState(false);

  const menuRef = useRef(null);
  const notifRef = useRef(null);
  const wifiRef = useRef(null);
  const quickRef = useRef(null);
  const rateRef = useRef(null);
  const searchWrapRef = useRef(null);
  const searchRef = useRef(null);

  const query = searchQuery !== undefined ? searchQuery : localSearch;
  const effectiveSearchResults = hasExternalSearch
    ? searchResults
    : autoResults;
  const effectiveApiOnline =
    apiOnlineProp !== undefined ? apiOnlineProp : apiOnline;

  const defaultQuickActions = useMemo(
    () => [
      {
        label: isEn ? "New Invoice" : "បង្កើតវិក្កយបត្រថ្មី",
        icon: FileText,
        to: "/invoices",
      },
      {
        label: isEn ? "Record Payment" : "កត់ត្រាការបង់ប្រាក់",
        icon: CreditCard,
        to: "/payments",
      },
      {
        label: isEn ? "Add Tenant" : "បន្ថែមអ្នកជួលថ្មី",
        icon: UserPlus,
        to: "/tenants",
      },
      {
        label: isEn ? "Add Contracts" : "កិច្ចសន្យាជួល",
        icon: FileSignature,
        to: "/contracts",
      },
      {
        label: isEn ? "Add Expense" : "បន្ថែមចំណាយទូទៅ",
        icon: Wallet,
        to: "/expenses",
      },
    ],
    [isEn],
  );
  const actionsList = quickActions || defaultQuickActions;

  // Auto-search contracts from contractService
  // Auto-search tenant room details from tenantRoomDetailService
  useEffect(() => {
    if (hasExternalSearch) return undefined;

    const trimmed = query.trim();
    if (!trimmed) {
      setAutoResults([]);
      setAutoSearching(false);
      return undefined;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setAutoSearching(true);
      try {
        const res = await listTenantRoomDetails({ search: trimmed });
        const rawList = Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res)
            ? res
            : [];

        const q = trimmed.toLowerCase();
        const filtered = rawList.filter((item) => {
          const text = [
            item.room_number,
            item.room_name,
            item.name_kh,
            item.name_en,
            item.full_name,
            item.tenant_name,
            item.phone,
            item.phone_number,
            item.invoice_number,
            item.floor,
            item.building,
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          return text.includes(q);
        });

        if (!cancelled) {
          setAutoResults(
            filtered.slice(0, 10).map((item) => {
              const tenantName =
                item.name_kh ||
                item.name_en ||
                item.full_name ||
                item.tenant_name ||
                "-";
              const roomNo = item.room_number || item.room_name || "";
              const roomLabel = roomNo
                ? isEn
                  ? `Room ${roomNo}`
                  : `បន្ទប់ ${roomNo}`
                : "";
              const phone = item.phone || item.phone_number || "";
              const price =
                item.price != null
                  ? `$${item.price}`
                  : item.rent_price != null
                    ? `$${item.rent_price}`
                    : "";
              const status = item.payment_status || item.status || "";

              const subParts = [phone, price, status].filter(Boolean);

              return {
                id:
                  item.id ?? item.contract_id ?? item.room_id ?? item.tenant_id,
                title: `${tenantName}${roomLabel ? ` • ${roomLabel}` : ""}`,
                subtitle:
                  subParts.length > 0
                    ? subParts.join(" • ")
                    : isEn
                      ? "Tenant & Room Detail"
                      : "ព័ត៌មានអ្នកជួល និងបន្ទប់",
                to: item.tenant_id
                  ? `/tenants`
                  : item.room_id
                    ? `/rooms`
                    : "/contracts",
              };
            }),
          );
        }
      } catch {
        if (!cancelled) setAutoResults([]);
      } finally {
        if (!cancelled) setAutoSearching(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, hasExternalSearch, isEn]);

  // Fetch real alerts from notificationService
  const fetchNotifications = async () => {
    if (hasExternalNotifs) return;
    setNotifLoading(true);
    try {
      const list = await notificationService.getAlerts();
      if (Array.isArray(list)) {
        setApiNotifs(
          list.map((item) => ({
            id: item.id ?? item._id,
            type: item.type || "info",
            title: item.title,
            message: item.message,
            timeAgo: item.timeAgo || "",
            to:
              item.to ||
              (item.type === "overdue"
                ? "/payment-tracker"
                : item.type === "contract"
                  ? "/contracts"
                  : item.type === "vacant"
                    ? "/rooms"
                    : "/"),
            read: Boolean(item.is_read ?? item.read),
          })),
        );
      }
    } catch (err) {
      console.warn("Failed to load notifications:", err);
    } finally {
      setNotifLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const id = setInterval(fetchNotifications, 60000);
    return () => clearInterval(id);
  }, [hasExternalNotifs]);

  useEffect(() => {
    if (notifOpen) {
      fetchNotifications();
    }
  }, [notifOpen]);

  function handleSearchChange(val) {
    if (searchQuery === undefined) setLocalSearch(val);
    if (onSearch) onSearch(val);
    setSearchOpen(true);
  }

  function handleSaveRate(e) {
    e.preventDefault();
    const num = Number(rateInput);
    if (!Number.isFinite(num) || num <= 0) return;
    setRate(num);
    try {
      localStorage.setItem("exchange_rate", String(num));
      window.dispatchEvent(
        new CustomEvent("exchange-rate-updated", { detail: num }),
      );
    } catch {
      // ignore storage error
    }
    if (onChangeExchangeRate) onChangeExchangeRate(num);
    setRateOpen(false);
  }

  function toggleFullscreen() {
    if (typeof document === "undefined") return;
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  // Backend/Server Sync ping
  useEffect(() => {
    if (apiOnlineProp !== undefined) return undefined;
    let active = true;
    const ping = async () => {
      if (!navigator.onLine) {
        if (active) setApiOnline(false);
        return;
      }
      try {
        await axiosClient.get("/health", { timeout: 5000 });
        if (active) setApiOnline(true);
      } catch (err) {
        if (active) setApiOnline(Boolean(err?.response));
      }
    };
    ping();
    const id = setInterval(ping, 30000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [apiOnlineProp]);

  useEffect(() => {
    if (exchangeRateProp != null) {
      setRate(exchangeRateProp);
      setRateInput(String(exchangeRateProp));
    }
  }, [exchangeRateProp]);

  // Scan Wi-Fi & check current connection from backend
  const handleScanWifi = async () => {
    setWifiLoading(true);
    setWifiError("");
    try {
      const [scanRes, currentRes] = await Promise.allSettled([
        wifiService.scan(),
        wifiService.getCurrent(),
      ]);

      if (scanRes.status === "fulfilled") {
        const list = Array.isArray(scanRes.value?.data)
          ? scanRes.value.data
          : Array.isArray(scanRes.value)
            ? scanRes.value
            : [];
        setNetworks(list);
      } else {
        setWifiError(
          isEn ? "Cannot scan Wi-Fi from backend" : "មិនអាចស្វែងរក Wi-Fi បានទេ",
        );
      }

      if (currentRes.status === "fulfilled") {
        const curList = Array.isArray(currentRes.value?.data)
          ? currentRes.value.data
          : [];
        setCurrentWifi(curList[0] || null);
      }
    } catch {
      setWifiError(isEn ? "Wi-Fi scan failed" : "ការស្វែងរក Wi-Fi បរាជ័យ");
    } finally {
      setWifiLoading(false);
    }
  };

  const handleConnectWifi = async (e) => {
    e.preventDefault();
    if (!selectedSsid) return;
    setConnecting(true);
    setWifiError("");
    try {
      await wifiService.connect(selectedSsid, wifiPassword);
      setWifiPassword("");
      setShowWifiPass(false);
      setSelectedSsid("");
      await handleScanWifi();
    } catch (err) {
      setWifiError(
        err?.response?.data?.error ||
          (isEn ? "Failed to connect Wi-Fi" : "ភ្ជាប់ Wi-Fi មិនបានជោគជ័យ"),
      );
    } finally {
      setConnecting(false);
    }
  };

  useEffect(() => {
    if (wifiOpen) handleScanWifi();
  }, [wifiOpen]);

  // Shortcut Ctrl+K / Cmd+K
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const syncUser = () => setStoredUser(readStoredUser());
    window.addEventListener("storage", syncUser);
    window.addEventListener("auth-user-updated", syncUser);
    return () => {
      window.removeEventListener("storage", syncUser);
      window.removeEventListener("auth-user-updated", syncUser);
    };
  }, []);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const currentUser = user || storedUser;

  const items = useMemo(() => {
    const source = hasExternalNotifs
      ? notifications
      : apiNotifs.length > 0
        ? apiNotifs
        : dict.notifItems || [];
    return source.map((n) => ({
      ...n,
      read: Boolean(n.read || readIds.has(n.id)),
    }));
  }, [hasExternalNotifs, notifications, apiNotifs, dict.notifItems, readIds]);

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
    if (
      !open &&
      !notifOpen &&
      !profileOpen &&
      !wifiOpen &&
      !quickOpen &&
      !rateOpen &&
      !searchOpen
    ) {
      return undefined;
    }
    const onDown = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target))
        setOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target))
        setNotifOpen(false);
      if (wifiRef.current && !wifiRef.current.contains(e.target))
        setWifiOpen(false);
      if (quickRef.current && !quickRef.current.contains(e.target))
        setQuickOpen(false);
      if (rateRef.current && !rateRef.current.contains(e.target))
        setRateOpen(false);
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target))
        setSearchOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
        setWifiOpen(false);
        setQuickOpen(false);
        setRateOpen(false);
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, notifOpen, profileOpen, wifiOpen, quickOpen, rateOpen, searchOpen]);

  function handleMarkAllRead() {
    setReadIds(new Set(items.map((n) => n.id)));
    if (!hasExternalNotifs && apiNotifs.length > 0) {
      notificationService.markAllAsRead().catch(() => {});
    }
  }

  function handleSelectNotification(item) {
    setReadIds((prev) => new Set(prev).add(item.id));
    setNotifOpen(false);
    if (!hasExternalNotifs && !item.read && item.id) {
      notificationService.markAsRead(item.id).catch(() => {});
    }
    if (item.to) navigate(item.to);
  }

  function renderNotifIcon(type) {
    if (type === "overdue") return <AlertTriangle size={15} />;
    if (type === "contract") return <Clock size={15} />;
    if (type === "vacant") return <DoorOpen size={15} />;
    return <Bell size={15} />;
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

      {/* Center: Quick Action + Search Dropdown */}
      <div className="ab-center">
        <div className="ab-quick-wrap" ref={quickRef}>
          <button
            type="button"
            className="ab-quick-btn"
            onClick={() => {
              setQuickOpen((v) => !v);
              setSearchOpen(false);
              setNotifOpen(false);
              setWifiOpen(false);
              setOpen(false);
            }}
            title={isEn ? "Quick Add" : "បន្ថែមរហ័ស"}
            aria-label={isEn ? "Quick Add" : "បន្ថែមរហ័ស"}
            aria-expanded={quickOpen}
          >
            <Plus size={18} strokeWidth={2.4} />
          </button>

          {quickOpen && (
            <div className="ab-pop ab-quick-menu" role="menu">
              {actionsList.map((act, idx) => {
                const Icon = act.icon || Plus;
                return (
                  <button
                    key={idx}
                    type="button"
                    role="menuitem"
                    className="ab-quick-item"
                    onClick={() => {
                      setQuickOpen(false);
                      if (act.onClick) act.onClick();
                      else if (act.to) navigate(act.to);
                    }}
                  >
                    <Icon size={15} />
                    <span>{act.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="ab-search-wrap" ref={searchWrapRef}>
          <div className="ab-search">
            <Search size={15} className="ab-search-ico" aria-hidden="true" />
            <input
              ref={searchRef}
              type="text"
              value={query}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder={
                isEn ? "Search room, tenant..." : "ស្វែងរកបន្ទប់ អ្នកជួល..."
              }
              aria-label={isEn ? "Search" : "ស្វែងរក"}
            />
            {query ? (
              <button
                type="button"
                className="ab-search-clear"
                onClick={() => handleSearchChange("")}
                aria-label={isEn ? "Clear search" : "លុបការស្វែងរក"}
              >
                <X size={13} />
              </button>
            ) : (
              <span className="ab-search-kbd">Ctrl K</span>
            )}
          </div>

          {searchOpen && query.trim().length > 0 && (
            <div className="ab-pop ab-search-menu" role="listbox">
              {autoSearching && effectiveSearchResults.length === 0 ? (
                <div className="ab-search-empty">
                  {isEn ? "Searching..." : "កំពុងស្វែងរក..."}
                </div>
              ) : effectiveSearchResults.length > 0 ? (
                effectiveSearchResults.map((res, idx) => (
                  <button
                    key={res.id ?? idx}
                    type="button"
                    className="ab-search-item"
                    onClick={() => {
                      setSearchOpen(false);
                      if (res.onClick) res.onClick(res);
                      else if (res.to) navigate(res.to);
                    }}
                  >
                    <span className="ab-search-item-ico">
                      <FileText size={14} />
                    </span>
                    <span className="ab-search-item-meta">
                      <b>{res.title}</b>
                      {res.subtitle && <span>{res.subtitle}</span>}
                    </span>
                  </button>
                ))
              ) : (
                <div className="ab-search-empty">
                  {isEn
                    ? `No results for "${query}"`
                    : `មិនមានលទ្ធផលសម្រាប់ "${query}" ទេ`}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="ab-right">
        {/* Exchange Rate Badge */}
        <div className="ab-rate-wrap" ref={rateRef}>
          <button
            type="button"
            className="ab-rate-pill"
            onClick={() => {
              setRateInput(String(rate));
              setRateOpen((v) => !v);
            }}
            title={
              isEn
                ? "Click to edit exchange rate"
                : "ចុចដើម្បីកែអត្រាប្តូរប្រាក់"
            }
          >
            <DollarSign size={13} />1 = {Number(rate).toLocaleString()} ៛
          </button>

          {rateOpen && (
            <form className="ab-pop ab-rate-menu" onSubmit={handleSaveRate}>
              <label>
                {isEn
                  ? "Exchange Rate ($1 → KHR)"
                  : "អត្រាប្តូរប្រាក់ ($1 → ៛)"}
              </label>
              <input
                type="number"
                min="100"
                step="50"
                value={rateInput}
                onChange={(e) => setRateInput(e.target.value)}
                autoFocus
              />
              <button type="submit" className="ab-wifi-btn">
                {isEn ? "Save Rate" : "រក្សាទុក"}
              </button>
            </form>
          )}
        </div>

        <div className="ab-tools">
          {/* Wi-Fi + Server Sync Status */}
          <div className="ab-wifi-wrap" ref={wifiRef}>
            <button
              type="button"
              className={`ab-status-pill ab-wifi ${isOnline && effectiveApiOnline ? "online" : "offline"}`}
              onClick={() => {
                setWifiOpen((v) => !v);
                setNotifOpen(false);
                setOpen(false);
                setQuickOpen(false);
              }}
              aria-haspopup="menu"
              aria-expanded={wifiOpen}
              title={
                effectiveApiOnline
                  ? isEn
                    ? "API Server Connected"
                    : "API Server ដំណើរការធម្មតា"
                  : isEn
                    ? "API Server Disconnected"
                    : "ដាច់ការភ្ជាប់ API Server"
              }
            >
              {isOnline ? (
                <Wifi size={15} strokeWidth={2.2} />
              ) : (
                <WifiOff size={15} strokeWidth={2.2} />
              )}
              <span>
                {currentWifi?.ssid
                  ? currentWifi.ssid
                  : isOnline
                    ? isEn
                      ? "Online"
                      : "ភ្ជាប់"
                    : isEn
                      ? "Offline"
                      : "ដាច់"}
              </span>
              <span
                className={`ab-api-dot ${effectiveApiOnline ? "" : "down"}`}
                aria-hidden="true"
              />
            </button>

            {wifiOpen && (
              <div className="ab-pop ab-wifi-menu" role="menu">
                <div className="ab-wifi-head">
                  <b>
                    {isOnline ? (
                      <Wifi size={16} color={isDark ? "#34d399" : "#059669"} />
                    ) : (
                      <WifiOff size={16} color="#dc2626" />
                    )}
                    {isEn ? "Wi-Fi & Server" : "បណ្ដាញ Wi-Fi & Server"}
                  </b>
                  <span className={`ab-wifi-status ${isOnline ? "on" : "off"}`}>
                    {currentWifi?.ssid ||
                      (isOnline
                        ? isEn
                          ? "Online"
                          : "បានភ្ជាប់"
                        : isEn
                          ? "Offline"
                          : "ដាច់សេវា")}
                  </span>
                </div>

                <div className="ab-wifi-server">
                  <span>
                    {isEn ? "Backend API Sync" : "ស្ថានភាព Backend API"}
                  </span>
                  <span
                    style={{
                      fontWeight: 700,
                      color: effectiveApiOnline
                        ? isDark
                          ? "#34d399"
                          : "#059669"
                        : "#dc2626",
                    }}
                  >
                    {effectiveApiOnline
                      ? isEn
                        ? "Connected"
                        : "ភ្ជាប់ធម្មតា"
                      : isEn
                        ? "Disconnected"
                        : "ដាច់ការភ្ជាប់"}
                  </span>
                </div>

                {wifiError && (
                  <div className="ab-wifi-err" style={{ marginBottom: 8 }}>
                    {wifiError}
                  </div>
                )}

                <div className="ab-wifi-list">
                  {wifiLoading && networks.length === 0 ? (
                    <div className="ab-wifi-empty">
                      {isEn ? "Scanning Wi-Fi..." : "កំពុងស្វែងរក Wi-Fi..."}
                    </div>
                  ) : networks.length > 0 ? (
                    networks.map((net, idx) => {
                      const ssid = net.ssid || "Hidden Network";
                      const isCurrent = currentWifi?.ssid === ssid;
                      const isSelected = selectedSsid === ssid;
                      return (
                        <button
                          key={`${ssid}-${idx}`}
                          type="button"
                          className={`ab-wifi-item ${isCurrent || isSelected ? "active" : ""}`}
                          onClick={() => {
                            setSelectedSsid(ssid);
                            setWifiPassword("");
                            setShowWifiPass(false);
                            setWifiError("");
                          }}
                        >
                          <span className="ab-wifi-item-name">
                            <Wifi size={14} />
                            <span>{ssid}</span>
                            {net.security && net.security !== "none" && (
                              <Lock size={11} opacity={0.6} />
                            )}
                          </span>
                          <span className="ab-wifi-sig">
                            {isCurrent
                              ? isEn
                                ? "Connected"
                                : "កំពុងភ្ជាប់"
                              : net.quality != null
                                ? `${net.quality}%`
                                : net.signal_level != null
                                  ? `${net.signal_level} dBm`
                                  : ""}
                          </span>
                        </button>
                      );
                    })
                  ) : (
                    <div className="ab-wifi-empty">
                      {isEn
                        ? "No Wi-Fi networks found"
                        : "រកមិនឃើញបណ្ដាញ Wi-Fi ទេ"}
                    </div>
                  )}
                </div>

                {selectedSsid && (
                  <form className="ab-wifi-form" onSubmit={handleConnectWifi}>
                    <div style={{ fontSize: 12, fontWeight: 600 }}>
                      {isEn ? "Connect to" : "ភ្ជាប់ទៅ"}: {selectedSsid}
                    </div>
                    <div className="ab-wifi-pass-wrap">
                      <input
                        type={showWifiPass ? "text" : "password"}
                        placeholder={
                          isEn
                            ? "Enter Wi-Fi password"
                            : "បញ្ចូលលេខសម្ងាត់ Wi-Fi"
                        }
                        value={wifiPassword}
                        onChange={(e) => setWifiPassword(e.target.value)}
                        autoFocus
                      />
                      <button
                        type="button"
                        className="ab-wifi-eye"
                        onClick={() => setShowWifiPass((v) => !v)}
                        aria-label={
                          showWifiPass
                            ? isEn
                              ? "Hide password"
                              : "លាក់លេខសម្ងាត់"
                            : isEn
                              ? "Show password"
                              : "បង្ហាញលេខសម្ងាត់"
                        }
                      >
                        {showWifiPass ? (
                          <EyeOff size={15} />
                        ) : (
                          <Eye size={15} />
                        )}
                      </button>
                    </div>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button
                        type="submit"
                        className="ab-wifi-btn"
                        disabled={connecting}
                      >
                        {connecting
                          ? isEn
                            ? "Connecting..."
                            : "កំពុងភ្ជាប់..."
                          : isEn
                            ? "Connect"
                            : "ភ្ជាប់"}
                      </button>
                      <button
                        type="button"
                        className="ab-wifi-btn ghost"
                        style={{ width: "auto", padding: "0 12px" }}
                        onClick={() => {
                          setSelectedSsid("");
                          setShowWifiPass(false);
                        }}
                      >
                        {isEn ? "Cancel" : "បោះបង់"}
                      </button>
                    </div>
                  </form>
                )}

                <button
                  type="button"
                  className="ab-wifi-btn ghost"
                  onClick={handleScanWifi}
                  disabled={wifiLoading}
                >
                  <RefreshCw
                    size={13}
                    className={wifiLoading ? "ab-spin" : ""}
                  />
                  {wifiLoading
                    ? isEn
                      ? "Scanning..."
                      : "កំពុងស្វែងរក..."
                    : isEn
                      ? "Scan Again"
                      : "ស្វែងរក Wi-Fi ឡើងវិញ"}
                </button>
              </div>
            )}
          </div>

          {/* Telegram Link */}
          <a
            href={telegramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="ab-status-pill ab-tg"
            title={isEn ? "Open Telegram" : "បើក Telegram"}
            aria-label="Telegram"
          >
            <TelegramIcon size={15} />
            <span>Telegram</span>
          </a>

          <span className="ab-tools-sep" />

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

          {/* Notifications */}
          <div className="ab-notif" ref={notifRef}>
            <button
              type="button"
              className="ab-icon"
              onClick={() => {
                setNotifOpen((v) => !v);
                setOpen(false);
                setWifiOpen(false);
                setQuickOpen(false);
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
                  {notifLoading && items.length === 0 ? (
                    <div className="ab-notif-empty">
                      <RefreshCw size={18} className="ab-spin" />
                      {isEn ? "Loading alerts..." : "កំពុងទាញយកការជូនដំណឹង..."}
                    </div>
                  ) : items.length > 0 ? (
                    items.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        role="menuitem"
                        className={`ab-notif-item ${!n.read ? "unread" : ""}`}
                        onClick={() => handleSelectNotification(n)}
                      >
                        <span className={`ab-notif-ico ${n.type || ""}`}>
                          {renderNotifIcon(n.type)}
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

          {/* Fullscreen Toggle */}
          <button
            type="button"
            className="ab-icon"
            onClick={toggleFullscreen}
            title={
              isFullscreen
                ? isEn
                  ? "Exit Fullscreen"
                  : "ចាកចេញពីអេក្រង់ពេញ"
                : isEn
                  ? "Fullscreen"
                  : "អេក្រង់ពេញ"
            }
            aria-label={isEn ? "Fullscreen" : "អេក្រង់ពេញ"}
          >
            {isFullscreen ? (
              <Minimize2 size={16} strokeWidth={1.9} />
            ) : (
              <Maximize2 size={16} strokeWidth={1.9} />
            )}
          </button>

          {/* Theme Toggle */}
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
              setWifiOpen(false);
              setQuickOpen(false);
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
