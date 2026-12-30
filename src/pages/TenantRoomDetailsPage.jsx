import { useEffect, useMemo, useState } from "react";
import toastr from "toastr";
import {
  Search,
  RefreshCw,
  Home,
  X,
  Eye,
  Printer,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileX,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
} from "lucide-react";
import { listTenantRoomDetails } from "../services/tenantRoomDetailService";
import { getCurrentUtilityPrice } from "../services/utilityPriceService";
import { useTranslate } from "../utils/translate";
import InvoiceModal from "../components/InvoiceModal";

const DEFAULT_RATE = 4000;

function formatMoney(v) {
  return `$${Number(v || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatKHR(v, rate = DEFAULT_RATE) {
  const safeRate = Number(rate) > 0 ? Number(rate) : DEFAULT_RATE;
  return `${Math.round(Number(v || 0) * safeRate).toLocaleString("en-US")} ៛`;
}

function safeText(val, fallback = "-") {
  if (val === null || val === undefined || val === "") return fallback;
  return String(val);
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

/* ---------- Gauge Dial Card ---------- */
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
    <svg className="trd-gauge" viewBox="0 0 80 80" aria-hidden="true">
      <circle cx="40" cy="40" r="37" className="trd-bezel" />
      <circle
        cx="40"
        cy="40"
        r={R}
        fill="none"
        className="trd-track"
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
      {ticks.map((t, i) => (
        <line
          key={i}
          x1={t.x1}
          y1={t.y1}
          x2={t.x2}
          y2={t.y2}
          className="trd-tick"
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
        className="trd-hub"
        stroke={color}
        strokeWidth="1.4"
      />
      <text x="40" y="67" textAnchor="middle" className="trd-pct">
        {Math.round(p * 100)}%
      </text>
    </svg>
  );
}

const css = `
.trd {
  --bg: #f1f8f6; --card: #ffffff; --line: #d9e9e5; --soft: #eaf5f2;
  --section: #f7fbfa;
  --txt: #12413c; --muted: #6b8a85; --field: #ffffff;
  --teal: #0f766e; --teal-hover: #0b5f58; --teal-soft: #cdebe4;
  --amber: #b7791f; --amber-soft: #fbefd5;
  --coral: #c8483a; --coral-soft: #fbe3df;
  --sky: #0e7490; --sky-soft: #d3eef5;
  --track: #d9e9e5; --bezel: #eaf5f2;
  width: 100%; color: var(--txt); text-align: left;
  font-family: 'Kantumruy Pro', system-ui, sans-serif;
}
.trd.dark {
  --bg: #122825; --card: #15302c; --line: #25483f; --soft: #1b3a35;
  --section: #122926;
  --txt: #e3f3ef; --muted: #8fb0a9; --field: #102824;
  --teal: #5eead4; --teal-hover: #99f6e4; --teal-soft: rgba(94,234,212,.15);
  --amber: #fcd34d; --amber-soft: rgba(252,211,77,.14);
  --coral: #fca5a5; --coral-soft: rgba(252,165,165,.14);
  --sky: #67e8f9; --sky-soft: rgba(103,232,249,.14);
  --track: #25483f; --bezel: #102824;
}
.trd *, .trd *::before, .trd *::after { box-sizing: border-box; }
.trd h2, .trd h3, .trd h4, .trd h1, .trd p { margin: 0; }
.trd h2, .trd h3, .trd p { color: var(--txt); }

.trd-head {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
  gap: 10px; margin-bottom: 14px;
}
.trd-title { display: flex; align-items: center; gap: 11px; }
.trd-title-ico {
  width: 38px; height: 38px; border-radius: 11px;
  background: var(--teal-soft); color: var(--teal); display: grid; place-items: center;
}
.trd-head h2 { font-size: 1.2rem; font-weight: 700; }
.trd-head p { font-size: .82rem; color: var(--muted); margin-top: 2px; }

.trd-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin-bottom: 12px; }
.trd-stat {
  display: flex; align-items: center; gap: 11px; padding: 10px 13px; min-width: 0; width: 100%;
  background: var(--card); border: 1px solid var(--line); border-radius: 12px; text-align: left;
  cursor: pointer; transition: border-color .15s ease, background .15s ease; font-family: inherit;
}
.trd-stat:hover { border-color: var(--teal); }
.trd-stat.on { border-color: var(--teal); background: var(--soft); }
.trd-gauge { width: 62px; height: 62px; flex: none; }
.trd-bezel { fill: var(--bezel); stroke: var(--line); stroke-width: 1; }
.trd-track { stroke: var(--track); }
.trd-tick { stroke: var(--muted); opacity: .55; }
.trd-hub { fill: var(--card); }
.trd-pct { font-size: 8.5px; font-weight: 700; fill: var(--muted); font-family: inherit; }
.trd-stat-txt { flex: 1; min-width: 0; }
.trd-stat-txt b { display: block; font-size: .9rem; font-weight: 700; color: var(--txt); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.trd-stat-txt span { display: block; font-size: .76rem; color: var(--muted); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.trd-stat-ico { width: 32px; height: 32px; flex: none; border-radius: 9px; display: grid; place-items: center; }

.trd-pills { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
.trd-pill {
  display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px;
  border-radius: 999px; background: var(--card); border: 1px solid var(--line);
  font-size: .8rem; color: var(--muted);
}
.trd-pill b { color: var(--txt); }
.trd-khr-inline { color: var(--teal); font-weight: 600; font-size: .75rem; }

.trd-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 12px; }
.trd-date-group { display: inline-flex; align-items: center; gap: 6px; }
.trd-input {
  height: 36px; padding: 0 11px; border-radius: 9px; border: 1px solid var(--line);
  background: var(--field); color: var(--txt); font-size: .86rem; font-family: inherit;
}
.trd-input:focus { outline: 0; border-color: var(--teal); }
.trd.dark .trd-input { color-scheme: dark; }

.trd-search { position: relative; margin-left: auto; }
.trd-search svg { position: absolute; left: 10px; top: 50%; transform: translateY(-50%); color: var(--muted); pointer-events: none; }
.trd-search .trd-input { padding-left: 32px; width: 250px; }

.trd-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  height: 36px; padding: 0 12px; border-radius: 9px; border: 1px solid var(--line);
  background: var(--card); color: var(--txt); font-size: .84rem; font-weight: 600;
  cursor: pointer; font-family: inherit;
}
.trd-btn:hover:not(:disabled) { background: var(--soft); }
.trd-btn.primary { background: var(--teal); border-color: var(--teal); color: #fff; }
.trd.dark .trd-btn.primary { color: #06302b; }
.trd-btn.primary:hover:not(:disabled) { background: var(--teal-hover); border-color: var(--teal-hover); }
.trd-spin { animation: trd-rot 1s linear infinite; }
@keyframes trd-rot { to { transform: rotate(360deg); } }

.trd-card {
  background: var(--card); border: 1px solid var(--line); border-radius: 12px;
  overflow: hidden; width: 100%;
}
.trd-table-scroll {
  width: 100%;
  overflow-x: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--line) transparent;
}
.trd table {
  width: max-content;
  min-width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  font-size: .84rem;
}
.trd th {
  text-align: left; padding: 11px 14px; font-size: .76rem; font-weight: 700;
  color: var(--muted); background: var(--soft); border-bottom: 1px solid var(--line);
  white-space: nowrap; user-select: none;
}
.trd-sort-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
}
.trd-sort-btn:hover, .trd-sort-btn.active { color: var(--teal); }
.trd td {
  padding: 10px 14px; border-bottom: 1px solid var(--line);
  vertical-align: middle; white-space: nowrap; background: var(--card);
}
.trd tbody tr:last-child td { border-bottom: 0; }
.trd tbody tr:hover td { background: var(--soft); }
.trd .num { text-align: right; }

.trd th.sticky-r, .trd td.sticky-r {
  position: sticky; right: 0; z-index: 3;
  box-shadow: -6px 0 12px -8px rgba(18, 65, 60, .14);
}
.trd th.sticky-r { background: var(--soft); z-index: 4; }
.trd tbody tr:hover td.sticky-r { background: var(--soft); }

.trd-amt { font-weight: 700; color: var(--teal); }
.trd-khr-cell { font-weight: 600; color: var(--teal); }
.trd-remain { font-weight: 600; color: var(--coral); }
.trd-badge {
  display: inline-flex; align-items: center; gap: 4px; padding: 2px 9px;
  border-radius: 999px; font-size: .74rem; font-weight: 600; white-space: nowrap;
}
.trd-badge.paid { background: #cdebe4; color: #0f766e; }
.trd-badge.partial { background: #fbefd5; color: #b7791f; }
.trd-badge.unpaid { background: #fbe3df; color: #c8483a; }
.trd-badge.none { background: var(--soft); color: var(--muted); border: 1px solid var(--line); }

.trd-actions { display: inline-flex; gap: 5px; }
.trd-ico-btn {
  width: 30px; height: 30px; display: inline-grid; place-items: center;
  border-radius: 8px; border: 1px solid var(--line); background: var(--card);
  color: var(--muted); cursor: pointer;
}
.trd-ico-btn:hover:not(:disabled) { background: var(--soft); color: var(--teal); border-color: var(--teal); }
.trd-ico-btn:disabled { opacity: .4; cursor: not-allowed; }
.trd-empty { text-align: center; color: var(--muted); padding: 28px 16px !important; }

.trd-table-foot {
  display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  padding: 9px 14px; font-size: .8rem; color: var(--muted);
  background: var(--section); border-top: 1px solid var(--line);
}

.trd-overlay {
  position: fixed; inset: 0; z-index: 9999; display: grid; place-items: center; padding: 16px;
  background: rgba(10,40,36,.48); backdrop-filter: blur(2px); overflow-y: auto;
}
.trd-modal {
  width: 100%; max-width: 560px; max-height: calc(100vh - 32px); overflow-y: auto;
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  box-shadow: 0 20px 50px rgba(0,0,0,.24);
  font-family: 'Kantumruy Pro', system-ui, sans-serif; color: var(--txt);
}
.trd-mh {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding: 13px 18px; background: var(--soft); border-bottom: 1px solid var(--line);
  position: sticky; top: 0; z-index: 2;
}
.trd-mh h3 { font-size: 1rem; font-weight: 700; margin: 0; color: var(--txt); }
.trd-mb { padding: 16px 18px; display: grid; gap: 12px; }
.trd-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.trd-box {
  background: var(--soft); border: 1px solid var(--line); border-radius: 10px;
  padding: 10px 12px; font-size: .83rem;
}
.trd-box b { display: block; margin-bottom: 4px; color: var(--teal); font-size: .8rem; }
.trd-line { display: flex; justify-content: space-between; padding: 3px 0; }
.trd-line.total { border-top: 1px dashed var(--line); margin-top: 5px; padding-top: 6px; font-weight: 700; font-size: .9rem; }

@media (max-width: 1180px) { .trd-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 640px) { .trd-stats { grid-template-columns: 1fr; } }
@media (max-width: 760px) {
  .trd-search { margin-left: 0; flex: 1 1 100%; }
  .trd-search .trd-input { width: 100%; }
  .trd-grid { grid-template-columns: 1fr; }
}
`;

export default function TenantRoomDetailsPage() {
  const { lang } = useTranslate();
  const isEn = lang === "en";

  const [rows, setRows] = useState([]);
  const [activePrice, setActivePrice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [yearFilter, setYearFilter] = useState("");
  const [monthFilter, setMonthFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortConfig, setSortConfig] = useState({
    key: "room_number",
    dir: "asc",
  });
  const [selected, setSelected] = useState(null);
  const [invoiceRow, setInvoiceRow] = useState(null);
  const [isDark, setIsDark] = useState(() =>
    document.documentElement.classList.contains("dark"),
  );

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
      const [res, priceRes] = await Promise.allSettled([
        listTenantRoomDetails(),
        getCurrentUtilityPrice(),
      ]);

      const list =
        res.status === "fulfilled" ? (res.value?.data ?? res.value ?? []) : [];
      const rawPrice =
        priceRes.status === "fulfilled"
          ? (priceRes.value?.data?.data ??
            priceRes.value?.data ??
            priceRes.value ??
            null)
          : null;

      setRows(Array.isArray(list) ? list : []);
      setActivePrice(
        rawPrice && typeof rawPrice === "object" ? rawPrice : null,
      );
    } catch (err) {
      toastr.error(
        err.message ||
          (isEn
            ? "Failed to load tenant room details"
            : "បរាជ័យក្នុងការទាញយកទិន្នន័យ"),
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selected || invoiceRow) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, invoiceRow]);

  const activeExchangeRate =
    Number(activePrice?.exchange_rate) > 0
      ? Number(activePrice.exchange_rate)
      : DEFAULT_RATE;

  const openInvoiceModal = (row) => {
    if (!row?.invoice_id) return;
    setSelected(null);
    setInvoiceRow(row);
  };

  const availableYears = useMemo(() => {
    const set = new Set([String(new Date().getFullYear())]);
    rows.forEach((r) => {
      const d = day(r.billing_month);
      if (d.length >= 4) set.add(d.slice(0, 4));
    });
    return Array.from(set).sort((a, b) => Number(b) - Number(a));
  }, [rows]);

  const handleSort = (key) => {
    setSortConfig((prev) => ({
      key,
      dir: prev.key === key && prev.dir === "asc" ? "desc" : "asc",
    }));
  };

  const renderSortIcon = (key) => {
    if (sortConfig.key !== key)
      return <ArrowUpDown size={12} style={{ opacity: 0.45 }} />;
    return sortConfig.dir === "asc" ? (
      <ArrowUp size={12} />
    ) : (
      <ArrowDown size={12} />
    );
  };

  const periodRows = useMemo(() => {
    return rows.filter((r) => {
      const d = day(r.billing_month);
      if (yearFilter && d.slice(0, 4) !== yearFilter) return false;
      if (monthFilter && d.slice(5, 7) !== monthFilter) return false;
      return true;
    });
  }, [rows, yearFilter, monthFilter]);

  const visible = useMemo(() => {
    const kw = search.trim().toLowerCase();
    const filtered = periodRows.filter((r) => {
      if (statusFilter === "none" && r.payment_status) return false;
      if (
        statusFilter &&
        statusFilter !== "none" &&
        String(r.payment_status || "") !== statusFilter
      )
        return false;
      if (!kw) return true;
      return `${r.room_number || ""} ${r.name_kh || ""} ${r.name_en || ""} ${
        r.phone || ""
      } ${r.invoice_no || ""}`
        .toLowerCase()
        .includes(kw);
    });

    const numericKeys = new Set([
      "floor",
      "electric_used",
      "water_used",
      "total_amount",
      "total_amount_khr",
      "paid_amount",
      "remaining",
    ]);

    return [...filtered].sort((a, b) => {
      const { key, dir } = sortConfig;
      const mult = dir === "asc" ? 1 : -1;

      if (key === "remaining") {
        const ra = a.invoice_id
          ? Math.max(
              0,
              Number(a.total_amount || 0) - Number(a.paid_amount || 0),
            )
          : -1;
        const rb = b.invoice_id
          ? Math.max(
              0,
              Number(b.total_amount || 0) - Number(b.paid_amount || 0),
            )
          : -1;
        return (ra - rb) * mult;
      }

      if (key === "total_amount_khr") {
        return (
          (Number(a.total_amount || 0) - Number(b.total_amount || 0)) * mult
        );
      }

      if (key === "tenant_name") {
        const ta = safeText(
          isEn ? a.name_en || a.name_kh : a.name_kh || a.name_en,
          "",
        );
        const tb = safeText(
          isEn ? b.name_en || b.name_kh : b.name_kh || b.name_en,
          "",
        );
        return ta.localeCompare(tb, isEn ? "en" : "km") * mult;
      }

      if (numericKeys.has(key)) {
        return (Number(a[key] || 0) - Number(b[key] || 0)) * mult;
      }

      const va = String(a[key] ?? "");
      const vb = String(b[key] ?? "");
      return (
        va.localeCompare(vb, undefined, {
          numeric: true,
          sensitivity: "base",
        }) * mult
      );
    });
  }, [periodRows, search, statusFilter, sortConfig, isEn]);

  const totalBilled = visible.reduce(
    (s, r) => s + Number(r.total_amount || 0),
    0,
  );
  const totalPaid = visible.reduce((s, r) => s + Number(r.paid_amount || 0), 0);
  const totalRemain = Math.max(0, totalBilled - totalPaid);

  const statCards = useMemo(() => {
    const totalCount = periodRows.length;
    const paidRows = periodRows.filter(
      (r) => String(r.payment_status || "").toLowerCase() === "paid",
    );
    const partialRows = periodRows.filter(
      (r) => String(r.payment_status || "").toLowerCase() === "partial",
    );
    const unpaidRows = periodRows.filter(
      (r) => String(r.payment_status || "").toLowerCase() === "unpaid",
    );
    const noneRows = periodRows.filter((r) => !r.payment_status);

    const sum = (list) =>
      list.reduce((s, r) => s + Number(r.total_amount || 0), 0);

    return [
      {
        key: "paid",
        label: isEn ? "Paid" : "បង់រួច",
        count: paidRows.length,
        amount: sum(paidRows),
        pct: totalCount ? (paidRows.length / totalCount) * 100 : 0,
        color: "#0f766e",
        icon: CheckCircle2,
      },
      {
        key: "partial",
        label: isEn ? "Partial" : "បង់ខ្លះ",
        count: partialRows.length,
        amount: sum(partialRows),
        pct: totalCount ? (partialRows.length / totalCount) * 100 : 0,
        color: "#b7791f",
        icon: Clock,
      },
      {
        key: "unpaid",
        label: isEn ? "Unpaid" : "មិនទាន់បង់",
        count: unpaidRows.length,
        amount: sum(unpaidRows),
        pct: totalCount ? (unpaidRows.length / totalCount) * 100 : 0,
        color: "#c8483a",
        icon: AlertCircle,
      },
      {
        key: "none",
        label: isEn ? "No Invoice" : "គ្មានវិក្កយបត្រ",
        count: noneRows.length,
        amount: 0,
        pct: totalCount ? (noneRows.length / totalCount) * 100 : 0,
        color: "#6b8a85",
        icon: FileX,
      },
    ];
  }, [periodRows, isEn]);

  const renderStatus = (status) => {
    if (!status) {
      return (
        <span className="trd-badge none">
          {isEn ? "No Invoice" : "គ្មានវិក្កយបត្រ"}
        </span>
      );
    }
    const key = String(status).toLowerCase();
    const label =
      key === "paid"
        ? isEn
          ? "Paid"
          : "បង់រួច"
        : key === "partial"
          ? isEn
            ? "Partial"
            : "បង់ខ្លះ"
          : isEn
            ? "Unpaid"
            : "មិនទាន់បង់";
    return <span className={`trd-badge ${key}`}>{label}</span>;
  };

  const columns = [
    { key: "room_number", label: isEn ? "Room" : "បន្ទប់", minWidth: 90 },
    { key: "floor", label: isEn ? "Floor" : "ជាន់", minWidth: 80 },
    { key: "tenant_name", label: isEn ? "Tenant" : "អ្នកជួល", minWidth: 155 },
    { key: "phone", label: isEn ? "Phone" : "លេខទូរសព្ទ", minWidth: 125 },
    {
      key: "invoice_no",
      label: isEn ? "Invoice No" : "លេខវិក្កយបត្រ",
      minWidth: 130,
    },
    { key: "billing_month", label: isEn ? "Month" : "ខែ", minWidth: 100 },
    {
      key: "electric_used",
      label: isEn ? "Electric (kWh)" : "ភ្លើង (kWh)",
      minWidth: 120,
      isNum: true,
    },
    {
      key: "water_used",
      label: isEn ? "Water (m³)" : "ទឹក (m³)",
      minWidth: 105,
      isNum: true,
    },
    {
      key: "total_amount",
      label: isEn ? "Total ($)" : "សរុប ($)",
      minWidth: 115,
      isNum: true,
    },
    {
      key: "total_amount_khr",
      label: isEn ? "Total (៛)" : "សរុប (៛)",
      minWidth: 130,
      isNum: true,
    },
    {
      key: "paid_amount",
      label: isEn ? "Paid ($)" : "បានបង់ ($)",
      minWidth: 115,
      isNum: true,
    },
    {
      key: "remaining",
      label: isEn ? "Remain ($)" : "នៅខ្វះ ($)",
      minWidth: 115,
      isNum: true,
    },
    {
      key: "payment_status",
      label: isEn ? "Status" : "ស្ថានភាព",
      minWidth: 125,
    },
  ];

  const hasDateFilter = Boolean(yearFilter || monthFilter);

  return (
    <div className={`trd ${isDark ? "dark" : ""}`}>
      <style>{css}</style>

      {/* Header */}
      <div className="trd-head">
        <div className="trd-title">
          <span className="trd-title-ico">
            <Home size={19} />
          </span>
          <div>
            <h2>
              {isEn
                ? "Tenant & Room Details"
                : "ព័ត៌មានលម្អិតអ្នកជួល និងបន្ទប់"}
            </h2>
            <p>
              {isEn
                ? "Overview of rooms, tenants, contracts, utility readings and invoices"
                : "សង្ខេបព័ត៌មានបន្ទប់ អ្នកជួល កិច្ចសន្យា ទឹកភ្លើង និងវិក្កយបត្រ"}
            </p>
          </div>
        </div>
      </div>

      {/* Gauge Dial Stat Cards */}
      <div className="trd-stats">
        {statCards.map((c) => {
          const Icon = c.icon;
          const sub =
            c.key === "none"
              ? `${c.count} ${isEn ? "rooms" : "បន្ទប់"}`
              : `${c.count} ${isEn ? "records" : "កំណត់ត្រា"} · ${formatMoney(c.amount)}`;
          return (
            <button
              key={c.key}
              type="button"
              className={`trd-stat ${statusFilter === c.key ? "on" : ""}`}
              onClick={() =>
                setStatusFilter(statusFilter === c.key ? "" : c.key)
              }
            >
              <Gauge percent={loading ? 0 : c.pct} color={c.color} />
              <div className="trd-stat-txt">
                <b>{c.label}</b>
                <span title={sub}>{loading ? "..." : sub}</span>
              </div>
              <span
                className="trd-stat-ico"
                style={{ background: `${c.color}1f`, color: c.color }}
              >
                <Icon size={16} />
              </span>
            </button>
          );
        })}
      </div>

      {/* Summary pills */}
      <div className="trd-pills">
        <span className="trd-pill">
          <b>{visible.length}</b> {isEn ? "records" : "កំណត់ត្រា"}
        </span>
        <span className="trd-pill">
          {isEn ? "Total Billed" : "សរុបវិក្កយបត្រ"}:{" "}
          <b>{formatMoney(totalBilled)}</b>
          <span className="trd-khr-inline">
            ≈ {formatKHR(totalBilled, activeExchangeRate)}
          </span>
        </span>
        <span className="trd-pill">
          {isEn ? "Paid" : "បានបង់"}: <b>{formatMoney(totalPaid)}</b>
        </span>
        <span className="trd-pill">
          {isEn ? "Remaining" : "នៅខ្វះ"}:{" "}
          <b style={{ color: "var(--coral)" }}>{formatMoney(totalRemain)}</b>
        </span>
      </div>

      {/* Toolbar */}
      <div className="trd-bar">
        <div className="trd-date-group">
          <select
            className="trd-input"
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
            className="trd-input"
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
              className="trd-btn"
              onClick={() => {
                setMonthFilter("");
                setYearFilter("");
              }}
              title={isEn ? "Clear month/year filter" : "សម្អាតខែ/ឆ្នាំ"}
              style={{ width: 36, padding: 0 }}
            >
              <X size={14} />
            </button>
          )}
        </div>

        <select
          className="trd-input"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">{isEn ? "All Status" : "គ្រប់ស្ថានភាព"}</option>
          <option value="paid">{isEn ? "Paid" : "បង់រួច"}</option>
          <option value="partial">{isEn ? "Partial" : "បង់ខ្លះ"}</option>
          <option value="unpaid">{isEn ? "Unpaid" : "មិនទាន់បង់"}</option>
          <option value="none">
            {isEn ? "No Invoice" : "គ្មានវិក្កយបត្រ"}
          </option>
        </select>

        <button
          type="button"
          className="trd-btn"
          onClick={fetchData}
          disabled={loading}
          style={{ width: 36, padding: 0 }}
          title={isEn ? "Refresh" : "ផ្ទុកឡើងវិញ"}
        >
          <RefreshCw size={14} className={loading ? "trd-spin" : ""} />
        </button>

        <div className="trd-search">
          <Search size={14} />
          <input
            type="text"
            className="trd-input"
            placeholder={
              isEn
                ? "Search room, tenant, phone, invoice..."
                : "ស្វែងរកបន្ទប់ ឈ្មោះ លេខទូរសព្ទ..."
            }
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Expanded & Sortable Table */}
      <div className="trd-card">
        <div className="trd-table-scroll">
          <table>
            <thead>
              <tr>
                {columns.map((col) => {
                  const isActive = sortConfig.key === col.key;
                  return (
                    <th
                      key={col.key}
                      className={col.isNum ? "num" : ""}
                      style={{ minWidth: col.minWidth }}
                      aria-sort={
                        isActive
                          ? sortConfig.dir === "asc"
                            ? "ascending"
                            : "descending"
                          : "none"
                      }
                    >
                      <button
                        type="button"
                        className={`trd-sort-btn ${isActive ? "active" : ""}`}
                        onClick={() => handleSort(col.key)}
                      >
                        <span>{col.label}</span>
                        {renderSortIcon(col.key)}
                      </button>
                    </th>
                  );
                })}
                <th className="num sticky-r" style={{ minWidth: 100 }}>
                  {isEn ? "Actions" : "សកម្មភាព"}
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.map((r, idx) => {
                const remain = r.invoice_id
                  ? Math.max(
                      0,
                      Number(r.total_amount || 0) - Number(r.paid_amount || 0),
                    )
                  : 0;
                return (
                  <tr key={`${r.contract_id}-${r.invoice_id || idx}`}>
                    <td>
                      <b>{safeText(r.room_number)}</b>
                    </td>
                    <td>{safeText(r.floor)}</td>
                    <td>
                      <b>
                        {safeText(
                          isEn
                            ? r.name_en || r.name_kh
                            : r.name_kh || r.name_en,
                        )}
                      </b>
                    </td>
                    <td>{safeText(r.phone)}</td>
                    <td>{safeText(r.invoice_no, "-")}</td>
                    <td>
                      {r.billing_month
                        ? String(r.billing_month).slice(0, 7)
                        : "-"}
                    </td>
                    <td className="num">{safeText(r.electric_used, "0")}</td>
                    <td className="num">{safeText(r.water_used, "0")}</td>
                    <td className="num trd-amt">
                      {r.invoice_id ? formatMoney(r.total_amount) : "-"}
                    </td>
                    <td className="num trd-khr-cell">
                      {r.invoice_id
                        ? formatKHR(r.total_amount, activeExchangeRate)
                        : "-"}
                    </td>
                    <td className="num">
                      {r.invoice_id ? formatMoney(r.paid_amount) : "-"}
                    </td>
                    <td className="num trd-remain">
                      {r.invoice_id ? formatMoney(remain) : "-"}
                    </td>
                    <td>{renderStatus(r.payment_status)}</td>
                    <td className="num sticky-r">
                      <div className="trd-actions">
                        <button
                          type="button"
                          className="trd-ico-btn"
                          onClick={() => setSelected(r)}
                          title={isEn ? "View details" : "មើលលម្អិត"}
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          type="button"
                          className="trd-ico-btn"
                          disabled={!r.invoice_id}
                          onClick={() => openInvoiceModal(r)}
                          title={
                            r.invoice_id
                              ? isEn
                                ? "Invoice Modal / Print"
                                : "វិក្កយបត្រ / បោះពុម្ព"
                              : isEn
                                ? "No invoice"
                                : "គ្មានវិក្កយបត្រ"
                          }
                        >
                          <Printer size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {!loading && visible.length === 0 && (
                <tr>
                  <td colSpan={14} className="trd-empty">
                    {isEn ? "No records found" : "មិនមានទិន្នន័យទេ"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="trd-table-foot">
          <span>
            {isEn
              ? `Showing ${visible.length} of ${rows.length} records • Rate: $1 = ${activeExchangeRate.toLocaleString()} ៛`
              : `កំពុងបង្ហាញ ${visible.length} / ${rows.length} កំណត់ត្រា • អត្រា: $1 = ${activeExchangeRate.toLocaleString()} ៛`}
          </span>
        </div>
      </div>

      {/* Detail Modal */}
      {selected && (
        <div
          className="trd-overlay"
          onMouseDown={(e) => e.target === e.currentTarget && setSelected(null)}
        >
          <div className="trd-modal" role="dialog" aria-modal="true">
            <div className="trd-mh">
              <h3>
                {isEn ? "Room" : "បន្ទប់"} {safeText(selected.room_number)} —{" "}
                {safeText(
                  selected.invoice_no,
                  isEn ? "Details" : "ព័ត៌មានលម្អិត",
                )}
              </h3>
              <button
                type="button"
                className="trd-ico-btn"
                onClick={() => setSelected(null)}
              >
                <X size={14} />
              </button>
            </div>
            <div className="trd-mb">
              <div className="trd-grid">
                <div className="trd-box">
                  <b>{isEn ? "Tenant Info" : "ព័ត៌មានអ្នកជួល"}</b>
                  <div>
                    {safeText(selected.name_kh)} ({safeText(selected.name_en)})
                  </div>
                  <div>
                    {isEn ? "Phone" : "ទូរសព្ទ"}: {safeText(selected.phone)}
                  </div>
                  <div>Telegram: {safeText(selected.telegram)}</div>
                </div>
                <div className="trd-box">
                  <b>{isEn ? "Contract Info" : "ព័ត៌មានកិច្ចសន្យា"}</b>
                  <div>
                    {isEn ? "Start Date" : "ថ្ងៃចូលនៅ"}:{" "}
                    {selected.start_date
                      ? String(selected.start_date).slice(0, 10)
                      : "-"}
                  </div>
                  <div>
                    {isEn ? "Monthly Rent" : "ថ្លៃជួល/ខែ"}:{" "}
                    {formatMoney(selected.monthly_rent)}
                  </div>
                  <div>
                    {isEn ? "Deposit" : "ប្រាក់កក់"}:{" "}
                    {formatMoney(selected.deposit_amount)}
                  </div>
                </div>
              </div>

              <div className="trd-box">
                <b>{isEn ? "Utility Readings" : "លេខកុងទ័រទឹកភ្លើង"}</b>
                <div className="trd-line">
                  <span>
                    {isEn ? "Electric" : "ភ្លើង"} (
                    {safeText(selected.electric_old, "0")} →{" "}
                    {safeText(selected.electric_new, "0")})
                  </span>
                  <span>{safeText(selected.electric_used, "0")} kWh</span>
                </div>
                <div className="trd-line">
                  <span>
                    {isEn ? "Water" : "ទឹក"} (
                    {safeText(selected.water_old, "0")} →{" "}
                    {safeText(selected.water_new, "0")})
                  </span>
                  <span>{safeText(selected.water_used, "0")} m³</span>
                </div>
              </div>

              {selected.invoice_id && (
                <button
                  type="button"
                  className="trd-btn primary"
                  style={{ width: "100%" }}
                  onClick={() => openInvoiceModal(selected)}
                >
                  <Printer size={15} />
                  {isEn ? "Invoice Modal / Print" : "បើកវិក្កយបត្រ / បោះពុម្ព"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Invoice Modal */}
      {invoiceRow && (
        <InvoiceModal
          data={invoiceRow}
          isEn={isEn}
          onClose={() => setInvoiceRow(null)}
        />
      )}
    </div>
  );
}
