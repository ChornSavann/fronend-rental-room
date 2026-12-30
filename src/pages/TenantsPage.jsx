import { useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import toastr from "toastr";
import {
  Users,
  Plus,
  Pencil,
  Trash2,
  Search,
  RefreshCw,
  X,
  UserCheck,
  UserX,
  PhoneCall,
  UserRound,
  MapPin,
  FileText,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import {
  listTenants,
  createTenant,
  updateTenant,
  deleteTenant,
} from "../services/tenantService";
import { useTranslate } from "../utils/translate";

function safeText(val, fallback = "-") {
  if (val === null || val === undefined || val === "") return fallback;
  if (typeof val === "object") {
    return (
      val.full_name ??
      val.name_kh ??
      val.name_en ??
      val.name ??
      JSON.stringify(val)
    );
  }
  return String(val);
}

function initial(name) {
  const s = safeText(name, "").trim();
  return s ? Array.from(s)[0].toUpperCase() : "?";
}

function formatDate(val) {
  if (!val) return "-";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleDateString("en-GB");
}

function toDateInput(val) {
  if (!val) return "";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

const day = (d) => (d ? String(d).slice(0, 10) : "");

const MONTHS = [
  { value: "01", kh: "មករា (01)", en: "Jan (01)" },
  { value: "02", kh: "កុម្ភៈ (02)", en: "Feb (02)" },
  { value: "03", kh: "មីនា (03)", en: "Mar (03)" },
  { value: "04", kh: "មេសា (04)", en: "Apr (04)" },
  { value: "05", kh: "ឧសភា (05)", en: "May (05)" },
  { value: "06", kh: "មិថុនា (06)", en: "Jun (06)" },
  { value: "07", kh: "កក្កដា (07)", en: "Jul (07)" },
  { value: "08", kh: "សីហា (08)", en: "Aug (08)" },
  { value: "09", kh: "កញ្ញា (09)", en: "Sep (09)" },
  { value: "10", kh: "តុលា (10)", en: "Oct (10)" },
  { value: "11", kh: "វិច្ឆិកា (11)", en: "Nov (11)" },
  { value: "12", kh: "ធ្នូ (12)", en: "Dec (12)" },
];

const STATUS_CLS = {
  active: "ok",
  moved_out: "off",
};

/* ---------- Gauge (បែប dial មាន needle) ---------- */
function Gauge({ percent, color }) {
  const p = Math.max(0, Math.min(100, Number(percent) || 0)) / 100;
  const R = 27;
  const C = 2 * Math.PI * R;
  const arc = 0.75 * C;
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
    <svg className="tp-gauge" viewBox="0 0 80 80" aria-hidden="true">
      <circle cx="40" cy="40" r="37" className="tp-bezel" />
      <circle
        cx="40"
        cy="40"
        r={R}
        fill="none"
        className="tp-track"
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
          className="tp-tick"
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
        className="tp-hub"
        stroke={color}
        strokeWidth="1.4"
      />
      <text x="40" y="67" textAnchor="middle" className="tp-pct">
        {Math.round(p * 100)}%
      </text>
    </svg>
  );
}

const css = `
.tp {
  --bg: #f1f8f6; --card: #ffffff; --line: #d9e9e5; --soft: #eaf5f2;
  --section: #f7fbfa;
  --txt: #12413c; --muted: #6b8a85; --field: #ffffff;
  --teal: #0f766e; --teal-hover: #0b5f58; --teal-soft: #cdebe4;
  --sky: #0e7490; --sky-soft: #d3eef5;
  --amber: #b7791f; --amber-soft: #fbefd5;
  --slate: #4b6360; --slate-soft: #e3ecea;
  --coral: #c8483a; --coral-soft: #fbe3df;
  --track: #e2ece9; --bezel: #f5faf8;
  width: 100%; color: var(--txt); text-align: left;
  font-family: 'Kantumruy Pro', system-ui, sans-serif;
}
.tp.dark {
  --bg: #122825; --card: #15302c; --line: #25483f; --soft: #1b3a35;
  --section: #122926;
  --txt: #e3f3ef; --muted: #8fb0a9; --field: #102824;
  --teal: #5eead4; --teal-hover: #99f6e4; --teal-soft: rgba(94,234,212,.15);
  --sky: #67e8f9; --sky-soft: rgba(103,232,249,.14);
  --amber: #fcd34d; --amber-soft: rgba(252,211,77,.14);
  --slate: #a9c2bd; --slate-soft: rgba(169,194,189,.14);
  --coral: #fca5a5; --coral-soft: rgba(252,165,165,.14);
  --track: #25483f; --bezel: #102824;
}
.tp *, .tp *::before, .tp *::after { box-sizing: border-box; }
.tp h2, .tp h3, .tp h4, .tp p, .tp label { color: var(--txt); margin: 0; text-align: left; }

/* header */
.tp-head {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
  gap: 10px; margin-bottom: 14px;
}
.tp-title { display: flex; align-items: center; gap: 11px; }
.tp-title-ico {
  width: 40px; height: 40px; border-radius: 12px; flex: none;
  background: var(--teal-soft); color: var(--teal); display: grid; place-items: center;
}
.tp-title h2 { font-size: 1.22rem; font-weight: 700; line-height: 1.3; }
.tp-title p { margin-top: 2px; font-size: .82rem; color: var(--muted); }

/* gauge stats */
.tp-stats {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px; margin-bottom: 14px;
}
.tp-box {
  display: flex; align-items: center; gap: 12px; padding: 12px 14px; min-width: 0;
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  box-shadow: 0 1px 3px rgba(18,65,60,.04);
  transition: border-color .15s ease, transform .15s ease;
}
.tp-box:hover { border-color: var(--teal); transform: translateY(-1px); }
.tp-gauge { width: 68px; height: 68px; flex: none; }
.tp-bezel { fill: var(--bezel); stroke: var(--line); stroke-width: 1; }
.tp-track { stroke: var(--track); }
.tp-tick { stroke: var(--muted); opacity: .45; }
.tp-hub { fill: var(--card); }
.tp-pct { font-size: 8.5px; font-weight: 700; fill: var(--muted); font-family: inherit; }

.tp-box-body { flex: 1; min-width: 0; }
.tp-box b {
  display: block; font-size: .96rem; line-height: 1.3; font-weight: 700;
  color: var(--txt); margin-bottom: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.tp-box span {
  display: block; font-size: .82rem; color: var(--muted); font-weight: 500;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.tp-box-ico {
  width: 38px; height: 38px; border-radius: 11px; flex: none;
  display: grid; place-items: center;
}
.tp-box-ico.teal { background: var(--teal-soft); color: var(--teal); }
.tp-box-ico.sky { background: var(--sky-soft); color: var(--sky); }
.tp-box-ico.amber { background: var(--amber-soft); color: var(--amber); }
.tp-box-ico.coral { background: var(--coral-soft); color: var(--coral); }

/* buttons */
.tp-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  height: 38px; padding: 0 15px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--card); color: var(--txt); font: inherit; font-size: .87rem; font-weight: 600;
  cursor: pointer; transition: background .15s ease, border-color .15s ease, transform .1s ease;
}
.tp-btn:hover:not(:disabled) { background: var(--soft); }
.tp-btn.primary { background: var(--teal); border-color: var(--teal); color: #fff; }
.tp.dark .tp-btn.primary { color: #06302b; }
.tp-btn.primary:hover:not(:disabled) { background: var(--teal-hover); border-color: var(--teal-hover); }
.tp-btn:disabled { opacity: .6; cursor: default; }
.tp-btn:focus-visible, .tp-icon-btn:focus-visible, .tp-input:focus-visible, .tp-select:focus-visible {
  outline: 2px solid var(--teal); outline-offset: 2px;
}
.tp-spin { animation: tp-rot 1s linear infinite; }
@keyframes tp-rot { to { transform: rotate(360deg); } }

/* filters */
.tp-filters { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; align-items: center; }
.tp-search { position: relative; flex: 1 1 240px; }
.tp-search svg { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--muted); pointer-events: none; }
.tp-date-group { display: inline-flex; align-items: center; gap: 6px; }
.tp-select {
  height: 38px; padding: 0 10px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--field); color: var(--txt); font: inherit; font-size: .84rem; font-weight: 600;
  cursor: pointer;
}
.tp-select:focus { outline: none; border-color: var(--teal); box-shadow: 0 0 0 3px var(--teal-soft); }
.tp-input {
  width: 100%; height: 38px; padding: 0 12px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--field); color: var(--txt); font: inherit; font-size: .88rem;
  transition: border-color .15s ease, box-shadow .15s ease;
}
.tp-input:focus {
  outline: none;
  border-color: var(--teal);
  box-shadow: 0 0 0 3px var(--teal-soft);
}
.tp-search .tp-input { padding-left: 36px; }
.tp-filters select.tp-input { width: auto; min-width: 155px; }
.tp-input::placeholder { color: var(--muted); opacity: .75; }
.tp textarea.tp-input { height: auto; padding: 9px 12px; resize: vertical; line-height: 1.5; }
.tp.dark .tp-input, .tp.dark .tp-select { color-scheme: dark; }

/* table */
.tp-card {
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  overflow: hidden; box-shadow: 0 1px 3px rgba(18,65,60,.04);
}
.tp-table-scroll {
  width: 100%; overflow-x: auto;
  scrollbar-width: thin; scrollbar-color: var(--line) transparent;
}
.tp table {
  width: max-content;
  min-width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  font-size: .86rem;
}
.tp th {
  text-align: left; padding: 12px 16px; font-weight: 700; font-size: .78rem;
  color: var(--muted); background: var(--soft); white-space: nowrap;
  border-bottom: 1px solid var(--line);
  position: sticky; top: 0; z-index: 2;
}
.tp-sort-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
}
.tp-sort-btn:hover, .tp-sort-btn.active { color: var(--teal); }
.tp td {
  padding: 11px 16px; border-bottom: 1px solid var(--line);
  vertical-align: middle; white-space: nowrap; background: var(--card);
  transition: background .12s ease;
}
.tp tbody tr:last-child td { border-bottom: 0; }
.tp tbody tr:hover td { background: var(--soft); }
.tp .num { text-align: right; }

/* sticky right action column */
.tp th.sticky-r,
.tp td.sticky-r {
  position: sticky; right: 0; z-index: 3;
  box-shadow: -6px 0 12px -8px rgba(18, 65, 60, .14);
}
.tp th.sticky-r { background: var(--soft); z-index: 4; }
.tp tbody tr:hover td.sticky-r { background: var(--soft); }

.tp-id { color: var(--muted); font-size: .8rem; font-weight: 600; }
.tp-person { display: flex; align-items: center; gap: 9px; }
.tp-avatar {
  width: 30px; height: 30px; flex: none; border-radius: 8px;
  background: var(--teal-soft); color: var(--teal); font-weight: 700;
  display: grid; place-items: center; font-size: .82rem;
}
.tp-name { font-weight: 700; color: var(--txt); }
.tp-muted { color: var(--muted); }
.tp-clip { max-width: 190px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tp-badge {
  display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px;
  border-radius: 999px; font-size: .77rem; font-weight: 600; white-space: nowrap;
}
.tp-badge::before { content: ''; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.tp-badge.ok { background: var(--teal-soft); color: var(--teal); }
.tp-badge.off { background: var(--slate-soft); color: var(--slate); }

.tp-gender-pill {
  display: inline-block; padding: 2px 9px; border-radius: 7px;
  background: var(--section); border: 1px solid var(--line);
  font-size: .78rem; font-weight: 600; color: var(--txt);
}

.tp-actions { display: inline-flex; gap: 6px; }
.tp-icon-btn {
  width: 32px; height: 32px; display: grid; place-items: center; border-radius: 8px;
  border: 1px solid var(--line); background: var(--card); color: var(--muted); cursor: pointer;
  transition: background .15s ease, color .15s ease, border-color .15s ease;
}
.tp-icon-btn:hover { background: var(--teal-soft); color: var(--teal); border-color: var(--teal); }
.tp-icon-btn.danger:hover { background: var(--coral-soft); color: var(--coral); border-color: var(--coral); }
.tp-empty { text-align: center; color: var(--muted); padding: 32px 14px !important; font-size: .88rem; }

.tp-table-foot {
  display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  padding: 9px 14px; font-size: .8rem; color: var(--muted);
  background: var(--section); border-top: 1px solid var(--line);
}

/* modal */
.tp-overlay {
  position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; padding: 16px;
  background: rgba(10, 40, 36, .48); backdrop-filter: blur(3px);
  animation: tp-fade .18s ease;
}
@keyframes tp-fade { from { opacity: 0; } to { opacity: 1; } }

.tp-modal {
  width: 100%; max-width: 780px; max-height: calc(100vh - 32px);
  display: flex; flex-direction: column;
  background: var(--card); color: var(--txt); border: 1px solid var(--line);
  border-radius: 18px; overflow: hidden;
  box-shadow: 0 24px 60px rgba(0, 0, 0, .24);
  animation: tp-pop .2s cubic-bezier(.22, 1, .36, 1);
}
@keyframes tp-pop { from { opacity: 0; transform: translateY(10px) scale(.98); } to { opacity: 1; transform: none; } }

.tp-modal-head {
  flex: none; display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 16px 22px; background: var(--card); border-bottom: 1px solid var(--line);
}
.tp-modal-title-wrap { display: flex; align-items: center; gap: 11px; }
.tp-modal-ico {
  width: 38px; height: 38px; border-radius: 11px; flex: none;
  background: var(--teal-soft); color: var(--teal); display: grid; place-items: center;
}
.tp-modal-head h3 { font-size: 1.08rem; font-weight: 700; line-height: 1.3; }
.tp-modal-head p { font-size: .79rem; color: var(--muted); margin-top: 1px; }

.tp-modal-form {
  display: flex; flex-direction: column; min-height: 0; flex: 1;
}
.tp-modal-body {
  flex: 1; overflow-y: auto; padding: 18px 22px;
  display: flex; flex-direction: column; gap: 16px;
  scrollbar-width: thin; scrollbar-color: var(--line) transparent;
}

.tp-section {
  background: var(--section); border: 1px solid var(--line);
  border-radius: 13px; padding: 14px 16px;
}
.tp-section-title {
  display: flex; align-items: center; gap: 7px;
  font-size: .84rem; font-weight: 700; color: var(--teal);
  margin-bottom: 12px;
}

.tp-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.tp-grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.tp-span-2 { grid-column: span 2; }
.tp-span-3 { grid-column: 1 / -1; }

.tp-field label {
  display: block; margin-bottom: 5px; font-size: .8rem; font-weight: 600; color: var(--muted);
}
.tp-req { color: var(--coral); margin-left: 2px; }

.tp-foot {
  flex: none; display: flex; align-items: center; justify-content: flex-end; gap: 10px;
  padding: 14px 22px; background: var(--card); border-top: 1px solid var(--line);
}

@media (max-width: 1180px) { .tp-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 720px) {
  .tp-grid-3 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .tp-span-2 { grid-column: span 1; }
}
@media (max-width: 640px) { .tp-stats { grid-template-columns: 1fr; } }
@media (max-width: 560px) {
  .tp-grid-2, .tp-grid-3 { grid-template-columns: 1fr; }
  .tp-filters select.tp-input { flex: 1 1 140px; }
  .tp-modal-body { padding: 14px 16px; }
  .tp-modal-head, .tp-foot { padding: 12px 16px; }
}
@media (prefers-reduced-motion: reduce) {
  .tp-spin, .tp-overlay, .tp-modal { animation: none; }
  .tp-btn, .tp-icon-btn, .tp-box { transition: none; }
}
`;

const EMPTY_FORM = {
  name_kh: "",
  name_en: "",
  full_name: "",
  telegram: "",
  gender: "other",
  date_of_birth: "",
  nationality: "Cambodian",
  occupation: "",
  phone: "",
  id_card_number: "",
  address: "",
  current_address: "",
  emergency_contact: "",
  status: "active",
  notes: "",
};

export default function TenantsPage() {
  const { lang, t, p } = useTranslate("tenants");
  const isEn = lang === "en";

  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [yearFilter, setYearFilter] = useState("");
  const [monthFilter, setMonthFilter] = useState("");
  const [sortBy, setSortBy] = useState("id");
  const [sortDir, setSortDir] = useState("desc");
  const [isDark, setIsDark] = useState(() =>
    document.documentElement.classList.contains("dark"),
  );

  const [showModal, setShowModal] = useState(false);
  const [editingTenant, setEditingTenant] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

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

  async function fetchTenants() {
    setLoading(true);
    try {
      const res = await listTenants();
      const list = res?.data ?? res ?? [];
      setTenants(Array.isArray(list) ? list : []);
    } catch (err) {
      toastr.error(err?.message || p.messages.loadError, t("error"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchTenants();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!showModal) return undefined;
    const onKey = (e) => e.key === "Escape" && setShowModal(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showModal]);

  const availableYears = useMemo(() => {
    const set = new Set([String(new Date().getFullYear())]);
    tenants.forEach((tn) => {
      const d = day(tn.created_at);
      if (d.length >= 4) set.add(d.slice(0, 4));
    });
    return Array.from(set).sort((a, b) => Number(b) - Number(a));
  }, [tenants]);

  function handleSort(key) {
    if (sortBy === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(key);
      setSortDir(key === "id" || key === "date_of_birth" ? "desc" : "asc");
    }
  }

  function openCreateModal() {
    setEditingTenant(null);
    setForm(EMPTY_FORM);
    setShowModal(true);
  }

  function openEditModal(tenant) {
    setEditingTenant(tenant);
    setForm({
      name_kh: safeText(tenant.name_kh, ""),
      name_en: safeText(tenant.name_en, ""),
      full_name: safeText(tenant.full_name, ""),
      telegram: safeText(tenant.telegram, ""),
      gender: safeText(tenant.gender, "other"),
      date_of_birth: toDateInput(tenant.date_of_birth),
      nationality: safeText(tenant.nationality, "Cambodian"),
      occupation: safeText(tenant.occupation, ""),
      phone: safeText(tenant.phone, ""),
      id_card_number: safeText(tenant.id_card_number, ""),
      address: safeText(tenant.address, ""),
      current_address: safeText(tenant.current_address, ""),
      emergency_contact: safeText(tenant.emergency_contact, ""),
      status: safeText(tenant.status, "active"),
      notes: safeText(tenant.notes, ""),
    });
    setShowModal(true);
  }

  async function handleSave(e) {
    e.preventDefault();

    const nameKh = form.name_kh.trim();
    const nameEn = form.name_en.trim();
    const fullName = form.full_name.trim() || nameEn || nameKh;
    const phone = form.phone.trim();

    if (!nameKh || !nameEn || !fullName || !phone) {
      toastr.warning(p.messages.requiredError, t("missingFields"));
      return;
    }

    setSubmitting(true);

    const payload = {
      name_kh: nameKh,
      name_en: nameEn,
      full_name: fullName,
      telegram: form.telegram.trim() || null,
      gender: form.gender || "other",
      date_of_birth: form.date_of_birth || null,
      nationality: form.nationality.trim() || "Cambodian",
      occupation: form.occupation.trim() || null,
      phone,
      id_card_number: form.id_card_number.trim() || null,
      address: form.address.trim() || null,
      current_address: form.current_address.trim() || null,
      emergency_contact: form.emergency_contact.trim() || null,
      status: form.status || "active",
      notes: form.notes.trim() || null,
    };

    try {
      if (editingTenant) {
        await updateTenant(editingTenant.id, payload);
        toastr.success(p.messages.updated);
      } else {
        await createTenant(payload);
        toastr.success(p.messages.created);
      }

      setShowModal(false);
      fetchTenants();
    } catch (err) {
      toastr.error(
        err?.response?.data?.message || err?.message || p.messages.saveError,
        t("error"),
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(tenant) {
    const tenantName = safeText(
      tenant.name_kh || tenant.full_name || tenant.name_en,
      isEn ? "this tenant" : "អ្នកជួលនេះ",
    );
    const confirm = await Swal.fire({
      icon: "warning",
      title: t("confirmDelete"),
      text: t("messages.deleteConfirm", { name: tenantName }),
      showCancelButton: true,
      confirmButtonText: t("delete"),
      cancelButtonText: t("cancel"),
      confirmButtonColor: "#c8483a",
      cancelButtonColor: "#0f766e",
    });

    if (!confirm.isConfirmed) return;

    try {
      await deleteTenant(tenant.id);
      toastr.success(p.messages.deleted);
      fetchTenants();
    } catch (err) {
      toastr.error(
        err?.response?.data?.message || err?.message || p.messages.deleteError,
        t("error"),
      );
    }
  }

  const periodTenants = useMemo(() => {
    return tenants.filter((tn) => {
      const d = day(tn.created_at);
      if (yearFilter && d.slice(0, 4) !== yearFilter) return false;
      if (monthFilter && d.slice(5, 7) !== monthFilter) return false;
      return true;
    });
  }, [tenants, yearFilter, monthFilter]);

  const filteredTenants = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    const list = periodTenants.filter((tenant) => {
      if (
        statusFilter &&
        String(tenant.status || "").toLowerCase() !== statusFilter
      ) {
        return false;
      }
      if (!keyword) return true;
      return (
        String(tenant.name_kh || "")
          .toLowerCase()
          .includes(keyword) ||
        String(tenant.name_en || "")
          .toLowerCase()
          .includes(keyword) ||
        String(tenant.full_name || "")
          .toLowerCase()
          .includes(keyword) ||
        String(tenant.phone || "")
          .toLowerCase()
          .includes(keyword) ||
        String(tenant.telegram || "")
          .toLowerCase()
          .includes(keyword) ||
        String(tenant.id_card_number || "")
          .toLowerCase()
          .includes(keyword) ||
        String(tenant.occupation || "")
          .toLowerCase()
          .includes(keyword)
      );
    });

    const getSortVal = (tn) => {
      switch (sortBy) {
        case "id":
          return Number(tn.id || 0);
        case "name_kh":
          return safeText(tn.name_kh, "");
        case "name_en":
          return safeText(tn.name_en, "");
        case "full_name":
          return safeText(tn.full_name, "");
        case "gender":
          return safeText(tn.gender, "");
        case "date_of_birth":
          return day(tn.date_of_birth);
        case "phone":
          return safeText(tn.phone, "");
        case "telegram":
          return safeText(tn.telegram, "");
        case "nationality":
          return safeText(tn.nationality, "");
        case "occupation":
          return safeText(tn.occupation, "");
        case "id_card_number":
          return safeText(tn.id_card_number, "");
        case "emergency_contact":
          return safeText(tn.emergency_contact, "");
        case "status":
          return safeText(tn.status, "active");
        default:
          return Number(tn.id || 0);
      }
    };

    return [...list].sort((a, b) => {
      const av = getSortVal(a);
      const bv = getSortVal(b);
      let cmp = 0;
      if (typeof av === "number" && typeof bv === "number") {
        cmp = av - bv;
      } else {
        cmp = String(av).localeCompare(String(bv), undefined, {
          numeric: true,
          sensitivity: "base",
        });
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [periodTenants, search, statusFilter, sortBy, sortDir]);

  const stats = useMemo(() => {
    const total = periodTenants.length;
    const active = periodTenants.filter(
      (tenant) => String(tenant.status || "active").toLowerCase() === "active",
    ).length;
    const movedOut = periodTenants.filter(
      (tenant) => String(tenant.status || "").toLowerCase() === "moved_out",
    ).length;
    const withEmergency = periodTenants.filter(
      (tenant) => String(tenant.emergency_contact || "").trim() !== "",
    ).length;

    return {
      total,
      active,
      movedOut,
      withEmergency,
      totalPct: total ? 100 : 0,
      activePct: total ? (active / total) * 100 : 0,
      movedOutPct: total ? (movedOut / total) * 100 : 0,
      emergencyPct: total ? (withEmergency / total) * 100 : 0,
    };
  }, [periodTenants]);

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
      key: "moved_out",
      title: p.stats.movedOut,
      sub: `${stats.movedOut} / ${stats.total}`,
      pct: stats.movedOutPct,
      color: isDark ? "#fcd34d" : "#b7791f",
      tone: "amber",
      icon: UserX,
    },
    {
      key: "emergency",
      title: p.stats.emergency,
      sub: `${stats.withEmergency} / ${stats.total}`,
      pct: stats.emergencyPct,
      color: isDark ? "#fca5a5" : "#c8483a",
      tone: "coral",
      icon: PhoneCall,
    },
  ];

  const renderSortIcon = (key) => {
    if (sortBy !== key) return <ArrowUpDown size={13} style={{ opacity: 0.55 }} />;
    return sortDir === "asc" ? <ArrowUp size={13} /> : <ArrowDown size={13} />;
  };

  const columns = [
    { key: "id", label: "ID", minWidth: 80 },
    { key: "name_kh", label: p.fields.nameKh, minWidth: 165 },
    { key: "name_en", label: p.fields.nameEn, minWidth: 145 },
    { key: "full_name", label: p.fields.fullName, minWidth: 145 },
    { key: "gender", label: p.fields.gender, minWidth: 100 },
    { key: "date_of_birth", label: p.fields.dob, minWidth: 120 },
    { key: "phone", label: p.fields.phone, minWidth: 130 },
    { key: "telegram", label: p.fields.telegram, minWidth: 130 },
    { key: "nationality", label: p.fields.nationality, minWidth: 120 },
    { key: "occupation", label: p.fields.occupation, minWidth: 130 },
    { key: "id_card_number", label: p.fields.idCard, minWidth: 140 },
    { key: "emergency_contact", label: p.fields.emergencyContact, minWidth: 150 },
  ];

  const hasDateFilter = Boolean(yearFilter || monthFilter);

  return (
    <div className={`tp ${isDark ? "dark" : ""}`}>
      <style>{css}</style>

      {/* Header */}
      <div className="tp-head">
        <div className="tp-title">
          <span className="tp-title-ico">
            <Users size={20} strokeWidth={1.9} />
          </span>
          <div>
            <h2>{p.title}</h2>
            <p>{p.subtitle}</p>
          </div>
        </div>

        <button className="tp-btn primary" onClick={openCreateModal}>
          <Plus size={16} strokeWidth={2.3} />
          <span>{p.addBtn}</span>
        </button>
      </div>

      {/* Gauge Stats */}
      <div className="tp-stats">
        {gaugeCards.map((g) => {
          const Icon = g.icon;
          return (
            <div key={g.key} className="tp-box">
              <Gauge percent={loading ? 0 : g.pct} color={g.color} />
              <div className="tp-box-body">
                <b>{g.title}</b>
                <span title={g.sub}>{loading ? "..." : g.sub}</span>
              </div>
              <span className={`tp-box-ico ${g.tone}`}>
                <Icon size={17} />
              </span>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="tp-filters">
        <div className="tp-search">
          <Search size={15} />
          <input
            className="tp-input"
            type="text"
            placeholder={p.searchPlaceholder}
            aria-label={t("search")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="tp-date-group">
          <select
            className="tp-select"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            aria-label={isEn ? "Filter by month" : "ជ្រើសរើសខែ"}
          >
            <option value="">{isEn ? "All Months" : "គ្រប់ខែ"}</option>
            {MONTHS.map((m) => (
              <option key={m.value} value={m.value}>
                {isEn ? m.en : m.kh}
              </option>
            ))}
          </select>

          <select
            className="tp-select"
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            aria-label={isEn ? "Filter by year" : "ជ្រើសរើសឆ្នាំ"}
          >
            <option value="">{isEn ? "All Years" : "គ្រប់ឆ្នាំ"}</option>
            {availableYears.map((y) => (
              <option key={y} value={y}>
                {isEn ? y : `ឆ្នាំ ${y}`}
              </option>
            ))}
          </select>

          {hasDateFilter && (
            <button
              type="button"
              className="tp-btn"
              onClick={() => {
                setMonthFilter("");
                setYearFilter("");
              }}
              title={isEn ? "Clear month/year filter" : "សម្អាតខែ/ឆ្នាំ"}
              style={{ width: 38, padding: 0 }}
            >
              <X size={14} />
            </button>
          )}
        </div>

        <select
          className="tp-input"
          aria-label={t("status")}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">{p.allStatuses}</option>
          <option value="active">{p.statusLabel.active}</option>
          <option value="moved_out">{p.statusLabel.moved_out}</option>
        </select>

        <button className="tp-btn" onClick={fetchTenants} disabled={loading}>
          <RefreshCw size={14} className={loading ? "tp-spin" : ""} />
          <span>{t("refresh")}</span>
        </button>
      </div>

      {/* Table (Column មួយៗដាច់ពីគ្នា) */}
      <div className="tp-card">
        <div className="tp-table-scroll">
          <table>
            <thead>
              <tr>
                {columns.map((col) => {
                  const isActive = sortBy === col.key;
                  return (
                    <th
                      key={col.key}
                      style={{ minWidth: col.minWidth }}
                      aria-sort={
                        isActive
                          ? sortDir === "asc"
                            ? "ascending"
                            : "descending"
                          : "none"
                      }
                    >
                      <button
                        type="button"
                        className={`tp-sort-btn ${isActive ? "active" : ""}`}
                        onClick={() => handleSort(col.key)}
                      >
                        <span>{col.label}</span>
                        {renderSortIcon(col.key)}
                      </button>
                    </th>
                  );
                })}
                <th style={{ minWidth: 165 }}>{p.fields.currentAddress}</th>
                <th style={{ minWidth: 165 }}>{p.fields.permanentAddress}</th>
                <th style={{ minWidth: 120 }} aria-sort={sortBy === "status" ? (sortDir === "asc" ? "ascending" : "descending") : "none"}>
                  <button
                    type="button"
                    className={`tp-sort-btn ${sortBy === "status" ? "active" : ""}`}
                    onClick={() => handleSort("status")}
                  >
                    <span>{t("status")}</span>
                    {renderSortIcon("status")}
                  </button>
                </th>
                <th className="num sticky-r" style={{ minWidth: 108 }}>
                  {t("actions")}
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredTenants.map((tenant, idx) => {
                const raw = safeText(tenant.status, "active");
                const key = raw.toLowerCase();
                const cls = STATUS_CLS[key] ?? "off";
                const statusText = p.statusLabel[key] ?? raw;
                const genderKey = String(tenant.gender || "").toLowerCase();
                const genderDisplay =
                  p.gender[genderKey] ?? safeText(tenant.gender);

                return (
                  <tr key={safeText(tenant.id, idx)}>
                    <td className="tp-id">#{safeText(tenant.id, idx + 1)}</td>
                    <td>
                      <div className="tp-person">
                        <span className="tp-avatar" aria-hidden="true">
                          {initial(
                            tenant.name_en ||
                              tenant.full_name ||
                              tenant.name_kh,
                          )}
                        </span>
                        <span className="tp-name">
                          {safeText(tenant.name_kh)}
                        </span>
                      </div>
                    </td>
                    <td>{safeText(tenant.name_en)}</td>
                    <td className="tp-muted">{safeText(tenant.full_name)}</td>
                    <td>
                      <span className="tp-gender-pill">{genderDisplay}</span>
                    </td>
                    <td className="tp-muted">
                      {formatDate(tenant.date_of_birth)}
                    </td>
                    <td>{safeText(tenant.phone)}</td>
                    <td className="tp-muted">{safeText(tenant.telegram)}</td>
                    <td className="tp-muted">{safeText(tenant.nationality)}</td>
                    <td className="tp-muted">{safeText(tenant.occupation)}</td>
                    <td className="tp-muted">
                      {safeText(tenant.id_card_number)}
                    </td>
                    <td className="tp-muted">
                      {safeText(tenant.emergency_contact)}
                    </td>
                    <td>
                      <div
                        className="tp-clip tp-muted"
                        title={safeText(tenant.current_address)}
                      >
                        {safeText(tenant.current_address)}
                      </div>
                    </td>
                    <td>
                      <div
                        className="tp-clip tp-muted"
                        title={safeText(tenant.address)}
                      >
                        {safeText(tenant.address)}
                      </div>
                    </td>
                    <td>
                      <span className={`tp-badge ${cls}`}>{statusText}</span>
                    </td>
                    <td className="num sticky-r">
                      <div className="tp-actions">
                        <button
                          className="tp-icon-btn"
                          onClick={() => openEditModal(tenant)}
                          title={t("edit")}
                          aria-label={t("edit")}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          className="tp-icon-btn danger"
                          onClick={() => handleDelete(tenant)}
                          title={t("delete")}
                          aria-label={t("delete")}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!loading && filteredTenants.length === 0 && (
                <tr>
                  <td colSpan={16} className="tp-empty">
                    {p.empty}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="tp-table-foot">
          <span>
            {isEn
              ? `Showing ${filteredTenants.length} of ${tenants.length} ${p.stats.unit}`
              : `កំពុងបង្ហាញ ${filteredTenants.length} / ${tenants.length} ${p.stats.unit}`}
          </span>
          <span>{p.scrollHint}</span>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {showModal && (
        <div
          className="tp-overlay"
          onMouseDown={(e) =>
            e.target === e.currentTarget && setShowModal(false)
          }
        >
          <div
            className="tp-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="tp-modal-title"
          >
            {/* Sticky Header */}
            <div className="tp-modal-head">
              <div className="tp-modal-title-wrap">
                <span className="tp-modal-ico">
                  <UserRound size={18} />
                </span>
                <div>
                  <h3 id="tp-modal-title">
                    {editingTenant ? p.editTitle : p.addTitle}
                  </h3>
                  <p>{p.modalDesc}</p>
                </div>
              </div>
              <button
                type="button"
                className="tp-icon-btn"
                onClick={() => setShowModal(false)}
                aria-label={t("close")}
              >
                <X size={16} />
              </button>
            </div>

            <form className="tp-modal-form" onSubmit={handleSave}>
              {/* Scrollable Body */}
              <div className="tp-modal-body">
                {/* Section 1: Personal Info */}
                <div className="tp-section">
                  <div className="tp-section-title">
                    <UserRound size={15} />
                    <span>{p.sections.personal}</span>
                  </div>

                  <div className="tp-grid-3">
                    <div className="tp-field">
                      <label>
                        {p.fields.nameKhFull}
                        <span className="tp-req">*</span>
                      </label>
                      <input
                        className="tp-input"
                        type="text"
                        required
                        autoFocus
                        value={form.name_kh}
                        onChange={(e) =>
                          setForm({ ...form, name_kh: e.target.value })
                        }
                        placeholder="សុខ ដារ៉ា"
                      />
                    </div>

                    <div className="tp-field">
                      <label>
                        {p.fields.nameEnFull}
                        <span className="tp-req">*</span>
                      </label>
                      <input
                        className="tp-input"
                        type="text"
                        required
                        value={form.name_en}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            name_en: e.target.value,
                            full_name:
                              !form.full_name || form.full_name === form.name_en
                                ? e.target.value
                                : form.full_name,
                          })
                        }
                        placeholder="Sok Dara"
                      />
                    </div>

                    <div className="tp-field">
                      <label>
                        {p.fields.fullName}
                        <span className="tp-req">*</span>
                      </label>
                      <input
                        className="tp-input"
                        type="text"
                        required
                        value={form.full_name}
                        onChange={(e) =>
                          setForm({ ...form, full_name: e.target.value })
                        }
                        placeholder="Sok Dara"
                      />
                    </div>

                    <div className="tp-field">
                      <label>{p.fields.gender}</label>
                      <select
                        className="tp-input"
                        value={form.gender}
                        onChange={(e) =>
                          setForm({ ...form, gender: e.target.value })
                        }
                      >
                        <option value="male">{p.gender.male}</option>
                        <option value="female">{p.gender.female}</option>
                        <option value="other">{p.gender.other}</option>
                      </select>
                    </div>

                    <div className="tp-field">
                      <label>{p.fields.dobFull}</label>
                      <input
                        className="tp-input"
                        type="date"
                        value={form.date_of_birth}
                        onChange={(e) =>
                          setForm({ ...form, date_of_birth: e.target.value })
                        }
                      />
                    </div>

                    <div className="tp-field">
                      <label>{p.fields.nationality}</label>
                      <input
                        className="tp-input"
                        type="text"
                        value={form.nationality}
                        onChange={(e) =>
                          setForm({ ...form, nationality: e.target.value })
                        }
                        placeholder="Cambodian"
                      />
                    </div>

                    <div className="tp-field">
                      <label>{p.fields.occupation}</label>
                      <input
                        className="tp-input"
                        type="text"
                        value={form.occupation}
                        onChange={(e) =>
                          setForm({ ...form, occupation: e.target.value })
                        }
                        placeholder={
                          isEn ? "e.g. Staff, Student" : "ឧ. បុគ្គលិក, និស្សិត"
                        }
                      />
                    </div>

                    <div className="tp-field tp-span-2">
                      <label>{p.fields.idCardFull}</label>
                      <input
                        className="tp-input"
                        type="text"
                        value={form.id_card_number}
                        onChange={(e) =>
                          setForm({ ...form, id_card_number: e.target.value })
                        }
                        placeholder="012345678"
                      />
                    </div>
                  </div>
                </div>

                {/* Section 2: Contact & Address */}
                <div className="tp-section">
                  <div className="tp-section-title">
                    <MapPin size={15} />
                    <span>{p.sections.contact}</span>
                  </div>

                  <div className="tp-grid-3">
                    <div className="tp-field">
                      <label>
                        {p.fields.phone}
                        <span className="tp-req">*</span>
                      </label>
                      <input
                        className="tp-input"
                        type="text"
                        required
                        value={form.phone}
                        onChange={(e) =>
                          setForm({ ...form, phone: e.target.value })
                        }
                        placeholder="012345678"
                      />
                    </div>

                    <div className="tp-field">
                      <label>{p.fields.telegram}</label>
                      <input
                        className="tp-input"
                        type="text"
                        value={form.telegram}
                        onChange={(e) =>
                          setForm({ ...form, telegram: e.target.value })
                        }
                        placeholder="@username"
                      />
                    </div>

                    <div className="tp-field">
                      <label>{p.fields.emergencyContact}</label>
                      <input
                        className="tp-input"
                        type="text"
                        value={form.emergency_contact}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            emergency_contact: e.target.value,
                          })
                        }
                        placeholder="098765432"
                      />
                    </div>

                    <div className="tp-field tp-span-3">
                      <label>{p.fields.currentAddress}</label>
                      <input
                        className="tp-input"
                        type="text"
                        value={form.current_address}
                        onChange={(e) =>
                          setForm({ ...form, current_address: e.target.value })
                        }
                        placeholder={
                          isEn
                            ? "Street, Sangkat, Khan, City"
                            : "ផ្លូវ សង្កាត់ ខណ្ឌ រាជធានី/ខេត្ត"
                        }
                      />
                    </div>

                    <div className="tp-field tp-span-3">
                      <label>{p.fields.permanentAddress}</label>
                      <input
                        className="tp-input"
                        type="text"
                        value={form.address}
                        onChange={(e) =>
                          setForm({ ...form, address: e.target.value })
                        }
                        placeholder={
                          isEn
                            ? "Village, Commune, District, Province"
                            : "ភូមិ ឃុំ ស្រុក ខេត្ត"
                        }
                      />
                    </div>
                  </div>
                </div>

                {/* Section 3: Status & Notes */}
                <div className="tp-section">
                  <div className="tp-section-title">
                    <FileText size={15} />
                    <span>{p.sections.statusNotes}</span>
                  </div>

                  <div className="tp-grid-3">
                    <div className="tp-field">
                      <label>{t("status")}</label>
                      <select
                        className="tp-input"
                        value={form.status}
                        onChange={(e) =>
                          setForm({ ...form, status: e.target.value })
                        }
                      >
                        <option value="active">{p.statusLabel.active}</option>
                        <option value="moved_out">
                          {p.statusLabel.moved_out}
                        </option>
                      </select>
                    </div>

                    <div className="tp-field tp-span-2">
                      <label>{p.fields.notes}</label>
                      <input
                        className="tp-input"
                        type="text"
                        value={form.notes}
                        onChange={(e) =>
                          setForm({ ...form, notes: e.target.value })
                        }
                        placeholder={
                          isEn
                            ? "Additional notes (optional)"
                            : "កំណត់សម្គាល់បន្ថែម (បើមាន)"
                        }
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Sticky Footer */}
              <div className="tp-foot">
                <button
                  type="button"
                  className="tp-btn"
                  onClick={() => setShowModal(false)}
                >
                  {t("cancel")}
                </button>
                <button
                  type="submit"
                  className="tp-btn primary"
                  disabled={submitting}
                >
                  {submitting
                    ? t("saving")
                    : editingTenant
                      ? p.updateBtn
                      : p.saveBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}