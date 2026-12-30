import { useEffect, useMemo, useState } from "react";
import toastr from "toastr";
import {
  FileBarChart2,
  CreditCard,
  QrCode,
  Banknote,
  ShieldCheck,
  XCircle,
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
} from "lucide-react";
import {
  listPayments,
  listDepositApplications,
} from "../../services/paymentService";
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
        className={`pvr-th-btn ${active ? "on" : ""}`}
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
  const displayValue = activeSeg
    ? formatMoney(activeSeg.value)
    : centerValue;
  const displaySub =
    activeSeg && total > 0
      ? `${((activeSeg.value / total) * 100).toFixed(1)}%`
      : null;

  return (
    <div className="pvr-chart-donut-wrap">
      <svg
        viewBox="0 0 160 160"
        className="pvr-donut-svg"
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
                className="pvr-donut-seg"
                style={{
                  opacity: hoverKey && !isHovered ? 0.45 : 1,
                }}
                onMouseEnter={() => setHoverKey(seg.key)}
              />
            );
          })}
      </svg>
      <div className="pvr-donut-center">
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
    <div className="pvr-bars">
      {items.map((item) => {
        const pct = Math.min(100, Math.max(0, (item.value / safeMax) * 100));
        return (
          <div key={item.key} className="pvr-bar-row">
            <div className="pvr-bar-meta">
              <span>{item.label}</span>
              <b>{item.formattedValue}</b>
            </div>
            <div className="pvr-bar-track">
              <div
                className="pvr-bar-fill"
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
    <div className="pvr-trend-card">
      <div className="pvr-trend-head">
        <div className="pvr-trend-title">
          <span
            className="pvr-trend-ico"
            style={{ background: `${color}18`, color }}
          >
            {icon}
          </span>
          <h3>{title}</h3>
        </div>
        <div className="pvr-range-switch">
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
        className="pvr-trend-svg"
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
          className="pvr-pulse-ring"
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

      <div className="pvr-trend-foot">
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
.pvr {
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
.pvr.dark {
  --bg: #122825; --card: #15302c; --line: #25483f; --soft: #1b3a35;
  --section: #122926;
  --txt: #e3f3ef; --muted: #8fb0a9; --field: #102824;
  --teal: #5eead4; --teal-hover: #99f6e4; --teal-soft: rgba(94,234,212,.15);
  --sky: #67e8f9; --sky-soft: rgba(103,232,249,.14);
  --amber: #fcd34d; --amber-soft: rgba(252,211,77,.14);
  --coral: #fca5a5; --coral-soft: rgba(252,165,165,.14);
}
.pvr *, .pvr *::before, .pvr *::after { box-sizing: border-box; }
.pvr h2, .pvr h3, .pvr p { color: var(--txt); margin: 0; text-align: left; }

.pvr-head {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
  gap: 10px; margin-bottom: 14px;
}
.pvr-title { display: flex; align-items: center; gap: 11px; }
.pvr-title-ico {
  width: 40px; height: 40px; border-radius: 12px; flex: none;
  background: var(--teal-soft); color: var(--teal); display: grid; place-items: center;
}
.pvr-title h2 { font-size: 1.22rem; font-weight: 700; line-height: 1.3; }
.pvr-title p { margin-top: 2px; font-size: .82rem; color: var(--muted); }
.pvr-head-actions { display: flex; gap: 8px; flex-wrap: wrap; }

.pvr-tabs {
  display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px;
  padding: 5px; background: var(--card); border: 1px solid var(--line); border-radius: 14px;
}
.pvr-tab {
  display: inline-flex; align-items: center; gap: 7px;
  padding: 9px 14px; border: 0; border-radius: 10px; background: transparent;
  color: var(--muted); font: inherit; font-size: .85rem; font-weight: 700; cursor: pointer;
}
.pvr-tab.on { background: var(--teal); color: #fff; }
.pvr.dark .pvr-tab.on { color: #06302b; }

.pvr-stats {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px; margin-bottom: 14px;
}
.pvr-box {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 14px 16px; min-width: 0;
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  box-shadow: 0 1px 3px rgba(18,65,60,.04);
}
.pvr-box-body span { display: block; font-size: .8rem; color: var(--muted); margin-bottom: 3px; }
.pvr-box-body b { display: block; font-size: 1.15rem; font-weight: 700; color: var(--txt); }
.pvr-box-body small { display: block; font-size: .75rem; font-weight: 600; color: var(--teal); margin-top: 2px; }
.pvr-box-ico { width: 42px; height: 42px; border-radius: 12px; flex: none; display: grid; place-items: center; }
.pvr-box-ico.sky { background: var(--sky-soft); color: var(--sky); }
.pvr-box-ico.teal { background: var(--teal-soft); color: var(--teal); }
.pvr-box-ico.amber { background: var(--amber-soft); color: var(--amber); }
.pvr-box-ico.coral { background: var(--coral-soft); color: var(--coral); }

/* Charts */
.pvr-charts {
  display: grid; grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px; margin-bottom: 14px;
}
.pvr-chart-card, .pvr-trend-card {
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  padding: 14px 16px; box-shadow: 0 1px 3px rgba(18,65,60,.04);
}
.pvr-trend-card {
  transition: transform .2s ease, border-color .2s ease, box-shadow .2s ease;
}
.pvr-trend-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(18, 65, 60, .08);
}
.pvr-chart-head, .pvr-trend-head {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  margin-bottom: 10px;
}
.pvr-chart-head h3, .pvr-trend-head h3 { font-size: .95rem; font-weight: 700; }
.pvr-chart-head span { font-size: .76rem; color: var(--muted); }
.pvr-trend-title { display: inline-flex; align-items: center; gap: 8px; }
.pvr-trend-ico {
  width: 30px; height: 30px; border-radius: 9px; display: grid; place-items: center;
}
.pvr-range-switch {
  display: inline-flex; padding: 2px; border-radius: 9px;
  background: var(--soft); border: 1px solid var(--line);
}
.pvr-range-switch button {
  border: 0; background: transparent; color: var(--muted);
  font: inherit; font-size: .74rem; font-weight: 700; padding: 4px 9px;
  border-radius: 7px; cursor: pointer;
}
.pvr-range-switch button.on { background: var(--card); color: var(--teal); box-shadow: 0 1px 2px rgba(0,0,0,.06); }
.pvr-trend-svg { width: 100%; height: auto; display: block; touch-action: none; user-select: none; }
.pvr-pulse-ring {
  transform-box: fill-box;
  transform-origin: center;
  animation: pvr-pulse 1.8s ease-out infinite;
}
@keyframes pvr-pulse {
  0% { transform: scale(0.75); opacity: 0.7; }
  100% { transform: scale(1.75); opacity: 0; }
}
.pvr-trend-foot {
  display: flex; justify-content: space-between; align-items: center;
  margin-top: 6px; font-size: .78rem; color: var(--muted);
}

.pvr-chart-body { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; }
.pvr-chart-donut-wrap {
  position: relative; width: 148px; height: 148px; flex: none;
  display: grid; place-items: center;
}
.pvr-donut-svg { width: 148px; height: 148px; }
.pvr-donut-center {
  position: absolute; inset: 0; display: flex; flex-direction: column;
  align-items: center; justify-content: center; text-align: center; pointer-events: none;
}
.pvr-donut-center span { font-size: .7rem; color: var(--muted); }
.pvr-donut-center b { font-size: .96rem; font-weight: 700; color: var(--txt); }
.pvr-legend { flex: 1 1 170px; display: flex; flex-direction: column; gap: 8px; }
.pvr-legend-item {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  font-size: .82rem;
}
.pvr-legend-left { display: inline-flex; align-items: center; gap: 7px; color: var(--txt); }
.pvr-dot { width: 10px; height: 10px; border-radius: 50%; flex: none; }
.pvr-bars { display: flex; flex-direction: column; gap: 10px; }
.pvr-bar-row { display: flex; flex-direction: column; gap: 4px; }
.pvr-bar-meta { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: .81rem; }
.pvr-bar-meta span { color: var(--muted); }
.pvr-bar-meta b { color: var(--txt); }
.pvr-bar-track { width: 100%; height: 10px; border-radius: 999px; background: var(--soft); overflow: hidden; }
.pvr-bar-fill { height: 100%; border-radius: 999px; transition: width .25s ease; }

.pvr-filters { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; align-items: center; }
.pvr-search { position: relative; flex: 1 1 220px; }
.pvr-search svg { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--muted); pointer-events: none; }
.pvr-date-group { display: inline-flex; align-items: center; gap: 5px; }
.pvr-select {
  height: 38px; padding: 0 10px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--field); color: var(--txt); font: inherit; font-size: .84rem; font-weight: 600;
  cursor: pointer;
}
.pvr-input {
  width: 100%; height: 38px; padding: 0 12px 0 36px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--field); color: var(--txt); font: inherit; font-size: .88rem;
}
.pvr.dark .pvr-input, .pvr.dark .pvr-select { color-scheme: dark; }

.pvr-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  height: 38px; padding: 0 14px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--card); color: var(--txt); font: inherit; font-size: .85rem; font-weight: 600; cursor: pointer;
}
.pvr-btn-ico { width: 34px; padding: 0; }
.pvr-btn:hover:not(:disabled) { background: var(--soft); }
.pvr-btn.primary { background: var(--teal); border-color: var(--teal); color: #fff; }
.pvr.dark .pvr-btn.primary { color: #06302b; }
.pvr-spin { animation: pvr-rot 1s linear infinite; }
@keyframes pvr-rot { to { transform: rotate(360deg); } }

.pvr-card {
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  overflow: hidden; box-shadow: 0 1px 3px rgba(18,65,60,.04);
}
.pvr-table-scroll { width: 100%; overflow-x: auto; }
.pvr table { width: max-content; min-width: 100%; border-collapse: separate; border-spacing: 0; font-size: .84rem; }
.pvr th {
  text-align: left; padding: 0; font-weight: 700; font-size: .78rem;
  color: var(--muted); background: var(--soft); white-space: nowrap; border-bottom: 1px solid var(--line);
}
.pvr-th-btn {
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
.pvr-th-btn svg {
  flex: none;
  opacity: 0.7;
}
.pvr-th-btn:hover { color: var(--txt); background: rgba(15,118,110,.06); }
.pvr-th-btn.on { color: var(--teal); }
.pvr-th-btn.on svg { opacity: 1; }
.pvr td {
  padding: 10px 14px; border-bottom: 1px solid var(--line);
  vertical-align: middle; white-space: nowrap; background: var(--card);
}
.pvr tbody tr:hover td { background: var(--soft); }
.pvr tfoot td {
  padding: 12px 14px; font-weight: 700; background: var(--section);
  border-top: 2px solid var(--line); color: var(--txt);
}
.pvr-money { font-weight: 700; color: var(--teal); }
.pvr-khr { font-weight: 600; color: var(--teal); }
.pvr-empty { text-align: center; color: var(--muted); padding: 30px 14px !important; }

.pvr-badge {
  display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px;
  border-radius: 999px; font-size: .75rem; font-weight: 600;
}
.pvr-badge::before { content: ''; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.pvr-badge.completed { background: var(--teal-soft); color: var(--teal); }
.pvr-badge.cancelled { background: var(--coral-soft); color: var(--coral); }

.pvr-method {
  display: inline-flex; align-items: center; gap: 5px; padding: 3px 9px;
  border-radius: 8px; font-size: .75rem; font-weight: 600;
  background: var(--sky-soft); color: var(--sky);
}
.pvr-method.cash { background: var(--amber-soft); color: var(--amber); }

.pvr-foot {
  display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  padding: 9px 14px; font-size: .8rem; color: var(--muted);
  background: var(--section); border-top: 1px solid var(--line);
}
.pvr-donut-svg {
  width: 148px;
  height: 148px;
  animation: pvr-donut-spin 0.85s cubic-bezier(0.22, 1, 0.36, 1) both;
}

@keyframes pvr-donut-spin {
  from {
    transform: rotate(-160deg) scale(0.82);
    opacity: 0;
  }
  to {
    transform: rotate(0deg) scale(1);
    opacity: 1;
  }
}

.pvr-donut-seg {
  cursor: pointer;
  transition: stroke-width 0.2s ease, opacity 0.2s ease, stroke-dasharray 0.5s ease;
}

.pvr-donut-center small {
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--teal);
  margin-top: 1px;
}
@media (max-width: 1180px) { .pvr-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 860px) { .pvr-charts { grid-template-columns: 1fr; } }
@media (max-width: 640px) { .pvr-stats { grid-template-columns: 1fr; } }

@media print {
  .pvr-head-actions, .pvr-tabs, .pvr-filters { display: none !important; }
  .pvr-card, .pvr-box, .pvr-chart-card, .pvr-trend-card {
    box-shadow: none !important; break-inside: avoid;
  }
  .pvr-table-scroll { overflow: visible !important; }
}
`;

export default function PaymentReportsPage() {
  const { lang, t, p } = useTranslate("payments");
  const isEn = lang === "en";
  const now = useMemo(() => new Date(), []);

  const [activeTab, setActiveTab] = useState("summary");
  const [showCharts, setShowCharts] = useState(true);
  const [trendRange, setTrendRange] = useState("12M");
  const [payments, setPayments] = useState([]);
  const [depositApps, setDepositApps] = useState([]);
  const [activePrice, setActivePrice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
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
  const [methodSort, setMethodSort] = useState({
    key: "amount",
    dir: "desc",
  });
  const [offsetSort, setOffsetSort] = useState({
    key: "application_id",
    dir: "desc",
  });
  const [cancelledSort, setCancelledSort] = useState({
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

  async function fetchData() {
    setLoading(true);
    try {
      const [payRes, appRes, priceRes] = await Promise.allSettled([
        listPayments(),
        listDepositApplications(),
        getCurrentUtilityPrice(),
      ]);

      const extract = (res, fallback = []) =>
        res.status === "fulfilled"
          ? (res.value?.data?.data ?? res.value?.data ?? res.value ?? fallback)
          : fallback;

      const rawPay = extract(payRes, []);
      const rawApps = extract(appRes, []);
      const rawPrice = extract(priceRes, null);

      setPayments(Array.isArray(rawPay) ? rawPay : []);
      setDepositApps(Array.isArray(rawApps) ? rawApps : []);
      setActivePrice(
        rawPrice && typeof rawPrice === "object" ? rawPrice : null,
      );
    } catch (err) {
      toastr.error(
        err?.response?.data?.message || err?.message || p.messages.loadError,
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

  const availableYears = useMemo(() => {
    const set = new Set([String(now.getFullYear())]);
    payments.forEach((pay) => {
      const d = day(pay.payment_date || pay.paid_at || pay.created_at);
      if (d.length >= 4) set.add(d.slice(0, 4));
    });
    return Array.from(set).sort((a, b) => Number(b) - Number(a));
  }, [payments, now]);

  function stepMonth(delta) {
    const base =
      yearFilter && monthFilter
        ? `${yearFilter}-${monthFilter}`
        : new Date().toISOString().slice(0, 7);
    const [ny, nm] = shiftYearMonth(base, delta).split("-");
    setYearFilter(ny);
    setMonthFilter(nm);
  }

  const monthPayments = useMemo(() => {
    const kw = search.trim().toLowerCase();
    return payments.filter((pay) => {
      const d = day(pay.payment_date || pay.paid_at || pay.created_at);
      if (yearFilter && d.slice(0, 4) !== yearFilter) return false;
      if (monthFilter && d.slice(5, 7) !== monthFilter) return false;
      if (!kw) return true;
      const tenant = String(
        pay.tenant_name_kh ??
          pay.tenant_full_name ??
          pay.tenant_name_en ??
          "",
      ).toLowerCase();
      return (
        String(pay.receipt_no ?? "").toLowerCase().includes(kw) ||
        String(pay.invoice_no ?? "").toLowerCase().includes(kw) ||
        String(pay.room_number ?? "").toLowerCase().includes(kw) ||
        String(pay.reference_no ?? "").toLowerCase().includes(kw) ||
        tenant.includes(kw)
      );
    });
  }, [payments, yearFilter, monthFilter, search]);

  const completedPayments = useMemo(() => {
    const list = monthPayments.filter(
      (x) =>
        (x.status || "completed") === "completed" &&
        !Number(x.is_deposit_offset),
    );
    return [...list].sort((a, b) => {
      const getVal = (row) => {
        switch (summarySort.key) {
          case "receipt_no":
            return row.receipt_no || String(row.payment_id || "");
          case "invoice_no":
            return row.invoice_no || String(row.invoice_id || "");
          case "room_number":
            return row.room_number || "";
          case "tenant":
            return (
              row.tenant_name_kh ??
              row.tenant_full_name ??
              row.tenant_name_en ??
              ""
            );
          case "method":
            return (
              p.methodLabel?.[row.payment_method] || row.payment_method || ""
            );
          case "reference_no":
            return row.reference_no || "";
          case "date":
            return day(row.payment_date || row.paid_at || row.created_at);
          case "amount":
          case "amount_khr":
            return Number(row.amount || 0);
          default:
            return row.room_number || "";
        }
      };
      return compareValues(getVal(a), getVal(b), summarySort.dir);
    });
  }, [monthPayments, summarySort, p]);

  const cancelledPayments = useMemo(() => {
    const list = monthPayments.filter((x) => x.status === "cancelled");
    return [...list].sort((a, b) => {
      const getVal = (row) => {
        switch (cancelledSort.key) {
          case "receipt_no":
            return row.receipt_no || String(row.payment_id || "");
          case "invoice_no":
            return row.invoice_no || String(row.invoice_id || "");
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
            return day(row.payment_date || row.paid_at || row.created_at);
          case "status":
            return row.status || "cancelled";
          case "amount":
          case "amount_khr":
            return Number(row.amount || 0);
          default:
            return day(row.payment_date || row.paid_at || row.created_at);
        }
      };
      return compareValues(getVal(a), getVal(b), cancelledSort.dir);
    });
  }, [monthPayments, cancelledSort]);

  const monthDepositApps = useMemo(() => {
    const kw = search.trim().toLowerCase();
    const list = depositApps.filter((a) => {
      const d = day(a.applied_at || a.created_at);
      if (yearFilter && d && d.slice(0, 4) !== yearFilter) return false;
      if (monthFilter && d && d.slice(5, 7) !== monthFilter) return false;
      if (!kw) return true;
      return (
        String(a.invoice_no ?? "").toLowerCase().includes(kw) ||
        String(a.room_number ?? "").toLowerCase().includes(kw) ||
        String(a.deposit_id ?? "").toLowerCase().includes(kw)
      );
    });

    return [...list].sort((a, b) => {
      const getVal = (row) => {
        switch (offsetSort.key) {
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
      return compareValues(getVal(a), getVal(b), offsetSort.dir);
    });
  }, [depositApps, yearFilter, monthFilter, search, offsetSort]);

  const totals = useMemo(() => {
    const sumBy = (arr) => arr.reduce((s, x) => s + Number(x.amount || 0), 0);
    const totalCollected = sumBy(completedPayments);
    const cash = sumBy(
      completedPayments.filter((x) => x.payment_method === "cash"),
    );
    const khqr = sumBy(
      completedPayments.filter((x) => x.payment_method === "khqr"),
    );
    const bank = sumBy(
      completedPayments.filter((x) => x.payment_method === "bank_transfer"),
    );
    const offsetTotal = monthDepositApps.reduce(
      (s, a) => s + Number(a.amount || 0),
      0,
    );
    const cancelledTotal = sumBy(cancelledPayments);

    const methodRows = [
      {
        key: "cash",
        label: p.methodLabel?.cash || "Cash",
        items: completedPayments.filter((x) => x.payment_method === "cash"),
      },
      {
        key: "khqr",
        label: p.methodLabel?.khqr || "KHQR",
        items: completedPayments.filter((x) => x.payment_method === "khqr"),
      },
      {
        key: "bank_transfer",
        label: p.methodLabel?.bank_transfer || "Bank Transfer",
        items: completedPayments.filter(
          (x) => x.payment_method === "bank_transfer",
        ),
      },
      {
        key: "deposit_offset",
        label: isEn ? "Deposit Offset" : "បង្រប់ប្រាក់កក់",
        items: monthDepositApps,
      },
    ].map((m) => {
      const amt = sumBy(m.items);
      const baseDenom = totalCollected + offsetTotal;
      const pct = baseDenom > 0 ? (amt / baseDenom) * 100 : 0;
      return { ...m, count: m.items.length, amount: amt, pct };
    });

    return {
      totalCollected,
      cash,
      khqr,
      bank,
      offsetTotal,
      cancelledTotal,
      methodRows,
    };
  }, [completedPayments, cancelledPayments, monthDepositApps, p, isEn]);

  const sortedMethodRows = useMemo(() => {
    return [...totals.methodRows].sort((a, b) => {
      const getVal = (row) => {
        switch (methodSort.key) {
          case "label":
            return row.label;
          case "count":
            return row.count;
          case "amount":
          case "amount_khr":
            return row.amount;
          case "pct":
            return row.pct;
          default:
            return row.amount;
        }
      };
      return compareValues(getVal(a), getVal(b), methodSort.dir);
    });
  }, [totals.methodRows, methodSort]);

  const pieSegments = useMemo(() => {
    if (activeTab === "cancelled") {
      return [
        {
          key: "cancelled",
          label: isEn ? "Cancelled" : "លុបចោល",
          value: totals.cancelledTotal,
          color: "#c8483a",
        },
        {
          key: "collected",
          label: isEn ? "Completed" : "បានបញ្ចប់",
          value: totals.totalCollected,
          color: "#0f766e",
        },
      ];
    }
    return [
      {
        key: "cash",
        label: p.methodLabel?.cash || (isEn ? "Cash" : "សាច់ប្រាក់"),
        value: totals.cash,
        color: "#b7791f",
      },
      {
        key: "khqr",
        label: p.methodLabel?.khqr || "KHQR",
        value: totals.khqr,
        color: "#0e7490",
      },
      {
        key: "bank",
        label: p.methodLabel?.bank_transfer || (isEn ? "Bank" : "ធនាគារ"),
        value: totals.bank,
        color: "#0f766e",
      },
      {
        key: "offset",
        label: isEn ? "Deposit Offset" : "បង្រប់កក់",
        value: totals.offsetTotal,
        color: "#c8483a",
      },
    ];
  }, [activeTab, totals, p, isEn]);

  const barItems = useMemo(() => {
    if (activeTab === "cancelled") {
      return [
        {
          key: "collected",
          label: isEn ? "Completed" : "បានបញ្ចប់",
          value: totals.totalCollected,
          formattedValue: formatMoney(totals.totalCollected),
          color: "#0f766e",
        },
        {
          key: "cancelled",
          label: isEn ? "Cancelled" : "លុបចោល",
          value: totals.cancelledTotal,
          formattedValue: formatMoney(totals.cancelledTotal),
          color: "#c8483a",
        },
      ];
    }
    return [
      {
        key: "total",
        label: isEn ? "Total Collected" : "ចំណូលប្រមូលបាន",
        value: totals.totalCollected,
        formattedValue: formatMoney(totals.totalCollected),
        color: "#0f766e",
      },
      {
        key: "digital",
        label: isEn ? "KHQR + Bank" : "KHQR + ធនាគារ",
        value: totals.khqr + totals.bank,
        formattedValue: formatMoney(totals.khqr + totals.bank),
        color: "#0e7490",
      },
      {
        key: "cash",
        label: isEn ? "Cash" : "សាច់ប្រាក់",
        value: totals.cash,
        formattedValue: formatMoney(totals.cash),
        color: "#b7791f",
      },
      {
        key: "offset",
        label: isEn ? "Deposit Offset" : "បង្រប់កក់",
        value: totals.offsetTotal,
        formattedValue: formatMoney(totals.offsetTotal),
        color: "#c8483a",
      },
    ];
  }, [activeTab, totals, isEn]);

  const trendSeries = useMemo(() => {
    const targetYear = yearFilter || String(now.getFullYear());
    const months = Array.from(
      { length: 12 },
      (_, i) => `${targetYear}-${String(i + 1).padStart(2, "0")}`,
    );
    const collected = months.map(() => 0);
    const cancelled = months.map(() => 0);

    payments.forEach((pay) => {
      const d = day(pay.payment_date || pay.paid_at || pay.created_at).slice(
        0,
        7,
      );
      const idx = months.indexOf(d);
      if (idx !== -1) {
        const amt = Number(pay.amount || 0);
        if (pay.status === "cancelled") {
          cancelled[idx] += amt;
        } else if (!Number(pay.is_deposit_offset)) {
          collected[idx] += amt;
        }
      }
    });

    const sliceCount = trendRange === "6M" ? 6 : 12;
    const start = 12 - sliceCount;
    return {
      labels: MONTH_SHORT.slice(start),
      collected: collected.slice(start),
      cancelled: cancelled.slice(start),
    };
  }, [payments, yearFilter, now, trendRange]);

  const pieTotal = pieSegments.reduce(
    (s, item) => s + Math.max(0, item.value),
    0,
  );
  const barMax = Math.max(1, ...barItems.map((i) => i.value));

  function handleExportCsv() {
    const period = `${yearFilter || "ALL"}-${monthFilter || "ALL"}`;
    let headers = [];
    let rows = [];

    if (activeTab === "methods") {
      headers = ["Method", "Count", "Amount ($)", "Amount (KHR)", "Share (%)"];
      rows = sortedMethodRows.map((m) => [
        m.label,
        m.count,
        m.amount.toFixed(2),
        Math.round(m.amount * activeRate),
        m.pct.toFixed(1),
      ]);
    } else if (activeTab === "offsets") {
      headers = [
        "Application ID",
        "Deposit ID",
        "Invoice No",
        "Room",
        "Amount ($)",
        "Amount (KHR)",
        "Date",
      ];
      rows = monthDepositApps.map((a) => [
        a.application_id || "",
        a.deposit_id || "",
        a.invoice_no || a.invoice_id || "",
        a.room_number || "",
        Number(a.amount || 0).toFixed(2),
        Math.round(Number(a.amount || 0) * activeRate),
        day(a.applied_at || a.created_at),
      ]);
    } else {
      const src =
        activeTab === "cancelled" ? cancelledPayments : completedPayments;
      headers = [
        "Receipt No",
        "Invoice No",
        "Room",
        "Tenant",
        "Method",
        "Reference",
        "Date",
        "Status",
        "Amount ($)",
        "Amount (KHR)",
      ];
      rows = src.map((pay) => [
        pay.receipt_no || pay.payment_id,
        pay.invoice_no || pay.invoice_id,
        pay.room_number || "",
        pay.tenant_name_kh || pay.tenant_full_name || pay.tenant_name_en || "",
        pay.payment_method || "cash",
        pay.reference_no || "",
        day(pay.payment_date || pay.paid_at || pay.created_at),
        pay.status || "completed",
        Number(pay.amount || 0).toFixed(2),
        Math.round(Number(pay.amount || 0) * activeRate),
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
    a.download = `payment-${activeTab}-report-${period}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const hasDateFilter = Boolean(yearFilter || monthFilter);

  return (
    <div className={`pvr ${isDark ? "dark" : ""}`}>
      <style>{css}</style>

      {/* Header */}
      <div className="pvr-head">
        <div className="pvr-title">
          <span className="pvr-title-ico">
            <FileBarChart2 size={20} strokeWidth={1.9} />
          </span>
          <div>
            <h2>{isEn ? "Payment Reports" : "របាយការណ៍ការទូទាត់"}</h2>
            <p>
              {isEn
                ? "Daily/monthly collection, payment methods, deposit offsets, and cancelled receipts"
                : "ចំណូលប្រចាំខែ វិធីបង់ប្រាក់ បង្រប់ប្រាក់កក់ និងបង្កាន់ដៃលុបចោល"}
            </p>
          </div>
        </div>

        <div className="pvr-head-actions">
          <button
            type="button"
            className="pvr-btn"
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
          <button className="pvr-btn" onClick={handleExportCsv}>
            <Download size={15} />
            <span>CSV</span>
          </button>
          <button className="pvr-btn primary" onClick={() => window.print()}>
            <Printer size={15} />
            <span>{isEn ? "Print / PDF" : "ព្រីន / PDF"}</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="pvr-tabs">
        <button
          type="button"
          className={`pvr-tab ${activeTab === "summary" ? "on" : ""}`}
          onClick={() => setActiveTab("summary")}
        >
          <CreditCard size={15} />
          <span>{isEn ? "Collection Summary" : "សង្ខេបការទូទាត់"}</span>
        </button>
        <button
          type="button"
          className={`pvr-tab ${activeTab === "methods" ? "on" : ""}`}
          onClick={() => setActiveTab("methods")}
        >
          <QrCode size={15} />
          <span>{isEn ? "By Method" : "តាមវិធីបង់ប្រាក់"}</span>
        </button>
        <button
          type="button"
          className={`pvr-tab ${activeTab === "offsets" ? "on" : ""}`}
          onClick={() => setActiveTab("offsets")}
        >
          <ShieldCheck size={15} />
          <span>{isEn ? "Deposit Offset" : "បង្រប់ប្រាក់កក់"}</span>
        </button>
        <button
          type="button"
          className={`pvr-tab ${activeTab === "cancelled" ? "on" : ""}`}
          onClick={() => setActiveTab("cancelled")}
        >
          <XCircle size={15} />
          <span>{isEn ? "Cancelled" : "បង្កាន់ដៃលុបចោល"}</span>
        </button>
      </div>

      {/* Filters */}
      <div className="pvr-filters">
        <div className="pvr-search">
          <Search size={15} />
          <input
            className="pvr-input"
            type="text"
            placeholder={
              isEn
                ? "Search receipt, invoice, room, tenant..."
                : "ស្វែងរកបង្កាន់ដៃ វិក្កយបត្រ បន្ទប់ អ្នកជួល..."
            }
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="pvr-date-group">
          <button
            type="button"
            className="pvr-btn pvr-btn-ico"
            onClick={() => stepMonth(-1)}
            title={isEn ? "Previous month" : "ខែមុន"}
          >
            <ChevronLeft size={15} />
          </button>

          <select
            className="pvr-select"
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
            className="pvr-select"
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
            className="pvr-btn pvr-btn-ico"
            onClick={() => stepMonth(1)}
            title={isEn ? "Next month" : "ខែបន្ទាប់"}
          >
            <ChevronRight size={15} />
          </button>

          {hasDateFilter && (
            <button
              type="button"
              className="pvr-btn"
              onClick={() => {
                setMonthFilter("");
                setYearFilter("");
              }}
            >
              <X size={14} />
            </button>
          )}
        </div>

        <button className="pvr-btn" onClick={fetchData} disabled={loading}>
          <RefreshCw size={14} className={loading ? "pvr-spin" : ""} />
          <span>{t("refresh")}</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="pvr-stats">
        <div className="pvr-box">
          <div className="pvr-box-body">
            <span>{isEn ? "Total Collected" : "ចំណូលប្រមូលបាន"}</span>
            <b>{loading ? "..." : formatMoney(totals.totalCollected)}</b>
            <small>≈ {formatKHR(totals.totalCollected, activeRate)}</small>
          </div>
          <span className="pvr-box-ico teal">
            <CreditCard size={19} />
          </span>
        </div>

        <div className="pvr-box">
          <div className="pvr-box-body">
            <span>{isEn ? "KHQR + Bank" : "KHQR + ធនាគារ"}</span>
            <b>{loading ? "..." : formatMoney(totals.khqr + totals.bank)}</b>
            <small>≈ {formatKHR(totals.khqr + totals.bank, activeRate)}</small>
          </div>
          <span className="pvr-box-ico sky">
            <QrCode size={19} />
          </span>
        </div>

        <div className="pvr-box">
          <div className="pvr-box-body">
            <span>{isEn ? "Cash" : "សាច់ប្រាក់"}</span>
            <b>{loading ? "..." : formatMoney(totals.cash)}</b>
            <small>≈ {formatKHR(totals.cash, activeRate)}</small>
          </div>
          <span className="pvr-box-ico amber">
            <Banknote size={19} />
          </span>
        </div>

        <div className="pvr-box">
          <div className="pvr-box-body">
            <span>{isEn ? "Deposit Offset" : "បង្រប់ប្រាក់កក់"}</span>
            <b>{loading ? "..." : formatMoney(totals.offsetTotal)}</b>
            <small>≈ {formatKHR(totals.offsetTotal, activeRate)}</small>
          </div>
          <span className="pvr-box-ico coral">
            <ShieldCheck size={19} />
          </span>
        </div>
      </div>

      {/* Charts Section */}
      {showCharts && (
        <>
          <div className="pvr-charts">
            <div className="pvr-chart-card">
              <div className="pvr-chart-head">
                <h3>{isEn ? "Breakdown (Pie)" : "សមាមាត្រ (Pie Chart)"}</h3>
                <span>{isEn ? "Share" : "ភាគរយ"}</span>
              </div>
              <div className="pvr-chart-body">
                <DonutChart
                  segments={pieSegments}
                  centerLabel={isEn ? "Total" : "សរុប"}
                  centerValue={formatMoney(pieTotal)}
                />
                <div className="pvr-legend">
                  {pieSegments.map((seg) => {
                    const pct = pieTotal > 0 ? (seg.value / pieTotal) * 100 : 0;
                    return (
                      <div key={seg.key} className="pvr-legend-item">
                        <span className="pvr-legend-left">
                          <span
                            className="pvr-dot"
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

            <div className="pvr-chart-card">
              <div className="pvr-chart-head">
                <h3>{isEn ? "Comparison (Bar)" : "ប្រៀបធៀប (Bar Chart)"}</h3>
                <span>{yearFilter || "ALL"}</span>
              </div>
              <BarChart items={barItems} maxValue={barMax} />
            </div>
          </div>

          <div className="pvr-charts">
            <AreaTrendCard
              title={isEn ? "Collection Trend" : "និន្នាការប្រមូលបាន"}
              icon={<TrendingUp size={16} />}
              values={trendSeries.collected}
              labels={trendSeries.labels}
              color="#0f766e"
              gradId="pvrCollectedGrad"
              range={trendRange}
              onRangeChange={setTrendRange}
              isEn={isEn}
            />
            <AreaTrendCard
              title={isEn ? "Cancelled Trend" : "និន្នាការលុបចោល"}
              icon={<TrendingDown size={16} />}
              values={trendSeries.cancelled}
              labels={trendSeries.labels}
              color="#c8483a"
              gradId="pvrCancelledGrad"
              range={trendRange}
              onRangeChange={setTrendRange}
              isEn={isEn}
            />
          </div>
        </>
      )}

      {/* TAB 1: COLLECTION SUMMARY */}
      {activeTab === "summary" && (
        <div className="pvr-card">
          <div className="pvr-table-scroll">
            <table>
              <thead>
                <tr>
                  <SortableTh
                    label={isEn ? "Receipt No" : "បង្កាន់ដៃ"}
                    sortKey="receipt_no"
                    sortConfig={summarySort}
                    onSort={(k) => toggleSort(setSummarySort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Invoice" : "វិក្កយបត្រ"}
                    sortKey="invoice_no"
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
                    label={isEn ? "Method" : "វិធីបង់"}
                    sortKey="method"
                    sortConfig={summarySort}
                    onSort={(k) => toggleSort(setSummarySort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Reference" : "លេខយោង"}
                    sortKey="reference_no"
                    sortConfig={summarySort}
                    onSort={(k) => toggleSort(setSummarySort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Date" : "កាលបរិច្ឆេទ"}
                    sortKey="date"
                    sortConfig={summarySort}
                    onSort={(k) => toggleSort(setSummarySort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Amount ($)" : "ទឹកប្រាក់ ($)"}
                    sortKey="amount"
                    sortConfig={summarySort}
                    onSort={(k) => toggleSort(setSummarySort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Amount (៛)" : "លុយខ្មែរ (៛)"}
                    sortKey="amount_khr"
                    sortConfig={summarySort}
                    onSort={(k) => toggleSort(setSummarySort, k)}
                  />
                </tr>
              </thead>
              <tbody>
                {completedPayments.map((pay) => (
                  <tr key={pay.payment_id}>
                    <td style={{ fontWeight: 700, color: "var(--teal)" }}>
                      {pay.receipt_no || `#${pay.payment_id}`}
                    </td>
                    <td style={{ fontWeight: 600 }}>
                      {pay.invoice_no || `#${pay.invoice_id}`}
                    </td>
                    <td style={{ fontWeight: 700 }}>
                      <span style={{ display: "inline-flex", gap: 5 }}>
                        <DoorOpen size={14} style={{ color: "var(--teal)" }} />
                        {pay.room_number || "-"}
                      </span>
                    </td>
                    <td>
                      {pay.tenant_name_kh ??
                        pay.tenant_full_name ??
                        pay.tenant_name_en ??
                        "-"}
                    </td>
                    <td>
                      <span
                        className={`pvr-method ${pay.payment_method === "cash" ? "cash" : ""}`}
                      >
                        {p.methodLabel?.[pay.payment_method] ||
                          pay.payment_method ||
                          "cash"}
                      </span>
                    </td>
                    <td style={{ color: "var(--muted)" }}>
                      {pay.reference_no || "-"}
                    </td>
                    <td>
                      <span style={{ display: "inline-flex", gap: 5 }}>
                        <CalendarDays
                          size={14}
                          style={{ color: "var(--muted)" }}
                        />
                        {day(pay.payment_date || pay.paid_at || pay.created_at)}
                      </span>
                    </td>
                    <td className="pvr-money">{formatMoney(pay.amount)}</td>
                    <td className="pvr-khr">
                      {formatKHR(pay.amount, activeRate)}
                    </td>
                  </tr>
                ))}
                {!loading && completedPayments.length === 0 && (
                  <tr>
                    <td colSpan={9} className="pvr-empty">
                      {isEn
                        ? "No completed payments"
                        : "មិនមានការទូទាត់បានបញ្ចប់"}
                    </td>
                  </tr>
                )}
              </tbody>
              {completedPayments.length > 0 && (
                <tfoot>
                  <tr>
                    <td colSpan={7}>
                      {isEn
                        ? `Total (${completedPayments.length} receipts)`
                        : `សរុប (${completedPayments.length} បង្កាន់ដៃ)`}
                    </td>
                    <td className="pvr-money">
                      {formatMoney(totals.totalCollected)}
                    </td>
                    <td className="pvr-khr">
                      {formatKHR(totals.totalCollected, activeRate)}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
          <div className="pvr-foot">
            <span>
              {isEn
                ? `Rate: $1 = ${activeRate.toLocaleString()} ៛`
                : `អត្រាប្ដូរប្រាក់: $1 = ${activeRate.toLocaleString()} ៛`}
            </span>
          </div>
        </div>
      )}

      {/* TAB 2: BY METHOD */}
      {activeTab === "methods" && (
        <div className="pvr-card">
          <div className="pvr-table-scroll">
            <table>
              <thead>
                <tr>
                  <SortableTh
                    label={isEn ? "Payment Method" : "វិធីបង់ប្រាក់"}
                    sortKey="label"
                    sortConfig={methodSort}
                    onSort={(k) => toggleSort(setMethodSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Count" : "ចំនួនប្រតិបត្តិការ"}
                    sortKey="count"
                    sortConfig={methodSort}
                    onSort={(k) => toggleSort(setMethodSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Amount ($)" : "ទឹកប្រាក់ ($)"}
                    sortKey="amount"
                    sortConfig={methodSort}
                    onSort={(k) => toggleSort(setMethodSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Amount (៛)" : "លុយខ្មែរ (៛)"}
                    sortKey="amount_khr"
                    sortConfig={methodSort}
                    onSort={(k) => toggleSort(setMethodSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Share (%)" : "ភាគរយ (%)"}
                    sortKey="pct"
                    sortConfig={methodSort}
                    onSort={(k) => toggleSort(setMethodSort, k)}
                  />
                </tr>
              </thead>
              <tbody>
                {sortedMethodRows.map((m) => (
                  <tr key={m.key}>
                    <td style={{ fontWeight: 700 }}>{m.label}</td>
                    <td>{m.count}</td>
                    <td className="pvr-money">{formatMoney(m.amount)}</td>
                    <td className="pvr-khr">
                      {formatKHR(m.amount, activeRate)}
                    </td>
                    <td style={{ fontWeight: 700 }}>{m.pct.toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: DEPOSIT OFFSET */}
      {activeTab === "offsets" && (
        <div className="pvr-card">
          <div className="pvr-table-scroll">
            <table>
              <thead>
                <tr>
                  <SortableTh
                    label={isEn ? "App ID" : "លេខបង្រប់"}
                    sortKey="application_id"
                    sortConfig={offsetSort}
                    onSort={(k) => toggleSort(setOffsetSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Deposit ID" : "លេខប្រាក់កក់"}
                    sortKey="deposit_id"
                    sortConfig={offsetSort}
                    onSort={(k) => toggleSort(setOffsetSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Invoice" : "វិក្កយបត្រ"}
                    sortKey="invoice_no"
                    sortConfig={offsetSort}
                    onSort={(k) => toggleSort(setOffsetSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Room" : "បន្ទប់"}
                    sortKey="room_number"
                    sortConfig={offsetSort}
                    onSort={(k) => toggleSort(setOffsetSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Date" : "កាលបរិច្ឆេទ"}
                    sortKey="date"
                    sortConfig={offsetSort}
                    onSort={(k) => toggleSort(setOffsetSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Amount ($)" : "ទឹកប្រាក់ ($)"}
                    sortKey="amount"
                    sortConfig={offsetSort}
                    onSort={(k) => toggleSort(setOffsetSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Amount (៛)" : "លុយខ្មែរ (៛)"}
                    sortKey="amount_khr"
                    sortConfig={offsetSort}
                    onSort={(k) => toggleSort(setOffsetSort, k)}
                  />
                </tr>
              </thead>
              <tbody>
                {monthDepositApps.map((a, idx) => (
                  <tr key={a.application_id || idx}>
                    <td style={{ fontWeight: 700, color: "var(--teal)" }}>
                      #{a.application_id || idx + 1}
                    </td>
                    <td>#{a.deposit_id}</td>
                    <td>{a.invoice_no || `#${a.invoice_id}`}</td>
                    <td style={{ fontWeight: 700 }}>{a.room_number || "-"}</td>
                    <td>{day(a.applied_at || a.created_at) || "-"}</td>
                    <td className="pvr-money">{formatMoney(a.amount)}</td>
                    <td className="pvr-khr">
                      {formatKHR(a.amount, activeRate)}
                    </td>
                  </tr>
                ))}
                {!loading && monthDepositApps.length === 0 && (
                  <tr>
                    <td colSpan={7} className="pvr-empty">
                      {isEn
                        ? "No deposit offsets in this period"
                        : "មិនមានការបង្រប់ប្រាក់កក់ក្នុងអំឡុងពេលនេះ"}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: CANCELLED RECEIPTS */}
      {activeTab === "cancelled" && (
        <div className="pvr-card">
          <div className="pvr-table-scroll">
            <table>
              <thead>
                <tr>
                  <SortableTh
                    label={isEn ? "Receipt No" : "បង្កាន់ដៃ"}
                    sortKey="receipt_no"
                    sortConfig={cancelledSort}
                    onSort={(k) => toggleSort(setCancelledSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Invoice" : "វិក្កយបត្រ"}
                    sortKey="invoice_no"
                    sortConfig={cancelledSort}
                    onSort={(k) => toggleSort(setCancelledSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Room" : "បន្ទប់"}
                    sortKey="room_number"
                    sortConfig={cancelledSort}
                    onSort={(k) => toggleSort(setCancelledSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Tenant" : "អ្នកជួល"}
                    sortKey="tenant"
                    sortConfig={cancelledSort}
                    onSort={(k) => toggleSort(setCancelledSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Date" : "កាលបរិច្ឆេទ"}
                    sortKey="date"
                    sortConfig={cancelledSort}
                    onSort={(k) => toggleSort(setCancelledSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Status" : "ស្ថានភាព"}
                    sortKey="status"
                    sortConfig={cancelledSort}
                    onSort={(k) => toggleSort(setCancelledSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Amount ($)" : "ទឹកប្រាក់ ($)"}
                    sortKey="amount"
                    sortConfig={cancelledSort}
                    onSort={(k) => toggleSort(setCancelledSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Amount (៛)" : "លុយខ្មែរ (៛)"}
                    sortKey="amount_khr"
                    sortConfig={cancelledSort}
                    onSort={(k) => toggleSort(setCancelledSort, k)}
                  />
                </tr>
              </thead>
              <tbody>
                {cancelledPayments.map((pay) => (
                  <tr key={pay.payment_id}>
                    <td style={{ fontWeight: 700, color: "var(--coral)" }}>
                      {pay.receipt_no || `#${pay.payment_id}`}
                    </td>
                    <td>{pay.invoice_no || `#${pay.invoice_id}`}</td>
                    <td style={{ fontWeight: 700 }}>
                      {pay.room_number || "-"}
                    </td>
                    <td>
                      {pay.tenant_name_kh ??
                        pay.tenant_full_name ??
                        pay.tenant_name_en ??
                        "-"}
                    </td>
                    <td>
                      {day(pay.payment_date || pay.paid_at || pay.created_at)}
                    </td>
                    <td>
                      <span className="pvr-badge cancelled">
                        {p.statusLabel?.cancelled || "cancelled"}
                      </span>
                    </td>
                    <td style={{ fontWeight: 700, color: "var(--coral)" }}>
                      {formatMoney(pay.amount)}
                    </td>
                    <td>{formatKHR(pay.amount, activeRate)}</td>
                  </tr>
                ))}
                {!loading && cancelledPayments.length === 0 && (
                  <tr>
                    <td colSpan={8} className="pvr-empty">
                      {isEn ? "No cancelled receipts" : "មិនមានបង្កាន់ដៃលុបចោល"}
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