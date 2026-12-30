import { useEffect, useMemo, useState } from "react";
import toastr from "toastr";
import {
  FileBarChart2,
  ShieldCheck,
  RefreshCw,
  Search,
  ChevronLeft,
  ChevronRight,
  X,
  Printer,
  Download,
  DoorOpen,
  CalendarDays,
  PieChart as PieChartIcon,
  ArrowDownLeft,
  RotateCcw,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { getDepositReport } from "../../services/reportService";
import { getCurrentUtilityPrice } from "../../services/utilityPriceService";
import { useTranslate } from "../../utils/translate";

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

const day = (d) => (d ? String(d).slice(0, 10) : "");

function shiftYearMonth(ym, deltaMonths) {
  const [y, m] = String(ym || "")
    .split("-")
    .map(Number);
  if (!y || !m) return new Date().toISOString().slice(0, 7);
  const d = new Date(y, m - 1 + deltaMonths, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function csvEscape(v) {
  const s = String(v ?? "");
  return `"${s.replace(/"/g, '""')}"`;
}

function compareValues(a, b, dir = "asc") {
  const mult = dir === "desc" ? -1 : 1;
  if (typeof a === "number" && typeof b === "number") {
    return (a - b) * mult;
  }
  return (
    String(a ?? "").localeCompare(String(b ?? ""), undefined, {
      numeric: true,
      sensitivity: "base",
    }) * mult
  );
}

function DonutChart({ segments, centerLabel, centerValue }) {
  const [hoverKey, setHoverKey] = useState(null);
  const total = segments.reduce((s, item) => s + Math.max(0, item.value), 0);
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  const activeSeg = segments.find((s) => s.key === hoverKey);
  const displayLabel = activeSeg ? activeSeg.label : centerLabel;
  const displayValue = activeSeg ? formatMoney(activeSeg.value) : centerValue;
  const displaySub =
    activeSeg && total > 0
      ? `${((activeSeg.value / total) * 100).toFixed(1)}%`
      : null;

  return (
    <div className="dpr-chart-donut-wrap">
      <svg
        viewBox="0 0 160 160"
        className="dpr-donut-svg"
        aria-label={centerLabel}
        onMouseLeave={() => setHoverKey(null)}
      >
        <circle
          cx="80"
          cy="80"
          r={radius}
          fill="none"
          stroke="var(--line)"
          strokeWidth="22"
        />
        {total > 0 &&
          segments.map((seg) => {
            const val = Math.max(0, seg.value);
            if (val <= 0) return null;
            const len = (val / total) * circumference;
            const dashArray = `${len} ${circumference}`;
            const dashOffset = -offset;
            offset += len;
            const isHovered = hoverKey === seg.key;
            return (
              <circle
                key={seg.key}
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={isHovered ? 26 : 22}
                strokeDasharray={dashArray}
                strokeDashoffset={dashOffset}
                transform="rotate(-90 80 80)"
                className="dpr-donut-seg"
                style={{ opacity: hoverKey && !isHovered ? 0.45 : 1 }}
                onMouseEnter={() => setHoverKey(seg.key)}
              />
            );
          })}
      </svg>
      <div className="dpr-donut-center">
        <span>{displayLabel}</span>
        <b>{displayValue}</b>
        {displaySub && <small>{displaySub}</small>}
      </div>
    </div>
  );
}

function BarChart({ items, maxValue }) {
  const safeMax = Math.max(1, maxValue);
  return (
    <div className="dpr-bars">
      {items.map((item) => {
        const pct = Math.min(100, Math.max(0, (item.value / safeMax) * 100));
        return (
          <div key={item.key} className="dpr-bar-row">
            <div className="dpr-bar-meta">
              <span>{item.label}</span>
              <b>{item.formattedValue}</b>
            </div>
            <div className="dpr-bar-track">
              <div
                className="dpr-bar-fill"
                style={{ width: `${pct}%`, background: item.color }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function SortableTh({ label, sortKey, sortConfig, onSort }) {
  const active = sortConfig.key === sortKey;
  const Icon = !active
    ? ArrowUpDown
    : sortConfig.dir === "asc"
      ? ArrowUp
      : ArrowDown;
  return (
    <th>
      <button
        type="button"
        className={`dpr-th-btn ${active ? "on" : ""}`}
        onClick={() => onSort(sortKey)}
      >
        <span>{label}</span>
        <Icon size={13} />
      </button>
    </th>
  );
}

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

const STATUS_LABELS = {
  held: { kh: "កំពុងកាន់", en: "Held" },
  settled: { kh: "បានទូទាត់", en: "Settled" },
  partial: { kh: "ទូទាត់ខ្លះ", en: "Partial" },
  refunded: { kh: "បានសងវិញ", en: "Refunded" },
  forfeited: { kh: "បានដកហូត", en: "Forfeited" },
};

const css = `
.dpr {
  --bg: #f1f8f6; --card: #ffffff; --line: #d9e9e5; --soft: #eaf5f2;
  --section: #f7fbfa;
  --txt: #12413c; --muted: #6b8a85; --field: #ffffff;
  --teal: #0f766e; --teal-soft: #cdebe4;
  --sky: #0e7490; --sky-soft: #d3eef5;
  --amber: #b7791f; --amber-soft: #fbefd5;
  --coral: #c8483a; --coral-soft: #fbe3df;
  width: 100%; color: var(--txt); text-align: left;
  font-family: 'Kantumruy Pro', system-ui, sans-serif;
}
.dpr.dark {
  --bg: #122825; --card: #15302c; --line: #25483f; --soft: #1b3a35;
  --section: #122926;
  --txt: #e3f3ef; --muted: #8fb0a9; --field: #102824;
  --teal: #5eead4; --teal-soft: rgba(94,234,212,.15);
  --sky: #67e8f9; --sky-soft: rgba(103,232,249,.14);
  --amber: #fcd34d; --amber-soft: rgba(252,211,77,.14);
  --coral: #fca5a5; --coral-soft: rgba(252,165,165,.14);
}
.dpr *, .dpr *::before, .dpr *::after { box-sizing: border-box; }
.dpr h2, .dpr h3, .dpr p { color: var(--txt); margin: 0; text-align: left; }

.dpr-head {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
  gap: 10px; margin-bottom: 14px;
}
.dpr-title { display: flex; align-items: center; gap: 11px; }
.dpr-title-ico {
  width: 40px; height: 40px; border-radius: 12px; flex: none;
  background: var(--teal-soft); color: var(--teal); display: grid; place-items: center;
}
.dpr-title h2 { font-size: 1.22rem; font-weight: 700; line-height: 1.3; }
.dpr-title p { margin-top: 2px; font-size: .82rem; color: var(--muted); }
.dpr-head-actions { display: flex; gap: 8px; flex-wrap: wrap; }

.dpr-tabs {
  display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px;
  padding: 5px; background: var(--card); border: 1px solid var(--line); border-radius: 14px;
}
.dpr-tab {
  display: inline-flex; align-items: center; gap: 7px;
  padding: 9px 14px; border: 0; border-radius: 10px; background: transparent;
  color: var(--muted); font: inherit; font-size: .85rem; font-weight: 700; cursor: pointer;
}
.dpr-tab.on { background: var(--teal); color: #fff; }
.dpr.dark .dpr-tab.on { color: #06302b; }

.dpr-stats {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px; margin-bottom: 14px;
}
.dpr-box {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 14px 16px; min-width: 0;
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  box-shadow: 0 1px 3px rgba(18,65,60,.04);
}
.dpr-box-body span { display: block; font-size: .8rem; color: var(--muted); margin-bottom: 3px; }
.dpr-box-body b { display: block; font-size: 1.15rem; font-weight: 700; color: var(--txt); }
.dpr-box-body small { display: block; font-size: .75rem; font-weight: 600; color: var(--teal); margin-top: 2px; }
.dpr-box-ico { width: 42px; height: 42px; border-radius: 12px; flex: none; display: grid; place-items: center; }
.dpr-box-ico.sky { background: var(--sky-soft); color: var(--sky); }
.dpr-box-ico.teal { background: var(--teal-soft); color: var(--teal); }
.dpr-box-ico.amber { background: var(--amber-soft); color: var(--amber); }
.dpr-box-ico.coral { background: var(--coral-soft); color: var(--coral); }

.dpr-charts {
  display: grid; grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px; margin-bottom: 14px;
}
.dpr-chart-card {
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  padding: 14px 16px; box-shadow: 0 1px 3px rgba(18,65,60,.04);
}
.dpr-chart-head {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  margin-bottom: 10px;
}
.dpr-chart-head h3 { font-size: .95rem; font-weight: 700; }
.dpr-chart-head span { font-size: .76rem; color: var(--muted); }
.dpr-chart-body { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; }
.dpr-chart-donut-wrap {
  position: relative; width: 148px; height: 148px; flex: none;
  display: grid; place-items: center;
}
.dpr-donut-svg {
  width: 148px; height: 148px;
  animation: dpr-donut-spin 0.85s cubic-bezier(0.22, 1, 0.36, 1) both;
}
@keyframes dpr-donut-spin {
  from { transform: rotate(-160deg) scale(0.82); opacity: 0; }
  to { transform: rotate(0deg) scale(1); opacity: 1; }
}
.dpr-donut-seg {
  cursor: pointer;
  transition: stroke-width 0.2s ease, opacity 0.2s ease, stroke-dasharray 0.5s ease;
}
.dpr-donut-center {
  position: absolute; inset: 0; display: flex; flex-direction: column;
  align-items: center; justify-content: center; text-align: center; pointer-events: none;
}
.dpr-donut-center span { font-size: .7rem; color: var(--muted); }
.dpr-donut-center b { font-size: .96rem; font-weight: 700; color: var(--txt); }
.dpr-donut-center small { font-size: .72rem; font-weight: 700; color: var(--teal); margin-top: 1px; }
.dpr-legend { flex: 1 1 170px; display: flex; flex-direction: column; gap: 8px; }
.dpr-legend-item { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: .82rem; }
.dpr-legend-left { display: inline-flex; align-items: center; gap: 7px; color: var(--txt); }
.dpr-dot { width: 10px; height: 10px; border-radius: 50%; flex: none; }
.dpr-bars { display: flex; flex-direction: column; gap: 10px; }
.dpr-bar-row { display: flex; flex-direction: column; gap: 4px; }
.dpr-bar-meta { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: .81rem; }
.dpr-bar-meta span { color: var(--muted); }
.dpr-bar-meta b { color: var(--txt); }
.dpr-bar-track { width: 100%; height: 10px; border-radius: 999px; background: var(--soft); overflow: hidden; }
.dpr-bar-fill { height: 100%; border-radius: 999px; transition: width .25s ease; }

.dpr-filters { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; align-items: center; }
.dpr-search { position: relative; flex: 1 1 220px; }
.dpr-search svg { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--muted); pointer-events: none; }
.dpr-date-group { display: inline-flex; align-items: center; gap: 5px; }
.dpr-select {
  height: 38px; padding: 0 10px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--field); color: var(--txt); font: inherit; font-size: .84rem; font-weight: 600;
  cursor: pointer;
}
.dpr-input {
  width: 100%; height: 38px; padding: 0 12px 0 36px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--field); color: var(--txt); font: inherit; font-size: .88rem;
}
.dpr.dark .dpr-input, .dpr.dark .dpr-select { color-scheme: dark; }

.dpr-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  height: 38px; padding: 0 14px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--card); color: var(--txt); font: inherit; font-size: .85rem; font-weight: 600; cursor: pointer;
}
.dpr-btn-ico { width: 34px; padding: 0; }
.dpr-btn:hover:not(:disabled) { background: var(--soft); }
.dpr-btn.primary { background: var(--teal); border-color: var(--teal); color: #fff; }
.dpr.dark .dpr-btn.primary { color: #06302b; }
.dpr-spin { animation: dpr-rot 1s linear infinite; }
@keyframes dpr-rot { to { transform: rotate(360deg); } }

.dpr-card {
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  overflow: hidden; box-shadow: 0 1px 3px rgba(18,65,60,.04);
}
.dpr-table-scroll { width: 100%; overflow-x: auto; }
.dpr table { width: max-content; min-width: 100%; border-collapse: separate; border-spacing: 0; font-size: .84rem; }
.dpr th {
  text-align: left; padding: 0; font-weight: 700; font-size: .78rem;
  color: var(--muted); background: var(--soft); white-space: nowrap; border-bottom: 1px solid var(--line);
}
.dpr-th-btn {
  width: auto;
  height: 100%;
  padding: 11px 14px;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: flex-start;
  gap: 4px;
  white-space: nowrap;
}
.dpr-th-btn svg {
  flex: none;
  opacity: 0.7;
}
.dpr-th-btn:hover { color: var(--txt); background: rgba(15,118,110,.06); }
.dpr-th-btn.on { color: var(--teal); }
.dpr-th-btn.on svg { opacity: 1; }
.dpr td {
  padding: 10px 14px; border-bottom: 1px solid var(--line);
  vertical-align: middle; white-space: nowrap; background: var(--card);
}
.dpr tbody tr:hover td { background: var(--soft); }
.dpr tfoot td {
  padding: 12px 14px; font-weight: 700; background: var(--section);
  border-top: 2px solid var(--line); color: var(--txt);
}
.dpr-money { font-weight: 700; color: var(--teal); }
.dpr-khr { font-weight: 600; color: var(--teal); }
.dpr-empty { text-align: center; color: var(--muted); padding: 30px 14px !important; }

.dpr-badge {
  display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px;
  border-radius: 999px; font-size: .75rem; font-weight: 600;
}
.dpr-badge::before { content: ''; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.dpr-badge.held { background: var(--teal-soft); color: var(--teal); }
.dpr-badge.settled { background: var(--sky-soft); color: var(--sky); }
.dpr-badge.partial { background: var(--sky-soft); color: var(--sky); }
.dpr-badge.refunded { background: var(--amber-soft); color: var(--amber); }
.dpr-badge.forfeited { background: var(--coral-soft); color: var(--coral); }

.dpr-foot {
  display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  padding: 9px 14px; font-size: .8rem; color: var(--muted);
  background: var(--section); border-top: 1px solid var(--line);
}

@media (max-width: 1180px) { .dpr-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 860px) { .dpr-charts { grid-template-columns: 1fr; } }
@media (max-width: 640px) { .dpr-stats { grid-template-columns: 1fr; } }

@media print {
  .dpr-head-actions, .dpr-tabs, .dpr-filters { display: none !important; }
  .dpr-card, .dpr-box, .dpr-chart-card { box-shadow: none !important; break-inside: avoid; }
  .dpr-table-scroll { overflow: visible !important; }
}
`;

export default function DepositReportsPage() {
  const { lang, t } = useTranslate("payments");
  const isEn = lang === "en";
  const now = useMemo(() => new Date(), []);

  const [activeTab, setActiveTab] = useState("ledger");
  const [showCharts, setShowCharts] = useState(true);
  const [deposits, setDeposits] = useState([]);
  const [applications, setApplications] = useState([]);
  const [activePrice, setActivePrice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [yearFilter, setYearFilter] = useState(() =>
    String(new Date().getFullYear()),
  );
  const [monthFilter, setMonthFilter] = useState("");
  const [ledgerSort, setLedgerSort] = useState({
    key: "room_number",
    dir: "asc",
  });
  const [appSort, setAppSort] = useState({
    key: "application_id",
    dir: "desc",
  });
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

  function toggleSort(setter, key) {
    setter((prev) => ({
      key,
      dir: prev.key === key && prev.dir === "asc" ? "desc" : "asc",
    }));
  }

  async function fetchData() {
    setLoading(true);
    try {
      const [depRes, priceRes] = await Promise.allSettled([
        getDepositReport({
          year: yearFilter || undefined,
          month: monthFilter || undefined,
          search: search.trim() || undefined,
        }),
        getCurrentUtilityPrice(),
      ]);

      const extract = (res, fallback = null) =>
        res.status === "fulfilled"
          ? (res.value?.data?.data ?? res.value?.data ?? res.value ?? fallback)
          : fallback;

      const rawReport = extract(depRes, null);
      const rawPrice = extract(priceRes, null);

      if (
        rawReport &&
        !Array.isArray(rawReport) &&
        typeof rawReport === "object"
      ) {
        setDeposits(
          Array.isArray(rawReport.deposits) ? rawReport.deposits : [],
        );
        setApplications(
          Array.isArray(rawReport.applications) ? rawReport.applications : [],
        );
      } else {
        setDeposits(Array.isArray(rawReport) ? rawReport : []);
        setApplications([]);
      }

      setActivePrice(
        rawPrice && typeof rawPrice === "object" ? rawPrice : null,
      );
    } catch (err) {
      toastr.error(
        err?.response?.data?.message || err?.message || "Load failed",
        t("error"),
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [yearFilter, monthFilter]);

  const activeRate =
    Number(activePrice?.exchange_rate) > 0
      ? Number(activePrice.exchange_rate)
      : DEFAULT_RATE;

  const availableYears = useMemo(() => {
    const set = new Set([String(now.getFullYear())]);
    deposits.forEach((d) => {
      const dt = day(d.deposit_date || d.received_at || d.created_at);
      if (dt.length >= 4) set.add(dt.slice(0, 4));
    });
    return Array.from(set).sort((a, b) => Number(b) - Number(a));
  }, [deposits, now]);

  function stepMonth(delta) {
    const base =
      yearFilter && monthFilter
        ? `${yearFilter}-${monthFilter}`
        : `${yearFilter || now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const [ny, nm] = shiftYearMonth(base, delta).split("-");
    setYearFilter(ny);
    setMonthFilter(nm);
  }

  function calcRowAmounts(d) {
    const applied = Number(d.applied_amount || 0);
    const refunded = Number(d.refunded_amount || 0);
    const rawRemaining =
      d.remaining_amount !== undefined ? Number(d.remaining_amount) : null;
    const total =
      Number(
        d.amount ?? d.deposit_amount ?? d.total_amount ?? d.initial_amount ?? 0,
      ) || (rawRemaining !== null ? rawRemaining + applied + refunded : 0);
    const remaining =
      rawRemaining !== null
        ? rawRemaining
        : Math.max(0, total - applied - refunded);
    return { total, applied, refunded, remaining };
  }

  const filteredDeposits = useMemo(() => {
    const kw = search.trim().toLowerCase();
    const list = deposits.filter((d) => {
      if (!kw) return true;
      const tenant = String(
        d.tenant_name_kh ?? d.tenant_full_name ?? d.tenant_name_en ?? "",
      ).toLowerCase();
      return (
        String(d.deposit_id ?? "")
          .toLowerCase()
          .includes(kw) ||
        String(d.room_number ?? "")
          .toLowerCase()
          .includes(kw) ||
        tenant.includes(kw)
      );
    });

    return [...list].sort((a, b) => {
      const amtA = calcRowAmounts(a);
      const amtB = calcRowAmounts(b);
      const getVal = (row, amt) => {
        switch (ledgerSort.key) {
          case "deposit_id":
            return Number(row.deposit_id || 0);
          case "room_number":
            return row.room_number || "";
          case "tenant":
            return (
              row.tenant_name_kh ??
              row.tenant_full_name ??
              row.tenant_name_en ??
              ""
            );
          case "date":
            return day(row.deposit_date || row.received_at || row.created_at);
          case "status": {
            const st = String(row.status || "held").toLowerCase();
            return STATUS_LABELS[st]
              ? isEn
                ? STATUS_LABELS[st].en
                : STATUS_LABELS[st].kh
              : st;
          }
          case "total":
            return amt.total;
          case "applied":
            return amt.applied;
          case "refunded":
            return amt.refunded;
          case "remaining":
          case "remaining_khr":
            return amt.remaining;
          default:
            return row.room_number || "";
        }
      };
      return compareValues(getVal(a, amtA), getVal(b, amtB), ledgerSort.dir);
    });
  }, [deposits, search, ledgerSort, isEn]);

  const filteredApps = useMemo(() => {
    const kw = search.trim().toLowerCase();
    const list = applications.filter((a) => {
      if (!kw) return true;
      return (
        String(a.deposit_id ?? "")
          .toLowerCase()
          .includes(kw) ||
        String(a.invoice_no ?? "")
          .toLowerCase()
          .includes(kw) ||
        String(a.room_number ?? "")
          .toLowerCase()
          .includes(kw)
      );
    });

    return [...list].sort((a, b) => {
      const getVal = (row) => {
        switch (appSort.key) {
          case "application_id":
            return Number(row.application_id || 0);
          case "deposit_id":
            return Number(row.deposit_id || 0);
          case "invoice_no":
            return row.invoice_no || String(row.invoice_id || "");
          case "room_number":
            return row.room_number || "";
          case "date":
            return day(row.applied_at || row.created_at);
          case "amount":
          case "amount_khr":
            return Number(row.amount || 0);
          default:
            return Number(row.application_id || 0);
        }
      };
      return compareValues(getVal(a), getVal(b), appSort.dir);
    });
  }, [applications, search, appSort]);

  const totals = useMemo(() => {
    return filteredDeposits.reduce(
      (acc, d) => {
        const { total, applied, refunded, remaining } = calcRowAmounts(d);
        acc.total += total;
        acc.applied += applied;
        acc.refunded += refunded;
        acc.remaining += remaining;
        return acc;
      },
      { total: 0, applied: 0, refunded: 0, remaining: 0 },
    );
  }, [filteredDeposits]);

  const pieSegments = useMemo(
    () => [
      {
        key: "held",
        label: isEn ? "Held Balance" : "នៅសល់កំពុងកាន់",
        value: totals.remaining,
        color: "#0f766e",
      },
      {
        key: "applied",
        label: isEn ? "Applied / Offset" : "បានបង្រប់វិក្កយបត្រ",
        value: totals.applied,
        color: "#0e7490",
      },
      {
        key: "refunded",
        label: isEn ? "Refunded" : "បានសងវិញ",
        value: totals.refunded,
        color: "#b7791f",
      },
    ],
    [totals, isEn],
  );

  const barItems = useMemo(
    () => [
      {
        key: "total",
        label: isEn ? "Total Received" : "ប្រាក់កក់សរុប",
        value: totals.total,
        formattedValue: formatMoney(totals.total),
        color: "#0e7490",
      },
      {
        key: "remaining",
        label: isEn ? "Held Balance" : "នៅសល់កំពុងកាន់",
        value: totals.remaining,
        formattedValue: formatMoney(totals.remaining),
        color: "#0f766e",
      },
      {
        key: "applied",
        label: isEn ? "Applied / Offset" : "បានបង្រប់វិក្កយបត្រ",
        value: totals.applied,
        formattedValue: formatMoney(totals.applied),
        color: "#b7791f",
      },
      {
        key: "refunded",
        label: isEn ? "Refunded" : "បានសងវិញ",
        value: totals.refunded,
        formattedValue: formatMoney(totals.refunded),
        color: "#c8483a",
      },
    ],
    [totals, isEn],
  );

  const pieTotal = pieSegments.reduce(
    (s, item) => s + Math.max(0, item.value),
    0,
  );
  const barMax = Math.max(1, ...barItems.map((i) => i.value));

  function handleExportCsv() {
    const period = `${yearFilter || "ALL"}-${monthFilter || "ALL"}`;
    let headers = [];
    let rows = [];

    if (activeTab === "applications") {
      headers = [
        "App ID",
        "Deposit ID",
        "Invoice No",
        "Room",
        "Date",
        "Amount ($)",
        "Amount (KHR)",
      ];
      rows = filteredApps.map((a) => [
        a.application_id || "",
        a.deposit_id || "",
        a.invoice_no || a.invoice_id || "",
        a.room_number || "",
        day(a.applied_at || a.created_at),
        Number(a.amount || 0).toFixed(2),
        Math.round(Number(a.amount || 0) * activeRate),
      ]);
    } else {
      headers = [
        "Deposit ID",
        "Room",
        "Tenant",
        "Date",
        "Status",
        "Total ($)",
        "Applied ($)",
        "Refunded ($)",
        "Remaining ($)",
        "Remaining (KHR)",
      ];
      rows = filteredDeposits.map((d) => {
        const { total, applied, refunded, remaining } = calcRowAmounts(d);
        const st = String(d.status || "held").toLowerCase();
        const statusText = STATUS_LABELS[st]
          ? isEn
            ? STATUS_LABELS[st].en
            : STATUS_LABELS[st].kh
          : st;
        return [
          d.deposit_id,
          d.room_number || "",
          d.tenant_name_kh || d.tenant_full_name || d.tenant_name_en || "",
          day(d.deposit_date || d.received_at || d.created_at),
          statusText,
          total.toFixed(2),
          applied.toFixed(2),
          refunded.toFixed(2),
          remaining.toFixed(2),
          Math.round(remaining * activeRate),
        ];
      });
    }

    const csv = [
      headers.map(csvEscape).join(","),
      ...rows.map((r) => r.map(csvEscape).join(",")),
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `deposit-${activeTab}-report-${period}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const hasDateFilter = Boolean(yearFilter || monthFilter);

  return (
    <div className={`dpr ${isDark ? "dark" : ""}`}>
      <style>{css}</style>

      {/* Header */}
      <div className="dpr-head">
        <div className="dpr-title">
          <span className="dpr-title-ico">
            <FileBarChart2 size={20} strokeWidth={1.9} />
          </span>
          <div>
            <h2>{isEn ? "Deposit Reports" : "របាយការណ៍ប្រាក់កក់"}</h2>
            <p>
              {isEn
                ? "Security deposits held, invoice offsets, and refunds ledger"
                : "បញ្ជីប្រាក់កក់កំពុងកាន់ ការបង្រប់វិក្កយបត្រ និងការសងប្រាក់កក់វិញ"}
            </p>
          </div>
        </div>

        <div className="dpr-head-actions">
          <button
            type="button"
            className="dpr-btn"
            onClick={() => setShowCharts((v) => !v)}
          >
            <PieChartIcon size={15} />
            <span>
              {showCharts
                ? isEn
                  ? "Hide Charts"
                  : "លាក់ក្រាហ្វ"
                : isEn
                  ? "Charts"
                  : "បង្ហាញក្រាហ្វ"}
            </span>
          </button>
          <button className="dpr-btn" onClick={handleExportCsv}>
            <Download size={15} />
            <span>CSV</span>
          </button>
          <button className="dpr-btn primary" onClick={() => window.print()}>
            <Printer size={15} />
            <span>{isEn ? "Print / PDF" : "ព្រីន / PDF"}</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="dpr-tabs">
        <button
          type="button"
          className={`dpr-tab ${activeTab === "ledger" ? "on" : ""}`}
          onClick={() => setActiveTab("ledger")}
        >
          <ShieldCheck size={15} />
          <span>{isEn ? "Deposit Ledger" : "បញ្ជីប្រាក់កក់"}</span>
        </button>
        <button
          type="button"
          className={`dpr-tab ${activeTab === "applications" ? "on" : ""}`}
          onClick={() => setActiveTab("applications")}
        >
          <ArrowDownLeft size={15} />
          <span>{isEn ? "Offset History" : "ប្រវត្តិបង្រប់វិក្កយបត្រ"}</span>
        </button>
      </div>

      {/* Filters */}
      <div className="dpr-filters">
        <div className="dpr-search">
          <Search size={15} />
          <input
            className="dpr-input"
            type="text"
            placeholder={
              isEn
                ? "Search deposit ID, room, tenant..."
                : "ស្វែងរកលេខប្រាក់កក់ បន្ទប់ អ្នកជួល..."
            }
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="dpr-date-group">
          <button
            type="button"
            className="dpr-btn dpr-btn-ico"
            onClick={() => stepMonth(-1)}
          >
            <ChevronLeft size={15} />
          </button>

          <select
            className="dpr-select"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
          >
            <option value="">{isEn ? "All Months" : "គ្រប់ខែ"}</option>
            {MONTHS.map((m) => (
              <option key={m.value} value={m.value}>
                {isEn ? m.en : m.kh}
              </option>
            ))}
          </select>

          <select
            className="dpr-select"
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
          >
            <option value="">{isEn ? "All Years" : "គ្រប់ឆ្នាំ"}</option>
            {availableYears.map((y) => (
              <option key={y} value={y}>
                {isEn ? y : `ឆ្នាំ ${y}`}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="dpr-btn dpr-btn-ico"
            onClick={() => stepMonth(1)}
          >
            <ChevronRight size={15} />
          </button>

          {hasDateFilter && (
            <button
              type="button"
              className="dpr-btn"
              onClick={() => {
                setMonthFilter("");
                setYearFilter("");
              }}
            >
              <X size={14} />
            </button>
          )}
        </div>

        <button className="dpr-btn" onClick={fetchData} disabled={loading}>
          <RefreshCw size={14} className={loading ? "dpr-spin" : ""} />
          <span>{t("refresh")}</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="dpr-stats">
        <div className="dpr-box">
          <div className="dpr-box-body">
            <span>{isEn ? "Total Received" : "ប្រាក់កក់សរុប"}</span>
            <b>{loading ? "..." : formatMoney(totals.total)}</b>
            <small>≈ {formatKHR(totals.total, activeRate)}</small>
          </div>
          <span className="dpr-box-ico sky">
            <ShieldCheck size={19} />
          </span>
        </div>

        <div className="dpr-box">
          <div className="dpr-box-body">
            <span>{isEn ? "Held Balance" : "នៅសល់កំពុងកាន់"}</span>
            <b>{loading ? "..." : formatMoney(totals.remaining)}</b>
            <small>≈ {formatKHR(totals.remaining, activeRate)}</small>
          </div>
          <span className="dpr-box-ico teal">
            <ShieldCheck size={19} />
          </span>
        </div>

        <div className="dpr-box">
          <div className="dpr-box-body">
            <span>{isEn ? "Applied / Offset" : "បានបង្រប់វិក្កយបត្រ"}</span>
            <b>{loading ? "..." : formatMoney(totals.applied)}</b>
            <small>≈ {formatKHR(totals.applied, activeRate)}</small>
          </div>
          <span className="dpr-box-ico amber">
            <ArrowDownLeft size={19} />
          </span>
        </div>

        <div className="dpr-box">
          <div className="dpr-box-body">
            <span>{isEn ? "Refunded" : "បានសងវិញ"}</span>
            <b>{loading ? "..." : formatMoney(totals.refunded)}</b>
            <small>≈ {formatKHR(totals.refunded, activeRate)}</small>
          </div>
          <span className="dpr-box-ico coral">
            <RotateCcw size={19} />
          </span>
        </div>
      </div>

      {/* Charts */}
      {showCharts && (
        <div className="dpr-charts">
          <div className="dpr-chart-card">
            <div className="dpr-chart-head">
              <h3>{isEn ? "Deposit Breakdown" : "សមាមាត្រប្រាក់កក់ (Pie)"}</h3>
              <span>{isEn ? "Share" : "ភាគរយ"}</span>
            </div>
            <div className="dpr-chart-body">
              <DonutChart
                key={activeTab}
                segments={pieSegments}
                centerLabel={isEn ? "Total" : "សរុប"}
                centerValue={formatMoney(pieTotal)}
              />
              <div className="dpr-legend">
                {pieSegments.map((seg) => {
                  const pct = pieTotal > 0 ? (seg.value / pieTotal) * 100 : 0;
                  return (
                    <div key={seg.key} className="dpr-legend-item">
                      <span className="dpr-legend-left">
                        <span
                          className="dpr-dot"
                          style={{ background: seg.color }}
                        />
                        {seg.label}
                      </span>
                      <b>
                        {formatMoney(seg.value)} ({pct.toFixed(0)}%)
                      </b>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="dpr-chart-card">
            <div className="dpr-chart-head">
              <h3>{isEn ? "Comparison (Bar)" : "ប្រៀបធៀប (Bar Chart)"}</h3>
              <span>{yearFilter || "ALL"}</span>
            </div>
            <BarChart items={barItems} maxValue={barMax} />
          </div>
        </div>
      )}

      {/* TAB 1: DEPOSIT LEDGER */}
      {activeTab === "ledger" && (
        <div className="dpr-card">
          <div className="dpr-table-scroll">
            <table>
              <thead>
                <tr>
                  <SortableTh
                    label={isEn ? "ID" : "លេខកក់"}
                    sortKey="deposit_id"
                    sortConfig={ledgerSort}
                    onSort={(k) => toggleSort(setLedgerSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Room" : "បន្ទប់"}
                    sortKey="room_number"
                    sortConfig={ledgerSort}
                    onSort={(k) => toggleSort(setLedgerSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Tenant" : "អ្នកជួល"}
                    sortKey="tenant"
                    sortConfig={ledgerSort}
                    onSort={(k) => toggleSort(setLedgerSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Date" : "កាលបរិច្ឆេទ"}
                    sortKey="date"
                    sortConfig={ledgerSort}
                    onSort={(k) => toggleSort(setLedgerSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Status" : "ស្ថានភាព"}
                    sortKey="status"
                    sortConfig={ledgerSort}
                    onSort={(k) => toggleSort(setLedgerSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Total ($)" : "សរុប ($)"}
                    sortKey="total"
                    sortConfig={ledgerSort}
                    onSort={(k) => toggleSort(setLedgerSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Applied" : "បានបង្រប់"}
                    sortKey="applied"
                    sortConfig={ledgerSort}
                    onSort={(k) => toggleSort(setLedgerSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Refunded" : "បានសង"}
                    sortKey="refunded"
                    sortConfig={ledgerSort}
                    onSort={(k) => toggleSort(setLedgerSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Remaining ($)" : "នៅសល់ ($)"}
                    sortKey="remaining"
                    sortConfig={ledgerSort}
                    onSort={(k) => toggleSort(setLedgerSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Remaining (៛)" : "នៅសល់ (៛)"}
                    sortKey="remaining_khr"
                    sortConfig={ledgerSort}
                    onSort={(k) => toggleSort(setLedgerSort, k)}
                  />
                </tr>
              </thead>
              <tbody>
                {filteredDeposits.map((d) => {
                  const { total, applied, refunded, remaining } =
                    calcRowAmounts(d);
                  const st = String(d.status || "held").toLowerCase();
                  const statusText = STATUS_LABELS[st]
                    ? isEn
                      ? STATUS_LABELS[st].en
                      : STATUS_LABELS[st].kh
                    : st;
                  return (
                    <tr key={d.deposit_id}>
                      <td style={{ fontWeight: 700, color: "var(--teal)" }}>
                        #{d.deposit_id}
                      </td>
                      <td style={{ fontWeight: 700 }}>
                        <span style={{ display: "inline-flex", gap: 5 }}>
                          <DoorOpen
                            size={14}
                            style={{ color: "var(--teal)" }}
                          />
                          {d.room_number || "-"}
                        </span>
                      </td>
                      <td>
                        {d.tenant_name_kh ??
                          d.tenant_full_name ??
                          d.tenant_name_en ??
                          "-"}
                      </td>
                      <td>
                        <span style={{ display: "inline-flex", gap: 5 }}>
                          <CalendarDays
                            size={14}
                            style={{ color: "var(--muted)" }}
                          />
                          {day(
                            d.deposit_date || d.received_at || d.created_at,
                          ) || "-"}
                        </span>
                      </td>
                      <td>
                        <span className={`dpr-badge ${st}`}>{statusText}</span>
                      </td>
                      <td>{formatMoney(total)}</td>
                      <td>{formatMoney(applied)}</td>
                      <td>{formatMoney(refunded)}</td>
                      <td className="dpr-money">{formatMoney(remaining)}</td>
                      <td className="dpr-khr">
                        {formatKHR(remaining, activeRate)}
                      </td>
                    </tr>
                  );
                })}
                {!loading && filteredDeposits.length === 0 && (
                  <tr>
                    <td colSpan={10} className="dpr-empty">
                      {isEn
                        ? "No deposit records found"
                        : "មិនមានទិន្នន័យប្រាក់កក់"}
                    </td>
                  </tr>
                )}
              </tbody>
              {filteredDeposits.length > 0 && (
                <tfoot>
                  <tr>
                    <td colSpan={5}>
                      {isEn
                        ? `Total (${filteredDeposits.length} records)`
                        : `សរុប (${filteredDeposits.length} កំណត់ត្រា)`}
                    </td>
                    <td>{formatMoney(totals.total)}</td>
                    <td>{formatMoney(totals.applied)}</td>
                    <td>{formatMoney(totals.refunded)}</td>
                    <td className="dpr-money">
                      {formatMoney(totals.remaining)}
                    </td>
                    <td className="dpr-khr">
                      {formatKHR(totals.remaining, activeRate)}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
          <div className="dpr-foot">
            <span>
              {isEn
                ? `Rate: $1 = ${activeRate.toLocaleString()} ៛`
                : `អត្រាប្ដូរប្រាក់: $1 = ${activeRate.toLocaleString()} ៛`}
            </span>
          </div>
        </div>
      )}

      {/* TAB 2: OFFSET HISTORY */}
      {activeTab === "applications" && (
        <div className="dpr-card">
          <div className="dpr-table-scroll">
            <table>
              <thead>
                <tr>
                  <SortableTh
                    label={isEn ? "App ID" : "លេខបង្រប់"}
                    sortKey="application_id"
                    sortConfig={appSort}
                    onSort={(k) => toggleSort(setAppSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Deposit ID" : "លេខប្រាក់កក់"}
                    sortKey="deposit_id"
                    sortConfig={appSort}
                    onSort={(k) => toggleSort(setAppSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Invoice" : "វិក្កយបត្រ"}
                    sortKey="invoice_no"
                    sortConfig={appSort}
                    onSort={(k) => toggleSort(setAppSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Room" : "បន្ទប់"}
                    sortKey="room_number"
                    sortConfig={appSort}
                    onSort={(k) => toggleSort(setAppSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Date" : "កាលបរិច្ឆេទ"}
                    sortKey="date"
                    sortConfig={appSort}
                    onSort={(k) => toggleSort(setAppSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Amount ($)" : "ទឹកប្រាក់ ($)"}
                    sortKey="amount"
                    sortConfig={appSort}
                    onSort={(k) => toggleSort(setAppSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Amount (៛)" : "លុយខ្មែរ (៛)"}
                    sortKey="amount_khr"
                    sortConfig={appSort}
                    onSort={(k) => toggleSort(setAppSort, k)}
                  />
                </tr>
              </thead>
              <tbody>
                {filteredApps.map((a, idx) => (
                  <tr key={a.application_id || idx}>
                    <td style={{ fontWeight: 700, color: "var(--teal)" }}>
                      #{a.application_id || idx + 1}
                    </td>
                    <td>#{a.deposit_id}</td>
                    <td>{a.invoice_no || `#${a.invoice_id}`}</td>
                    <td style={{ fontWeight: 700 }}>{a.room_number || "-"}</td>
                    <td>{day(a.applied_at || a.created_at) || "-"}</td>
                    <td className="dpr-money">{formatMoney(a.amount)}</td>
                    <td className="dpr-khr">
                      {formatKHR(a.amount, activeRate)}
                    </td>
                  </tr>
                ))}
                {!loading && filteredApps.length === 0 && (
                  <tr>
                    <td colSpan={7} className="dpr-empty">
                      {isEn
                        ? "No deposit offset history"
                        : "មិនមានប្រវត្តិបង្រប់វិក្កយបត្រ"}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
