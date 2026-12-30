import { useEffect, useMemo, useState } from "react";
import toastr from "toastr";
import {
  FileBarChart2,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Percent,
  RefreshCw,
  Search,
  ChevronLeft,
  ChevronRight,
  X,
  Printer,
  Download,
  CalendarDays,
  PieChart as PieChartIcon,
  ListChecks,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Zap,
  Droplets,
  Receipt,
  Trash2,
  Wifi,
  Package,
  ArrowRight,
  Wrench,
  Banknote,
  MoreHorizontal,
} from "lucide-react";
import { getProfitLossReport } from "../../services/reportService";
import { listExpenses } from "../../services/expenseService";
import { useTranslate } from "../../utils/translate";

const DEFAULT_RATE = 4000;

const BILL_TYPE_LABELS = {
  electricity: {
    kh: "ភ្លើងរដ្ឋ (EDC)",
    en: "Electricity (EDC)",
    color: "#f59e0b",
    bg: "rgba(245, 158, 11, 0.14)",
    icon: Zap,
  },
  water: {
    kh: "ទឹករដ្ឋ (PPWSA)",
    en: "Water (PPWSA)",
    color: "#0284c7",
    bg: "rgba(2, 132, 199, 0.14)",
    icon: Droplets,
  },
  tax: {
    kh: "ពន្ធ",
    en: "Tax",
    color: "#dc2626",
    bg: "rgba(220, 38, 38, 0.14)",
    icon: Receipt,
  },
  trash: {
    kh: "ថ្លៃសំរាម",
    en: "Trash",
    color: "#16a34a",
    bg: "rgba(22, 163, 74, 0.14)",
    icon: Trash2,
  },
  internet: {
    kh: "អ៊ីនធឺណិត",
    en: "Internet",
    color: "#7c3aed",
    bg: "rgba(124, 58, 237, 0.14)",
    icon: Wifi,
  },
  maintenance: {
    kh: "ជួសជុល/ថែទាំ",
    en: "Maintenance",
    color: "#d97706",
    bg: "rgba(217, 119, 6, 0.14)",
    icon: Wrench,
  },
  salary: {
    kh: "ប្រាក់ខែ",
    en: "Salary",
    color: "#0f766e",
    bg: "rgba(15, 118, 110, 0.14)",
    icon: Banknote,
  },
  general_other: {
    kh: "ចំណាយទូទៅផ្សេងៗ",
    en: "General Other",
    color: "#6b8a85",
    bg: "rgba(107, 138, 133, 0.14)",
    icon: MoreHorizontal,
  },
  other: {
    kh: "ផ្សេងៗ",
    en: "Other",
    color: "#64748b",
    bg: "rgba(100, 116, 139, 0.14)",
    icon: Package,
  },
};

function getBillMeta(rawCategory, isEn) {
  const key = String(rawCategory || "")
    .trim()
    .toLowerCase();
  const meta = BILL_TYPE_LABELS[key] || BILL_TYPE_LABELS.other;
  return {
    key: BILL_TYPE_LABELS[key] ? key : "other",
    label: BILL_TYPE_LABELS[key]
      ? isEn
        ? meta.en
        : meta.kh
      : rawCategory || (isEn ? meta.en : meta.kh),
    color: meta.color,
    bg: meta.bg,
    Icon: meta.icon,
  };
}

function formatMoney(v) {
  const n = Number(v || 0);
  const abs = Math.abs(n).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return n < 0 ? `-$${abs}` : `$${abs}`;
}

function formatCompactMoney(v) {
  const n = Number(v || 0);
  if (Math.abs(n) >= 1000) {
    return `$${(n / 1000).toFixed(1)}k`;
  }
  return `$${n.toFixed(0)}`;
}

function formatKHR(v, rate = DEFAULT_RATE) {
  const safeRate = Number(rate) > 0 ? Number(rate) : DEFAULT_RATE;
  const riel = Math.round(Number(v || 0) * safeRate);
  return `${riel.toLocaleString("en-US")} ៛`;
}

