import { useEffect, useMemo, useState } from "react";
import toastr from "toastr";
import {
  FileBarChart2,
  Receipt,
  AlertCircle,
  Zap,
  DollarSign,
  Wallet,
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
  TrendingUp,
  TrendingDown,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Wrench,
  Banknote,
  MoreHorizontal,
} from "lucide-react";
import { listInvoices } from "../../services/invoiceService";
import { listUtilityReadings } from "../../services/utilityReadingService";
import { listExpenses } from "../../services/expenseService";
import { getCurrentUtilityPrice } from "../../services/utilityPriceService";
import { useTranslate } from "../../utils/translate";

const DEFAULT_RATE = 4000;

function formatMoney(v) {
  return `$${Number(v || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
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

const day = (d) => (d ? String(d).slice(0, 10) : "");

function shiftYearMonth(ym, deltaMonths) {
  const [y, m] = String(ym || "")
    .split("-")
    .map(Number);
  if (!y || !m) return new Date().toISOString().slice(0, 7);
  const d = new Date(y, m - 1 + deltaMonths, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function calcDaysOverdue(dueDateStr) {
  if (!dueDateStr) return 0;
  const due = new Date(`${day(dueDateStr)}T00:00:00`);
  if (Number.isNaN(due.getTime())) return 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.floor((today.getTime() - due.getTime()) / 86400000);
  return Math.max(0, diff);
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
        className={`ivr-th-btn ${active ? "on" : ""}`}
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
    <div className="ivr-chart-donut-wrap">
      <svg
        viewBox="0 0 160 160"
        className="ivr-donut-svg"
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
                className="ivr-donut-seg"
                style={{
                  opacity: hoverKey && !isHovered ? 0.45 : 1,
                }}
                onMouseEnter={() => setHoverKey(seg.key)}
              />
            );
          })}
      </svg>
      <div className="ivr-donut-center">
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
    <div className="ivr-bars">
      {items.map((item) => {
        const pct = Math.min(100, Math.max(0, (item.value / safeMax) * 100));
        return (
          <div key={item.key} className="ivr-bar-row">
            <div className="ivr-bar-meta">
              <span>{item.label}</span>
              <b>{item.formattedValue}</b>
            </div>
            <div className="ivr-bar-track">
              <div
                className="ivr-bar-fill"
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
    <div className="ivr-trend-card">
      <div className="ivr-trend-head">
        <div className="ivr-trend-title">
          <span
            className="ivr-trend-ico"
            style={{ background: `${color}18`, color }}
          >
            {icon}
          </span>
          <h3>{title}</h3>
        </div>
        <div className="ivr-range-switch">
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
        className="ivr-trend-svg"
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
          className="ivr-pulse-ring"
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

      <div className="ivr-trend-foot">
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

const EXPENSE_CATEGORIES = {
  maintenance: {
    label: "ជួសជុល/ថែទាំ",
    en: "Maintenance",
    icon: Wrench,
    color: "#b7791f",
    tone: "unpaid",
  },
  salary: {
    label: "ប្រាក់ខែ",
    en: "Salary",
    icon: Banknote,
    color: "#0f766e",
    tone: "paid",
  },
  other: {
    label: "ផ្សេងៗ",
    en: "Other",
    icon: MoreHorizontal,
    color: "#6b8a85",
    tone: "partial",
  },
};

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
.ivr {
  --bg: #f1f8f6; --card: #ffffff; --line: #d9e9e5; --soft: #eaf5f2;
  --section: #f7fbfa;
  --txt: #12413c; --muted: #6b8a85; --field: #ffffff;
  --teal: #0f766e; --teal-hover: #0b5f58; --teal-soft: #cdebe4;
  --sky: #0e7490; --sky-soft: #d3eef5;
  --amber: #b7791f; --amber-soft: #fbefd5;
  --coral: #c8483a; --coral-soft: #fbe3df;
  width: 100%; color: var(--txt); text-align: left;
  font-family: 'Kantumruy Pro', system-ui, sans-serif;
}
.ivr.dark {
  --bg: #122825; --card: #15302c; --line: #25483f; --soft: #1b3a35;
  --section: #122926;
  --txt: #e3f3ef; --muted: #8fb0a9; --field: #102824;
  --teal: #5eead4; --teal-hover: #99f6e4; --teal-soft: rgba(94,234,212,.15);
  --sky: #67e8f9; --sky-soft: rgba(103,232,249,.14);
  --amber: #fcd34d; --amber-soft: rgba(252,211,77,.14);
  --coral: #fca5a5; --coral-soft: rgba(252,165,165,.14);
}
.ivr *, .ivr *::before, .ivr *::after { box-sizing: border-box; }
.ivr h2, .ivr h3, .ivr p { color: var(--txt); margin: 0; text-align: left; }

.ivr-head {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
  gap: 10px; margin-bottom: 14px;
}
.ivr-title { display: flex; align-items: center; gap: 11px; }
.ivr-title-ico {
  width: 40px; height: 40px; border-radius: 12px; flex: none;
  background: var(--teal-soft); color: var(--teal); display: grid; place-items: center;
}
.ivr-title h2 { font-size: 1.22rem; font-weight: 700; line-height: 1.3; }
.ivr-title p { margin-top: 2px; font-size: .82rem; color: var(--muted); }
.ivr-head-actions { display: flex; gap: 8px; flex-wrap: wrap; }

.ivr-tabs {
  display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px;
  padding: 5px; background: var(--card); border: 1px solid var(--line); border-radius: 14px;
}
.ivr-tab {
  display: inline-flex; align-items: center; gap: 7px;
  padding: 9px 14px; border: 0; border-radius: 10px; background: transparent;
  color: var(--muted); font: inherit; font-size: .85rem; font-weight: 700; cursor: pointer;
}
.ivr-tab.on { background: var(--teal); color: #fff; }
.ivr.dark .ivr-tab.on { color: #06302b; }

.ivr-stats {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px; margin-bottom: 14px;
}
.ivr-box {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 14px 16px; min-width: 0;
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  box-shadow: 0 1px 3px rgba(18,65,60,.04);
}
.ivr-box-body span { display: block; font-size: .8rem; color: var(--muted); margin-bottom: 3px; }
.ivr-box-body b { display: block; font-size: 1.15rem; font-weight: 700; color: var(--txt); }
.ivr-box-body small { display: block; font-size: .75rem; font-weight: 600; color: var(--teal); margin-top: 2px; }
.ivr-box-ico { width: 42px; height: 42px; border-radius: 12px; flex: none; display: grid; place-items: center; }
.ivr-box-ico.sky { background: var(--sky-soft); color: var(--sky); }
.ivr-box-ico.teal { background: var(--teal-soft); color: var(--teal); }
.ivr-box-ico.amber { background: var(--amber-soft); color: var(--amber); }
.ivr-box-ico.coral { background: var(--coral-soft); color: var(--coral); }

/* Charts */
.ivr-charts {
  display: grid; grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px; margin-bottom: 14px;
}
.ivr-chart-card, .ivr-trend-card {
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  padding: 14px 16px; box-shadow: 0 1px 3px rgba(18,65,60,.04);
}
.ivr-trend-card {
  transition: transform .2s ease, border-color .2s ease, box-shadow .2s ease;
}
.ivr-trend-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(18, 65, 60, .08);
}
.ivr-chart-head, .ivr-trend-head {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  margin-bottom: 10px;
}
.ivr-chart-head h3, .ivr-trend-head h3 { font-size: .95rem; font-weight: 700; }
.ivr-chart-head span { font-size: .76rem; color: var(--muted); }
.ivr-trend-title { display: inline-flex; align-items: center; gap: 8px; }
.ivr-trend-ico {
  width: 30px; height: 30px; border-radius: 9px; display: grid; place-items: center;
}
.ivr-range-switch {
  display: inline-flex; padding: 2px; border-radius: 9px;
  background: var(--soft); border: 1px solid var(--line);
}
.ivr-range-switch button {
  border: 0; background: transparent; color: var(--muted);
  font: inherit; font-size: .74rem; font-weight: 700; padding: 4px 9px;
  border-radius: 7px; cursor: pointer;
}
.ivr-range-switch button.on { background: var(--card); color: var(--teal); box-shadow: 0 1px 2px rgba(0,0,0,.06); }
.ivr-trend-svg { width: 100%; height: auto; display: block; touch-action: none; user-select: none; }
.ivr-pulse-ring {
  transform-box: fill-box;
  transform-origin: center;
  animation: ivr-pulse 1.8s ease-out infinite;
}
@keyframes ivr-pulse {
  0% { transform: scale(0.75); opacity: 0.7; }
  100% { transform: scale(1.75); opacity: 0; }
}
.ivr-trend-foot {
  display: flex; justify-content: space-between; align-items: center;
  margin-top: 6px; font-size: .78rem; color: var(--muted);
}

.ivr-chart-body { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; }
.ivr-chart-donut-wrap {
  position: relative; width: 148px; height: 148px; flex: none;
  display: grid; place-items: center;
}
.ivr-donut-svg {
  width: 148px;
  height: 148px;
  animation: ivr-donut-spin 0.85s cubic-bezier(0.22, 1, 0.36, 1) both;
}
@keyframes ivr-donut-spin {
  from {
    transform: rotate(-160deg) scale(0.82);
    opacity: 0;
  }
  to {
    transform: rotate(0deg) scale(1);
    opacity: 1;
  }
}
.ivr-donut-seg {
  cursor: pointer;
  transition: stroke-width 0.2s ease, opacity 0.2s ease, stroke-dasharray 0.5s ease;
}
.ivr-donut-center {
  position: absolute; inset: 0; display: flex; flex-direction: column;
  align-items: center; justify-content: center; text-align: center; pointer-events: none;
}
.ivr-donut-center span { font-size: .7rem; color: var(--muted); }
.ivr-donut-center b { font-size: .96rem; font-weight: 700; color: var(--txt); }
.ivr-donut-center small {
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--teal);
  margin-top: 1px;
}
.ivr-legend { flex: 1 1 170px; display: flex; flex-direction: column; gap: 8px; }
.ivr-legend-item {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  font-size: .82rem;
}
.ivr-legend-left { display: inline-flex; align-items: center; gap: 7px; color: var(--txt); }
.ivr-dot { width: 10px; height: 10px; border-radius: 50%; flex: none; }
.ivr-bars { display: flex; flex-direction: column; gap: 10px; }
.ivr-bar-row { display: flex; flex-direction: column; gap: 4px; }
.ivr-bar-meta { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: .81rem; }
.ivr-bar-meta span { color: var(--muted); }
.ivr-bar-meta b { color: var(--txt); }
.ivr-bar-track { width: 100%; height: 10px; border-radius: 999px; background: var(--soft); overflow: hidden; }
.ivr-bar-fill { height: 100%; border-radius: 999px; transition: width .25s ease; }

.ivr-aging-grid {
  display: grid; grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px; margin-bottom: 14px;
}
.ivr-aging-card {
  padding: 13px 16px; border-radius: 14px;
  background: var(--card); border: 1px solid var(--line);
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  text-align: left;
}
.ivr-aging-card small { display: block; font-size: .78rem; color: var(--muted); }
.ivr-aging-card b { display: block; font-size: 1.12rem; margin-top: 2px; }

.ivr-filters { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; align-items: center; }
.ivr-search { position: relative; flex: 1 1 220px; }
.ivr-search svg { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--muted); pointer-events: none; }
.ivr-date-group { display: inline-flex; align-items: center; gap: 5px; }
.ivr-select {
  height: 38px; padding: 0 10px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--field); color: var(--txt); font: inherit; font-size: .84rem; font-weight: 600;
  cursor: pointer;
}
.ivr-input {
  width: 100%; height: 38px; padding: 0 12px 0 36px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--field); color: var(--txt); font: inherit; font-size: .88rem;
}
.ivr.dark .ivr-input, .ivr.dark .ivr-select { color-scheme: dark; }

.ivr-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  height: 38px; padding: 0 14px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--card); color: var(--txt); font: inherit; font-size: .85rem; font-weight: 600; cursor: pointer;
}
.ivr-btn-ico { width: 34px; padding: 0; }
.ivr-btn:hover:not(:disabled) { background: var(--soft); }
.ivr-btn.primary { background: var(--teal); border-color: var(--teal); color: #fff; }
.ivr.dark .ivr-btn.primary { color: #06302b; }
.ivr-spin { animation: ivr-rot 1s linear infinite; }
@keyframes ivr-rot { to { transform: rotate(360deg); } }

.ivr-card {
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  overflow: hidden; box-shadow: 0 1px 3px rgba(18,65,60,.04);
}
.ivr-table-scroll { width: 100%; overflow-x: auto; }
.ivr table { width: max-content; min-width: 100%; border-collapse: separate; border-spacing: 0; font-size: .84rem; }
.ivr th {
  text-align: left; padding: 0; font-weight: 700; font-size: .78rem;
  color: var(--muted); background: var(--soft); white-space: nowrap; border-bottom: 1px solid var(--line);
}
.ivr-th-btn {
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
.ivr-th-btn svg {
  flex: none;
  opacity: 0.7;
}
.ivr-th-btn:hover { color: var(--txt); background: rgba(15,118,110,.06); }
.ivr-th-btn.on { color: var(--teal); }
.ivr-th-btn.on svg { opacity: 1; }
.ivr td {
  padding: 10px 14px; border-bottom: 1px solid var(--line);
  vertical-align: middle; white-space: nowrap; background: var(--card);
}
.ivr tbody tr:hover td { background: var(--soft); }
.ivr tfoot td {
  padding: 12px 14px; font-weight: 700; background: var(--section);
  border-top: 2px solid var(--line); color: var(--txt);
}
.ivr-money { font-weight: 700; color: var(--teal); }
.ivr-khr { font-weight: 600; color: var(--teal); }
.ivr-empty { text-align: center; color: var(--muted); padding: 30px 14px !important; }

.ivr-badge {
  display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px;
  border-radius: 999px; font-size: .75rem; font-weight: 600;
}
.ivr-badge::before { content: ''; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.ivr-badge.paid { background: var(--teal-soft); color: var(--teal); }
.ivr-badge.partial { background: var(--sky-soft); color: var(--sky); }
.ivr-badge.unpaid { background: var(--amber-soft); color: var(--amber); }
.ivr-badge.overdue { background: var(--coral-soft); color: var(--coral); }

.ivr-foot {
  display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  padding: 9px 14px; font-size: .8rem; color: var(--muted);
  background: var(--section); border-top: 1px solid var(--line);
}

@media (max-width: 1180px) { .ivr-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 860px) { .ivr-charts { grid-template-columns: 1fr; } }
@media (max-width: 760px) { .ivr-stats, .ivr-aging-grid { grid-template-columns: 1fr; } }

@media print {
  .ivr-head-actions, .ivr-tabs, .ivr-filters { display: none !important; }
  .ivr-card, .ivr-box, .ivr-aging-card, .ivr-chart-card, .ivr-trend-card {
    box-shadow: none !important; break-inside: avoid;
  }
  .ivr-table-scroll { overflow: visible !important; }
}
`;

export default function InvoiceReportsPage() {
  const { lang, t } = useTranslate("invoices");
  const isEn = lang === "en";
  const now = useMemo(() => new Date(), []);

  const [activeTab, setActiveTab] = useState("summary");
  const [showCharts, setShowCharts] = useState(true);
  const [trendRange, setTrendRange] = useState("12M");
  const [invoices, setInvoices] = useState([]);
  const [readings, setReadings] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [activePrice, setActivePrice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [agingBucket, setAgingBucket] = useState("");
  const [expenseCategory, setExpenseCategory] = useState("");
  const [yearFilter, setYearFilter] = useState(() =>
    String(new Date().getFullYear()),
  );
  const [monthFilter, setMonthFilter] = useState(() =>
    String(new Date().getMonth() + 1).padStart(2, "0"),
  );
  const [summarySort, setSummarySort] = useState({
    key: "room_number",
    dir: "asc",
  });
  const [agingSort, setAgingSort] = useState({
    key: "daysOverdue",
    dir: "desc",
  });
  const [utilitySort, setUtilitySort] = useState({
    key: "room_number",
    dir: "asc",
  });
  const [expenseSort, setExpenseSort] = useState({
    key: "expense_date",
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
      const [invRes, readRes, expRes, priceRes] = await Promise.allSettled([
        listInvoices(),
        listUtilityReadings(),
        listExpenses(),
        getCurrentUtilityPrice(),
      ]);

      const extract = (res, fallback = []) =>
        res.status === "fulfilled"
          ? (res.value?.data?.data ?? res.value?.data ?? res.value ?? fallback)
          : fallback;

      const rawInv = extract(invRes, []);
      const rawRead = extract(readRes, []);
      const rawExp = extract(expRes, []);
      const rawPrice = extract(priceRes, null);

      setInvoices(Array.isArray(rawInv) ? rawInv : []);
      setReadings(Array.isArray(rawRead) ? rawRead : []);
      setExpenses(Array.isArray(rawExp) ? rawExp : []);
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
  }, []);

  const activeRate =
    Number(activePrice?.exchange_rate) > 0
      ? Number(activePrice.exchange_rate)
      : DEFAULT_RATE;

  const readingMap = useMemo(() => {
    const map = new Map();
    readings.forEach((r) => map.set(String(r.reading_id), r));
    return map;
  }, [readings]);

  const availableYears = useMemo(() => {
    const set = new Set([String(now.getFullYear())]);
    invoices.forEach((inv) => {
      const d = day(inv.billing_month || inv.due_date);
      if (d.length >= 4) set.add(d.slice(0, 4));
    });
    expenses.forEach((ex) => {
      const d = day(ex.expense_date);
      if (d.length >= 4) set.add(d.slice(0, 4));
    });
    return Array.from(set).sort((a, b) => Number(b) - Number(a));
  }, [invoices, expenses, now]);

  function stepMonth(delta) {
    const base =
      yearFilter && monthFilter
        ? `${yearFilter}-${monthFilter}`
        : new Date().toISOString().slice(0, 7);
    const [ny, nm] = shiftYearMonth(base, delta).split("-");
    setYearFilter(ny);
    setMonthFilter(nm);
  }

  const monthFilteredInvoices = useMemo(() => {
    const kw = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      const ym = day(inv.billing_month);
      if (yearFilter && ym.slice(0, 4) !== yearFilter) return false;
      if (monthFilter && ym.slice(5, 7) !== monthFilter) return false;
      if (!kw) return true;
      const tenant = String(
        inv.tenant_name_kh ?? inv.tenant_full_name ?? inv.tenant_name_en ?? "",
      ).toLowerCase();
      return (
        String(inv.invoice_no ?? "")
          .toLowerCase()
          .includes(kw) ||
        String(inv.room_number ?? "")
          .toLowerCase()
          .includes(kw) ||
        tenant.includes(kw)
      );
    });
  }, [invoices, yearFilter, monthFilter, search]);

  const monthFilteredExpenses = useMemo(() => {
    const kw = search.trim().toLowerCase();
    return expenses.filter((ex) => {
      const d = day(ex.expense_date);
      if (yearFilter && d.slice(0, 4) !== yearFilter) return false;
      if (monthFilter && d.slice(5, 7) !== monthFilter) return false;
      if (!kw) return true;
      return (
        String(ex.title ?? "")
          .toLowerCase()
          .includes(kw) ||
        String(ex.notes ?? "")
          .toLowerCase()
          .includes(kw) ||
        String(ex.category ?? "")
          .toLowerCase()
          .includes(kw)
      );
    });
  }, [expenses, yearFilter, monthFilter, search]);

  const expenseBreakdown = useMemo(() => {
    const sumBy = (cat) =>
      monthFilteredExpenses
        .filter((x) => {
          const k = String(x.category || "other");
          if (cat === "other") return !["maintenance", "salary"].includes(k);
          return k === cat;
        })
        .reduce((s, x) => s + Number(x.amount || 0), 0);

    const maintenance = sumBy("maintenance");
    const salary = sumBy("salary");
    const other = sumBy("other");
    return {
      maintenance,
      salary,
      other,
      total: maintenance + salary + other,
    };
  }, [monthFilteredExpenses]);

  const sortedExpenses = useMemo(() => {
    const list = monthFilteredExpenses.filter((ex) => {
      if (!expenseCategory) return true;
      const k = String(ex.category || "other");
      if (expenseCategory === "other") {
        return !["maintenance", "salary"].includes(k);
      }
      return k === expenseCategory;
    });

    return [...list].sort((a, b) => {
      const getVal = (ex) => {
        switch (expenseSort.key) {
          case "id":
            return Number(ex.id || 0);
          case "title":
            return String(ex.title || "");
          case "category":
            return String(ex.category || "other");
          case "expense_date":
            return day(ex.expense_date);
          case "amount":
          case "amount_khr":
            return Number(ex.amount || 0);
          default:
            return day(ex.expense_date);
        }
      };
      return compareValues(getVal(a), getVal(b), expenseSort.dir);
    });
  }, [monthFilteredExpenses, expenseCategory, expenseSort]);

  const sortedSummaryInvoices = useMemo(() => {
    return [...monthFilteredInvoices].sort((a, b) => {
      const getVal = (inv) => {
        const otherNet =
          Number(inv.wifi_fee || 0) +
          Number(inv.other_fee || 0) -
          Number(inv.discount || 0);
        const total = Number(inv.total_amount || 0);
        const paid = Number(inv.paid_amount || 0);
        const balance = Math.max(0, total - paid);

        switch (summarySort.key) {
          case "month":
            return day(inv.billing_month).slice(0, 7);
          case "room_number":
            return inv.room_number || String(inv.contract_id || "");
          case "tenant":
            return (
              inv.tenant_name_kh ||
              inv.tenant_full_name ||
              inv.tenant_name_en ||
              ""
            );
          case "room_fee":
            return Number(inv.room_fee || 0);
          case "electric_fee":
            return Number(inv.electric_fee || 0);
          case "water_fee":
            return Number(inv.water_fee || 0);
          case "trash_fee":
            return Number(inv.trash_fee || 0);
          case "other_net":
            return otherNet;
          case "total":
          case "total_khr":
            return total;
          case "paid":
            return paid;
          case "balance":
            return balance;
          default:
            return inv.room_number || "";
        }
      };
      return compareValues(getVal(a), getVal(b), summarySort.dir);
    });
  }, [monthFilteredInvoices, summarySort]);

  const summaryTotals = useMemo(() => {
    return monthFilteredInvoices.reduce(
      (acc, inv) => {
        const roomFee = Number(inv.room_fee || 0);
        const elecFee = Number(inv.electric_fee || 0);
        const waterFee = Number(inv.water_fee || 0);
        const trashFee = Number(inv.trash_fee || 0);
        const otherNet =
          Number(inv.wifi_fee || 0) +
          Number(inv.other_fee || 0) -
          Number(inv.discount || 0);
        const total = Number(inv.total_amount || 0);
        const paid = Number(inv.paid_amount || 0);
        const balance = Math.max(0, total - paid);

        acc.count += 1;
        acc.roomFee += roomFee;
        acc.elecFee += elecFee;
        acc.waterFee += waterFee;
        acc.trashFee += trashFee;
        acc.otherNet += otherNet;
        acc.total += total;
        acc.paid += paid;
        acc.balance += balance;
        return acc;
      },
      {
        count: 0,
        roomFee: 0,
        elecFee: 0,
        waterFee: 0,
        trashFee: 0,
        otherNet: 0,
        total: 0,
        paid: 0,
        balance: 0,
      },
    );
  }, [monthFilteredInvoices]);

  const agingRows = useMemo(() => {
    const list = monthFilteredInvoices
      .map((inv) => {
        const total = Number(inv.total_amount || 0);
        const paid = Number(inv.paid_amount || 0);
        const balance = Math.max(0, total - paid);
        const rawStatus = String(inv.status || "unpaid").toLowerCase();
        const daysOverdue = calcDaysOverdue(inv.due_date);

        let bucket = "paid";
        if (balance > 0) {
          if (rawStatus === "overdue" || daysOverdue > 0) bucket = "overdue";
          else if (paid > 0 || rawStatus === "partial") bucket = "partial";
          else bucket = "unpaid";
        }
        return { ...inv, total, paid, balance, bucket, daysOverdue };
      })
      .filter((r) => r.balance > 0)
      .filter((r) => (!agingBucket ? true : r.bucket === agingBucket));

    return [...list].sort((a, b) => {
      const getVal = (row) => {
        switch (agingSort.key) {
          case "invoice_no":
            return row.invoice_no || String(row.invoice_id || "");
          case "room_number":
            return row.room_number || String(row.contract_id || "");
          case "tenant":
            return (
              row.tenant_name_kh ||
              row.tenant_full_name ||
              row.tenant_name_en ||
              ""
            );
          case "due_date":
            return day(row.due_date);
          case "daysOverdue":
            return row.daysOverdue;
          case "bucket":
            return row.bucket;
          case "total":
            return row.total;
          case "paid":
            return row.paid;
          case "balance":
          case "balance_khr":
            return row.balance;
          default:
            return row.daysOverdue;
        }
      };
      return compareValues(getVal(a), getVal(b), agingSort.dir);
    });
  }, [monthFilteredInvoices, agingBucket, agingSort]);

  const agingBreakdown = useMemo(() => {
    const allDue = monthFilteredInvoices
      .map((inv) => {
        const total = Number(inv.total_amount || 0);
        const paid = Number(inv.paid_amount || 0);
        const balance = Math.max(0, total - paid);
        const rawStatus = String(inv.status || "unpaid").toLowerCase();
        const daysOverdue = calcDaysOverdue(inv.due_date);
        let bucket = "paid";
        if (balance > 0) {
          if (rawStatus === "overdue" || daysOverdue > 0) bucket = "overdue";
          else if (paid > 0 || rawStatus === "partial") bucket = "partial";
          else bucket = "unpaid";
        }
        return { balance, bucket };
      })
      .filter((r) => r.balance > 0);

    const sumBy = (b) =>
      allDue.filter((x) => x.bucket === b).reduce((s, x) => s + x.balance, 0);

    return {
      unpaid: sumBy("unpaid"),
      partial: sumBy("partial"),
      overdue: sumBy("overdue"),
      totalDue: allDue.reduce((s, x) => s + x.balance, 0),
    };
  }, [monthFilteredInvoices]);

  const utilityRows = useMemo(() => {
    const list = monthFilteredInvoices.map((inv) => {
      const r = readingMap.get(String(inv.reading_id)) || null;
      const eOld = Number(inv.electric_old ?? r?.electric_old ?? 0);
      const eNew = Number(inv.electric_new ?? r?.electric_new ?? 0);
      const eUsed = Math.max(0, Number(r?.electric_used ?? eNew - eOld));
      const eFee = Number(inv.electric_fee || 0);

      const wOld = Number(inv.water_old ?? r?.water_old ?? 0);
      const wNew = Number(inv.water_new ?? r?.water_new ?? 0);
      const wUsed = Math.max(0, Number(r?.water_used ?? wNew - wOld));
      const wFee = Number(inv.water_fee || 0);

      return {
        ...inv,
        eOld,
        eNew,
        eUsed,
        eFee,
        wOld,
        wNew,
        wUsed,
        wFee,
        utilityTotal: eFee + wFee,
      };
    });

    return [...list].sort((a, b) => {
      const getVal = (row) => {
        switch (utilitySort.key) {
          case "month":
            return day(row.billing_month).slice(0, 7);
          case "room_number":
            return row.room_number || String(row.contract_id || "");
          case "tenant":
            return (
              row.tenant_name_kh ||
              row.tenant_full_name ||
              row.tenant_name_en ||
              ""
            );
          case "eOld":
            return row.eOld;
          case "eNew":
            return row.eNew;
          case "eUsed":
            return row.eUsed;
          case "eFee":
            return row.eFee;
          case "wOld":
            return row.wOld;
          case "wNew":
            return row.wNew;
          case "wUsed":
            return row.wUsed;
          case "wFee":
            return row.wFee;
          case "utilityTotal":
            return row.utilityTotal;
          default:
            return row.room_number || "";
        }
      };
      return compareValues(getVal(a), getVal(b), utilitySort.dir);
    });
  }, [monthFilteredInvoices, readingMap, utilitySort]);

  const utilityTotals = useMemo(
    () =>
      utilityRows.reduce(
        (acc, x) => {
          acc.eUsed += x.eUsed;
          acc.eFee += x.eFee;
          acc.wUsed += x.wUsed;
          acc.wFee += x.wFee;
          acc.total += x.utilityTotal;
          return acc;
        },
        { eUsed: 0, eFee: 0, wUsed: 0, wFee: 0, total: 0 },
      ),
    [utilityRows],
  );

const pieSegments = useMemo(() => {
    if (activeTab === "expenses") {
      return [
        {
          key: "maintenance",
          label: isEn ? "Maintenance" : "ជួសជុល/ថែទាំ",
          value: expenseBreakdown.maintenance,
          color: "#b7791f",
        },
        {
          key: "salary",
          label: isEn ? "Salary" : "ប្រាក់ខែ",
          value: expenseBreakdown.salary,
          color: "#0f766e",
        },
        {
          key: "other",
          label: isEn ? "Other" : "ផ្សេងៗ",
          value: expenseBreakdown.other,
          color: "#6b8a85",
        },
      ];
    }
    if (activeTab === "aging") {
      return [
        {
          key: "unpaid",
          label: isEn ? "Unpaid" : "មិនទាន់បង់",
          value: agingBreakdown.unpaid,
          color: "#b7791f",
        },
        {
          key: "partial",
          label: isEn ? "Partial" : "បង់ខ្លះ",
          value: agingBreakdown.partial,
          color: "#0e7490",
        },
        {
          key: "overdue",
          label: isEn ? "Overdue" : "ហួសកំណត់",
          value: agingBreakdown.overdue,
          color: "#c8483a",
        },
      ];
    }
    if (activeTab === "utility") {
      return [
        {
          key: "elec",
          label: isEn ? "Electric Fee" : "ថ្លៃភ្លើង",
          value: utilityTotals.eFee,
          color: "#0e7490",
        },
        {
          key: "water",
          label: isEn ? "Water Fee" : "ថ្លៃទឹក",
          value: utilityTotals.wFee,
          color: "#0f766e",
        },
      ];
    }
    return [
      {
        key: "room",
        label: isEn ? "Room Fee" : "ថ្លៃបន្ទប់",
        value: summaryTotals.roomFee,
        color: "#0f766e",
      },
      {
        key: "elec",
        label: isEn ? "Electric" : "ថ្លៃភ្លើង",
        value: summaryTotals.elecFee,
        color: "#0e7490",
      },
      {
        key: "water",
        label: isEn ? "Water" : "ថ្លៃទឹក",
        value: summaryTotals.waterFee,
        color: "#b7791f",
      },
      {
        key: "trash",
        label: isEn ? "Trash" : "ថ្លៃសំរាម",
        value: summaryTotals.trashFee,
        color: "#16a34a",
      },
      {
        key: "other",
        label: isEn ? "Other / Disc." : "ផ្សេងៗ/បញ្ចុះ",
        value: Math.max(0, summaryTotals.otherNet),
        color: "#c8483a",
      },
      {
        key: "expenses",
        label: isEn ? "General Expenses" : "ចំណាយទូទៅ",
        value: expenseBreakdown.total,
        color: "#7c3aed",
      },
    ];
  }, [
    activeTab,
    expenseBreakdown,
    agingBreakdown,
    utilityTotals,
    summaryTotals,
    isEn,
  ]);
  const barItems = useMemo(() => {
    if (activeTab === "expenses") {
      return [
        {
          key: "maintenance",
          label: isEn ? "Maintenance" : "ជួសជុល/ថែទាំ",
          value: expenseBreakdown.maintenance,
          formattedValue: formatMoney(expenseBreakdown.maintenance),
          color: "#b7791f",
        },
        {
          key: "salary",
          label: isEn ? "Salary" : "ប្រាក់ខែ",
          value: expenseBreakdown.salary,
          formattedValue: formatMoney(expenseBreakdown.salary),
          color: "#0f766e",
        },
        {
          key: "other",
          label: isEn ? "Other" : "ផ្សេងៗ",
          value: expenseBreakdown.other,
          formattedValue: formatMoney(expenseBreakdown.other),
          color: "#6b8a85",
        },
      ];
    }
    if (activeTab === "aging") {
      return [
        {
          key: "unpaid",
          label: "UNPAID",
          value: agingBreakdown.unpaid,
          formattedValue: formatMoney(agingBreakdown.unpaid),
          color: "#b7791f",
        },
        {
          key: "partial",
          label: "PARTIAL",
          value: agingBreakdown.partial,
          formattedValue: formatMoney(agingBreakdown.partial),
          color: "#0e7490",
        },
        {
          key: "overdue",
          label: "OVERDUE",
          value: agingBreakdown.overdue,
          formattedValue: formatMoney(agingBreakdown.overdue),
          color: "#c8483a",
        },
      ];
    }
    if (activeTab === "utility") {
      return [
        {
          key: "elec_fee",
          label: isEn ? "Electric Fee ($)" : "ថ្លៃភ្លើង ($)",
          value: utilityTotals.eFee,
          formattedValue: formatMoney(utilityTotals.eFee),
          color: "#0e7490",
        },
        {
          key: "water_fee",
          label: isEn ? "Water Fee ($)" : "ថ្លៃទឹក ($)",
          value: utilityTotals.wFee,
          formattedValue: formatMoney(utilityTotals.wFee),
          color: "#0f766e",
        },
        {
          key: "elec_kwh",
          label: isEn ? "Electric Used (kWh)" : "ភ្លើងប្រើ (kWh)",
          value: utilityTotals.eUsed,
          formattedValue: `${utilityTotals.eUsed} kWh`,
          color: "#b7791f",
        },
        {
          key: "water_m3",
          label: isEn ? "Water Used (m³)" : "ទឹកប្រើ (m³)",
          value: utilityTotals.wUsed,
          formattedValue: `${utilityTotals.wUsed} m³`,
          color: "#c8483a",
        },
      ];
    }
    return [
      {
        key: "total",
        label: isEn ? "Total Billed" : "សរុបវិក្កយបត្រ",
        value: summaryTotals.total,
        formattedValue: formatMoney(summaryTotals.total),
        color: "#0e7490",
      },
      {
        key: "paid",
        label: isEn ? "Paid" : "បានបង់",
        value: summaryTotals.paid,
        formattedValue: formatMoney(summaryTotals.paid),
        color: "#0f766e",
      },
      {
        key: "balance",
        label: isEn ? "Balance Due" : "នៅខ្វះ",
        value: summaryTotals.balance,
        formattedValue: formatMoney(summaryTotals.balance),
        color: "#c8483a",
      },
      {
        key: "expenses",
        label: isEn ? "General Expenses" : "ចំណាយទូទៅ",
        value: expenseBreakdown.total,
        formattedValue: formatMoney(expenseBreakdown.total),
        color: "#b7791f",
      },
    ];
  }, [
    activeTab,
    expenseBreakdown,
    agingBreakdown,
    utilityTotals,
    summaryTotals,
    isEn,
  ]);

  const trendSeries = useMemo(() => {
    const targetYear = yearFilter || String(now.getFullYear());
    const months = Array.from(
      { length: 12 },
      (_, i) => `${targetYear}-${String(i + 1).padStart(2, "0")}`,
    );
    const paid = months.map(() => 0);
    const due = months.map(() => 0);
    const exp = months.map(() => 0);

    invoices.forEach((inv) => {
      const ym = day(inv.billing_month).slice(0, 7);
      const idx = months.indexOf(ym);
      if (idx !== -1) {
        const tot = Number(inv.total_amount || 0);
        const pd = Number(inv.paid_amount || 0);
        paid[idx] += pd;
        due[idx] += Math.max(0, tot - pd);
      }
    });

    expenses.forEach((ex) => {
      const ym = day(ex.expense_date).slice(0, 7);
      const idx = months.indexOf(ym);
      if (idx !== -1) {
        exp[idx] += Number(ex.amount || 0);
      }
    });

    const sliceCount = trendRange === "6M" ? 6 : 12;
    const start = 12 - sliceCount;
    return {
      labels: MONTH_SHORT.slice(start),
      paid: paid.slice(start),
      due: due.slice(start),
      exp: exp.slice(start),
    };
  }, [invoices, expenses, yearFilter, now, trendRange]);

  const pieTotal = pieSegments.reduce(
    (s, item) => s + Math.max(0, item.value),
    0,
  );
  const barMax = Math.max(1, ...barItems.map((i) => i.value));

  function handleExportCsv() {
    const period = `${yearFilter || "ALL"}-${monthFilter || "ALL"}`;
    let headers = [];
    let rows = [];

    if (activeTab === "summary") {
      headers = [
        "Month",
        "Room",
        "Tenant",
        "Room Fee ($)",
        "Electric ($)",
        "Water ($)",
        "Trash ($)",
        "Other/Discount ($)",
        "Total ($)",
        "Total (KHR)",
        "Paid ($)",
        "Balance ($)",
      ];
      rows = sortedSummaryInvoices.map((inv) => {
        const otherNet =
          Number(inv.wifi_fee || 0) +
          Number(inv.other_fee || 0) -
          Number(inv.discount || 0);
        const total = Number(inv.total_amount || 0);
        const paid = Number(inv.paid_amount || 0);
        return [
          day(inv.billing_month).slice(0, 7),
          inv.room_number || inv.contract_id,
          inv.tenant_name_kh ||
            inv.tenant_full_name ||
            inv.tenant_name_en ||
            "",
          Number(inv.room_fee || 0).toFixed(2),
          Number(inv.electric_fee || 0).toFixed(2),
          Number(inv.water_fee || 0).toFixed(2),
          Number(inv.trash_fee || 0).toFixed(2),
          otherNet.toFixed(2),
          total.toFixed(2),
          Math.round(total * activeRate),
          paid.toFixed(2),
          Math.max(0, total - paid).toFixed(2),
        ];
      });
    } else if (activeTab === "aging") {
      headers = [
        "Invoice No",
        "Room",
        "Tenant",
        "Due Date",
        "Days Overdue",
        "Bucket",
        "Total ($)",
        "Paid ($)",
        "Balance ($)",
      ];
      rows = agingRows.map((r) => [
        r.invoice_no || r.invoice_id,
        r.room_number || r.contract_id,
        r.tenant_name_kh || r.tenant_full_name || r.tenant_name_en || "",
        day(r.due_date),
        r.daysOverdue,
        r.bucket,
        r.total.toFixed(2),
        r.paid.toFixed(2),
        r.balance.toFixed(2),
      ]);
    } else if (activeTab === "expenses") {
      headers = [
        "ID",
        "Date",
        "Title",
        "Category",
        "Amount ($)",
        "Amount (KHR)",
        "Notes",
      ];
      rows = sortedExpenses.map((ex) => {
        const amt = Number(ex.amount || 0);
        return [
          ex.id,
          day(ex.expense_date),
          ex.title || "",
          ex.category || "other",
          amt.toFixed(2),
          Math.round(amt * activeRate),
          ex.notes || "",
        ];
      });
    } else {
      headers = [
        "Month",
        "Room",
        "Tenant",
        "Elec Old",
        "Elec New",
        "Elec Used (kWh)",
        "Elec Fee ($)",
        "Water Old",
        "Water New",
        "Water Used (m3)",
        "Water Fee ($)",
        "Utility Total ($)",
      ];
      rows = utilityRows.map((r) => [
        day(r.billing_month).slice(0, 7),
        r.room_number || r.contract_id,
        r.tenant_name_kh || r.tenant_full_name || r.tenant_name_en || "",
        r.eOld,
        r.eNew,
        r.eUsed,
        r.eFee.toFixed(2),
        r.wOld,
        r.wNew,
        r.wUsed,
        r.wFee.toFixed(2),
        r.utilityTotal.toFixed(2),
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
    a.download = `invoice-${activeTab}-report-${period}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const hasDateFilter = Boolean(yearFilter || monthFilter);
  const netCash = summaryTotals.paid - expenseBreakdown.total;

  return (
    <div className={`ivr ${isDark ? "dark" : ""}`}>
      <style>{css}</style>

      {/* Header */}
      <div className="ivr-head">
        <div className="ivr-title">
          <span className="ivr-title-ico">
            <FileBarChart2 size={20} strokeWidth={1.9} />
          </span>
          <div>
            <h2>{isEn ? "Invoice Reports" : "របាយការណ៍វិក្កយបត្រ"}</h2>
            <p>
              {isEn
                ? "Monthly summary, aging balances, utility usage, and general expenses"
                : "សង្ខេបប្រចាំខែ បំណុលនៅខ្វះ ប្រើប្រាស់ភ្លើង-ទឹក និងចំណាយទូទៅ"}
            </p>
          </div>
        </div>

        <div className="ivr-head-actions">
          <button
            type="button"
            className="ivr-btn"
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
          <button className="ivr-btn" onClick={handleExportCsv}>
            <Download size={15} />
            <span>CSV</span>
          </button>
          <button className="ivr-btn primary" onClick={() => window.print()}>
            <Printer size={15} />
            <span>{isEn ? "Print / PDF" : "ព្រីន / PDF"}</span>
          </button>
        </div>
      </div>

      {/* Report Tabs */}
      <div className="ivr-tabs">
        <button
          type="button"
          className={`ivr-tab ${activeTab === "summary" ? "on" : ""}`}
          onClick={() => setActiveTab("summary")}
        >
          <Receipt size={15} />
          <span>{isEn ? "Monthly Summary" : "សង្ខេបប្រចាំខែ"}</span>
        </button>
        <button
          type="button"
          className={`ivr-tab ${activeTab === "aging" ? "on" : ""}`}
          onClick={() => setActiveTab("aging")}
        >
          <AlertCircle size={15} />
          <span>{isEn ? "Aging / Due" : "បំណុល / នៅខ្វះ"}</span>
        </button>
        <button
          type="button"
          className={`ivr-tab ${activeTab === "utility" ? "on" : ""}`}
          onClick={() => setActiveTab("utility")}
        >
          <Zap size={15} />
          <span>{isEn ? "Utility Usage" : "ប្រើប្រាស់ភ្លើង-ទឹក"}</span>
        </button>
        <button
          type="button"
          className={`ivr-tab ${activeTab === "expenses" ? "on" : ""}`}
          onClick={() => setActiveTab("expenses")}
        >
          <Wallet size={15} />
          <span>{isEn ? "General Expenses" : "ចំណាយទូទៅ"}</span>
        </button>
      </div>

      {/* Filters */}
      <div className="ivr-filters">
        <div className="ivr-search">
          <Search size={15} />
          <input
            className="ivr-input"
            type="text"
            placeholder={
              activeTab === "expenses"
                ? isEn
                  ? "Search expense title, category, notes..."
                  : "ស្វែងរកចំណងជើង ប្រភេទ កំណត់សម្គាល់..."
                : isEn
                  ? "Search invoice, room, tenant..."
                  : "ស្វែងរកវិក្កយបត្រ បន្ទប់ អ្នកជួល..."
            }
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="ivr-date-group">
          <button
            type="button"
            className="ivr-btn ivr-btn-ico"
            onClick={() => stepMonth(-1)}
            title={isEn ? "Previous month" : "ខែមុន"}
          >
            <ChevronLeft size={15} />
          </button>

          <select
            className="ivr-select"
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
            className="ivr-select"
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
            className="ivr-btn ivr-btn-ico"
            onClick={() => stepMonth(1)}
            title={isEn ? "Next month" : "ខែបន្ទាប់"}
          >
            <ChevronRight size={15} />
          </button>

          {hasDateFilter && (
            <button
              type="button"
              className="ivr-btn"
              onClick={() => {
                setMonthFilter("");
                setYearFilter("");
              }}
            >
              <X size={14} />
            </button>
          )}
        </div>

        <button className="ivr-btn" onClick={fetchData} disabled={loading}>
          <RefreshCw size={14} className={loading ? "ivr-spin" : ""} />
          <span>{t("refresh")}</span>
        </button>
      </div>

      {/* Top KPI Cards */}
      {activeTab === "expenses" ? (
        <div className="ivr-stats">
          <div className="ivr-box">
            <div className="ivr-box-body">
              <span>{isEn ? "Expense Records" : "ចំនួនប្រតិបត្តិការ"}</span>
              <b>{loading ? "..." : monthFilteredExpenses.length}</b>
              <small>{isEn ? "general expenses" : "កំណត់ត្រាចំណាយ"}</small>
            </div>
            <span className="ivr-box-ico sky">
              <Wallet size={19} />
            </span>
          </div>

          <div className="ivr-box">
            <div className="ivr-box-body">
              <span>{isEn ? "Total Expenses" : "ចំណាយទូទៅសរុប"}</span>
              <b>{loading ? "..." : formatMoney(expenseBreakdown.total)}</b>
              <small>≈ {formatKHR(expenseBreakdown.total, activeRate)}</small>
            </div>
            <span className="ivr-box-ico coral">
              <TrendingDown size={19} />
            </span>
          </div>

          <div className="ivr-box">
            <div className="ivr-box-body">
              <span>{isEn ? "Paid Income" : "ចំណូលបានបង់"}</span>
              <b>{loading ? "..." : formatMoney(summaryTotals.paid)}</b>
              <small>≈ {formatKHR(summaryTotals.paid, activeRate)}</small>
            </div>
            <span className="ivr-box-ico teal">
              <DollarSign size={19} />
            </span>
          </div>

          <div className="ivr-box">
            <div className="ivr-box-body">
              <span>{isEn ? "Net After Expenses" : "សល់ក្រោយចំណាយ"}</span>
              <b
                style={{
                  color: netCash >= 0 ? "var(--teal)" : "var(--coral)",
                }}
              >
                {loading ? "..." : formatMoney(netCash)}
              </b>
              <small>≈ {formatKHR(netCash, activeRate)}</small>
            </div>
            <span className={`ivr-box-ico ${netCash >= 0 ? "teal" : "amber"}`}>
              <TrendingUp size={19} />
            </span>
          </div>
        </div>
      ) : (
        <div className="ivr-stats">
          <div className="ivr-box">
            <div className="ivr-box-body">
              <span>{isEn ? "Invoices" : "ចំនួនវិក្កយបត្រ"}</span>
              <b>{loading ? "..." : summaryTotals.count}</b>
              <small>{isEn ? "rooms billed" : "បន្ទប់បានចេញ"}</small>
            </div>
            <span className="ivr-box-ico sky">
              <Receipt size={19} />
            </span>
          </div>

          <div className="ivr-box">
            <div className="ivr-box-body">
              <span>{isEn ? "Total Billed" : "សរុបវិក្កយបត្រ"}</span>
              <b>{loading ? "..." : formatMoney(summaryTotals.total)}</b>
              <small>≈ {formatKHR(summaryTotals.total, activeRate)}</small>
            </div>
            <span className="ivr-box-ico amber">
              <DollarSign size={19} />
            </span>
          </div>

          <div className="ivr-box">
            <div className="ivr-box-body">
              <span>{isEn ? "Paid Amount" : "បានបង់សរុប"}</span>
              <b>{loading ? "..." : formatMoney(summaryTotals.paid)}</b>
              <small>≈ {formatKHR(summaryTotals.paid, activeRate)}</small>
            </div>
            <span className="ivr-box-ico teal">
              <DollarSign size={19} />
            </span>
          </div>

          <div className="ivr-box">
            <div className="ivr-box-body">
              <span>{isEn ? "Balance Due" : "នៅខ្វះសរុប"}</span>
              <b>{loading ? "..." : formatMoney(summaryTotals.balance)}</b>
              <small>≈ {formatKHR(summaryTotals.balance, activeRate)}</small>
            </div>
            <span className="ivr-box-ico coral">
              <AlertCircle size={19} />
            </span>
          </div>
        </div>
      )}

      {/* Charts Section */}
      {showCharts && (
        <>
          <div className="ivr-charts">
            <div className="ivr-chart-card">
              <div className="ivr-chart-head">
                <h3>{isEn ? "Breakdown (Pie)" : "សមាមាត្រ (Pie Chart)"}</h3>
                <span>{isEn ? "Share" : "ភាគរយ"}</span>
              </div>
              <div className="ivr-chart-body">
                <DonutChart
                  key={activeTab}
                  segments={pieSegments}
                  centerLabel={isEn ? "Total" : "សរុប"}
                  centerValue={formatMoney(pieTotal)}
                />
                <div className="ivr-legend">
                  {pieSegments.map((seg) => {
                    const pct = pieTotal > 0 ? (seg.value / pieTotal) * 100 : 0;
                    return (
                      <div key={seg.key} className="ivr-legend-item">
                        <span className="ivr-legend-left">
                          <span
                            className="ivr-dot"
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

            <div className="ivr-chart-card">
              <div className="ivr-chart-head">
                <h3>{isEn ? "Comparison (Bar)" : "ប្រៀបធៀប (Bar Chart)"}</h3>
                <span>{yearFilter || "ALL"}</span>
              </div>
              <BarChart items={barItems} maxValue={barMax} />
            </div>
          </div>

          <div className="ivr-charts">
            <AreaTrendCard
              title={isEn ? "Paid Trend" : "និន្នាការបានបង់"}
              icon={<TrendingUp size={16} />}
              values={trendSeries.paid}
              labels={trendSeries.labels}
              color="#0f766e"
              gradId="ivrPaidGrad"
              range={trendRange}
              onRangeChange={setTrendRange}
              isEn={isEn}
            />
            <AreaTrendCard
              title={
                activeTab === "expenses"
                  ? isEn
                    ? "Expense Trend"
                    : "និន្នាការចំណាយទូទៅ"
                  : isEn
                    ? "Due Trend"
                    : "និន្នាការនៅខ្វះ"
              }
              icon={<TrendingDown size={16} />}
              values={
                activeTab === "expenses" ? trendSeries.exp : trendSeries.due
              }
              labels={trendSeries.labels}
              color={activeTab === "expenses" ? "#b7791f" : "#c8483a"}
              gradId={
                activeTab === "expenses" ? "ivrExpGrad" : "ivrDueGrad"
              }
              range={trendRange}
              onRangeChange={setTrendRange}
              isEn={isEn}
            />
          </div>
        </>
      )}

      {/* TAB 1: MONTHLY INVOICE SUMMARY */}
      {activeTab === "summary" && (
        <div className="ivr-card">
          <div className="ivr-table-scroll">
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
                    label={isEn ? "Room" : "បន្ទប់"}
                    sortKey="room_number"
                    sortConfig={summarySort}
                    onSort={(k) => toggleSort(setSummarySort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Tenant" : "អ្នកជួល"}
                    sortKey="tenant"
                    sortConfig={summarySort}
                    onSort={(k) => toggleSort(setSummarySort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Room Fee" : "ថ្លៃបន្ទប់"}
                    sortKey="room_fee"
                    sortConfig={summarySort}
                    onSort={(k) => toggleSort(setSummarySort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Electric" : "ថ្លៃភ្លើង"}
                    sortKey="electric_fee"
                    sortConfig={summarySort}
                    onSort={(k) => toggleSort(setSummarySort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Water" : "ថ្លៃទឹក"}
                    sortKey="water_fee"
                    sortConfig={summarySort}
                    onSort={(k) => toggleSort(setSummarySort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Trash" : "ថ្លៃសំរាម"}
                    sortKey="trash_fee"
                    sortConfig={summarySort}
                    onSort={(k) => toggleSort(setSummarySort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Other / Disc." : "ផ្សេងៗ/បញ្ចុះ"}
                    sortKey="other_net"
                    sortConfig={summarySort}
                    onSort={(k) => toggleSort(setSummarySort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Total ($)" : "សរុប ($)"}
                    sortKey="total"
                    sortConfig={summarySort}
                    onSort={(k) => toggleSort(setSummarySort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Total (៛)" : "សរុប (៛)"}
                    sortKey="total_khr"
                    sortConfig={summarySort}
                    onSort={(k) => toggleSort(setSummarySort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Paid" : "បានបង់"}
                    sortKey="paid"
                    sortConfig={summarySort}
                    onSort={(k) => toggleSort(setSummarySort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Balance" : "នៅខ្វះ"}
                    sortKey="balance"
                    sortConfig={summarySort}
                    onSort={(k) => toggleSort(setSummarySort, k)}
                  />
                </tr>
              </thead>
              <tbody>
                {sortedSummaryInvoices.map((inv) => {
                  const otherNet =
                    Number(inv.wifi_fee || 0) +
                    Number(inv.other_fee || 0) -
                    Number(inv.discount || 0);
                  const total = Number(inv.total_amount || 0);
                  const paid = Number(inv.paid_amount || 0);
                  const bal = Math.max(0, total - paid);
                  return (
                    <tr key={inv.invoice_id}>
                      <td>{day(inv.billing_month).slice(0, 7)}</td>
                      <td style={{ fontWeight: 700 }}>
                        <span style={{ display: "inline-flex", gap: 5 }}>
                          <DoorOpen
                            size={14}
                            style={{ color: "var(--teal)" }}
                          />
                          {inv.room_number || `#${inv.contract_id}`}
                        </span>
                      </td>
                      <td>
                        {inv.tenant_name_kh ||
                          inv.tenant_full_name ||
                          inv.tenant_name_en ||
                          "-"}
                      </td>
                      <td>{formatMoney(inv.room_fee)}</td>
                      <td>{formatMoney(inv.electric_fee)}</td>
                      <td>{formatMoney(inv.water_fee)}</td>
                      <td>{formatMoney(inv.trash_fee)}</td>
                      <td>{formatMoney(otherNet)}</td>
                      <td className="ivr-money">{formatMoney(total)}</td>
                      <td className="ivr-khr">
                        {formatKHR(total, activeRate)}
                      </td>
                      <td>{formatMoney(paid)}</td>
                      <td
                        style={{
                          fontWeight: 700,
                          color: bal > 0 ? "var(--coral)" : "var(--teal)",
                        }}
                      >
                        {formatMoney(bal)}
                      </td>
                    </tr>
                  );
                })}
                {!loading && sortedSummaryInvoices.length === 0 && (
                  <tr>
                    <td colSpan={12} className="ivr-empty">
                      {isEn ? "No invoices found" : "មិនមានទិន្នន័យវិក្កយបត្រ"}
                    </td>
                  </tr>
                )}
              </tbody>
              {sortedSummaryInvoices.length > 0 && (
                <tfoot>
                  <tr>
                    <td colSpan={3}>
                      {isEn
                        ? `Total (${summaryTotals.count} invoices)`
                        : `សរុប (${summaryTotals.count} វិក្កយបត្រ)`}
                    </td>
                    <td>{formatMoney(summaryTotals.roomFee)}</td>
                    <td>{formatMoney(summaryTotals.elecFee)}</td>
                    <td>{formatMoney(summaryTotals.waterFee)}</td>
                    <td>{formatMoney(summaryTotals.trashFee)}</td>
                    <td>{formatMoney(summaryTotals.otherNet)}</td>
                    <td className="ivr-money">
                      {formatMoney(summaryTotals.total)}
                    </td>
                    <td className="ivr-khr">
                      {formatKHR(summaryTotals.total, activeRate)}
                    </td>
                    <td>{formatMoney(summaryTotals.paid)}</td>
                    <td style={{ color: "var(--coral)" }}>
                      {formatMoney(summaryTotals.balance)}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
          <div className="ivr-foot">
            <span>
              {isEn
                ? `Rate: $1 = ${activeRate.toLocaleString()} ៛`
                : `អត្រាប្ដូរប្រាក់: $1 = ${activeRate.toLocaleString()} ៛`}
            </span>
          </div>
        </div>
      )}

      {/* TAB 2: AGING / OUTSTANDING BALANCE */}
      {activeTab === "aging" && (
        <>
          <div className="ivr-aging-grid">
            <button
              type="button"
              className="ivr-aging-card"
              style={{
                cursor: "pointer",
                borderColor:
                  agingBucket === "unpaid" ? "var(--amber)" : "var(--line)",
              }}
              onClick={() =>
                setAgingBucket((b) => (b === "unpaid" ? "" : "unpaid"))
              }
            >
              <div>
                <small>UNPAID (មិនទាន់បង់)</small>
                <b style={{ color: "var(--amber)" }}>
                  {formatMoney(agingBreakdown.unpaid)}
                </b>
              </div>
              <span className="ivr-badge unpaid">unpaid</span>
            </button>

            <button
              type="button"
              className="ivr-aging-card"
              style={{
                cursor: "pointer",
                borderColor:
                  agingBucket === "partial" ? "var(--sky)" : "var(--line)",
              }}
              onClick={() =>
                setAgingBucket((b) => (b === "partial" ? "" : "partial"))
              }
            >
              <div>
                <small>PARTIAL (បង់ខ្លះ)</small>
                <b style={{ color: "var(--sky)" }}>
                  {formatMoney(agingBreakdown.partial)}
                </b>
              </div>
              <span className="ivr-badge partial">partial</span>
            </button>

            <button
              type="button"
              className="ivr-aging-card"
              style={{
                cursor: "pointer",
                borderColor:
                  agingBucket === "overdue" ? "var(--coral)" : "var(--line)",
              }}
              onClick={() =>
                setAgingBucket((b) => (b === "overdue" ? "" : "overdue"))
              }
            >
              <div>
                <small>OVERDUE (ហួសកំណត់)</small>
                <b style={{ color: "var(--coral)" }}>
                  {formatMoney(agingBreakdown.overdue)}
                </b>
              </div>
              <span className="ivr-badge overdue">overdue</span>
            </button>
          </div>

          <div className="ivr-card">
            <div className="ivr-table-scroll">
              <table>
                <thead>
                  <tr>
                    <SortableTh
                      label={isEn ? "Invoice No" : "លេខវិក្កយបត្រ"}
                      sortKey="invoice_no"
                      sortConfig={agingSort}
                      onSort={(k) => toggleSort(setAgingSort, k)}
                    />
                    <SortableTh
                      label={isEn ? "Room" : "បន្ទប់"}
                      sortKey="room_number"
                      sortConfig={agingSort}
                      onSort={(k) => toggleSort(setAgingSort, k)}
                    />
                    <SortableTh
                      label={isEn ? "Tenant" : "អ្នកជួល"}
                      sortKey="tenant"
                      sortConfig={agingSort}
                      onSort={(k) => toggleSort(setAgingSort, k)}
                    />
                    <SortableTh
                      label={isEn ? "Due Date" : "ថ្ងៃផុតកំណត់"}
                      sortKey="due_date"
                      sortConfig={agingSort}
                      onSort={(k) => toggleSort(setAgingSort, k)}
                    />
                    <SortableTh
                      label={isEn ? "Days Past Due" : "ហួសកំណត់ (ថ្ងៃ)"}
                      sortKey="daysOverdue"
                      sortConfig={agingSort}
                      onSort={(k) => toggleSort(setAgingSort, k)}
                    />
                    <SortableTh
                      label={isEn ? "Bucket" : "ប្រភេទបំណុល"}
                      sortKey="bucket"
                      sortConfig={agingSort}
                      onSort={(k) => toggleSort(setAgingSort, k)}
                    />
                    <SortableTh
                      label={isEn ? "Total" : "សរុប"}
                      sortKey="total"
                      sortConfig={agingSort}
                      onSort={(k) => toggleSort(setAgingSort, k)}
                    />
                    <SortableTh
                      label={isEn ? "Paid" : "បានបង់"}
                      sortKey="paid"
                      sortConfig={agingSort}
                      onSort={(k) => toggleSort(setAgingSort, k)}
                    />
                    <SortableTh
                      label={isEn ? "Balance ($)" : "នៅខ្វះ ($)"}
                      sortKey="balance"
                      sortConfig={agingSort}
                      onSort={(k) => toggleSort(setAgingSort, k)}
                    />
                    <SortableTh
                      label={isEn ? "Balance (៛)" : "នៅខ្វះ (៛)"}
                      sortKey="balance_khr"
                      sortConfig={agingSort}
                      onSort={(k) => toggleSort(setAgingSort, k)}
                    />
                  </tr>
                </thead>
                <tbody>
                  {agingRows.map((r) => (
                    <tr key={r.invoice_id}>
                      <td style={{ fontWeight: 700, color: "var(--teal)" }}>
                        {r.invoice_no || `#${r.invoice_id}`}
                      </td>
                      <td style={{ fontWeight: 700 }}>
                        {r.room_number || `#${r.contract_id}`}
                      </td>
                      <td>
                        {r.tenant_name_kh ||
                          r.tenant_full_name ||
                          r.tenant_name_en ||
                          "-"}
                      </td>
                      <td>
                        <span style={{ display: "inline-flex", gap: 5 }}>
                          <CalendarDays
                            size={14}
                            style={{ color: "var(--muted)" }}
                          />
                          {day(r.due_date) || "-"}
                        </span>
                      </td>
                      <td
                        style={{
                          fontWeight: 700,
                          color:
                            r.daysOverdue > 0 ? "var(--coral)" : "var(--muted)",
                        }}
                      >
                        {r.daysOverdue > 0 ? `${r.daysOverdue} d` : "-"}
                      </td>
                      <td>
                        <span className={`ivr-badge ${r.bucket}`}>
                          {r.bucket}
                        </span>
                      </td>
                      <td>{formatMoney(r.total)}</td>
                      <td>{formatMoney(r.paid)}</td>
                      <td style={{ fontWeight: 700, color: "var(--coral)" }}>
                        {formatMoney(r.balance)}
                      </td>
                      <td className="ivr-khr">
                        {formatKHR(r.balance, activeRate)}
                      </td>
                    </tr>
                  ))}
                  {!loading && agingRows.length === 0 && (
                    <tr>
                      <td colSpan={10} className="ivr-empty">
                        {isEn
                          ? "No outstanding balances"
                          : "គ្មានបំណុលនៅខ្វះទេ"}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* TAB 3: UTILITY USAGE & BILLING */}
      {activeTab === "utility" && (
        <div className="ivr-card">
          <div className="ivr-table-scroll">
            <table>
              <thead>
                <tr>
                  <SortableTh
                    label={isEn ? "Month" : "ខែ"}
                    sortKey="month"
                    sortConfig={utilitySort}
                    onSort={(k) => toggleSort(setUtilitySort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Room" : "បន្ទប់"}
                    sortKey="room_number"
                    sortConfig={utilitySort}
                    onSort={(k) => toggleSort(setUtilitySort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Tenant" : "អ្នកជួល"}
                    sortKey="tenant"
                    sortConfig={utilitySort}
                    onSort={(k) => toggleSort(setUtilitySort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Elec Old" : "ភ្លើងចាស់"}
                    sortKey="eOld"
                    sortConfig={utilitySort}
                    onSort={(k) => toggleSort(setUtilitySort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Elec New" : "ភ្លើងថ្មី"}
                    sortKey="eNew"
                    sortConfig={utilitySort}
                    onSort={(k) => toggleSort(setUtilitySort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Elec Used" : "ប្រើភ្លើង (kWh)"}
                    sortKey="eUsed"
                    sortConfig={utilitySort}
                    onSort={(k) => toggleSort(setUtilitySort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Elec Fee" : "ថ្លៃភ្លើង ($)"}
                    sortKey="eFee"
                    sortConfig={utilitySort}
                    onSort={(k) => toggleSort(setUtilitySort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Water Old" : "ទឹកចាស់"}
                    sortKey="wOld"
                    sortConfig={utilitySort}
                    onSort={(k) => toggleSort(setUtilitySort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Water New" : "ទឹកថ្មី"}
                    sortKey="wNew"
                    sortConfig={utilitySort}
                    onSort={(k) => toggleSort(setUtilitySort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Water Used" : "ប្រើទឹក (m³)"}
                    sortKey="wUsed"
                    sortConfig={utilitySort}
                    onSort={(k) => toggleSort(setUtilitySort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Water Fee" : "ថ្លៃទឹក ($)"}
                    sortKey="wFee"
                    sortConfig={utilitySort}
                    onSort={(k) => toggleSort(setUtilitySort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Utility Total" : "សរុបភ្លើង+ទឹក"}
                    sortKey="utilityTotal"
                    sortConfig={utilitySort}
                    onSort={(k) => toggleSort(setUtilitySort, k)}
                  />
                </tr>
              </thead>
              <tbody>
                {utilityRows.map((r) => (
                  <tr key={r.invoice_id}>
                    <td>{day(r.billing_month).slice(0, 7)}</td>
                    <td style={{ fontWeight: 700 }}>
                      {r.room_number || `#${r.contract_id}`}
                    </td>
                    <td>
                      {r.tenant_name_kh ||
                        r.tenant_full_name ||
                        r.tenant_name_en ||
                        "-"}
                    </td>
                    <td style={{ color: "var(--muted)" }}>{r.eOld}</td>
                    <td style={{ fontWeight: 600 }}>{r.eNew}</td>
                    <td style={{ fontWeight: 700, color: "var(--sky)" }}>
                      {r.eUsed}
                    </td>
                    <td>{formatMoney(r.eFee)}</td>
                    <td style={{ color: "var(--muted)" }}>{r.wOld}</td>
                    <td style={{ fontWeight: 600 }}>{r.wNew}</td>
                    <td style={{ fontWeight: 700, color: "var(--teal)" }}>
                      {r.wUsed}
                    </td>
                    <td>{formatMoney(r.wFee)}</td>
                    <td className="ivr-money">{formatMoney(r.utilityTotal)}</td>
                  </tr>
                ))}
                {!loading && utilityRows.length === 0 && (
                  <tr>
                    <td colSpan={12} className="ivr-empty">
                      {isEn
                        ? "No utility billing data"
                        : "មិនមានទិន្នន័យភ្លើង-ទឹក"}
                    </td>
                  </tr>
                )}
              </tbody>
              {utilityRows.length > 0 && (
                <tfoot>
                  <tr>
                    <td colSpan={5}>
                      {isEn ? "Total Usage" : "សរុបការប្រើប្រាស់"}
                    </td>
                    <td style={{ color: "var(--sky)" }}>
                      {utilityTotals.eUsed} kWh
                    </td>
                    <td>{formatMoney(utilityTotals.eFee)}</td>
                    <td colSpan={2} />
                    <td style={{ color: "var(--teal)" }}>
                      {utilityTotals.wUsed} m³
                    </td>
                    <td>{formatMoney(utilityTotals.wFee)}</td>
                    <td className="ivr-money">
                      {formatMoney(utilityTotals.total)}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: GENERAL EXPENSES */}
      {activeTab === "expenses" && (
        <>
          <div className="ivr-aging-grid">
            <button
              type="button"
              className="ivr-aging-card"
              style={{
                cursor: "pointer",
                borderColor:
                  expenseCategory === "maintenance"
                    ? "var(--amber)"
                    : "var(--line)",
              }}
              onClick={() =>
                setExpenseCategory((c) =>
                  c === "maintenance" ? "" : "maintenance",
                )
              }
            >
              <div>
                <small>{isEn ? "MAINTENANCE" : "ជួសជុល/ថែទាំ"}</small>
                <b style={{ color: "var(--amber)" }}>
                  {formatMoney(expenseBreakdown.maintenance)}
                </b>
              </div>
              <span className="ivr-badge unpaid">maintenance</span>
            </button>

            <button
              type="button"
              className="ivr-aging-card"
              style={{
                cursor: "pointer",
                borderColor:
                  expenseCategory === "salary" ? "var(--teal)" : "var(--line)",
              }}
              onClick={() =>
                setExpenseCategory((c) => (c === "salary" ? "" : "salary"))
              }
            >
              <div>
                <small>{isEn ? "SALARY" : "ប្រាក់ខែ"}</small>
                <b style={{ color: "var(--teal)" }}>
                  {formatMoney(expenseBreakdown.salary)}
                </b>
              </div>
              <span className="ivr-badge paid">salary</span>
            </button>

            <button
              type="button"
              className="ivr-aging-card"
              style={{
                cursor: "pointer",
                borderColor:
                  expenseCategory === "other" ? "var(--sky)" : "var(--line)",
              }}
              onClick={() =>
                setExpenseCategory((c) => (c === "other" ? "" : "other"))
              }
            >
              <div>
                <small>{isEn ? "OTHER" : "ផ្សេងៗ"}</small>
                <b style={{ color: "var(--sky)" }}>
                  {formatMoney(expenseBreakdown.other)}
                </b>
              </div>
              <span className="ivr-badge partial">other</span>
            </button>
          </div>

          <div className="ivr-card">
            <div className="ivr-table-scroll">
              <table>
                <thead>
                  <tr>
                    <SortableTh
                      label="ID"
                      sortKey="id"
                      sortConfig={expenseSort}
                      onSort={(k) => toggleSort(setExpenseSort, k)}
                    />
                    <SortableTh
                      label={isEn ? "Date" : "កាលបរិច្ឆេទ"}
                      sortKey="expense_date"
                      sortConfig={expenseSort}
                      onSort={(k) => toggleSort(setExpenseSort, k)}
                    />
                    <SortableTh
                      label={isEn ? "Title" : "ចំណងជើងចំណាយ"}
                      sortKey="title"
                      sortConfig={expenseSort}
                      onSort={(k) => toggleSort(setExpenseSort, k)}
                    />
                    <SortableTh
                      label={isEn ? "Category" : "ប្រភេទ"}
                      sortKey="category"
                      sortConfig={expenseSort}
                      onSort={(k) => toggleSort(setExpenseSort, k)}
                    />
                    <SortableTh
                      label={isEn ? "Amount ($)" : "ទឹកប្រាក់ ($)"}
                      sortKey="amount"
                      sortConfig={expenseSort}
                      onSort={(k) => toggleSort(setExpenseSort, k)}
                    />
                    <SortableTh
                      label={isEn ? "Amount (៛)" : "ទឹកប្រាក់ (៛)"}
                      sortKey="amount_khr"
                      sortConfig={expenseSort}
                      onSort={(k) => toggleSort(setExpenseSort, k)}
                    />
                    <th>
                      <span className="ivr-th-btn">
                        {isEn ? "Notes" : "កំណត់សម្គាល់"}
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sortedExpenses.map((ex, idx) => {
                    const catKey = String(ex.category || "other");
                    const cat =
                      EXPENSE_CATEGORIES[catKey] || EXPENSE_CATEGORIES.other;
                    const amt = Number(ex.amount || 0);
                    return (
                      <tr key={ex.id ?? idx}>
                        <td style={{ color: "var(--muted)", fontWeight: 600 }}>
                          #{ex.id ?? idx + 1}
                        </td>
                        <td>
                          <span style={{ display: "inline-flex", gap: 5 }}>
                            <CalendarDays
                              size={14}
                              style={{ color: "var(--muted)" }}
                            />
                            {day(ex.expense_date) || "-"}
                          </span>
                        </td>
                        <td style={{ fontWeight: 700 }}>{ex.title || "-"}</td>
                        <td>
                          <span className={`ivr-badge ${cat.tone}`}>
                            {isEn ? cat.en : cat.label}
                          </span>
                        </td>
                        <td className="ivr-money">{formatMoney(amt)}</td>
                        <td className="ivr-khr">
                          {formatKHR(amt, activeRate)}
                        </td>
                        <td style={{ color: "var(--muted)" }}>
                          {ex.notes || "-"}
                        </td>
                      </tr>
                    );
                  })}
                  {!loading && sortedExpenses.length === 0 && (
                    <tr>
                      <td colSpan={7} className="ivr-empty">
                        {isEn
                          ? "No general expenses found"
                          : "មិនមានទិន្នន័យចំណាយទូទៅទេ"}
                      </td>
                    </tr>
                  )}
                </tbody>
                {sortedExpenses.length > 0 && (
                  <tfoot>
                    <tr>
                      <td colSpan={4}>
                        {isEn
                          ? `Total (${sortedExpenses.length} expenses)`
                          : `សរុប (${sortedExpenses.length} ចំណាយ)`}
                      </td>
                      <td className="ivr-money">
                        {formatMoney(
                          sortedExpenses.reduce(
                            (s, x) => s + Number(x.amount || 0),
                            0,
                          ),
                        )}
                      </td>
                      <td className="ivr-khr">
                        {formatKHR(
                          sortedExpenses.reduce(
                            (s, x) => s + Number(x.amount || 0),
                            0,
                          ),
                          activeRate,
                        )}
                      </td>
                      <td />
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
            <div className="ivr-foot">
              <span>
                {isEn
                  ? `Rate: $1 = ${activeRate.toLocaleString()} ៛`
                  : `អត្រាប្ដូរប្រាក់: $1 = ${activeRate.toLocaleString()} ៛`}
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}