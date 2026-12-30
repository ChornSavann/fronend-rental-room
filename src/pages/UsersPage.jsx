import { useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import {
  Plus,
  Pencil,
  Trash2,
  KeyRound,
  Search,
  RefreshCw,
  Users,
  UserCheck,
  UserX,
  ShieldCheck,
  X,
  Eye,
  EyeOff,
  ImagePlus,
} from "lucide-react";
import {
  listUsers,
  createUser,
  updateUser,
  resetUserPassword,
  deleteUser,
} from "../services/userService";
import { useTranslate } from "../utils/translate";
import { resolveFileUrl } from "../api/axiosClient";

const PAGE_SIZE = 8;

function safeText(val, fallback = "-") {
  if (val === null || val === undefined || val === "") return fallback;
  if (typeof val === "object") {
    return val.name ?? val.title ?? JSON.stringify(val);
  }
  return String(val);
}

function getFileUrl(path) {
  if (typeof path !== "string" || path.trim() === "") return "";
  const resolved = resolveFileUrl(path);
  return resolved && resolved !== "#" ? resolved : "";
}

function isUserActive(u) {
  return u?.status === "active" || u?.is_active === 1 || u?.is_active === true;
}

function getDisplayName(u, isEn, fallback = "User") {
  if (!u) return fallback;
  if (isEn)
    return safeText(
      u.name_en || u.full_name || u.name_kh || u.username,
      fallback,
    );
  return safeText(
    u.name_kh || u.full_name || u.name_en || u.username,
    fallback,
  );
}

/* ---------- Gauge (បែប dial មាន needle) ---------- */
function Gauge({ percent, color }) {
  const p = Math.max(0, Math.min(100, Number(percent) || 0)) / 100;
  const R = 27;
  const C = 2 * Math.PI * R;
  const arc = 0.75 * C; // 270°
  const angle = ((135 + 270 * p) * Math.PI) / 180;
  const nx = 40 + 17 * Math.cos(angle);
  const ny = 40 + 17 * Math.sin(angle);

  const ticks = Array.from({ length: 11 }, (_, i) => {
    const a = ((135 + i * 27) * Math.PI) / 180;
    return {
      x1: 40 + 19.5 * Math.cos(a),
      y1: 40 + 19.5 * Math.sin(a),
      x2: 40 + 22.5 * Math.cos(a),
      y2: 40 + 22.5 * Math.sin(a),
    };
  });

  return (
    <svg className="up-gauge" viewBox="0 0 80 80" aria-hidden="true">
      <circle cx="40" cy="40" r="37" className="up-bezel" />
      <circle
        cx="40"
        cy="40"
        r={R}
        fill="none"
        className="up-track"
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray={`${arc} ${C}`}
        transform="rotate(135 40 40)"
      />
      <circle
        cx="40"
        cy="40"
        r={R}
        fill="none"
        stroke={color}
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray={`${arc * p} ${C}`}
        transform="rotate(135 40 40)"
        style={{ transition: "stroke-dasharray .6s ease" }}
      />
      {ticks.map((tk, i) => (
        <line
          key={i}
          x1={tk.x1}
          y1={tk.y1}
          x2={tk.x2}
          y2={tk.y2}
          className="up-tick"
          strokeWidth="1"
          strokeLinecap="round"
        />
      ))}
      <line
        x1="40"
        y1="40"
        x2={nx}
        y2={ny}
        stroke={color}
        strokeWidth="1.6"
        strokeLinecap="round"
        style={{ transition: "all .6s ease" }}
      />
      <circle
        cx="40"
        cy="40"
        r="2.6"
        className="up-hub"
        stroke={color}
        strokeWidth="1.4"
      />
      <text x="40" y="67" textAnchor="middle" className="up-pct">
        {Math.round(p * 100)}%
      </text>
    </svg>
  );
}

const css = `
.up {
  --bg: #f1f8f6; --card: #ffffff; --line: #d9e9e5; --soft: #eaf5f2;
  --txt: #12413c; --muted: #6b8a85; --field: #ffffff;
  --teal: #0f766e; --teal-hover: #0b5f58; --teal-soft: #cdebe4;
  --sky: #0e7490; --sky-soft: #d3eef5;
  --amber: #b7791f; --amber-soft: #fbefd5;
  --coral: #c8483a; --coral-soft: #fbe3df;
  --track: #e2ece9; --bezel: #f5faf8;
  width: 100%; color: var(--txt); text-align: left;
  font-family: 'Kantumruy Pro', system-ui, sans-serif;
}
.up.dark {
  --bg: #122825; --card: #15302c; --line: #25483f; --soft: #1b3a35;
  --txt: #e3f3ef; --muted: #8fb0a9; --field: #102824;
  --teal: #5eead4; --teal-hover: #99f6e4; --teal-soft: rgba(94,234,212,.15);
  --sky: #67e8f9; --sky-soft: rgba(103,232,249,.14);
  --amber: #fcd34d; --amber-soft: rgba(252,211,77,.14);
  --coral: #fca5a5; --coral-soft: rgba(252,165,165,.14);
  --track: #25483f; --bezel: #102824;
}
.up *, .up *::before, .up *::after { box-sizing: border-box; }
.up h1, .up h2, .up h3, .up p, .up label { color: var(--txt); text-align: left; margin: 0; }
.up button { font-family: inherit; }

/* page header */
.up-top {
  display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center;
  gap: 10px; margin-bottom: 14px;
}
.up-title { display: flex; align-items: center; gap: 11px; }
.up-title-ico {
  width: 38px; height: 38px; border-radius: 11px; flex: none;
  background: var(--teal-soft); color: var(--teal); display: grid; place-items: center;
}
.up-title h1 { font-size: 1.2rem; font-weight: 700; line-height: 1.3; }
.up-crumb { font-size: .8rem; color: var(--muted); margin-top: 2px; }
.up-crumb b { color: var(--teal); font-weight: 600; }

/* gauge stats */
.up-stats {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px; margin-bottom: 14px;
}
.up-box {
  display: flex; align-items: center; gap: 12px; padding: 12px 14px; min-width: 0;
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  box-shadow: 0 1px 2px rgba(18,65,60,.04);
  transition: border-color .15s ease;
}
.up-box:hover { border-color: var(--teal); }
.up-gauge { width: 70px; height: 70px; flex: none; }
.up-bezel { fill: var(--bezel); stroke: var(--line); stroke-width: 1; }
.up-track { stroke: var(--track); }
.up-tick { stroke: var(--muted); opacity: .45; }
.up-hub { fill: var(--card); }
.up-pct { font-size: 8.5px; font-weight: 700; fill: var(--muted); font-family: inherit; }

.up-box-body { flex: 1; min-width: 0; }
.up-box b {
  display: block; font-size: .98rem; line-height: 1.3; font-weight: 700;
  color: var(--txt); margin-bottom: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.up-box span {
  display: block; font-size: .82rem; color: var(--muted); font-weight: 500;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.up-box-ico {
  width: 38px; height: 38px; border-radius: 11px; flex: none;
  display: grid; place-items: center;
}
.up-box-ico.sky { background: var(--sky-soft); color: var(--sky); }
.up-box-ico.teal { background: var(--teal-soft); color: var(--teal); }
.up-box-ico.amber { background: var(--amber-soft); color: var(--amber); }
.up-box-ico.coral { background: var(--coral-soft); color: var(--coral); }

/* card */
.up-card {
  background: var(--card); border: 1px solid var(--line); border-radius: 12px;
  overflow: hidden;
}
.up-card-h {
  display: flex; flex-wrap: wrap; align-items: center; gap: 8px;
  padding: 11px 14px; border-bottom: 1px solid var(--line); background: var(--soft);
}
.up-card-h h3 { font-size: .96rem; font-weight: 700; margin-right: auto; }
.up-tools { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }

.up-search { position: relative; }
.up-search svg { position: absolute; left: 10px; top: 50%; transform: translateY(-50%); color: var(--muted); pointer-events: none; }
.up-search .up-input { padding-left: 32px; width: 210px; }

.up-input {
  display: block; width: 100%; height: 36px; padding: 0 11px; font: inherit; font-size: .86rem;
  color: var(--txt); background: var(--field); border: 1px solid var(--line); border-radius: 9px;
  transition: border-color .15s;
}
.up-input:focus { outline: 0; border-color: var(--teal); }
.up-input::placeholder { color: var(--muted); }
.up.dark .up-input { color-scheme: dark; }

.up-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  height: 36px; padding: 0 13px; border-radius: 9px; font-size: .84rem; font-weight: 600;
  border: 1px solid var(--line); cursor: pointer; transition: background .15s, border-color .15s, color .15s;
}
.up-btn:disabled { opacity: .6; cursor: default; }
.up-btn.primary { background: var(--teal); border-color: var(--teal); color: #fff; }
.up.dark .up-btn.primary { color: #06302b; }
.up-btn.primary:hover:not(:disabled) { background: var(--teal-hover); border-color: var(--teal-hover); }
.up-btn.light { background: var(--card); color: var(--txt); }
.up-btn.light:hover:not(:disabled) { background: var(--soft); }
.up-btn.sm { height: 30px; width: 30px; padding: 0; border-radius: 8px; background: var(--card); color: var(--muted); }
.up-btn.o-blue:hover { background: var(--soft); color: var(--teal); border-color: var(--teal); }
.up-btn.o-amber:hover { background: var(--amber-soft); color: var(--amber); border-color: var(--amber); }
.up-btn.o-red:hover { background: var(--coral-soft); color: var(--coral); border-color: var(--coral); }
.up button:focus-visible { outline: 2px solid var(--teal); outline-offset: 2px; }
.up-spin { animation: up-rot .9s linear infinite; }
@keyframes up-rot { to { transform: rotate(360deg); } }

/* table */
.up-wrap { overflow-x: auto; }
.up-table { width: 100%; border-collapse: collapse; font-size: .88rem; min-width: 720px; }
.up-table th {
  text-align: left; padding: 9px 14px; font-weight: 600; font-size: .78rem; color: var(--muted);
  background: var(--soft); border-bottom: 1px solid var(--line); white-space: nowrap;
}
.up-table td { padding: 9px 14px; border-bottom: 1px solid var(--line); vertical-align: middle; }
.up-table tbody tr:last-child td { border-bottom: 0; }
.up-table tbody tr:hover td { background: var(--soft); }
.up-user { display: flex; align-items: center; gap: 10px; }
.up-user b { display: block; font-weight: 700; font-size: .88rem; }
.up-user small { color: var(--muted); font-size: .78rem; display: block; }
.up-av { width: 36px; height: 36px; border-radius: 10px; object-fit: cover; flex: none; }
.up-av.ph { display: grid; place-items: center; background: var(--teal-soft); color: var(--teal); font-weight: 700; font-size: .9rem; }
.up-acts { display: inline-flex; gap: 5px; }
.up-empty { text-align: center; color: var(--muted); padding: 26px 14px !important; font-size: .86rem; }

.up-badge {
  display: inline-flex; align-items: center; gap: 5px; padding: 2px 10px;
  border-radius: 999px; font-size: .76rem; font-weight: 600; text-transform: capitalize; white-space: nowrap;
}
.up-badge::before { content: ''; width: 5px; height: 5px; border-radius: 50%; background: currentColor; }
.up-badge.admin { background: var(--coral-soft); color: var(--coral); }
.up-badge.staff { background: var(--sky-soft); color: var(--sky); }
.up-badge.on { background: var(--teal-soft); color: var(--teal); }
.up-badge.off { background: var(--amber-soft); color: var(--amber); }

.up-card-f {
  display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center;
  gap: 8px; padding: 10px 14px; border-top: 1px solid var(--line); background: var(--soft);
  font-size: .82rem; color: var(--muted);
}
.up-pager { display: flex; gap: 4px; }
.up-pager button {
  min-width: 30px; height: 30px; padding: 0 7px; border: 1px solid var(--line);
  background: var(--card); color: var(--txt); border-radius: 8px; cursor: pointer; font-weight: 600; font-size: .8rem;
}
.up-pager button:hover:not(:disabled) { background: var(--teal-soft); color: var(--teal); }
.up-pager button.on { background: var(--teal); border-color: var(--teal); color: #fff; }
.up.dark .up-pager button.on { color: #06302b; }
.up-pager button:disabled { opacity: .45; cursor: default; }

/* loading */
.up-skel td div {
  height: 12px; border-radius: 6px;
  background: linear-gradient(90deg, rgba(128,128,128,.2) 25%, rgba(128,128,128,.1) 50%, rgba(128,128,128,.2) 75%);
  background-size: 200% 100%; animation: up-sh 1.2s infinite;
}
@keyframes up-sh { to { background-position: -200% 0; } }

/* modal */
.up-ov {
  position: fixed; inset: 0; z-index: 50; background: rgba(10,40,36,.45);
  backdrop-filter: blur(2px); display: grid; place-items: center; padding: 16px; overflow-y: auto;
}
.up-modal {
  width: 100%; background: var(--card); color: var(--txt); border: 1px solid var(--line);
  border-radius: 14px; box-shadow: 0 18px 40px rgba(0,0,0,.22); overflow: hidden;
  animation: up-in .14s ease-out;
}
@keyframes up-in { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: none; } }
.up-mh {
  display: flex; align-items: center; justify-content: space-between;
  padding: 13px 18px; border-bottom: 1px solid var(--line); background: var(--soft);
}
.up-mh h3 { font-size: 1.02rem; font-weight: 700; }
.up-mh button {
  width: 30px; height: 30px; border-radius: 8px; border: 1px solid var(--line);
  background: var(--card); color: var(--muted); cursor: pointer; display: grid; place-items: center;
}
.up-mh button:hover { background: var(--teal-soft); color: var(--teal); }
.up-mb { padding: 16px 18px; max-height: 75vh; overflow-y: auto; }
.up-mf {
  display: flex; justify-content: flex-end; gap: 8px;
  padding: 12px 18px; border-top: 1px solid var(--line); background: var(--soft);
}
.up-fg { margin-bottom: 12px; }
.up-fg label { display: block; margin-bottom: 4px; font-weight: 600; font-size: .82rem; color: var(--muted); }
.up-row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.up-pw { position: relative; }
.up-pw .up-input { padding-right: 38px; }
.up-pw button {
  position: absolute; right: 2px; top: 2px; height: 32px; width: 34px;
  border: 0; background: transparent; color: var(--muted); cursor: pointer; display: grid; place-items: center;
}
.up-up { display: flex; align-items: center; gap: 12px; }
.up-up .up-av { width: 52px; height: 52px; font-size: 1.05rem; }
.up-up input[type=file] { display: none; }
.up-hint { font-size: .76rem; color: var(--muted); margin-top: 4px; }

@media (max-width: 1180px) {
  .up-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 640px) {
  .up-stats { grid-template-columns: 1fr; }
  .up-search .up-input { width: 100%; }
  .up-search { flex: 1 1 100%; }
  .up-row2 { grid-template-columns: 1fr; }
}
@media (prefers-reduced-motion: reduce) { .up * { animation: none !important; transition: none !important; } }
`;

function Avatar({ src, name }) {
  const [bad, setBad] = useState(false);
  useEffect(() => setBad(false), [src]);
  return src && !bad ? (
    <img className="up-av" src={src} alt={name} onError={() => setBad(true)} />
  ) : (
    <div className="up-av ph">{String(name).charAt(0).toUpperCase()}</div>
  );
}

function Modal({
  title,
  onClose,
  closeLabel = "Close",
  width = 500,
  children,
}) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="up-ov"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="up-modal"
        style={{ maxWidth: width }}
        role="dialog"
        aria-modal="true"
      >
        <div className="up-mh">
          <h3>{title}</h3>
          <button type="button" onClick={onClose} aria-label={closeLabel}>
            <X size={15} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

const EMPTY_FORM = {
  username: "",
  name_kh: "",
  name_en: "",
  full_name: "",
  email: "",
  phone: "",
  password: "",
  role: "staff",
  status: "active",
  imageFile: null,
};

export default function UsersPage() {
  const { lang, t, p } = useTranslate("users");
  const isEn = lang === "en";

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [page, setPage] = useState(1);
  const [isDark, setIsDark] = useState(() =>
    document.documentElement.classList.contains("dark"),
  );

  // Modal Create / Edit User
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Modal Reset Password
  const [passwordModalUser, setPasswordModalUser] = useState(null);
  const [newPassword, setNewPassword] = useState("");

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains("dark"));
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, []);

  async function fetchUsers() {
    setLoading(true);
    try {
      const res = await listUsers();
      const list = res?.data ?? res ?? [];
      setUsers(Array.isArray(list) ? list : []);
      setPage(1);
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: t("error"),
        text: err.message || p.messages.loadError,
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Client-side filter (works even when backend getAllUsers has no query filter)
  const filteredUsers = useMemo(() => {
    const kw = search.trim().toLowerCase();
    return users.filter((u) => {
      const matchRole =
        !roleFilter || safeText(u.role, "").toLowerCase() === roleFilter;
      if (!matchRole) return false;
      if (!kw) return true;
      return [u.username, u.full_name, u.name_kh, u.name_en, u.email, u.phone]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(kw));
    });
  }, [users, search, roleFilter]);

  useEffect(() => {
    setPage(1);
  }, [search, roleFilter]);

  const stats = useMemo(() => {
    const total = filteredUsers.length;
    const active = filteredUsers.filter(isUserActive).length;
    const inactive = total - active;
    const admins = filteredUsers.filter(
      (u) => safeText(u.role, "").toLowerCase() === "admin",
    ).length;
    const pct = (n) => (total ? (n / total) * 100 : 0);

    return {
      total,
      active,
      inactive,
      admins,
      totalPct: total ? 100 : 0,
      activePct: pct(active),
      inactivePct: pct(inactive),
      adminPct: pct(admins),
    };
  }, [filteredUsers]);

  const pageCount = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const pageUsers = filteredUsers.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE,
  );

  const previewUrl = useMemo(() => {
    if (formData.imageFile) return URL.createObjectURL(formData.imageFile);
    return getFileUrl(editingUser?.image);
  }, [formData.imageFile, editingUser]);

  useEffect(() => {
    if (!formData.imageFile || !previewUrl?.startsWith("blob:"))
      return undefined;
    return () => URL.revokeObjectURL(previewUrl);
  }, [formData.imageFile, previewUrl]);

  function openCreateModal() {
    setEditingUser(null);
    setFormData(EMPTY_FORM);
    setShowPw(false);
    setShowFormModal(true);
  }

  function openEditModal(user) {
    setEditingUser(user);
    setFormData({
      username: safeText(user.username, ""),
      name_kh: safeText(user.name_kh, ""),
      name_en: safeText(user.name_en, ""),
      full_name: safeText(user.full_name, ""),
      email: safeText(user.email, ""),
      phone: safeText(user.phone, ""),
      password: "",
      role: safeText(user.role, "staff"),
      status: isUserActive(user) ? "active" : "inactive",
      imageFile: null,
    });
    setShowFormModal(true);
  }

  async function handleSaveUser(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const finalFullName =
        formData.full_name.trim() ||
        formData.name_en.trim() ||
        formData.name_kh.trim() ||
        formData.username.trim();

      const fd = new FormData();
      fd.append("username", formData.username.trim());
      fd.append("full_name", finalFullName);
      fd.append("name_kh", formData.name_kh.trim());
      fd.append("name_en", formData.name_en.trim());
      fd.append("email", formData.email.trim());
      fd.append("phone", formData.phone.trim());
      fd.append("role", formData.role);
      fd.append("status", formData.status);

      if (formData.imageFile) {
        fd.append("image", formData.imageFile);
      }

      if (editingUser) {
        await updateUser(editingUser.id, fd);
        await Swal.fire({
          icon: "success",
          title: p.messages.updated,
          timer: 1000,
          showConfirmButton: false,
        });
      } else {
        fd.append("password_hash", formData.password);
        await createUser(fd);
        await Swal.fire({
          icon: "success",
          title: p.messages.created,
          timer: 1000,
          showConfirmButton: false,
        });
      }

      setShowFormModal(false);
      fetchUsers();
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: t("error"),
        text: err.message || p.messages.saveError,
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteUser(user) {
    const userName = getDisplayName(user, isEn, p.thisUser);
    const confirm = await Swal.fire({
      icon: "warning",
      title: t("confirmDelete"),
      text: p.messages.deleteConfirm.replace("{name}", userName),
      showCancelButton: true,
      confirmButtonText: t("delete"),
      cancelButtonText: t("cancel"),
      confirmButtonColor: "#c8483a",
      cancelButtonColor: "#0f766e",
    });
    if (!confirm.isConfirmed) return;

    try {
      await deleteUser(user.id);
      await Swal.fire({
        icon: "success",
        title: p.messages.deleted,
        timer: 1000,
        showConfirmButton: false,
      });
      fetchUsers();
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: t("error"),
        text: err.message || p.messages.deleteError,
      });
    }
  }

  async function handleResetPassword(e) {
    e.preventDefault();
    if (!passwordModalUser) return;
    try {
      await resetUserPassword(passwordModalUser.id, newPassword);
      await Swal.fire({
        icon: "success",
        title: p.messages.passwordUpdated,
        timer: 1000,
        showConfirmButton: false,
      });
      setPasswordModalUser(null);
      setNewPassword("");
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: t("error"),
        text: err.message || p.messages.resetPasswordError,
      });
    }
  }

  const set = (k) => (e) => setFormData({ ...formData, [k]: e.target.value });

  const gaugeCards = [
    {
      key: "total",
      title: p.stats.total,
      sub: `${stats.total} ${p.stats.unit}`,
      pct: stats.totalPct,
      color: isDark ? "#67e8f9" : "#0e7490",
      tone: "sky",
      icon: Users,
    },
    {
      key: "active",
      title: p.stats.active,
      sub: `${stats.active} / ${stats.total}`,
      pct: stats.activePct,
      color: isDark ? "#5eead4" : "#0f766e",
      tone: "teal",
      icon: UserCheck,
    },
    {
      key: "inactive",
      title: p.stats.inactive,
      sub: `${stats.inactive} / ${stats.total}`,
      pct: stats.inactivePct,
      color: isDark ? "#fcd34d" : "#b7791f",
      tone: "amber",
      icon: UserX,
    },
    {
      key: "admins",
      title: p.stats.admins,
      sub: `${stats.admins} / ${stats.total}`,
      pct: stats.adminPct,
      color: isDark ? "#fca5a5" : "#c8483a",
      tone: "coral",
      icon: ShieldCheck,
    },
  ];

  return (
    <div className={`up ${isDark ? "dark" : ""}`}>
      <style>{css}</style>

      {/* Page header */}
      <div className="up-top">
        <div className="up-title">
          <span className="up-title-ico">
            <Users size={19} strokeWidth={1.9} />
          </span>
          <div>
            <h1>{p.title}</h1>
            <div className="up-crumb">
              <b>{t("home")}</b> / {p.breadcrumb}
            </div>
          </div>
        </div>
      </div>

      {/* Gauge Stats */}
      <div className="up-stats">
        {gaugeCards.map((g) => {
          const Icon = g.icon;
          return (
            <div key={g.key} className="up-box">
              <Gauge percent={loading ? 0 : g.pct} color={g.color} />
              <div className="up-box-body">
                <b>{g.title}</b>
                <span title={g.sub}>{loading ? "..." : g.sub}</span>
              </div>
              <span className={`up-box-ico ${g.tone}`}>
                <Icon size={17} />
              </span>
            </div>
          );
        })}
      </div>

      {/* Card */}
      <div className="up-card">
        <div className="up-card-h">
          <h3>{p.listTitle}</h3>
          <div className="up-tools">
            <div className="up-search">
              <Search size={14} />
              <input
                className="up-input"
                type="text"
                placeholder={p.searchPlaceholder}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              className="up-input"
              style={{ width: 135 }}
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <option value="">{p.allRoles}</option>
              <option value="admin">admin</option>
              <option value="staff">staff</option>
            </select>
            <button
              className="up-btn light"
              onClick={fetchUsers}
              disabled={loading}
              title={t("refresh")}
              aria-label={t("refresh")}
            >
              <RefreshCw size={14} className={loading ? "up-spin" : ""} />
            </button>
            <button className="up-btn primary" onClick={openCreateModal}>
              <Plus size={15} strokeWidth={2.2} />
              <span>{p.addBtn}</span>
            </button>
          </div>
        </div>

        <div className="up-wrap">
          <table className="up-table">
            <thead>
              <tr>
                <th style={{ width: 52 }}>#</th>
                <th>{p.fields.user}</th>
                <th>{isEn ? "Contact" : "ទំនាក់ទំនង"}</th>
                <th>{p.fields.role}</th>
                <th>{t("status")}</th>
                <th style={{ textAlign: "right" }}>{t("actions")}</th>
              </tr>
            </thead>
            <tbody>
              {loading &&
                [1, 2, 3, 4].map((i) => (
                  <tr key={i} className="up-skel">
                    <td>
                      <div style={{ width: 18 }} />
                    </td>
                    <td>
                      <div style={{ width: "60%" }} />
                    </td>
                    <td>
                      <div style={{ width: "70%" }} />
                    </td>
                    <td>
                      <div style={{ width: 55 }} />
                    </td>
                    <td>
                      <div style={{ width: 55 }} />
                    </td>
                    <td>
                      <div style={{ width: 80, marginLeft: "auto" }} />
                    </td>
                  </tr>
                ))}

              {!loading &&
                pageUsers.map((u, idx) => {
                  const nameText = getDisplayName(u, isEn, p.defaultUser);
                  const secondaryName = isEn
                    ? u.name_kh
                    : u.name_en || u.full_name;
                  const role = safeText(u.role, "staff");
                  const active = isUserActive(u);
                  return (
                    <tr key={safeText(u.id, idx)}>
                      <td style={{ color: "var(--muted)" }}>
                        {(page - 1) * PAGE_SIZE + idx + 1}
                      </td>
                      <td>
                        <div className="up-user">
                          <Avatar src={getFileUrl(u.image)} name={nameText} />
                          <div>
                            <b>{nameText}</b>
                            <small>
                              @{safeText(u.username)}
                              {secondaryName && secondaryName !== nameText
                                ? ` · ${secondaryName}`
                                : ""}
                            </small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="up-user">
                          <div>
                            <small style={{ color: "var(--txt)" }}>
                              {safeText(u.email)}
                            </small>
                            <small>{safeText(u.phone)}</small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={`up-badge ${role.toLowerCase()}`}>
                          {role}
                        </span>
                      </td>
                      <td>
                        <span className={`up-badge ${active ? "on" : "off"}`}>
                          {active
                            ? p.statusLabel.active
                            : p.statusLabel.inactive}
                        </span>
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <div className="up-acts">
                          <button
                            className="up-btn sm o-blue"
                            onClick={() => openEditModal(u)}
                            title={t("edit")}
                            aria-label={t("edit")}
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            className="up-btn sm o-amber"
                            onClick={() => {
                              setPasswordModalUser(u);
                              setNewPassword("");
                            }}
                            title={p.resetPasswordTitle}
                            aria-label={p.resetPasswordTitle}
                          >
                            <KeyRound size={13} />
                          </button>
                          <button
                            className="up-btn sm o-red"
                            onClick={() => handleDeleteUser(u)}
                            title={t("delete")}
                            aria-label={t("delete")}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}

              {!loading && filteredUsers.length === 0 && (
                <tr>
                  <td colSpan={6} className="up-empty">
                    {p.empty}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="up-card-f">
          <span>
            {filteredUsers.length === 0
              ? t("noData")
              : isEn
                ? `Showing ${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, filteredUsers.length)} of ${filteredUsers.length}`
                : `បង្ហាញ ${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, filteredUsers.length)} ក្នុងចំណោម ${filteredUsers.length}`}
          </span>
          {pageCount > 1 && (
            <div className="up-pager">
              <button
                disabled={page === 1}
                onClick={() => setPage((pg) => pg - 1)}
              >
                «
              </button>
              {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  className={n === page ? "on" : ""}
                  onClick={() => setPage(n)}
                >
                  {n}
                </button>
              ))}
              <button
                disabled={page === pageCount}
                onClick={() => setPage((pg) => pg + 1)}
              >
                »
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Create / Edit Modal */}
      {showFormModal && (
        <Modal
          title={editingUser ? p.editTitle : p.addTitle}
          closeLabel={t("close")}
          onClose={() => setShowFormModal(false)}
        >
          <form onSubmit={handleSaveUser}>
            <div className="up-mb">
              <div className="up-fg">
                <label>{p.fields.avatar}</label>
                <div className="up-up">
                  <Avatar
                    src={previewUrl}
                    name={
                      formData.name_en ||
                      formData.name_kh ||
                      formData.username ||
                      "U"
                    }
                  />
                  <div>
                    <label
                      className="up-btn light"
                      style={{ cursor: "pointer", margin: 0 }}
                    >
                      <ImagePlus size={14} />
                      <span>{p.fields.chooseImage}</span>
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp,.gif"
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            imageFile: e.target.files?.[0] || null,
                          })
                        }
                      />
                    </label>
                    <div className="up-hint">{p.fields.imageHint}</div>
                  </div>
                </div>
              </div>

              <div className="up-row2">
                <div className="up-fg">
                  <label htmlFor="f-username">
                    {isEn ? "Username *" : "ឈ្មោះអ្នកប្រើប្រាស់ (Username) *"}
                  </label>
                  <input
                    id="f-username"
                    className="up-input"
                    type="text"
                    required
                    value={formData.username}
                    onChange={set("username")}
                  />
                </div>
                <div className="up-fg">
                  <label htmlFor="f-phone">
                    {isEn ? "Phone" : "លេខទូរស័ព្ទ"}
                  </label>
                  <input
                    id="f-phone"
                    className="up-input"
                    type="text"
                    value={formData.phone}
                    onChange={set("phone")}
                  />
                </div>
              </div>

              <div className="up-row2">
                <div className="up-fg">
                  <label htmlFor="f-name-kh">
                    {isEn ? "Name (Khmer)" : "ឈ្មោះ (ខ្មែរ)"}
                  </label>
                  <input
                    id="f-name-kh"
                    className="up-input"
                    type="text"
                    value={formData.name_kh}
                    onChange={set("name_kh")}
                  />
                </div>
                <div className="up-fg">
                  <label htmlFor="f-name-en">
                    {isEn ? "Name (English)" : "ឈ្មោះ (អង់គ្លេស)"}
                  </label>
                  <input
                    id="f-name-en"
                    className="up-input"
                    type="text"
                    value={formData.name_en}
                    onChange={set("name_en")}
                  />
                </div>
              </div>

              <div className="up-fg">
                <label htmlFor="f-full-name">{p.fields.fullNameReq}</label>
                <input
                  id="f-full-name"
                  className="up-input"
                  type="text"
                  required
                  value={formData.full_name}
                  onChange={set("full_name")}
                />
              </div>

              <div className="up-fg">
                <label htmlFor="f-email">
                  {isEn ? "Email" : "អ៊ីមែល (Email)"}
                </label>
                <input
                  id="f-email"
                  className="up-input"
                  type="email"
                  value={formData.email}
                  onChange={set("email")}
                />
              </div>

              {!editingUser && (
                <div className="up-fg">
                  <label htmlFor="f-pw">{p.fields.passwordReq}</label>
                  <div className="up-pw">
                    <input
                      id="f-pw"
                      className="up-input"
                      type={showPw ? "text" : "password"}
                      required
                      minLength={6}
                      value={formData.password}
                      onChange={set("password")}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      aria-label="Toggle password"
                    >
                      {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>
              )}

              <div className="up-row2">
                <div className="up-fg">
                  <label htmlFor="f-role">{p.fields.role}</label>
                  <select
                    id="f-role"
                    className="up-input"
                    value={formData.role}
                    onChange={set("role")}
                  >
                    <option value="admin">admin</option>
                    <option value="staff">staff</option>
                  </select>
                </div>

                <div className="up-fg">
                  <label htmlFor="f-act">{t("status")}</label>
                  <select
                    id="f-act"
                    className="up-input"
                    value={formData.status}
                    onChange={set("status")}
                  >
                    <option value="active">{p.statusLabel.active}</option>
                    <option value="inactive">{p.statusLabel.inactive}</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="up-mf">
              <button
                type="button"
                className="up-btn light"
                onClick={() => setShowFormModal(false)}
              >
                {t("cancel")}
              </button>
              <button
                type="submit"
                className="up-btn primary"
                disabled={submitting}
              >
                {submitting ? t("saving") : t("save")}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Reset Password Modal */}
      {passwordModalUser && (
        <Modal
          title={`${p.resetPasswordTitle}: ${getDisplayName(passwordModalUser, isEn)}`}
          closeLabel={t("close")}
          width={390}
          onClose={() => setPasswordModalUser(null)}
        >
          <form onSubmit={handleResetPassword}>
            <div className="up-mb">
              <div className="up-fg" style={{ marginBottom: 0 }}>
                <label htmlFor="n-pw">{p.fields.newPassword}</label>
                <input
                  id="n-pw"
                  className="up-input"
                  type="password"
                  required
                  minLength={6}
                  autoFocus
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
            </div>
            <div className="up-mf">
              <button
                type="button"
                className="up-btn light"
                onClick={() => setPasswordModalUser(null)}
              >
                {t("cancel")}
              </button>
              <button type="submit" className="up-btn primary">
                {p.updatePasswordBtn}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