// បង្ហាញលុយរៀលពិតប្រាកដពី Backend (បើមាន) ដើម្បីកុំឲ្យបាត់/លើសលុយពេលបង្គត់
function displayKHR(amountUsd, amountKhr, rate = DEFAULT_RATE) {
  if (amountKhr !== undefined && amountKhr !== null) {
    return `${Math.round(Number(amountKhr)).toLocaleString("en-US")} ៛`;
  }
  return formatKHR(amountUsd, rate);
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

function SortableTh({ label, sortKey, sortConfig, onSort, align = "left" }) {
  const active = sortConfig.key === sortKey;
  const Icon = !active
    ? ArrowUpDown
    : sortConfig.dir === "asc"
      ? ArrowUp
      : ArrowDown;
  return (
    <th className={align === "right" ? "num" : ""}>
      <button
        type="button"
        className={`pnl-th-btn ${active ? "on" : ""}`}
        onClick={() => onSort(sortKey)}
      >
        <span>{label}</span>
        <Icon size={13} />
      </button>
    </th>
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
    <div className="pnl-chart-donut-wrap">
      <svg
        viewBox="0 0 160 160"
        className="pnl-donut-svg"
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
                className="pnl-donut-seg"
                style={{ opacity: hoverKey && !isHovered ? 0.45 : 1 }}
                onMouseEnter={() => setHoverKey(seg.key)}
              />
            );
          })}
      </svg>
      <div className="pnl-donut-center">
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
    <div className="pnl-bars">
      {items.map((item) => {
        const pct = Math.min(
          100,
          Math.max(0, (Math.abs(item.value) / safeMax) * 100),
        );
        return (
          <div key={item.key} className="pnl-bar-row">
            <div className="pnl-bar-meta">
              <span>{item.label}</span>
              <b>{item.formattedValue}</b>
            </div>
            <div className="pnl-bar-track">
              <div
                className="pnl-bar-fill"
                style={{ width: `${pct}%`, background: item.color }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function AreaTrendCard({
  title,
  icon,
  values,
  labels,
  color,
  gradId,
  range,
  onRangeChange,
  isEn,
}) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const activeIdx =
    hoverIdx !== null ? hoverIdx : Math.max(0, values.length - 1);

  const width = 560;
  const height = 200;
  const padL = 52;
  const padR = 24;
  const padT = 56;
  const padB = 28;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const rawMax = Math.max(0, ...values);
  const maxVal = rawMax > 0 ? rawMax : 100;

  const getX = (i) =>
    values.length <= 1
      ? padL + plotW / 2
      : padL + (i / (values.length - 1)) * plotW;
  const getY = (v) => padT + plotH - (Math.max(0, v) / maxVal) * plotH;

  const pts = values.map((v, i) => ({ x: getX(i), y: getY(v), v }));

  const lineD = pts.reduce((acc, p, i, arr) => {
    if (i === 0) return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    const prev = arr[i - 1];
    const cpX = (prev.x + p.x) / 2;
    return `${acc} C ${cpX.toFixed(1)} ${prev.y.toFixed(1)}, ${cpX.toFixed(1)} ${p.y.toFixed(1)}, ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }, "");

  const areaD = pts.length
    ? `${lineD} L ${pts[pts.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
    : "";

  const activePt = pts[activeIdx] || { x: padL, y: padT + plotH, v: 0 };
  const yTicks = [0, 0.5, 1].map((t) => ({
    val: maxVal * t,
    y: getY(maxVal * t),
  }));

  const tipWidth = 96;
  const tipHeight = 38;
  const tipX = Math.min(
    width - padR - tipWidth,
    Math.max(padL, activePt.x - tipWidth / 2),
  );
  const tipY = Math.max(6, activePt.y - tipHeight - 14);

  function pickIndexFromEvent(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const clientX = e.touches?.[0]?.clientX ?? e.clientX;
    if (typeof clientX !== "number" || rect.width <= 0) return;
    const svgX = ((clientX - rect.left) / rect.width) * width;
    const clamped = Math.min(padL + plotW, Math.max(padL, svgX));
    const ratio = values.length <= 1 ? 0 : (clamped - padL) / plotW;
    const idx = Math.round(ratio * (values.length - 1));
    setHoverIdx(Math.min(values.length - 1, Math.max(0, idx)));
  }

  return (
    <div className="pnl-trend-card">
      <div className="pnl-trend-head">
        <div className="pnl-trend-title">
          <span
            className="pnl-trend-ico"
            style={{ background: `${color}18`, color }}
          >
            {icon}
          </span>
          <h3>{title}</h3>
        </div>
        <div className="pnl-range-switch">
          <button
            type="button"
            className={range === "6M" ? "on" : ""}
            onClick={() => onRangeChange("6M")}
          >
            6M
          </button>
          <button
            type="button"
            className={range === "12M" ? "on" : ""}
            onClick={() => onRangeChange("12M")}
          >
            12M
          </button>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="pnl-trend-svg"
        onMouseMove={pickIndexFromEvent}
        onMouseLeave={() => setHoverIdx(null)}
        onTouchStart={pickIndexFromEvent}
        onTouchMove={pickIndexFromEvent}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.22" />
            <stop offset="100%" stopColor={color} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {yTicks.map((tk, i) => (
          <g key={i}>
            <line
              x1={padL}
              y1={tk.y}
              x2={width - padR}
              y2={tk.y}
              stroke="var(--line)"
              strokeDasharray={i === 0 ? undefined : "3 3"}
            />
            <text
              x={padL - 8}
              y={tk.y + 4}
              textAnchor="end"
              fontSize="10.5"
              fill="var(--muted)"
            >
              {formatCompactMoney(tk.val)}
            </text>
          </g>
        ))}

        {areaD && <path d={areaD} fill={`url(#${gradId})`} />}
        {lineD && (
          <path
            d={lineD}
            fill="none"
            stroke={color}
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        <line
          x1={activePt.x}
          y1={activePt.y}
          x2={activePt.x}
          y2={padT + plotH}
          stroke={color}
          strokeDasharray="3 3"
          strokeOpacity="0.7"
          style={{ transition: "all 180ms ease-out" }}
        />

        <circle
          cx={activePt.x}
          cy={activePt.y}
          r="9"
          fill={color}
          fillOpacity="0.16"
          className="pnl-pulse-ring"
          style={{ transition: "all 180ms ease-out" }}
        />

        <circle
          cx={activePt.x}
          cy={activePt.y}
          r="5"
          fill="var(--card)"
          stroke={color}
          strokeWidth="2.5"
          style={{ transition: "all 180ms ease-out" }}
        />

        <g
          transform={`translate(${tipX}, ${tipY})`}
          style={{ transition: "transform 180ms ease-out" }}
        >
          <rect
            width={tipWidth}
            height={tipHeight}
            rx="8"
            fill="#112422"
            opacity="0.95"
          />
          <text
            x={tipWidth / 2}
            y="15"
            textAnchor="middle"
            fontSize="10"
            fill="#a7c4bf"
          >
            {labels[activeIdx] || ""}
          </text>
          <text
            x={tipWidth / 2}
            y="30"
            textAnchor="middle"
            fontSize="12"
            fontWeight="700"
            fill="#ffffff"
          >
            {formatMoney(activePt.v)}
          </text>
        </g>

        {labels.map((lbl, i) => {
          const x = getX(i);
          const active = i === activeIdx;
          return (
            <text
              key={lbl}
              x={x}
              y={height - 7}
              textAnchor="middle"
              fontSize="10.5"
              fill={active ? "var(--txt)" : "var(--muted)"}
              fontWeight={active ? "700" : "500"}
              style={{ transition: "fill 160ms ease" }}
            >
              {lbl}
            </text>
          );
        })}
      </svg>

      <div className="pnl-trend-foot">
        <span>
          {isEn
            ? "Hover or drag across months"
            : "ដាក់កូនកណ្តុរ ឬអូសលើខែដើម្បីមើល"}
        </span>
        <b>{formatMoney(activePt.v)}</b>
      </div>
    </div>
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

const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sept",
  "Oct",
  "Nov",
  "Dec",
];

const css = `
.pnl {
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
.pnl.dark {
  --bg: #122825; --card: #15302c; --line: #25483f; --soft: #1b3a35;
  --section: #122926;
  --txt: #e3f3ef; --muted: #8fb0a9; --field: #102824;
  --teal: #5eead4; --teal-soft: rgba(94,234,212,.15);
  --sky: #67e8f9; --sky-soft: rgba(103,232,249,.14);
  --amber: #fcd34d; --amber-soft: rgba(252,211,77,.14);
  --coral: #fca5a5; --coral-soft: rgba(252,165,165,.14);
}
.pnl *, .pnl *::before, .pnl *::after { box-sizing: border-box; }
.pnl h2, .pnl h3, .pnl p { color: var(--txt); margin: 0; text-align: left; }

.pnl-head {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
  gap: 10px; margin-bottom: 14px;
}
.pnl-title { display: flex; align-items: center; gap: 11px; }
.pnl-title-ico {
  width: 40px; height: 40px; border-radius: 12px; flex: none;
  background: var(--teal-soft); color: var(--teal); display: grid; place-items: center;
}
.pnl-title h2 { font-size: 1.22rem; font-weight: 700; line-height: 1.3; }
.pnl-title p { margin-top: 2px; font-size: .82rem; color: var(--muted); }
.pnl-head-actions { display: flex; gap: 8px; flex-wrap: wrap; }

.pnl-tabs {
  display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px;
  padding: 5px; background: var(--card); border: 1px solid var(--line); border-radius: 14px;
}
.pnl-tab {
  display: inline-flex; align-items: center; gap: 7px;
  padding: 9px 14px; border: 0; border-radius: 10px; background: transparent;
  color: var(--muted); font: inherit; font-size: .85rem; font-weight: 700; cursor: pointer;
}
.pnl-tab.on { background: var(--teal); color: #fff; }
.pnl.dark .pnl-tab.on { color: #06302b; }

.pnl-stats {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px; margin-bottom: 14px;
}
.pnl-box {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 14px 16px; min-width: 0;
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  box-shadow: 0 1px 3px rgba(18,65,60,.04);
}
.pnl-box-body span { display: block; font-size: .8rem; color: var(--muted); margin-bottom: 3px; }
.pnl-box-body b { display: block; font-size: 1.15rem; font-weight: 700; color: var(--txt); }
.pnl-box-body small { display: block; font-size: .75rem; font-weight: 600; color: var(--teal); margin-top: 2px; }
.pnl-box-body small.loss { color: var(--coral); }
.pnl-box-ico { width: 42px; height: 42px; border-radius: 12px; flex: none; display: grid; place-items: center; }
.pnl-box-ico.sky { background: var(--sky-soft); color: var(--sky); }
.pnl-box-ico.teal { background: var(--teal-soft); color: var(--teal); }
.pnl-box-ico.amber { background: var(--amber-soft); color: var(--amber); }
.pnl-box-ico.coral { background: var(--coral-soft); color: var(--coral); }

.pnl-charts {
  display: grid; grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px; margin-bottom: 14px;
}
.pnl-chart-card, .pnl-trend-card, .pnl-breakdown-card {
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  padding: 14px 16px; box-shadow: 0 1px 3px rgba(18,65,60,.04);
}
.pnl-breakdown-card { margin-bottom: 14px; }
.pnl-trend-card {
  transition: transform .2s ease, border-color .2s ease, box-shadow .2s ease;
}
.pnl-trend-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(18, 65, 60, .08);
}
.pnl-chart-head, .pnl-trend-head {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  margin-bottom: 12px;
}
.pnl-chart-head h3, .pnl-trend-head h3 { font-size: .95rem; font-weight: 700; }
.pnl-chart-head span { font-size: .76rem; color: var(--muted); }
.pnl-trend-title { display: inline-flex; align-items: center; gap: 8px; }
.pnl-trend-ico { width: 30px; height: 30px; border-radius: 9px; display: grid; place-items: center; }

.pnl-breakdown-grid {
  display: grid;
  grid-template-columns: minmax(180px, 240px) 1fr;
  gap: 20px;
  align-items: center;
}
.pnl-exp-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
  gap: 10px;
}
.pnl-exp-item {
  border: 1px solid var(--line);
  background: var(--section);
  border-radius: 12px;
  padding: 11px 13px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  cursor: pointer;
  text-align: left;
  font: inherit;
  color: inherit;
  transition: transform .15s ease, border-color .15s ease, background .15s ease;
}
.pnl-exp-item:hover {
  transform: translateY(-2px);
  border-color: var(--teal);
  background: var(--card);
}
.pnl-exp-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.pnl-exp-left {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
}
.pnl-exp-ico {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  flex: none;
}
.pnl-exp-name {
  font-size: .84rem;
  font-weight: 700;
  color: var(--txt);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.pnl-exp-count {
  font-size: .72rem;
  color: var(--muted);
}
.pnl-exp-amt {
  text-align: right;
  flex: none;
}
.pnl-exp-amt b {
  display: block;
  font-size: .92rem;
  color: var(--coral);
}
.pnl-exp-amt small {
  display: block;
  font-size: .71rem;
  color: var(--muted);
}
.pnl-exp-bar-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
}
.pnl-exp-bar-track {
  flex: 1;
  height: 7px;
  border-radius: 999px;
  background: var(--soft);
  overflow: hidden;
}
.pnl-exp-bar-fill {
  height: 100%;
  border-radius: 999px;
  transition: width .35s ease;
}
.pnl-exp-pct {
  font-size: .72rem;
  font-weight: 700;
  color: var(--muted);
  min-width: 36px;
  text-align: right;
}
.pnl-exp-empty {
  padding: 20px;
  text-align: center;
  color: var(--muted);
  font-size: .86rem;
}
.pnl-exp-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: 0;
  background: transparent;
  color: var(--teal);
  font: inherit;
  font-size: .78rem;
  font-weight: 700;
  cursor: pointer;
}
.pnl-exp-link:hover { text-decoration: underline; }

.pnl-range-switch {
  display: inline-flex; padding: 2px; border-radius: 9px;
  background: var(--soft); border: 1px solid var(--line);
}
.pnl-range-switch button {
  border: 0; background: transparent; color: var(--muted);
  font: inherit; font-size: .74rem; font-weight: 700; padding: 4px 9px;
  border-radius: 7px; cursor: pointer;
}
.pnl-range-switch button.on { background: var(--card); color: var(--teal); box-shadow: 0 1px 2px rgba(0,0,0,.06); }
.pnl-trend-svg { width: 100%; height: auto; display: block; touch-action: none; user-select: none; }
.pnl-pulse-ring {
  transform-box: fill-box; transform-origin: center;
  animation: pnl-pulse 1.8s ease-out infinite;
}
@keyframes pnl-pulse {
  0% { transform: scale(0.75); opacity: 0.7; }
  100% { transform: scale(1.75); opacity: 0; }
}
.pnl-trend-foot {
  display: flex; justify-content: space-between; align-items: center;
  margin-top: 6px; font-size: .78rem; color: var(--muted);
}

.pnl-chart-body { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; }
.pnl-chart-donut-wrap {
  position: relative; width: 148px; height: 148px; flex: none;
  display: grid; place-items: center; margin: 0 auto;
}
.pnl-donut-svg {
  width: 148px; height: 148px;
  animation: pnl-donut-spin 0.85s cubic-bezier(0.22, 1, 0.36, 1) both;
}
@keyframes pnl-donut-spin {
  from { transform: rotate(-160deg) scale(0.82); opacity: 0; }
  to { transform: rotate(0deg) scale(1); opacity: 1; }
}
.pnl-donut-seg {
  cursor: pointer;
  transition: stroke-width 0.2s ease, opacity 0.2s ease, stroke-dasharray 0.5s ease;
}
.pnl-donut-center {
  position: absolute; inset: 0; display: flex; flex-direction: column;
  align-items: center; justify-content: center; text-align: center; pointer-events: none;
  padding: 0 18px;
}
.pnl-donut-center span { font-size: .68rem; color: var(--muted); line-height: 1.2; }
.pnl-donut-center b { font-size: .92rem; font-weight: 700; color: var(--txt); }
.pnl-donut-center small { font-size: .72rem; font-weight: 700; color: var(--teal); margin-top: 1px; }
.pnl-legend { flex: 1 1 170px; display: flex; flex-direction: column; gap: 8px; }
.pnl-legend-item { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: .82rem; }
.pnl-legend-left { display: inline-flex; align-items: center; gap: 7px; color: var(--txt); }
.pnl-dot { width: 10px; height: 10px; border-radius: 50%; flex: none; }
.pnl-bars { display: flex; flex-direction: column; gap: 10px; }
.pnl-bar-row { display: flex; flex-direction: column; gap: 4px; }
.pnl-bar-meta { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: .81rem; }
.pnl-bar-meta span { color: var(--muted); }
.pnl-bar-meta b { color: var(--txt); }
.pnl-bar-track { width: 100%; height: 10px; border-radius: 999px; background: var(--soft); overflow: hidden; }
.pnl-bar-fill { height: 100%; border-radius: 999px; transition: width .25s ease; }

.pnl-filters { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; align-items: center; }
.pnl-search { position: relative; flex: 1 1 220px; }
.pnl-search svg { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--muted); pointer-events: none; }
.pnl-date-group { display: inline-flex; align-items: center; gap: 5px; }
.pnl-select {
  height: 38px; padding: 0 10px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--field); color: var(--txt); font: inherit; font-size: .84rem; font-weight: 600;
  cursor: pointer;
}
.pnl-input {
  width: 100%; height: 38px; padding: 0 12px 0 36px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--field); color: var(--txt); font: inherit; font-size: .88rem;
}
.pnl.dark .pnl-input, .pnl.dark .pnl-select { color-scheme: dark; }

.pnl-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  height: 38px; padding: 0 14px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--card); color: var(--txt); font: inherit; font-size: .85rem; font-weight: 600; cursor: pointer;
}
.pnl-btn-ico { width: 34px; padding: 0; }
.pnl-btn:hover:not(:disabled) { background: var(--soft); }
.pnl-btn.primary { background: var(--teal); border-color: var(--teal); color: #fff; }
.pnl-btn.primary:hover:not(:disabled) { background: #0b5d57; border-color: #0b5d57; color: #fff; }
.pnl.dark .pnl-btn.primary { color: #06302b; }
.pnl.dark .pnl-btn.primary:hover:not(:disabled) { color: #06302b; }
.pnl-spin { animation: pnl-rot 1s linear infinite; }
@keyframes pnl-rot { to { transform: rotate(360deg); } }

.pnl-card {
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  overflow: hidden; box-shadow: 0 1px 3px rgba(18,65,60,.04);
}
.pnl-table-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  padding: 11px 14px;
  background: var(--section);
  border-bottom: 1px solid var(--line);
}
.pnl-table-bar-title {
  font-size: .86rem;
  font-weight: 700;
  color: var(--txt);
}
.pnl-toggle-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 12px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--card);
  color: var(--muted);
  font: inherit;
  font-size: .78rem;
  font-weight: 700;
  cursor: pointer;
}
.pnl-toggle-pill.on {
  background: var(--teal-soft);
  border-color: var(--teal);
  color: var(--teal);
}
.pnl-table-scroll { width: 100%; overflow-x: auto; }
.pnl table { width: max-content; min-width: 100%; border-collapse: separate; border-spacing: 0; font-size: .84rem; }
.pnl th {
  text-align: left; padding: 0; font-weight: 700; font-size: .78rem;
  color: var(--muted); background: var(--soft); white-space: nowrap; border-bottom: 1px solid var(--line);
}
.pnl th.num, .pnl td.num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.pnl th.num .pnl-th-btn {
  justify-content: flex-end;
}
.pnl-th-btn {
  width: 100%;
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
.pnl-th-btn svg { flex: none; opacity: 0.7; }
.pnl-th-btn:hover { color: var(--txt); background: rgba(15,118,110,.06); }
.pnl-th-btn.on { color: var(--teal); }
.pnl-th-btn.on svg { opacity: 1; }
.pnl td {
  padding: 11px 14px; border-bottom: 1px solid var(--line);
  vertical-align: middle; white-space: nowrap; background: var(--card);
}
.pnl tbody tr:hover td { background: var(--soft); }
.pnl tr.is-zero td { opacity: .52; }
.pnl tr.is-zero .pnl-money-in,
.pnl tr.is-zero .pnl-money-out,
.pnl tr.is-zero .pnl-khr {
  color: var(--muted);
  font-weight: 500;
}
.pnl tr.has-data td:first-child {
  box-shadow: inset 3px 0 0 var(--teal);
}
.pnl tfoot td {
  padding: 12px 14px; font-weight: 700; background: var(--section);
  border-top: 2px solid var(--line); color: var(--txt);
}
.pnl-money-in { font-weight: 700; color: var(--teal); }
.pnl-money-out { font-weight: 700; color: var(--coral); }
.pnl-khr { font-weight: 600; color: var(--teal); }
.pnl-empty { text-align: center; color: var(--muted); padding: 30px 14px !important; }

.pnl-margin-pill {
  display: inline-block;
  min-width: 58px;
  text-align: center;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: .76rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.pnl-margin-pill.pos { background: var(--teal-soft); color: var(--teal); }
.pnl-margin-pill.neg { background: var(--coral-soft); color: var(--coral); }
.pnl-margin-pill.zero { background: var(--soft); color: var(--muted); }

.pnl-badge {
  display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px;
  border-radius: 999px; font-size: .75rem; font-weight: 600;
}
.pnl-badge::before { content: ''; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.pnl-badge.income { background: var(--teal-soft); color: var(--teal); }
.pnl-badge.expense { background: var(--coral-soft); color: var(--coral); }

.pnl-foot {
  display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  padding: 9px 14px; font-size: .8rem; color: var(--muted);
  background: var(--section); border-top: 1px solid var(--line);
}

@media (max-width: 1180px) { .pnl-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 860px) {
  .pnl-charts { grid-template-columns: 1fr; }
  .pnl-breakdown-grid { grid-template-columns: 1fr; }
}
@media (max-width: 640px) { .pnl-stats { grid-template-columns: 1fr; } }

@media print {
  .pnl-head-actions, .pnl-tabs, .pnl-filters, .pnl-toggle-pill { display: none !important; }
  .pnl-card, .pnl-box, .pnl-chart-card, .pnl-trend-card, .pnl-breakdown-card {
    box-shadow: none !important; break-inside: avoid;
  }
  .pnl-table-scroll { overflow: visible !important; }
}
`;

export default function ProfitLossReportsPage() {
  const { lang, t } = useTranslate("payments");
  const isEn = lang === "en";
  const now = useMemo(() => new Date(), []);

  const [activeTab, setActiveTab] = useState("summary");
  const [showCharts, setShowCharts] = useState(true);
  const [hideZeroMonths, setHideZeroMonths] = useState(false);
  const [trendRange, setTrendRange] = useState("12M");

  const [reportData, setReportData] = useState({
    exchange_rate: DEFAULT_RATE,
    totals: { income: 0, expense: 0, net: 0, margin: 0 },
    summary: [],
    ledger: [],
  });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [yearFilter, setYearFilter] = useState(() =>
    String(new Date().getFullYear()),
  );
  const [monthFilter, setMonthFilter] = useState("");

  const [summarySort, setSummarySort] = useState({
    key: "month",
    dir: "asc",
  });
  const [ledgerSort, setLedgerSort] = useState({
    key: "date",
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

  async function fetchReport() {
    setLoading(true);
    try {
      const [res, expRes] = await Promise.allSettled([
        getProfitLossReport({
          year: yearFilter || undefined,
          month: monthFilter || undefined,
          search: search.trim() || undefined,
        }),
        listExpenses(),
      ]);

      const payload =
        res.status === "fulfilled"
          ? (res.value?.data?.data ?? res.value?.data ?? {})
          : {};

      const rate =
        Number(payload.exchange_rate) > 0
          ? Number(payload.exchange_rate)
          : DEFAULT_RATE;

      const apiLedgerRows = Array.isArray(payload.ledger)
        ? payload.ledger.map((row) => {
            const rawCat = row.category || "";
            const meta =
              row.type === "expense" ? getBillMeta(rawCat, isEn) : null;

            return {
              id: row.id,
              type: row.type,
              rawCategory: rawCat,
              ref: row.ref_no || row.ref || "-",
              category: meta ? meta.label : rawCat || "-",
              description: row.description || "-",
              date: day(row.tx_date || row.date),
              billingMonth:
                row.billing_month || day(row.tx_date || row.date).slice(0, 7),
              amount: Number(row.amount || 0),
              amount_khr:
                row.amount_khr !== undefined && row.amount_khr !== null
                  ? Number(row.amount_khr)
                  : null,
            };
          })
        : [];

      const rawExpenses =
        expRes.status === "fulfilled"
          ? (expRes.value?.data?.data ??
            expRes.value?.data ??
            expRes.value ??
            [])
          : [];

      const generalExpenseRows = (Array.isArray(rawExpenses) ? rawExpenses : [])
        .filter((ex) => {
          const d = day(ex.expense_date);
          if (yearFilter && d.slice(0, 4) !== String(yearFilter)) return false;
          if (monthFilter && d.slice(5, 7) !== String(monthFilter))
            return false;
          return true;
        })
        .map((ex, idx) => {
          const catRaw = String(ex.category || "general_other").toLowerCase();
          const mappedKey =
            catRaw === "maintenance" || catRaw === "salary"
              ? catRaw
              : "general_other";
          const meta = getBillMeta(mappedKey, isEn);
          const amt = Number(ex.amount || 0);
          return {
            id: `gen-exp-${ex.id ?? idx}`,
            type: "expense",
            rawCategory: mappedKey,
            ref: `EXP-${ex.id ?? idx + 1}`,
            category: meta.label,
            description: ex.notes
              ? `${ex.title || "-"} (${ex.notes})`
              : ex.title || "-",
            date: day(ex.expense_date),
            billingMonth: day(ex.expense_date).slice(0, 7),
            amount: amt,
            amount_khr: Math.round(amt * rate),
          };
        });

      const mergedLedger = [...apiLedgerRows, ...generalExpenseRows];

      const summaryMap = new Map();
      (Array.isArray(payload.summary) ? payload.summary : []).forEach(
        (item) => {
          summaryMap.set(item.month, {
            month: item.month,
            income: Number(item.income || 0),
            expense: Number(item.expense || 0),
          });
        },
      );

      generalExpenseRows.forEach((row) => {
        const ym = row.billingMonth;
        if (!ym) return;
        const cur = summaryMap.get(ym) || { month: ym, income: 0, expense: 0 };
        cur.expense += row.amount;
        summaryMap.set(ym, cur);
      });

      const summaryRows = Array.from(summaryMap.values()).map((item) => {
        const mm = String(item.month || "").slice(5, 7);
        const mObj = MONTHS.find((m) => m.value === mm);
        const net = item.income - item.expense;
        const margin = item.income > 0 ? (net / item.income) * 100 : 0;
        return {
          month: item.month,
          label: mObj ? (isEn ? mObj.en : mObj.kh) : item.month,
          income: item.income,
          expense: item.expense,
          net,
          margin,
        };
      });

      const totalIncome = mergedLedger
        .filter((r) => r.type === "income")
        .reduce((s, r) => s + r.amount, 0);
      const totalExpense = mergedLedger
        .filter((r) => r.type === "expense")
        .reduce((s, r) => s + r.amount, 0);
      const totalNet = totalIncome - totalExpense;
      const totalMargin = totalIncome > 0 ? (totalNet / totalIncome) * 100 : 0;

      setReportData({
        exchange_rate: rate,
        totals: {
          income: totalIncome,
          expense: totalExpense,
          net: totalNet,
          margin: totalMargin,
        },
        summary: summaryRows,
        ledger: mergedLedger,
      });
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
    fetchReport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [yearFilter, monthFilter, isEn]);

  const activeRate = reportData.exchange_rate || DEFAULT_RATE;

  const availableYears = useMemo(() => {
    const currentYear = now.getFullYear();
    const set = new Set([
      String(currentYear),
      String(currentYear - 1),
      String(currentYear - 2),
    ]);
    reportData.ledger.forEach((row) => {
      if (row.date.length >= 4) set.add(row.date.slice(0, 4));
    });
    if (yearFilter) set.add(yearFilter);
    return Array.from(set).sort((a, b) => Number(b) - Number(a));
  }, [reportData.ledger, yearFilter, now]);

  function stepMonth(delta) {
    const base =
      yearFilter && monthFilter
        ? `${yearFilter}-${monthFilter}`
        : `${yearFilter || now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const [ny, nm] = shiftYearMonth(base, delta).split("-");
    setYearFilter(ny);
    setMonthFilter(nm);
  }

  // Client-side filter តាម yearFilter និង monthFilter លើ ledger
  const dateFilteredLedger = useMemo(() => {
    return reportData.ledger.filter((row) => {
      const ym = String(row.billingMonth || row.date || "").slice(0, 7);
      if (yearFilter && ym.slice(0, 4) !== String(yearFilter)) return false;
      if (monthFilter && ym.slice(5, 7) !== String(monthFilter)) return false;
      return true;
    });
  }, [reportData.ledger, yearFilter, monthFilter]);

  const filteredLedger = useMemo(() => {
    const kw = search.trim().toLowerCase();
    const list = kw
      ? dateFilteredLedger.filter(
          (row) =>
            row.ref.toLowerCase().includes(kw) ||
            row.category.toLowerCase().includes(kw) ||
            row.rawCategory.toLowerCase().includes(kw) ||
            row.description.toLowerCase().includes(kw),
        )
      : dateFilteredLedger;

    return [...list].sort((a, b) => {
      const getVal = (row) => {
        switch (ledgerSort.key) {
          case "type":
            return row.type;
          case "ref":
            return row.ref;
          case "category":
            return row.category;
          case "description":
            return row.description;
          case "date":
            return row.date;
          case "amount":
          case "amount_khr":
            return row.amount;
          default:
            return row.date;
        }
      };
      return compareValues(getVal(a), getVal(b), ledgerSort.dir);
    });
  }, [dateFilteredLedger, search, ledgerSort]);

  const expenseBreakdown = useMemo(() => {
    const map = new Map();
    let total = 0;

    dateFilteredLedger
      .filter((r) => r.type === "expense")
      .forEach((row) => {
        const meta = getBillMeta(row.rawCategory || row.category, isEn);
        if (!map.has(meta.key)) {
          map.set(meta.key, {
            key: meta.key,
            label: meta.label,
            color: meta.color,
            bg: meta.bg,
            Icon: meta.Icon,
            value: 0,
            valueKhr: 0,
            hasKhr: true,
            count: 0,
          });
        }
        const entry = map.get(meta.key);
        entry.value += row.amount;
        if (row.amount_khr !== null) {
          entry.valueKhr += row.amount_khr;
        } else {
          entry.hasKhr = false;
        }
        entry.count += 1;
        total += row.amount;
      });

    const items = Array.from(map.values())
      .sort((a, b) => b.value - a.value)
      .map((item) => ({
        ...item,
        pct: total > 0 ? (item.value / total) * 100 : 0,
      }));

    return { items, total };
  }, [dateFilteredLedger, isEn]);

  const monthlySummaryRows = useMemo(() => {
    const list = reportData.summary.filter((item) => {
      const mStr = String(item.month || "");
      if (yearFilter && mStr.slice(0, 4) !== String(yearFilter)) return false;
      if (monthFilter && mStr.slice(5, 7) !== String(monthFilter)) return false;
      return true;
    });
    return [...list].sort((a, b) =>
      compareValues(a[summarySort.key], b[summarySort.key], summarySort.dir),
    );
  }, [reportData.summary, yearFilter, monthFilter, summarySort]);

  const displayedSummaryRows = useMemo(() => {
    return hideZeroMonths
      ? monthlySummaryRows.filter(
          (r) => r.income !== 0 || r.expense !== 0 || r.net !== 0,
        )
      : monthlySummaryRows;
  }, [monthlySummaryRows, hideZeroMonths]);

  // គណនា totals ឡើងវិញដោយស្វ័យប្រវត្តិពេលមាន filter ខែ/ឆ្នាំ
  const totals = useMemo(() => {
    if (!yearFilter && !monthFilter && !search.trim()) {
      return reportData.totals;
    }
    const income = dateFilteredLedger
      .filter((r) => r.type === "income")
      .reduce((s, r) => s + r.amount, 0);
    const expense = dateFilteredLedger
      .filter((r) => r.type === "expense")
      .reduce((s, r) => s + r.amount, 0);
    const net = income - expense;
    const margin = income > 0 ? (net / income) * 100 : 0;
    return { income, expense, net, margin };
  }, [dateFilteredLedger, reportData.totals, yearFilter, monthFilter, search]);

  const pieSegments = useMemo(
    () => [
      {
        key: "income",
        label: isEn ? "Revenue" : "ចំណូល",
        value: totals.income,
        color: "#0f766e",
      },
      {
        key: "expense",
        label: isEn ? "Expenses" : "ចំណាយ",
        value: totals.expense,
        color: "#c8483a",
      },
    ],
    [totals, isEn],
  );

  const barItems = useMemo(
    () => [
      {
        key: "income",
        label: isEn ? "Total Revenue" : "ចំណូលសរុប",
        value: totals.income,
        formattedValue: formatMoney(totals.income),
        color: "#0f766e",
      },
      {
        key: "expense",
        label: isEn ? "Total Expenses" : "ចំណាយសរុប",
        value: totals.expense,
        formattedValue: formatMoney(totals.expense),
        color: "#c8483a",
      },
      {
        key: "net",
        label: isEn ? "Net Profit / Loss" : "ចំណេញ / ខាតសុទ្ធ",
        value: totals.net,
        formattedValue: formatMoney(totals.net),
        color: totals.net >= 0 ? "#0e7490" : "#b7791f",
      },
    ],
    [totals, isEn],
  );

  const trendSeries = useMemo(() => {
    const targetYear = yearFilter || String(now.getFullYear());
    const months = Array.from(
      { length: 12 },
      (_, i) => `${targetYear}-${String(i + 1).padStart(2, "0")}`,
    );
    const income = months.map(() => 0);
    const expense = months.map(() => 0);

    reportData.summary.forEach((item) => {
      const idx = months.indexOf(item.month);
      if (idx !== -1) {
        income[idx] = Number(item.income || 0);
        expense[idx] = Number(item.expense || 0);
      }
    });

    const net = income.map((inc, i) => Math.max(0, inc - expense[i]));
    const sliceCount = trendRange === "6M" ? 6 : 12;
    const start = 12 - sliceCount;
    return {
      labels: MONTH_SHORT.slice(start),
      income: income.slice(start),
      net: net.slice(start),
    };
  }, [reportData.summary, yearFilter, now, trendRange]);

  const pieTotal = pieSegments.reduce(
    (s, item) => s + Math.max(0, item.value),
    0,
  );
  const barMax = Math.max(1, ...barItems.map((i) => Math.abs(i.value)));

  function handleInspectExpenseCategory(label) {
    setSearch(label);
    setActiveTab("ledger");
  }

  function handleExportCsv() {
    const period = `${yearFilter || "ALL"}-${monthFilter || "ALL"}`;
    let headers = [];
    let rows = [];

    if (activeTab === "summary") {
      headers = [
        "Month",
        "Revenue ($)",
        "Expenses ($)",
        "Net Profit/Loss ($)",
        "Net (KHR)",
        "Margin (%)",
      ];
      rows = displayedSummaryRows.map((m) => [
        m.month,
        m.income.toFixed(2),
        m.expense.toFixed(2),
        m.net.toFixed(2),
        Math.round(m.net * activeRate),
        m.margin.toFixed(1),
      ]);
    } else {
      headers = [
        "Type",
        "Ref No",
        "Category",
        "Description",
        "Date",
        "Amount ($)",
        "Amount (KHR)",
      ];
      rows = filteredLedger.map((r) => [
        r.type,
        r.ref,
        r.category,
        r.description,
        r.date,
        r.amount.toFixed(2),
        r.amount_khr !== null
          ? Math.round(r.amount_khr)
          : Math.round(r.amount * activeRate),
      ]);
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
    a.download = `profit-loss-${activeTab}-${period}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const hasDateFilter = Boolean(yearFilter || monthFilter);

  return (
    <div className={`pnl ${isDark ? "dark" : ""}`}>
      <style>{css}</style>

      {/* Header */}
      <div className="pnl-head">
        <div className="pnl-title">
          <span className="pnl-title-ico">
            <FileBarChart2 size={20} strokeWidth={1.9} />
          </span>
          <div>
            <h2>
              {isEn ? "Profit & Loss Report" : "របាយការណ៍ចំណេញ និងខាត (P&L)"}
            </h2>
            <p>
              {isEn
                ? "Monthly revenue, monthly bills & general expenses, net profit/loss, and margin analysis"
                : "សង្ខេបចំណូល ចំណាយប្រចាំខែ និងចំណាយទូទៅ ចំណេញ/ខាតសុទ្ធ និងអត្រាចំណេញ"}
            </p>
          </div>
        </div>

        <div className="pnl-head-actions">
          <button
            type="button"
            className="pnl-btn"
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
          <button className="pnl-btn" onClick={handleExportCsv}>
            <Download size={15} />
            <span>CSV</span>
          </button>
          <button className="pnl-btn primary" onClick={() => window.print()}>
            <Printer size={15} />
            <span>{isEn ? "Print / PDF" : "ព្រីន / PDF"}</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="pnl-tabs">
        <button
          type="button"
          className={`pnl-tab ${activeTab === "summary" ? "on" : ""}`}
          onClick={() => setActiveTab("summary")}
        >
          <TrendingUp size={15} />
          <span>{isEn ? "Monthly Summary" : "សង្ខេបប្រចាំខែ"}</span>
        </button>
        <button
          type="button"
          className={`pnl-tab ${activeTab === "ledger" ? "on" : ""}`}
          onClick={() => setActiveTab("ledger")}
        >
          <ListChecks size={15} />
          <span>{isEn ? "Detailed Ledger" : "បញ្ជីលម្អិត"}</span>
        </button>
      </div>

      {/* Filters */}
      <form
        className="pnl-filters"
        onSubmit={(e) => {
          e.preventDefault();
          fetchReport();
        }}
      >
        <div className="pnl-search">
          <Search size={15} />
          <input
            className="pnl-input"
            type="text"
            placeholder={
              isEn
                ? "Search ref, category, description..."
                : "ស្វែងរកលេខយោង ប្រភេទ បរិយាយ..."
            }
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="pnl-date-group">
          <button
            type="button"
            className="pnl-btn pnl-btn-ico"
            onClick={() => stepMonth(-1)}
          >
            <ChevronLeft size={15} />
          </button>

          <select
            className="pnl-select"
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
            className="pnl-select"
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
            className="pnl-btn pnl-btn-ico"
            onClick={() => stepMonth(1)}
          >
            <ChevronRight size={15} />
          </button>

          {hasDateFilter && (
            <button
              type="button"
              className="pnl-btn"
              onClick={() => {
                setMonthFilter("");
                setYearFilter("");
              }}
            >
              <X size={14} />
            </button>
          )}
        </div>

        <button
          type="button"
          className="pnl-btn"
          onClick={fetchReport}
          disabled={loading}
        >
          <RefreshCw size={14} className={loading ? "pnl-spin" : ""} />
          <span>{t("refresh")}</span>
        </button>
      </form>

      {/* KPI Cards */}
      <div className="pnl-stats">
        <div className="pnl-box">
          <div className="pnl-box-body">
            <span>{isEn ? "Total Revenue" : "ចំណូលសរុប"}</span>
            <b>{loading ? "..." : formatMoney(totals.income)}</b>
            <small>≈ {formatKHR(totals.income, activeRate)}</small>
          </div>
          <span className="pnl-box-ico teal">
            <TrendingUp size={19} />
          </span>
        </div>

        <div className="pnl-box">
          <div className="pnl-box-body">
            <span>{isEn ? "Total Expenses" : "ចំណាយសរុប"}</span>
            <b>{loading ? "..." : formatMoney(totals.expense)}</b>
            <small className="loss">
              ≈ {formatKHR(totals.expense, activeRate)}
            </small>
          </div>
          <span className="pnl-box-ico coral">
            <TrendingDown size={19} />
          </span>
        </div>

        <div className="pnl-box">
          <div className="pnl-box-body">
            <span>{isEn ? "Net Profit / Loss" : "ចំណេញ / ខាតសុទ្ធ"}</span>
            <b>{loading ? "..." : formatMoney(totals.net)}</b>
            <small className={totals.net < 0 ? "loss" : ""}>
              ≈ {formatKHR(totals.net, activeRate)}
            </small>
          </div>
          <span className={`pnl-box-ico ${totals.net >= 0 ? "sky" : "amber"}`}>
            <DollarSign size={19} />
          </span>
        </div>

        <div className="pnl-box">
          <div className="pnl-box-body">
            <span>{isEn ? "Profit Margin" : "អត្រាចំណេញ"}</span>
            <b>{loading ? "..." : `${totals.margin.toFixed(1)}%`}</b>
            <small className={totals.margin < 0 ? "loss" : ""}>
              {totals.net >= 0
                ? isEn
                  ? "Profitable"
                  : "ចំណេញ"
                : isEn
                  ? "Net Loss"
                  : "ខាត"}
            </small>
          </div>
          <span className="pnl-box-ico amber">
            <Percent size={19} />
          </span>
        </div>
      </div>

      {/* Expense Breakdown */}
      <div className="pnl-breakdown-card">
        <div className="pnl-chart-head">
          <div className="pnl-trend-title">
            <span
              className="pnl-trend-ico"
              style={{
                background: "var(--coral-soft)",
                color: "var(--coral)",
              }}
            >
              <TrendingDown size={16} />
            </span>
            <div>
              <h3>
                {isEn
                  ? "Expense Breakdown (Where money went)"
                  : "បែងចែកចំណាយតាមប្រភេទ (ចំណាយទៅលើអីខ្លះ?)"}
              </h3>
            </div>
          </div>
          <button
            type="button"
            className="pnl-exp-link"
            onClick={() => {
              setSearch("");
              setActiveTab("ledger");
            }}
          >
            <span>{isEn ? "View all ledger" : "មើលបញ្ជីលម្អិតទាំងអស់"}</span>
            <ArrowRight size={14} />
          </button>
        </div>

        {expenseBreakdown.items.length === 0 ? (
          <div className="pnl-exp-empty">
            {loading
              ? isEn
                ? "Loading expenses..."
                : "កំពុងទាញទិន្នន័យចំណាយ..."
              : isEn
                ? "No expense records in this period"
                : "មិនមានទិន្នន័យចំណាយក្នុងអំឡុងពេលនេះទេ"}
          </div>
        ) : (
          <div className="pnl-breakdown-grid">
            <DonutChart
              segments={expenseBreakdown.items}
              centerLabel={isEn ? "Total Expense" : "ចំណាយសរុប"}
              centerValue={formatMoney(expenseBreakdown.total)}
            />

            <div className="pnl-exp-list">
              {expenseBreakdown.items.map((item) => {
                const Icon = item.Icon;
                return (
                  <button
                    key={item.key}
                    type="button"
                    className="pnl-exp-item"
                    onClick={() => handleInspectExpenseCategory(item.label)}
                    title={
                      isEn
                        ? "Click to view transactions"
                        : "ចុចដើម្បីមើលបញ្ជីលម្អិត"
                    }
                  >
                    <div className="pnl-exp-top">
                      <div className="pnl-exp-left">
                        <span
                          className="pnl-exp-ico"
                          style={{ background: item.bg, color: item.color }}
                        >
                          <Icon size={17} />
                        </span>
                        <div>
                          <div className="pnl-exp-name">{item.label}</div>
                          <div className="pnl-exp-count">
                            {item.count}{" "}
                            {isEn
                              ? item.count === 1
                                ? "item"
                                : "items"
                              : "ប្រតិបត្តិការ"}
                          </div>
                        </div>
                      </div>
                      <div className="pnl-exp-amt">
                        <b>{formatMoney(item.value)}</b>
                        <small>
                          ≈{" "}
                          {item.hasKhr
                            ? `${Math.round(item.valueKhr).toLocaleString("en-US")} ៛`
                            : formatKHR(item.value, activeRate)}
                        </small>
                      </div>
                    </div>

                    <div className="pnl-exp-bar-wrap">
                      <div className="pnl-exp-bar-track">
                        <div
                          className="pnl-exp-bar-fill"
                          style={{
                            width: `${Math.max(4, item.pct)}%`,
                            background: item.color,
                          }}
                        />
                      </div>
                      <span className="pnl-exp-pct">
                        {item.pct.toFixed(1)}%
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Charts */}
      {showCharts && (
        <>
          <div className="pnl-charts">
            <div className="pnl-chart-card">
              <div className="pnl-chart-head">
                <h3>
                  {isEn ? "Revenue vs Expenses" : "សមាមាត្រចំណូល និងចំណាយ"}
                </h3>
                <span>{isEn ? "Share" : "ភាគរយ"}</span>
              </div>
              <div className="pnl-chart-body">
                <DonutChart
                  segments={pieSegments}
                  centerLabel={isEn ? "Total Volume" : "ទំហំសរុប"}
                  centerValue={formatMoney(pieTotal)}
                />
                <div className="pnl-legend">
                  {pieSegments.map((seg) => {
                    const pct = pieTotal > 0 ? (seg.value / pieTotal) * 100 : 0;
                    return (
                      <div key={seg.key} className="pnl-legend-item">
                        <span className="pnl-legend-left">
                          <span
                            className="pnl-dot"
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

            <div className="pnl-chart-card">
              <div className="pnl-chart-head">
                <h3>{isEn ? "Comparison (Bar)" : "ប្រៀបធៀប (Bar Chart)"}</h3>
                <span>{yearFilter || "ALL"}</span>
              </div>
              <BarChart items={barItems} maxValue={barMax} />
            </div>
          </div>

          <div className="pnl-charts">
            <AreaTrendCard
              title={isEn ? "Revenue Trend" : "និន្នាការចំណូល"}
              icon={<TrendingUp size={16} />}
              values={trendSeries.income}
              labels={trendSeries.labels}
              color="#0f766e"
              gradId="pnlIncomeGrad"
              range={trendRange}
              onRangeChange={setTrendRange}
              isEn={isEn}
            />
            <AreaTrendCard
              title={isEn ? "Net Profit Trend" : "និន្នាការចំណេញសុទ្ធ"}
              icon={<DollarSign size={16} />}
              values={trendSeries.net}
              labels={trendSeries.labels}
              color="#0e7490"
              gradId="pnlNetGrad"
              range={trendRange}
              onRangeChange={setTrendRange}
              isEn={isEn}
            />
          </div>
        </>
      )}

      {/* TAB 1: MONTHLY SUMMARY */}
      {activeTab === "summary" && (
        <div className="pnl-card">
          <div className="pnl-table-bar">
            <span className="pnl-table-bar-title">
              {isEn ? "Monthly Breakdown" : "តារាងសង្ខេបប្រចាំខែ"} (
              {displayedSummaryRows.length})
            </span>
            <button
              type="button"
              className={`pnl-toggle-pill ${hideZeroMonths ? "on" : ""}`}
              onClick={() => setHideZeroMonths((v) => !v)}
            >
              {hideZeroMonths
                ? isEn
                  ? "Showing active months only"
                  : "កំពុងបង្ហាញតែខែមានទិន្នន័យ"
                : isEn
                  ? "Hide $0.00 months"
                  : "លាក់ខែគ្មានទិន្នន័យ ($0.00)"}
            </button>
          </div>

          <div className="pnl-table-scroll">
            <table>
              <thead>
                <tr>
                  <SortableTh
                    label={isEn ? "Month" : "ខែ"}
                    sortKey="month"
                    sortConfig={summarySort}
                    onSort={(k) => toggleSort(setSummarySort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Revenue ($)" : "ចំណូល ($)"}
                    sortKey="income"
                    sortConfig={summarySort}
                    onSort={(k) => toggleSort(setSummarySort, k)}
                    align="right"
                  />
                  <SortableTh
                    label={isEn ? "Expenses ($)" : "ចំណាយ ($)"}
                    sortKey="expense"
                    sortConfig={summarySort}
                    onSort={(k) => toggleSort(setSummarySort, k)}
                    align="right"
                  />
                  <SortableTh
                    label={isEn ? "Net Profit/Loss ($)" : "ចំណេញ/ខាត ($)"}
                    sortKey="net"
                    sortConfig={summarySort}
                    onSort={(k) => toggleSort(setSummarySort, k)}
                    align="right"
                  />
                  <th className="num">
                    <span className="pnl-th-btn" style={{ cursor: "default" }}>
                      {isEn ? "Net (៛)" : "ចំណេញ/ខាត (៛)"}
                    </span>
                  </th>
                  <SortableTh
                    label={isEn ? "Margin (%)" : "អត្រា (%)"}
                    sortKey="margin"
                    sortConfig={summarySort}
                    onSort={(k) => toggleSort(setSummarySort, k)}
                    align="right"
                  />
                </tr>
              </thead>
              <tbody>
                {displayedSummaryRows.map((row) => {
                  const isZero =
                    row.income === 0 && row.expense === 0 && row.net === 0;
                  const marginCls = isZero
                    ? "zero"
                    : row.margin > 0
                      ? "pos"
                      : row.margin < 0
                        ? "neg"
                        : "zero";
                  return (
                    <tr
                      key={row.month}
                      className={isZero ? "is-zero" : "has-data"}
                    >
                      <td style={{ fontWeight: isZero ? 500 : 700 }}>
                        {row.label}
                      </td>
                      <td className="num pnl-money-in">
                        {formatMoney(row.income)}
                      </td>
                      <td className="num pnl-money-out">
                        {formatMoney(row.expense)}
                      </td>
                      <td
                        className={`num ${
                          row.net >= 0 ? "pnl-money-in" : "pnl-money-out"
                        }`}
                      >
                        {formatMoney(row.net)}
                      </td>
                      <td className="num pnl-khr">
                        {formatKHR(row.net, activeRate)}
                      </td>
                      <td className="num">
                        <span className={`pnl-margin-pill ${marginCls}`}>
                          {row.margin.toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {!loading && displayedSummaryRows.length === 0 && (
                  <tr>
                    <td colSpan={6} className="pnl-empty">
                      {isEn
                        ? "No active months found"
                        : "មិនមានខែដែលមានទិន្នន័យទេ"}
                    </td>
                  </tr>
                )}
              </tbody>
              <tfoot>
                <tr>
                  <td>{isEn ? "Total" : "សរុប"}</td>
                  <td className="num pnl-money-in">
                    {formatMoney(totals.income)}
                  </td>
                  <td className="num pnl-money-out">
                    {formatMoney(totals.expense)}
                  </td>
                  <td
                    className={`num ${
                      totals.net >= 0 ? "pnl-money-in" : "pnl-money-out"
                    }`}
                  >
                    {formatMoney(totals.net)}
                  </td>
                  <td className="num pnl-khr">
                    {formatKHR(totals.net, activeRate)}
                  </td>
                  <td className="num">
                    <span
                      className={`pnl-margin-pill ${
                        totals.margin > 0
                          ? "pos"
                          : totals.margin < 0
                            ? "neg"
                            : "zero"
                      }`}
                    >
                      {totals.margin.toFixed(1)}%
                    </span>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
          <div className="pnl-foot">
            <span>
              {isEn
                ? `Rate: $1 = ${activeRate.toLocaleString()} ៛`
                : `អត្រាប្ដូរប្រាក់: $1 = ${activeRate.toLocaleString()} ៛`}
            </span>
          </div>
        </div>
      )}

      {/* TAB 2: DETAILED LEDGER */}
      {activeTab === "ledger" && (
        <div className="pnl-card">
          <div className="pnl-table-scroll">
            <table>
              <thead>
                <tr>
                  <SortableTh
                    label={isEn ? "Type" : "ប្រភេទ"}
                    sortKey="type"
                    sortConfig={ledgerSort}
                    onSort={(k) => toggleSort(setLedgerSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Ref No" : "លេខយោង"}
                    sortKey="ref"
                    sortConfig={ledgerSort}
                    onSort={(k) => toggleSort(setLedgerSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Category" : "ក្រុម/វិធី"}
                    sortKey="category"
                    sortConfig={ledgerSort}
                    onSort={(k) => toggleSort(setLedgerSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Description" : "បរិយាយ"}
                    sortKey="description"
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
                    label={isEn ? "Amount ($)" : "ទឹកប្រាក់ ($)"}
                    sortKey="amount"
                    sortConfig={ledgerSort}
                    onSort={(k) => toggleSort(setLedgerSort, k)}
                    align="right"
                  />
                  <SortableTh
                    label={isEn ? "Amount (៛)" : "ទឹកប្រាក់ (៛)"}
                    sortKey="amount_khr"
                    sortConfig={ledgerSort}
                    onSort={(k) => toggleSort(setLedgerSort, k)}
                    align="right"
                  />
                </tr>
              </thead>
              <tbody>
                {filteredLedger.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <span className={`pnl-badge ${row.type}`}>
                        {row.type === "income"
                          ? isEn
                            ? "Income"
                            : "ចំណូល"
                          : isEn
                            ? "Expense"
                            : "ចំណាយ"}
                      </span>
                    </td>
                    <td style={{ fontWeight: 700 }}>{row.ref}</td>
                    <td>{row.category}</td>
                    <td>{row.description}</td>
                    <td>
                      <span style={{ display: "inline-flex", gap: 5 }}>
                        <CalendarDays
                          size={14}
                          style={{ color: "var(--muted)" }}
                        />
                        {row.date || "-"}
                      </span>
                    </td>
                    <td
                      className={`num ${
                        row.type === "income" ? "pnl-money-in" : "pnl-money-out"
                      }`}
                    >
                      {formatMoney(row.amount)}
                    </td>
                    <td className="num pnl-khr">
                      {displayKHR(row.amount, row.amount_khr, activeRate)}
                    </td>
                  </tr>
                ))}
                {!loading && filteredLedger.length === 0 && (
                  <tr>
                    <td colSpan={7} className="pnl-empty">
                      {isEn
                        ? "No transactions found"
                        : "មិនមានទិន្នន័យចំណូល/ចំណាយ"}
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
