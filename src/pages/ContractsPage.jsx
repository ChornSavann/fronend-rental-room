import { useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import toastr from "toastr";
import {
  FileText,
  Plus,
  Pencil,
  Trash2,
  Search,
  RefreshCw,
  X,
  CheckCircle2,
  PauseCircle,
  Ban,
  CircleDollarSign,
  DoorOpen,
  CalendarDays,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import {
  listContracts,
  createContract,
  updateContract,
  deleteContract,
} from "../services/contractService";
import { listRooms } from "../services/roomService";
import { listTenants } from "../services/tenantService";
import { getCurrentUtilityPrice } from "../services/utilityPriceService";
import { useTranslate } from "../utils/translate";

const DEFAULT_RATE = 4000;

function formatMoney(v) {
  return `$${Number(v || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatKHR(v, rate = DEFAULT_RATE) {
  const safeRate = Number(rate) > 0 ? Number(rate) : DEFAULT_RATE;
  const riel = Math.round(Number(v || 0) * safeRate);
  return `${riel.toLocaleString("en-US")} ៛`;
}

function safeText(val, fallback = "-") {
  if (val === null || val === undefined || val === "") return fallback;
  if (typeof val === "object") {
    return (
      val.room_number ??
      val.full_name ??
      val.name_kh ??
      val.name_en ??
      val.name ??
      JSON.stringify(val)
    );
  }
  return String(val);
}

const getContractId = (c) => c?.contract_id ?? c?.id;
const getRoomId = (r) => r?.room_id ?? r?.id;
const getTenantId = (t) => t?.id ?? t?.tenant_id;
const getRoomPrice = (r) => r?.monthly_price ?? r?.monthly_rent ?? "";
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

const FILTER_VALUES = ["", "active", "ended", "cancelled"];

const STATUS_CLS = {
  active: "ok",
  ended: "off",
  cancelled: "bad",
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
    <svg className="cp-gauge" viewBox="0 0 80 80" aria-hidden="true">
      <circle cx="40" cy="40" r="37" className="cp-bezel" />
      <circle
        cx="40"
        cy="40"
        r={R}
        fill="none"
        className="cp-track"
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
          className="cp-tick"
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
        className="cp-hub"
        stroke={color}
        strokeWidth="1.4"
      />
      <text x="40" y="67" textAnchor="middle" className="cp-pct">
        {Math.round(p * 100)}%
      </text>
    </svg>
  );
}

const css = `
.cp {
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
.cp.dark {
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
.cp *, .cp *::before, .cp *::after { box-sizing: border-box; }
.cp h2, .cp h3, .cp p, .cp label { color: var(--txt); margin: 0; text-align: left; }

/* header */
.cp-head {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
  gap: 10px; margin-bottom: 14px;
}
.cp-title { display: flex; align-items: center; gap: 11px; }
.cp-title-ico {
  width: 40px; height: 40px; border-radius: 12px; flex: none;
  background: var(--teal-soft); color: var(--teal); display: grid; place-items: center;
}
.cp-title h2 { font-size: 1.22rem; font-weight: 700; line-height: 1.3; }
.cp-title p { margin-top: 2px; font-size: .82rem; color: var(--muted); }

/* gauge stats */
.cp-stats {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px; margin-bottom: 14px;
}
.cp-box {
  display: flex; align-items: center; gap: 12px; padding: 12px 14px; min-width: 0;
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  box-shadow: 0 1px 3px rgba(18,65,60,.04);
  transition: border-color .15s ease, transform .15s ease;
}
.cp-box:hover { border-color: var(--teal); transform: translateY(-1px); }
.cp-gauge { width: 68px; height: 68px; flex: none; }
.cp-bezel { fill: var(--bezel); stroke: var(--line); stroke-width: 1; }
.cp-track { stroke: var(--track); }
.cp-tick { stroke: var(--muted); opacity: .45; }
.cp-hub { fill: var(--card); }
.cp-pct { font-size: 8.5px; font-weight: 700; fill: var(--muted); font-family: inherit; }

.cp-box-body { flex: 1; min-width: 0; }
.cp-box b {
  display: block; font-size: .96rem; line-height: 1.3; font-weight: 700;
  color: var(--txt); margin-bottom: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.cp-box span {
  display: block; font-size: .82rem; color: var(--muted); font-weight: 500;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.cp-box-ico {
  width: 38px; height: 38px; border-radius: 11px; flex: none;
  display: grid; place-items: center;
}
.cp-box-ico.teal { background: var(--teal-soft); color: var(--teal); }
.cp-box-ico.sky { background: var(--sky-soft); color: var(--sky); }
.cp-box-ico.amber { background: var(--amber-soft); color: var(--amber); }
.cp-box-ico.coral { background: var(--coral-soft); color: var(--coral); }

/* buttons */
.cp-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  height: 38px; padding: 0 15px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--card); color: var(--txt); font: inherit; font-size: .87rem; font-weight: 600;
  cursor: pointer; transition: background .15s ease, border-color .15s ease;
}
.cp-btn:hover:not(:disabled) { background: var(--soft); }
.cp-btn.primary { background: var(--teal); border-color: var(--teal); color: #fff; }
.cp.dark .cp-btn.primary { color: #06302b; }
.cp-btn.primary:hover:not(:disabled) { background: var(--teal-hover); border-color: var(--teal-hover); }
.cp-btn:disabled { opacity: .6; cursor: default; }
.cp-btn:focus-visible, .cp-icon-btn:focus-visible, .cp-input:focus-visible, .cp-select:focus-visible, .cp-seg button:focus-visible {
  outline: 2px solid var(--teal); outline-offset: 2px;
}
.cp-spin { animation: cp-rot 1s linear infinite; }
@keyframes cp-rot { to { transform: rotate(360deg); } }

/* filters */
.cp-filters { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; align-items: center; }
.cp-search { position: relative; flex: 1 1 220px; }
.cp-search svg { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--muted); pointer-events: none; }
.cp-date-group { display: inline-flex; align-items: center; gap: 6px; }
.cp-select {
  height: 38px; padding: 0 10px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--field); color: var(--txt); font: inherit; font-size: .84rem; font-weight: 600;
  cursor: pointer;
}
.cp-select:focus { outline: none; border-color: var(--teal); box-shadow: 0 0 0 3px var(--teal-soft); }
.cp-seg {
  display: inline-flex; padding: 3px; gap: 2px; border-radius: 10px;
  background: var(--card); border: 1px solid var(--line); flex-wrap: wrap;
}
.cp-seg button {
  padding: 6px 12px; border: 0; border-radius: 7px; background: transparent;
  color: var(--muted); font: inherit; font-size: .81rem; font-weight: 600; cursor: pointer;
  white-space: nowrap; transition: background .15s ease, color .15s ease;
}
.cp-seg button:hover { color: var(--txt); }
.cp-seg button.on { background: var(--teal); color: #fff; }
.cp.dark .cp-seg button.on { color: #06302b; }

.cp-input {
  width: 100%; height: 38px; padding: 0 12px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--field); color: var(--txt); font: inherit; font-size: .88rem;
  transition: border-color .15s ease, box-shadow .15s ease;
}
.cp-input:focus {
  outline: none;
  border-color: var(--teal);
  box-shadow: 0 0 0 3px var(--teal-soft);
}
.cp-search .cp-input { padding-left: 36px; }
.cp-input::placeholder { color: var(--muted); opacity: .75; }
.cp textarea.cp-input { height: auto; padding: 9px 12px; resize: vertical; line-height: 1.5; }
.cp.dark .cp-input, .cp.dark .cp-select { color-scheme: dark; }

/* table */
.cp-card {
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  overflow: hidden; box-shadow: 0 1px 3px rgba(18,65,60,.04);
}
.cp-table-scroll {
  width: 100%; overflow-x: auto;
  scrollbar-width: thin; scrollbar-color: var(--line) transparent;
}
.cp table {
  width: max-content;
  min-width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  font-size: .86rem;
}
.cp th {
  text-align: left; padding: 12px 16px; font-weight: 700; font-size: .78rem;
  color: var(--muted); background: var(--soft); white-space: nowrap;
  border-bottom: 1px solid var(--line);
  position: sticky; top: 0; z-index: 2;
}
.cp-sort-btn {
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
.cp-sort-btn:hover, .cp-sort-btn.active { color: var(--teal); }
.cp td {
  padding: 11px 16px; border-bottom: 1px solid var(--line);
  vertical-align: middle; white-space: nowrap; background: var(--card);
  transition: background .12s ease;
}
.cp tbody tr:last-child td { border-bottom: 0; }
.cp tbody tr:hover td { background: var(--soft); }
.cp .num { text-align: right; }

/* sticky right action column */
.cp th.sticky-r,
.cp td.sticky-r {
  position: sticky; right: 0; z-index: 3;
  box-shadow: -6px 0 12px -8px rgba(18, 65, 60, .14);
}
.cp th.sticky-r { background: var(--soft); z-index: 4; }
.cp tbody tr:hover td.sticky-r { background: var(--soft); }

.cp-id { color: var(--muted); font-size: .8rem; font-weight: 600; }
.cp-room-pill {
  display: inline-flex; align-items: center; gap: 5px;
  padding: 3px 9px; border-radius: 7px; font-weight: 700; font-size: .82rem;
  background: var(--section); border: 1px solid var(--line); color: var(--txt);
}
.cp-name { font-weight: 700; color: var(--txt); }
.cp-muted { color: var(--muted); }
.cp-money { font-weight: 700; color: var(--teal); }
.cp-khr-cell { font-weight: 600; color: var(--teal); }
.cp-clip { max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.cp-badge {
  display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px;
  border-radius: 999px; font-size: .77rem; font-weight: 600; white-space: nowrap;
}
.cp-badge::before { content: ''; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.cp-badge.ok { background: var(--teal-soft); color: var(--teal); }
.cp-badge.off { background: var(--slate-soft); color: var(--slate); }
.cp-badge.bad { background: var(--coral-soft); color: var(--coral); }

.cp-actions { display: inline-flex; gap: 6px; }
.cp-icon-btn {
  width: 32px; height: 32px; display: grid; place-items: center; border-radius: 8px;
  border: 1px solid var(--line); background: var(--card); color: var(--muted); cursor: pointer;
  transition: background .15s ease, color .15s ease, border-color .15s ease;
}
.cp-icon-btn:hover { background: var(--teal-soft); color: var(--teal); border-color: var(--teal); }
.cp-icon-btn.danger:hover { background: var(--coral-soft); color: var(--coral); border-color: var(--coral); }
.cp-empty { text-align: center; color: var(--muted); padding: 32px 14px !important; font-size: .88rem; }

.cp-table-foot {
  display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  padding: 9px 14px; font-size: .8rem; color: var(--muted);
  background: var(--section); border-top: 1px solid var(--line);
}

/* modal */
.cp-overlay {
  position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; padding: 16px;
  background: rgba(10, 40, 36, .48); backdrop-filter: blur(3px);
  animation: cp-fade .18s ease;
}
@keyframes cp-fade { from { opacity: 0; } to { opacity: 1; } }

.cp-modal {
  width: 100%; max-width: 680px; max-height: calc(100vh - 32px);
  display: flex; flex-direction: column;
  background: var(--card); color: var(--txt); border: 1px solid var(--line);
  border-radius: 18px; overflow: hidden;
  box-shadow: 0 24px 60px rgba(0, 0, 0, .24);
  animation: cp-pop .2s cubic-bezier(.22, 1, .36, 1);
}
@keyframes cp-pop { from { opacity: 0; transform: translateY(10px) scale(.98); } to { opacity: 1; transform: none; } }

.cp-modal-head {
  flex: none; display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 16px 22px; background: var(--card); border-bottom: 1px solid var(--line);
}
.cp-modal-title-wrap { display: flex; align-items: center; gap: 11px; }
.cp-modal-ico {
  width: 38px; height: 38px; border-radius: 11px; flex: none;
  background: var(--teal-soft); color: var(--teal); display: grid; place-items: center;
}
.cp-modal-head h3 { font-size: 1.08rem; font-weight: 700; line-height: 1.3; }
.cp-modal-head p { font-size: .79rem; color: var(--muted); margin-top: 1px; }

.cp-modal-form { display: flex; flex-direction: column; min-height: 0; flex: 1; }
.cp-modal-body {
  flex: 1; overflow-y: auto; padding: 18px 22px;
  display: flex; flex-direction: column; gap: 16px;
  scrollbar-width: thin; scrollbar-color: var(--line) transparent;
}

.cp-section {
  background: var(--section); border: 1px solid var(--line);
  border-radius: 13px; padding: 14px 16px;
}
.cp-section-title {
  display: flex; align-items: center; gap: 7px;
  font-size: .84rem; font-weight: 700; color: var(--teal);
  margin-bottom: 12px;
}

.cp-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.cp-span-2 { grid-column: 1 / -1; }

.cp-field label {
  display: block; margin-bottom: 5px; font-size: .8rem; font-weight: 600; color: var(--muted);
}
.cp-req { color: var(--coral); margin-left: 2px; }

.cp-foot {
  flex: none; display: flex; align-items: center; justify-content: flex-end; gap: 10px;
  padding: 14px 22px; background: var(--card); border-top: 1px solid var(--line);
}

@media (max-width: 1180px) { .cp-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 640px) { .cp-stats { grid-template-columns: 1fr; } }
@media (max-width: 560px) {
  .cp-grid-2 { grid-template-columns: 1fr; }
  .cp-modal-body { padding: 14px 16px; }
  .cp-modal-head, .cp-foot { padding: 12px 16px; }
}
@media (prefers-reduced-motion: reduce) {
  .cp-spin, .cp-overlay, .cp-modal { animation: none; }
  .cp-btn, .cp-icon-btn, .cp-seg button, .cp-box { transition: none; }
}
`;

const EMPTY_FORM = {
  room_id: "",
  tenant_id: "",
  start_date: new Date().toISOString().slice(0, 10),
  end_date: "",
  monthly_rent: "",
  deposit_amount: "0",
  status: "active",
  notes: "",
};

export default function ContractsPage() {
  const { lang, t, p } = useTranslate("contracts");
  const isEn = lang === "en";

  const [contracts, setContracts] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [activePrice, setActivePrice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [yearFilter, setYearFilter] = useState("");
  const [monthFilter, setMonthFilter] = useState("");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("contract_id");
  const [sortDir, setSortDir] = useState("desc");
  const [isDark, setIsDark] = useState(() =>
    document.documentElement.classList.contains("dark"),
  );

  const [showModal, setShowModal] = useState(false);
  const [editingContract, setEditingContract] = useState(null);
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

  async function fetchData() {
    setLoading(true);
    try {
      const [conRes, roomRes, tenRes, priceRes] = await Promise.allSettled([
        listContracts(),
        listRooms(),
        listTenants(),
        getCurrentUtilityPrice(),
      ]);

      const conList =
        conRes.status === "fulfilled"
          ? (conRes.value?.data ?? conRes.value ?? [])
          : [];
      const roomList =
        roomRes.status === "fulfilled"
          ? (roomRes.value?.data ?? roomRes.value ?? [])
          : [];
      const tenList =
        tenRes.status === "fulfilled"
          ? (tenRes.value?.data ?? tenRes.value ?? [])
          : [];
      const rawPrice =
        priceRes.status === "fulfilled"
          ? (priceRes.value?.data?.data ??
            priceRes.value?.data ??
            priceRes.value ??
            null)
          : null;

      setContracts(Array.isArray(conList) ? conList : []);
      setRooms(Array.isArray(roomList) ? roomList : []);
      setTenants(Array.isArray(tenList) ? tenList : []);
      setActivePrice(
        rawPrice && typeof rawPrice === "object" ? rawPrice : null,
      );
    } catch (err) {
      toastr.error(err?.message || p.messages.loadError, t("error"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!showModal) return undefined;
    const onKey = (e) => e.key === "Escape" && setShowModal(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showModal]);

  const activeExchangeRate =
    Number(activePrice?.exchange_rate) > 0
      ? Number(activePrice.exchange_rate)
      : DEFAULT_RATE;

  const availableYears = useMemo(() => {
    const set = new Set([String(new Date().getFullYear())]);
    contracts.forEach((c) => {
      const d = day(c.start_date);
      if (d.length >= 4) set.add(d.slice(0, 4));
    });
    return Array.from(set).sort((a, b) => Number(b) - Number(a));
  }, [contracts]);

  function handleSort(key) {
    if (sortBy === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(key);
      setSortDir(
        key === "monthly_rent" ||
          key === "monthly_rent_khr" ||
          key === "deposit_amount" ||
          key === "start_date" ||
          key === "end_date"
          ? "desc"
          : "asc",
      );
    }
  }

  function openCreateModal() {
    const firstAvailableRoom =
      rooms.find(
        (r) => String(r?.status || "").toLowerCase() === "available",
      ) || rooms[0];
    const firstTenant = tenants[0];
    setEditingContract(null);
    setForm({
      room_id: firstAvailableRoom ? String(getRoomId(firstAvailableRoom)) : "",
      tenant_id: firstTenant ? String(getTenantId(firstTenant)) : "",
      start_date: new Date().toISOString().slice(0, 10),
      end_date: "",
      monthly_rent: firstAvailableRoom
        ? String(getRoomPrice(firstAvailableRoom))
        : "",
      deposit_amount: firstAvailableRoom
        ? String(getRoomPrice(firstAvailableRoom) || "0")
        : "0",
      status: "active",
      notes: "",
    });
    setShowModal(true);
  }

  function openEditModal(contract) {
    setEditingContract(contract);
    setForm({
      room_id: contract.room_id ? String(contract.room_id) : "",
      tenant_id: contract.tenant_id ? String(contract.tenant_id) : "",
      start_date: day(contract.start_date),
      end_date: day(contract.end_date),
      monthly_rent:
        contract.monthly_rent !== undefined && contract.monthly_rent !== null
          ? String(contract.monthly_rent)
          : "",
      deposit_amount:
        contract.deposit_amount !== undefined &&
        contract.deposit_amount !== null
          ? String(contract.deposit_amount)
          : "0",
      status:
        contract.status || (contract.is_active === false ? "ended" : "active"),
      notes: contract.notes ? String(contract.notes) : "",
    });
    setShowModal(true);
  }

  async function handleSave(e) {
    e.preventDefault();

    if (
      !form.room_id ||
      !form.tenant_id ||
      !form.start_date ||
      form.monthly_rent === ""
    ) {
      toastr.warning(p.messages.requiredError, t("missingFields"));
      return;
    }

    setSubmitting(true);

    const payload = {
      room_id: Number(form.room_id),
      tenant_id: Number(form.tenant_id),
      start_date: form.start_date,
      end_date: form.end_date || null,
      monthly_rent: Number(form.monthly_rent),
      deposit_amount: Number(form.deposit_amount || 0),
      status: form.status || "active",
      notes: form.notes.trim() || null,
    };

    try {
      if (editingContract) {
        const cid = getContractId(editingContract);
        await updateContract(cid, { contract_id: cid, ...payload });
        toastr.success(p.messages.updated);
      } else {
        await createContract(payload);
        toastr.success(p.messages.created);
      }

      setShowModal(false);
      fetchData();
    } catch (err) {
      toastr.error(
        err?.response?.data?.message || err?.message || p.messages.saveError,
        t("error"),
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(contract) {
    const cid = getContractId(contract);
    const confirm = await Swal.fire({
      icon: "warning",
      title: t("confirmDelete"),
      text: t("messages.deleteConfirm", { name: safeText(cid) }),
      showCancelButton: true,
      confirmButtonText: t("delete"),
      cancelButtonText: t("cancel"),
      confirmButtonColor: "#c8483a",
      cancelButtonColor: "#0f766e",
    });

    if (!confirm.isConfirmed) return;

    try {
      await deleteContract(cid);
      toastr.success(p.messages.deleted);
      fetchData();
    } catch (err) {
      toastr.error(
        err?.response?.data?.message || err?.message || p.messages.deleteError,
        t("error"),
      );
    }
  }

  const roomMap = useMemo(
    () => new Map(rooms.map((r) => [Number(getRoomId(r)), r])),
    [rooms],
  );

  const tenantMap = useMemo(
    () => new Map(tenants.map((tn) => [Number(getTenantId(tn)), tn])),
    [tenants],
  );

  const periodContracts = useMemo(() => {
    return contracts.filter((c) => {
      const d = day(c.start_date);
      if (yearFilter && d.slice(0, 4) !== yearFilter) return false;
      if (monthFilter && d.slice(5, 7) !== monthFilter) return false;
      return true;
    });
  }, [contracts, yearFilter, monthFilter]);

  const filteredContracts = useMemo(() => {
    const kw = search.trim().toLowerCase();
    const list = periodContracts.filter((c) => {
      const st = String(
        c.status || (c.is_active === false ? "ended" : "active"),
      ).toLowerCase();
      if (statusFilter && st !== statusFilter) return false;

      if (!kw) return true;
      const room = roomMap.get(Number(c.room_id));
      const tenant = tenantMap.get(Number(c.tenant_id));
      const roomNo = String(
        c.room_number ?? room?.room_number ?? "",
      ).toLowerCase();
      const tName = String(
        c.tenant_name ??
          tenant?.name_kh ??
          tenant?.full_name ??
          tenant?.name_en ??
          "",
      ).toLowerCase();
      const tPhone = String(
        c.tenant_phone ?? tenant?.phone ?? "",
      ).toLowerCase();
      const cid = String(getContractId(c) ?? "").toLowerCase();

      return (
        cid.includes(kw) ||
        roomNo.includes(kw) ||
        tName.includes(kw) ||
        tPhone.includes(kw) ||
        String(c.notes ?? "")
          .toLowerCase()
          .includes(kw)
      );
    });

    const getSortVal = (c) => {
      const room = roomMap.get(Number(c.room_id));
      const tenant = tenantMap.get(Number(c.tenant_id));
      switch (sortBy) {
        case "contract_id":
          return Number(getContractId(c) || 0);
        case "room":
          return String(c.room_number ?? room?.room_number ?? c.room_id ?? "");
        case "tenant_name":
          return String(
            c.tenant_name ??
              tenant?.name_kh ??
              tenant?.full_name ??
              tenant?.name_en ??
              "",
          );
        case "phone":
          return String(c.tenant_phone ?? tenant?.phone ?? "");
        case "start_date":
          return day(c.start_date);
        case "end_date":
          return day(c.end_date);
        case "monthly_rent":
        case "monthly_rent_khr":
          return Number(c.monthly_rent || 0);
        case "deposit_amount":
          return Number(c.deposit_amount || 0);
        case "status":
          return String(
            c.status || (c.is_active === false ? "ended" : "active"),
          );
        default:
          return Number(getContractId(c) || 0);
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
  }, [
    periodContracts,
    statusFilter,
    search,
    roomMap,
    tenantMap,
    sortBy,
    sortDir,
  ]);

  const stats = useMemo(() => {
    const total = periodContracts.length;
    const active = periodContracts.filter(
      (c) =>
        String(
          c.status || (c.is_active === false ? "ended" : "active"),
        ).toLowerCase() === "active",
    ).length;
    const ended = periodContracts.filter(
      (c) => String(c.status || "").toLowerCase() === "ended",
    ).length;
    const cancelled = periodContracts.filter(
      (c) => String(c.status || "").toLowerCase() === "cancelled",
    ).length;
    const totalDeposit = periodContracts.reduce(
      (s, c) => s + Number(c.deposit_amount || 0),
      0,
    );

    return {
      total,
      active,
      ended,
      cancelled,
      totalDeposit,
      totalPct: total ? 100 : 0,
      activePct: total ? (active / total) * 100 : 0,
      endedPct: total ? ((ended + cancelled) / total) * 100 : 0,
      depositPct: total
        ? Math.min(100, (totalDeposit / Math.max(total * 300, 1)) * 100)
        : 0,
    };
  }, [periodContracts]);

  const gaugeCards = [
    {
      key: "total",
      title: p.stats.total,
      sub: `${stats.total} ${p.stats.unit}`,
      pct: stats.totalPct,
      color: isDark ? "#67e8f9" : "#0e7490",
      tone: "sky",
      icon: FileText,
    },
    {
      key: "active",
      title: p.stats.active,
      sub: `${stats.active} / ${stats.total}`,
      pct: stats.activePct,
      color: isDark ? "#5eead4" : "#0f766e",
      tone: "teal",
      icon: CheckCircle2,
    },
    {
      key: "ended",
      title: p.stats.endedCancelled,
      sub: `${stats.ended + stats.cancelled} / ${stats.total}`,
      pct: stats.endedPct,
      color: isDark ? "#fcd34d" : "#b7791f",
      tone: "amber",
      icon: stats.cancelled > stats.ended ? Ban : PauseCircle,
    },
    {
      key: "deposit",
      title: p.stats.totalDeposits,
      sub: formatMoney(stats.totalDeposit),
      pct: stats.depositPct,
      color: isDark ? "#fca5a5" : "#c8483a",
      tone: "coral",
      icon: CircleDollarSign,
    },
  ];

  const renderSortIcon = (key) => {
    if (sortBy !== key)
      return <ArrowUpDown size={13} style={{ opacity: 0.55 }} />;
    return sortDir === "asc" ? <ArrowUp size={13} /> : <ArrowDown size={13} />;
  };

  const columns = [
    { key: "contract_id", label: "ID", minWidth: 80 },
    { key: "room", label: p.fields.room, minWidth: 115 },
    { key: "tenant_name", label: p.fields.tenant, minWidth: 155 },
    { key: "phone", label: p.fields.phone, minWidth: 130 },
    { key: "start_date", label: p.fields.startDate, minWidth: 135 },
    { key: "end_date", label: p.fields.endDate, minWidth: 135 },
    {
      key: "monthly_rent",
      label: `${p.fields.monthlyRent} ($)`,
      minWidth: 135,
    },
    {
      key: "monthly_rent_khr",
      label: isEn ? "Rent (៛)" : "តម្លៃជួល (៛)",
      minWidth: 135,
    },
    { key: "deposit_amount", label: `${p.fields.deposit} ($)`, minWidth: 125 },
    { key: "status", label: t("status"), minWidth: 125 },
  ];

  const hasDateFilter = Boolean(yearFilter || monthFilter);

  return (
    <div className={`cp ${isDark ? "dark" : ""}`}>
      <style>{css}</style>

      {/* Header */}
      <div className="cp-head">
        <div className="cp-title">
          <span className="cp-title-ico">
            <FileText size={20} strokeWidth={1.9} />
          </span>
          <div>
            <h2>{p.title}</h2>
            <p>{p.subtitle}</p>
          </div>
        </div>

        <button className="cp-btn primary" onClick={openCreateModal}>
          <Plus size={16} strokeWidth={2.3} />
          <span>{p.addBtn}</span>
        </button>
      </div>

      {/* Gauge Stats */}
      <div className="cp-stats">
        {gaugeCards.map((g) => {
          const Icon = g.icon;
          return (
            <div key={g.key} className="cp-box">
              <Gauge percent={loading ? 0 : g.pct} color={g.color} />
              <div className="cp-box-body">
                <b>{g.title}</b>
                <span title={g.sub}>{loading ? "..." : g.sub}</span>
              </div>
              <span className={`cp-box-ico ${g.tone}`}>
                <Icon size={17} />
              </span>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="cp-filters">
        <div className="cp-search">
          <Search size={15} />
          <input
            className="cp-input"
            type="text"
            placeholder={p.searchPlaceholder}
            aria-label={t("search")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="cp-date-group">
          <select
            className="cp-select"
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
            className="cp-select"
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
              className="cp-btn"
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

        <div className="cp-seg" role="group" aria-label={t("status")}>
          {FILTER_VALUES.map((val) => {
            const label = val === "" ? p.statusLabel.all : p.statusLabel[val];
            return (
              <button
                key={val}
                type="button"
                className={statusFilter === val ? "on" : ""}
                aria-pressed={statusFilter === val}
                onClick={() => setStatusFilter(val)}
              >
                {label}
              </button>
            );
          })}
        </div>

        <button
          className="cp-btn"
          onClick={fetchData}
          disabled={loading}
          title={t("refresh")}
          aria-label={t("refresh")}
        >
          <RefreshCw size={14} className={loading ? "cp-spin" : ""} />
          <span>{t("refresh")}</span>
        </button>
      </div>

      {/* Table */}
      <div className="cp-card">
        <div className="cp-table-scroll">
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
                        className={`cp-sort-btn ${isActive ? "active" : ""}`}
                        onClick={() => handleSort(col.key)}
                      >
                        <span>{col.label}</span>
                        {renderSortIcon(col.key)}
                      </button>
                    </th>
                  );
                })}
                <th style={{ minWidth: 160 }}>{p.fields.notes}</th>
                <th className="num sticky-r" style={{ minWidth: 108 }}>
                  {t("actions")}
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredContracts.map((c, idx) => {
                const cid = getContractId(c);
                const room = roomMap.get(Number(c.room_id));
                const tenant = tenantMap.get(Number(c.tenant_id));
                const rawStatus = String(
                  c.status || (c.is_active === false ? "ended" : "active"),
                ).toLowerCase();
                const cls = STATUS_CLS[rawStatus] ?? "off";
                const statusText = p.statusLabel[rawStatus] ?? rawStatus;

                return (
                  <tr key={safeText(cid, idx)}>
                    <td className="cp-id">#{safeText(cid, idx + 1)}</td>
                    <td>
                      <span className="cp-room-pill">
                        <DoorOpen size={13} />
                        {safeText(
                          c.room_number ?? room?.room_number,
                          `#${safeText(c.room_id)}`,
                        )}
                      </span>
                    </td>
                    <td className="cp-name">
                      {safeText(
                        c.tenant_name ??
                          tenant?.name_kh ??
                          tenant?.full_name ??
                          tenant?.name_en,
                        `Tenant #${safeText(c.tenant_id)}`,
                      )}
                    </td>
                    <td className="cp-muted">
                      {safeText(c.tenant_phone ?? tenant?.phone)}
                    </td>
                    <td className="cp-muted">{day(c.start_date) || "-"}</td>
                    <td className="cp-muted">{day(c.end_date) || "-"}</td>
                    <td className="cp-money">{formatMoney(c.monthly_rent)}</td>
                    <td className="cp-khr-cell">
                      {formatKHR(c.monthly_rent, activeExchangeRate)}
                    </td>
                    <td style={{ fontWeight: 600 }}>
                      {formatMoney(c.deposit_amount)}
                    </td>
                    <td>
                      <span className={`cp-badge ${cls}`}>{statusText}</span>
                    </td>
                    <td>
                      <div
                        className="cp-clip cp-muted"
                        title={safeText(c.notes)}
                      >
                        {safeText(c.notes)}
                      </div>
                    </td>
                    <td className="num sticky-r">
                      <div className="cp-actions">
                        <button
                          className="cp-icon-btn"
                          onClick={() => openEditModal(c)}
                          title={t("edit")}
                          aria-label={t("edit")}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          className="cp-icon-btn danger"
                          onClick={() => handleDelete(c)}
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
              {!loading && filteredContracts.length === 0 && (
                <tr>
                  <td colSpan={12} className="cp-empty">
                    {p.empty}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="cp-table-foot">
          <span>
            {isEn
              ? `Showing ${filteredContracts.length} of ${contracts.length} ${p.stats.unit} • Rate: $1 = ${activeExchangeRate.toLocaleString()} ៛`
              : `កំពុងបង្ហាញ ${filteredContracts.length} / ${contracts.length} ${p.stats.unit} • អត្រា: $1 = ${activeExchangeRate.toLocaleString()} ៛`}
          </span>
          <span>{p.scrollHint}</span>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {showModal && (
        <div
          className="cp-overlay"
          onMouseDown={(e) =>
            e.target === e.currentTarget && setShowModal(false)
          }
        >
          <div
            className="cp-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cp-modal-title"
          >
            <div className="cp-modal-head">
              <div className="cp-modal-title-wrap">
                <span className="cp-modal-ico">
                  <FileText size={18} />
                </span>
                <div>
                  <h3 id="cp-modal-title">
                    {editingContract ? p.editTitle : p.addTitle}
                  </h3>
                  <p>{p.modalDesc}</p>
                </div>
              </div>
              <button
                type="button"
                className="cp-icon-btn"
                onClick={() => setShowModal(false)}
                aria-label={t("close")}
              >
                <X size={16} />
              </button>
            </div>

            <form className="cp-modal-form" onSubmit={handleSave}>
              <div className="cp-modal-body">
                <div className="cp-section">
                  <div className="cp-section-title">
                    <DoorOpen size={15} />
                    <span>{p.sections.roomTenant}</span>
                  </div>

                  <div className="cp-grid-2">
                    <div className="cp-field">
                      <label>
                        {p.fields.room}
                        <span className="cp-req">*</span>
                      </label>
                      <select
                        className="cp-input"
                        required
                        autoFocus
                        value={form.room_id}
                        onChange={(e) => {
                          const selected = rooms.find(
                            (r) => String(getRoomId(r)) === e.target.value,
                          );
                          const price = getRoomPrice(selected);
                          setForm({
                            ...form,
                            room_id: e.target.value,
                            monthly_rent:
                              price !== "" ? String(price) : form.monthly_rent,
                          });
                        }}
                      >
                        <option value="">{p.selectRoom}</option>
                        {rooms.map((r) => {
                          const rid = getRoomId(r);
                          const st = String(
                            r.status || "available",
                          ).toLowerCase();
                          const isOccupied = st === "occupied";
                          return (
                            <option
                              key={rid}
                              value={rid}
                              disabled={!editingContract && isOccupied}
                            >
                              {safeText(r.room_number)} (
                              {formatMoney(getRoomPrice(r))} ·{" "}
                              {safeText(r.status, "available")})
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <div className="cp-field">
                      <label>
                        {p.fields.tenant}
                        <span className="cp-req">*</span>
                      </label>
                      <select
                        className="cp-input"
                        required
                        value={form.tenant_id}
                        onChange={(e) =>
                          setForm({ ...form, tenant_id: e.target.value })
                        }
                      >
                        <option value="">{p.selectTenant}</option>
                        {tenants.map((tn) => {
                          const tid = getTenantId(tn);
                          return (
                            <option key={tid} value={tid}>
                              {safeText(
                                tn.name_kh || tn.full_name || tn.name_en,
                              )}
                              {tn.phone ? ` (${safeText(tn.phone)})` : ""}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="cp-section">
                  <div className="cp-section-title">
                    <CalendarDays size={15} />
                    <span>{p.sections.periodRentStatus}</span>
                  </div>

                  <div className="cp-grid-2">
                    <div className="cp-field">
                      <label>
                        {p.fields.startDate}
                        <span className="cp-req">*</span>
                      </label>
                      <input
                        className="cp-input"
                        type="date"
                        required
                        value={form.start_date}
                        onChange={(e) =>
                          setForm({ ...form, start_date: e.target.value })
                        }
                      />
                    </div>

                    <div className="cp-field">
                      <label>{p.fields.endDate}</label>
                      <input
                        className="cp-input"
                        type="date"
                        value={form.end_date}
                        onChange={(e) =>
                          setForm({ ...form, end_date: e.target.value })
                        }
                      />
                    </div>

                    <div className="cp-field">
                      <label>
                        {p.fields.monthlyRentDollar}
                        <span className="cp-req">*</span>
                      </label>
                      <input
                        className="cp-input"
                        type="number"
                        step="0.01"
                        min="0"
                        required
                        value={form.monthly_rent}
                        onChange={(e) =>
                          setForm({ ...form, monthly_rent: e.target.value })
                        }
                        placeholder="0.00"
                      />
                    </div>

                    <div className="cp-field">
                      <label>{p.fields.depositDollar}</label>
                      <input
                        className="cp-input"
                        type="number"
                        step="0.01"
                        min="0"
                        value={form.deposit_amount}
                        onChange={(e) =>
                          setForm({ ...form, deposit_amount: e.target.value })
                        }
                        placeholder="0.00"
                      />
                    </div>

                    <div className="cp-field">
                      <label>{t("status")}</label>
                      <select
                        className="cp-input"
                        value={form.status}
                        onChange={(e) =>
                          setForm({ ...form, status: e.target.value })
                        }
                      >
                        <option value="active">{p.statusLabel.active}</option>
                        <option value="ended">{p.statusLabel.ended}</option>
                        <option value="cancelled">
                          {p.statusLabel.cancelled}
                        </option>
                      </select>
                    </div>

                    <div className="cp-field cp-span-2">
                      <label>{p.fields.notes}</label>
                      <textarea
                        className="cp-input"
                        rows={2}
                        value={form.notes}
                        onChange={(e) =>
                          setForm({ ...form, notes: e.target.value })
                        }
                        placeholder={p.placeholders.notes}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="cp-foot">
                <button
                  type="button"
                  className="cp-btn"
                  onClick={() => setShowModal(false)}
                >
                  {t("cancel")}
                </button>
                <button
                  type="submit"
                  className="cp-btn primary"
                  disabled={submitting}
                >
                  {submitting
                    ? t("saving")
                    : editingContract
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
