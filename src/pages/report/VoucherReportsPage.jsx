import { useEffect, useMemo, useState } from "react";
import toastr from "toastr";
import {
  FileSpreadsheet,
  Receipt,
  Ban,
  DollarSign,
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
import { listVouchers } from "../../services/voucherService";
import {
  getCurrentUtilityPrice,
  listUtilityPrices,
} from "../../services/utilityPriceService";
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

function resolveRateForPeriod(yearFilter, monthFilter, priceList, activePrice) {
  const validList = Array.isArray(priceList)
    ? priceList.filter((p) => Number(p?.exchange_rate) > 0)
    : [];

  if (yearFilter && monthFilter && validList.length > 0) {
    const targetEnd = `${yearFilter}-${monthFilter}-31`;
    const sorted = [...validList].sort((a, b) =>
      day(b.effective_date).localeCompare(day(a.effective_date)),
    );
    const matched = sorted.find((p) => day(p.effective_date) <= targetEnd);
    if (matched) return Number(matched.exchange_rate);
  }

  if (Number(activePrice?.exchange_rate) > 0) {
    return Number(activePrice.exchange_rate);
  }

  const activeRow = validList.find((p) => Number(p.is_active) === 1);
  if (activeRow) return Number(activeRow.exchange_rate);

  if (validList.length > 0) return Number(validList[0].exchange_rate);

  return DEFAULT_RATE;
}

function getVoucherDate(v) {
  return day(
    v?.voucher_date ||
      v?.issued_date ||
      v?.payment_date ||
      v?.created_at ||
      v?.date ||
      "",
  );
}

function getVoucherAmount(v) {
  return Number(
    v?.amount ?? v?.total_amount ?? v?.paid_amount ?? v?.voucher_amount ?? 0,
  );
}

function getVoucherReference(v) {
  return (
    v?.invoice_no ||
    v?.receipt_no ||
    v?.reference_no ||
    v?.payment_no ||
    (v?.invoice_id ? `INV-${v.invoice_id}` : "") ||
    (v?.payment_id ? `PAY-${v.payment_id}` : "") ||
    "-"
  );
}

function isVoidedVoucher(v) {
  const st = String(v?.status || v?.voucher_status || "")
    .trim()
    .toLowerCase();
  return (
    st === "void" ||
    st === "voided" ||
    st === "cancelled" ||
    st === "canceled" ||
    Boolean(v?.voided_at) ||
    Number(v?.is_void) === 1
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
        className={`vrp-th-btn ${active ? "on" : ""}`}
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
    <div className="vrp-chart-donut-wrap">
      <svg
        viewBox="0 0 160 160"
        className="vrp-donut-svg"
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
                className="vrp-donut-seg"
                style={{ opacity: hoverKey && !isHovered ? 0.45 : 1 }}
                onMouseEnter={() => setHoverKey(seg.key)}
              />
            );
          })}
      </svg>
      <div className="vrp-donut-center">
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
    <div className="vrp-bars">
      {items.map((item) => {
        const pct = Math.min(100, Math.max(0, (item.value / safeMax) * 100));
        return (
          <div key={item.key} className="vrp-bar-row">
            <div className="vrp-bar-meta">
              <span>{item.label}</span>
              <b>{item.formattedValue}</b>
            </div>
            <div className="vrp-bar-track">
              <div
                className="vrp-bar-fill"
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
    <div className="vrp-trend-card">
      <div className="vrp-trend-head">
        <div className="vrp-trend-title">
          <span
            className="vrp-trend-ico"
            style={{ background: `${color}18`, color }}
          >
            {icon}
          </span>
          <h3>{title}</h3>
        </div>
        <div className="vrp-range-switch">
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
        className="vrp-trend-svg"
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
          className="vrp-pulse-ring"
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

      <div className="vrp-trend-foot">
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
.vrp {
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
.vrp.dark {
  --bg: #122825; --card: #15302c; --line: #25483f; --soft: #1b3a35;
  --section: #122926;
  --txt: #e3f3ef; --muted: #8fb0a9; --field: #102824;
  --teal: #5eead4; --teal-hover: #99f6e4; --teal-soft: rgba(94,234,212,.15);
  --sky: #67e8f9; --sky-soft: rgba(103,232,249,.14);
  --amber: #fcd34d; --amber-soft: rgba(252,211,77,.14);
  --coral: #fca5a5; --coral-soft: rgba(252,165,165,.14);
}
.vrp *, .vrp *::before, .vrp *::after { box-sizing: border-box; }
.vrp h2, .vrp h3, .vrp p { color: var(--txt); margin: 0; text-align: left; }

.vrp-head {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
  gap: 10px; margin-bottom: 14px;
}
.vrp-title { display: flex; align-items: center; gap: 11px; }
.vrp-title-ico {
  width: 40px; height: 40px; border-radius: 12px; flex: none;
  background: var(--teal-soft); color: var(--teal); display: grid; place-items: center;
}
.vrp-title h2 { font-size: 1.22rem; font-weight: 700; line-height: 1.3; }
.vrp-title p { margin-top: 2px; font-size: .82rem; color: var(--muted); }
.vrp-head-actions { display: flex; gap: 8px; flex-wrap: wrap; }

.vrp-tabs {
  display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px;
  padding: 5px; background: var(--card); border: 1px solid var(--line); border-radius: 14px;
}
.vrp-tab {
  display: inline-flex; align-items: center; gap: 7px;
  padding: 9px 14px; border: 0; border-radius: 10px; background: transparent;
  color: var(--muted); font: inherit; font-size: .85rem; font-weight: 700; cursor: pointer;
}
.vrp-tab.on { background: var(--teal); color: #fff; }
.vrp.dark .vrp-tab.on { color: #06302b; }

.vrp-stats {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px; margin-bottom: 14px;
}
.vrp-box {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 14px 16px; min-width: 0;
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  box-shadow: 0 1px 3px rgba(18,65,60,.04);
}
.vrp-box-body span { display: block; font-size: .8rem; color: var(--muted); margin-bottom: 3px; }
.vrp-box-body b { display: block; font-size: 1.15rem; font-weight: 700; color: var(--txt); }
.vrp-box-body small { display: block; font-size: .75rem; font-weight: 600; color: var(--teal); margin-top: 2px; }
.vrp-box-ico { width: 42px; height: 42px; border-radius: 12px; flex: none; display: grid; place-items: center; }
.vrp-box-ico.sky { background: var(--sky-soft); color: var(--sky); }
.vrp-box-ico.teal { background: var(--teal-soft); color: var(--teal); }
.vrp-box-ico.amber { background: var(--amber-soft); color: var(--amber); }
.vrp-box-ico.coral { background: var(--coral-soft); color: var(--coral); }

.vrp-charts {
  display: grid; grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px; margin-bottom: 14px;
}
.vrp-chart-card, .vrp-trend-card {
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  padding: 14px 16px; box-shadow: 0 1px 3px rgba(18,65,60,.04);
}
.vrp-trend-card {
  transition: transform .2s ease, border-color .2s ease, box-shadow .2s ease;
}
.vrp-trend-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(18, 65, 60, .08);
}
.vrp-chart-head, .vrp-trend-head {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  margin-bottom: 10px;
}
.vrp-chart-head h3, .vrp-trend-head h3 { font-size: .95rem; font-weight: 700; }
.vrp-chart-head span { font-size: .76rem; color: var(--muted); }
.vrp-trend-title { display: inline-flex; align-items: center; gap: 8px; }
.vrp-trend-ico {
  width: 30px; height: 30px; border-radius: 9px; display: grid; place-items: center;
}
.vrp-range-switch {
  display: inline-flex; padding: 2px; border-radius: 9px;
  background: var(--soft); border: 1px solid var(--line);
}
.vrp-range-switch button {
  border: 0; background: transparent; color: var(--muted);
  font: inherit; font-size: .74rem; font-weight: 700; padding: 4px 9px;
  border-radius: 7px; cursor: pointer;
}
.vrp-range-switch button.on { background: var(--card); color: var(--teal); box-shadow: 0 1px 2px rgba(0,0,0,.06); }
.vrp-trend-svg { width: 100%; height: auto; display: block; touch-action: none; user-select: none; }
.vrp-pulse-ring {
  transform-box: fill-box;
  transform-origin: center;
  animation: vrp-pulse 1.8s ease-out infinite;
}
@keyframes vrp-pulse {
  0% { transform: scale(0.75); opacity: 0.7; }
  100% { transform: scale(1.75); opacity: 0; }
}
.vrp-trend-foot {
  display: flex; justify-content: space-between; align-items: center;
  margin-top: 6px; font-size: .78rem; color: var(--muted);
}

.vrp-chart-body { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; }
.vrp-chart-donut-wrap {
  position: relative; width: 148px; height: 148px; flex: none;
  display: grid; place-items: center;
}
.vrp-donut-svg {
  width: 148px;
  height: 148px;
  animation: vrp-donut-spin 0.85s cubic-bezier(0.22, 1, 0.36, 1) both;
}
@keyframes vrp-donut-spin {
  from { transform: rotate(-160deg) scale(0.82); opacity: 0; }
  to { transform: rotate(0deg) scale(1); opacity: 1; }
}
.vrp-donut-seg {
  cursor: pointer;
  transition: stroke-width 0.2s ease, opacity 0.2s ease, stroke-dasharray 0.5s ease;
}
.vrp-donut-center {
  position: absolute; inset: 0; display: flex; flex-direction: column;
  align-items: center; justify-content: center; text-align: center; pointer-events: none;
}
.vrp-donut-center span { font-size: .7rem; color: var(--muted); }
.vrp-donut-center b { font-size: .96rem; font-weight: 700; color: var(--txt); }
.vrp-donut-center small { font-size: 0.72rem; font-weight: 700; color: var(--teal); margin-top: 1px; }
.vrp-legend { flex: 1 1 170px; display: flex; flex-direction: column; gap: 8px; }
.vrp-legend-item {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  font-size: .82rem;
}
.vrp-legend-left { display: inline-flex; align-items: center; gap: 7px; color: var(--txt); }
.vrp-dot { width: 10px; height: 10px; border-radius: 50%; flex: none; }
.vrp-bars { display: flex; flex-direction: column; gap: 10px; }
.vrp-bar-row { display: flex; flex-direction: column; gap: 4px; }
.vrp-bar-meta { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: .81rem; }
.vrp-bar-meta span { color: var(--muted); }
.vrp-bar-meta b { color: var(--txt); }
.vrp-bar-track { width: 100%; height: 10px; border-radius: 999px; background: var(--soft); overflow: hidden; }
.vrp-bar-fill { height: 100%; border-radius: 999px; transition: width .25s ease; }

.vrp-filters { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; align-items: center; }
.vrp-search { position: relative; flex: 1 1 220px; }
.vrp-search svg { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--muted); pointer-events: none; }
.vrp-date-group { display: inline-flex; align-items: center; gap: 5px; }
.vrp-select {
  height: 38px; padding: 0 10px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--field); color: var(--txt); font: inherit; font-size: .84rem; font-weight: 600;
  cursor: pointer;
}
.vrp-input {
  width: 100%; height: 38px; padding: 0 12px 0 36px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--field); color: var(--txt); font: inherit; font-size: .88rem;
}
.vrp-rate-input {
  width: 105px; height: 30px; padding: 0 8px; border-radius: 8px; border: 1px solid var(--line);
  background: var(--field); color: var(--txt); font: inherit; font-size: .8rem; font-weight: 700;
}
.vrp.dark .vrp-input, .vrp.dark .vrp-select, .vrp.dark .vrp-rate-input { color-scheme: dark; }

.vrp-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  height: 38px; padding: 0 14px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--card); color: var(--txt); font: inherit; font-size: .85rem; font-weight: 600; cursor: pointer;
}
.vrp-btn-ico { width: 34px; padding: 0; }
.vrp-btn:hover:not(:disabled) { background: var(--soft); }
.vrp-btn.primary { background: var(--teal); border-color: var(--teal); color: #fff; }
.vrp.dark .vrp-btn.primary { color: #06302b; }
.vrp-spin { animation: vrp-rot 1s linear infinite; }
@keyframes vrp-rot { to { transform: rotate(360deg); } }

.vrp-card {
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  overflow: hidden; box-shadow: 0 1px 3px rgba(18,65,60,.04);
}
.vrp-table-scroll { width: 100%; overflow-x: auto; }
.vrp table { width: max-content; min-width: 100%; border-collapse: separate; border-spacing: 0; font-size: .84rem; }
.vrp th {
  text-align: left; padding: 0; font-weight: 700; font-size: .78rem;
  color: var(--muted); background: var(--soft); white-space: nowrap; border-bottom: 1px solid var(--line);
}
.vrp-th-btn {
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
.vrp-th-btn svg {
  flex: none;
  opacity: 0.7;
}
.vrp-th-btn:hover { color: var(--txt); background: rgba(15,118,110,.06); }
.vrp-th-btn.on { color: var(--teal); }
.vrp-th-btn.on svg { opacity: 1; }
.vrp td {
  padding: 10px 14px; border-bottom: 1px solid var(--line);
  vertical-align: middle; white-space: nowrap; background: var(--card);
}
.vrp tbody tr:hover td { background: var(--soft); }
.vrp tfoot td {
  padding: 12px 14px; font-weight: 700; background: var(--section);
  border-top: 2px solid var(--line); color: var(--txt);
}
.vrp-money { font-weight: 700; color: var(--teal); }
.vrp-khr { font-weight: 600; color: var(--teal); }
.vrp-muted { color: var(--muted); }
.vrp-clip { max-width: 240px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.vrp-empty { text-align: center; color: var(--muted); padding: 30px 14px !important; }

.vrp-badge {
  display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px;
  border-radius: 999px; font-size: .75rem; font-weight: 600;
}
.vrp-badge::before { content: ''; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.vrp-badge.issued { background: var(--teal-soft); color: var(--teal); }
.vrp-badge.void { background: var(--coral-soft); color: var(--coral); }

.vrp-foot {
  display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  padding: 9px 14px; font-size: .8rem; color: var(--muted);
  background: var(--section); border-top: 1px solid var(--line);
}
.vrp-rate-box { display: inline-flex; align-items: center; gap: 8px; flex-wrap: wrap; }

@media (max-width: 1180px) { .vrp-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 860px) { .vrp-charts { grid-template-columns: 1fr; } }
@media (max-width: 760px) { .vrp-stats { grid-template-columns: 1fr; } }

@media print {
  .vrp-head-actions, .vrp-tabs, .vrp-filters, .vrp-rate-override { display: none !important; }
  .vrp-card, .vrp-box, .vrp-chart-card, .vrp-trend-card {
    box-shadow: none !important; break-inside: avoid;
  }
  .vrp-table-scroll { overflow: visible !important; }
}
`;

export default function VoucherReportsPage() {
  const { lang, t } = useTranslate("vouchers");
  const isEn = lang === "en";
  const now = useMemo(() => new Date(), []);

  const [activeTab, setActiveTab] = useState("register");
  const [showCharts, setShowCharts] = useState(true);
  const [trendRange, setTrendRange] = useState("12M");
  const [vouchers, setVouchers] = useState([]);
  const [activePrice, setActivePrice] = useState(null);
  const [priceList, setPriceList] = useState([]);
  const [customRate, setCustomRate] = useState("");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [yearFilter, setYearFilter] = useState(() =>
    String(new Date().getFullYear()),
  );
  const [monthFilter, setMonthFilter] = useState(() =>
    String(new Date().getMonth() + 1).padStart(2, "0"),
  );
  const [registerSort, setRegisterSort] = useState({
    key: "date",
    dir: "desc",
  });
  const [voidSort, setVoidSort] = useState({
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
      const [vRes, priceRes, listRes] = await Promise.allSettled([
        listVouchers(),
        getCurrentUtilityPrice(),
        listUtilityPrices(),
      ]);

      const extract = (res, fallback = []) =>
        res.status === "fulfilled"
          ? (res.value?.data?.data ?? res.value?.data ?? res.value ?? fallback)
          : fallback;

      const rawV = extract(vRes, []);
      const rawPrice = extract(priceRes, null);
      const rawList = extract(listRes, []);

      setVouchers(Array.isArray(rawV) ? rawV : []);
      setActivePrice(
        rawPrice && typeof rawPrice === "object" ? rawPrice : null,
      );
      setPriceList(Array.isArray(rawList) ? rawList : []);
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

  const resolvedRate = useMemo(
    () => resolveRateForPeriod(yearFilter, monthFilter, priceList, activePrice),
    [yearFilter, monthFilter, priceList, activePrice],
  );

  const activeRate = Number(customRate) > 0 ? Number(customRate) : resolvedRate;

  const availableYears = useMemo(() => {
    const set = new Set([String(now.getFullYear())]);
    vouchers.forEach((v) => {
      const d = getVoucherDate(v);
      if (d.length >= 4) set.add(d.slice(0, 4));
    });
    return Array.from(set).sort((a, b) => Number(b) - Number(a));
  }, [vouchers, now]);

  function stepMonth(delta) {
    const base =
      yearFilter && monthFilter
        ? `${yearFilter}-${monthFilter}`
        : new Date().toISOString().slice(0, 7);
    const [ny, nm] = shiftYearMonth(base, delta).split("-");
    setYearFilter(ny);
    setMonthFilter(nm);
  }

  const periodVouchers = useMemo(() => {
    const kw = search.trim().toLowerCase();
    return vouchers.filter((v) => {
      const d = getVoucherDate(v);
      if (yearFilter && d.slice(0, 4) !== yearFilter) return false;
      if (monthFilter && d.slice(5, 7) !== monthFilter) return false;
      if (!kw) return true;
      const tenant = String(
        v.tenant_name_kh ??
          v.tenant_full_name ??
          v.tenant_name_en ??
          v.payee_name ??
          "",
      ).toLowerCase();
      const ref = String(getVoucherReference(v)).toLowerCase();
      return (
        String(v.voucher_no ?? "")
          .toLowerCase()
          .includes(kw) ||
        String(v.room_number ?? "")
          .toLowerCase()
          .includes(kw) ||
        tenant.includes(kw) ||
        ref.includes(kw) ||
        String(v.void_reason ?? v.reason ?? v.notes ?? "")
          .toLowerCase()
          .includes(kw)
      );
    });
  }, [vouchers, yearFilter, monthFilter, search]);

  const issuedRows = useMemo(() => {
    const list = periodVouchers.filter((v) => !isVoidedVoucher(v));
    return [...list].sort((a, b) => {
      const getVal = (v) => {
        switch (registerSort.key) {
          case "voucher_no":
            return v.voucher_no || String(v.voucher_id || "");
          case "room_number":
            return v.room_number || String(v.contract_id || "");
          case "tenant":
            return (
              v.tenant_name_kh ||
              v.tenant_full_name ||
              v.tenant_name_en ||
              v.payee_name ||
              ""
            );
          case "ref":
            return getVoucherReference(v);
          case "date":
            return getVoucherDate(v);
          case "amount":
          case "amount_khr":
            return getVoucherAmount(v);
          default:
            return getVoucherDate(v);
        }
      };
      return compareValues(getVal(a), getVal(b), registerSort.dir);
    });
  }, [periodVouchers, registerSort]);

  const voidRows = useMemo(() => {
    const list = periodVouchers.filter((v) => isVoidedVoucher(v));
    return [...list].sort((a, b) => {
      const getVal = (v) => {
        switch (voidSort.key) {
          case "voucher_no":
            return v.voucher_no || String(v.voucher_id || "");
          case "room_number":
            return v.room_number || String(v.contract_id || "");
          case "tenant":
            return (
              v.tenant_name_kh ||
              v.tenant_full_name ||
              v.tenant_name_en ||
              v.payee_name ||
              ""
            );
          case "ref":
            return getVoucherReference(v);
          case "date":
            return day(v.voided_at || getVoucherDate(v));
          case "amount":
          case "amount_khr":
            return getVoucherAmount(v);
          case "reason":
            return v.void_reason || v.reason || v.notes || "";
          default:
            return getVoucherDate(v);
        }
      };
      return compareValues(getVal(a), getVal(b), voidSort.dir);
    });
  }, [periodVouchers, voidSort]);

  const totals = useMemo(() => {
    const issuedAmount = issuedRows.reduce(
      (s, v) => s + getVoucherAmount(v),
      0,
    );
    const voidAmount = voidRows.reduce((s, v) => s + getVoucherAmount(v), 0);
    return {
      issuedCount: issuedRows.length,
      voidCount: voidRows.length,
      issuedAmount,
      voidAmount,
      netAmount: issuedAmount,
    };
  }, [issuedRows, voidRows]);

  const pieSegments = useMemo(
    () => [
      {
        key: "issued",
        label: isEn ? "Issued Vouchers" : "ប័ណ្ណចេញ",
        value: totals.issuedAmount,
        color: "#0f766e",
      },
      {
        key: "void",
        label: isEn ? "Voided Vouchers" : "ប័ណ្ណមោឃៈ",
        value: totals.voidAmount,
        color: "#c8483a",
      },
    ],
    [totals, isEn],
  );

  const barItems = useMemo(
    () => [
      {
        key: "issued_amt",
        label: isEn ? "Issued Amount ($)" : "ទឹកប្រាក់ចេញ ($)",
        value: totals.issuedAmount,
        formattedValue: formatMoney(totals.issuedAmount),
        color: "#0f766e",
      },
      {
        key: "void_amt",
        label: isEn ? "Voided Amount ($)" : "ទឹកប្រាក់មោឃៈ ($)",
        value: totals.voidAmount,
        formattedValue: formatMoney(totals.voidAmount),
        color: "#c8483a",
      },
      {
        key: "issued_cnt",
        label: isEn ? "Issued Count" : "ចំនួនប័ណ្ណចេញ",
        value: totals.issuedCount,
        formattedValue: `${totals.issuedCount}`,
        color: "#0e7490",
      },
      {
        key: "void_cnt",
        label: isEn ? "Voided Count" : "ចំនួនប័ណ្ណមោឃៈ",
        value: totals.voidCount,
        formattedValue: `${totals.voidCount}`,
        color: "#b7791f",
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
    const issued = months.map(() => 0);
    const voided = months.map(() => 0);

    vouchers.forEach((v) => {
      const ym = getVoucherDate(v).slice(0, 7);
      const idx = months.indexOf(ym);
      if (idx !== -1) {
        const amt = getVoucherAmount(v);
        if (isVoidedVoucher(v)) voided[idx] += amt;
        else issued[idx] += amt;
      }
    });

    const sliceCount = trendRange === "6M" ? 6 : 12;
    const start = 12 - sliceCount;
    return {
      labels: MONTH_SHORT.slice(start),
      issued: issued.slice(start),
      voided: voided.slice(start),
    };
  }, [vouchers, yearFilter, now, trendRange]);

  const pieTotal = pieSegments.reduce(
    (s, item) => s + Math.max(0, item.value),
    0,
  );
  const barMax = Math.max(1, ...barItems.map((i) => i.value));

  function handleExportCsv() {
    const period = `${yearFilter || "ALL"}-${monthFilter || "ALL"}`;
    const isVoidTab = activeTab === "void";
    const sourceRows = isVoidTab ? voidRows : issuedRows;

    const headers = isVoidTab
      ? [
          "Voucher No",
          "Room",
          "Tenant",
          "Reference",
          "Date",
          "Void Reason",
          "Amount ($)",
          "Amount (KHR)",
        ]
      : [
          "Voucher No",
          "Room",
          "Tenant",
          "Reference",
          "Date",
          "Status",
          "Amount ($)",
          "Amount (KHR)",
        ];

    const rows = sourceRows.map((v) => {
      const amt = getVoucherAmount(v);
      const tenant =
        v.tenant_name_kh ||
        v.tenant_full_name ||
        v.tenant_name_en ||
        v.payee_name ||
        "";
      const base = [
        v.voucher_no || v.voucher_id || "",
        v.room_number || v.contract_id || "",
        tenant,
        getVoucherReference(v),
        getVoucherDate(v),
      ];
      if (isVoidTab) {
        base.push(v.void_reason || v.reason || v.notes || "");
      } else {
        base.push(v.status || "issued");
      }
      base.push(amt.toFixed(2), Math.round(amt * activeRate));
      return base;
    });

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
    a.download = `voucher-${activeTab}-report-${period}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const hasDateFilter = Boolean(yearFilter || monthFilter);

  return (
    <div className={`vrp ${isDark ? "dark" : ""}`}>
      <style>{css}</style>

      {/* Header */}
      <div className="vrp-head">
        <div className="vrp-title">
          <span className="vrp-title-ico">
            <FileSpreadsheet size={20} strokeWidth={1.9} />
          </span>
          <div>
            <h2>{isEn ? "Voucher Reports" : "របាយការណ៍ប័ណ្ណ"}</h2>
            <p>
              {isEn
                ? "Monthly voucher register and voided vouchers audit report"
                : "របាយការណ៍ប័ណ្ណចេញប្រចាំខែ និងបញ្ជីប័ណ្ណមោឃៈសម្រាប់ត្រួតពិនិត្យ"}
            </p>
          </div>
        </div>

        <div className="vrp-head-actions">
          <button
            type="button"
            className="vrp-btn"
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
          <button className="vrp-btn" onClick={handleExportCsv}>
            <Download size={15} />
            <span>CSV</span>
          </button>
          <button className="vrp-btn primary" onClick={() => window.print()}>
            <Printer size={15} />
            <span>{isEn ? "Print / PDF" : "ព្រីន / PDF"}</span>
          </button>
        </div>
      </div>

      {/* Report Tabs */}
      <div className="vrp-tabs">
        <button
          type="button"
          className={`vrp-tab ${activeTab === "register" ? "on" : ""}`}
          onClick={() => setActiveTab("register")}
        >
          <Receipt size={15} />
          <span>{isEn ? "Voucher Register" : "របាយការណ៍ប័ណ្ណចេញប្រចាំខែ"}</span>
        </button>
        <button
          type="button"
          className={`vrp-tab ${activeTab === "void" ? "on" : ""}`}
          onClick={() => setActiveTab("void")}
        >
          <Ban size={15} />
          <span>{isEn ? "Voided Vouchers" : "របាយការណ៍ប័ណ្ណមោឃៈ"}</span>
        </button>
      </div>

      {/* Filters */}
      <div className="vrp-filters">
        <div className="vrp-search">
          <Search size={15} />
          <input
            className="vrp-input"
            type="text"
            placeholder={
              isEn
                ? "Search voucher no, room, tenant, reference..."
                : "ស្វែងរកលេខប័ណ្ណ បន្ទប់ អ្នកជួល វិក្កយបត្រយោង..."
            }
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="vrp-date-group">
          <button
            type="button"
            className="vrp-btn vrp-btn-ico"
            onClick={() => stepMonth(-1)}
            title={isEn ? "Previous month" : "ខែមុន"}
          >
            <ChevronLeft size={15} />
          </button>

          <select
            className="vrp-select"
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
            className="vrp-select"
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
            className="vrp-btn vrp-btn-ico"
            onClick={() => stepMonth(1)}
            title={isEn ? "Next month" : "ខែបន្ទាប់"}
          >
            <ChevronRight size={15} />
          </button>

          {hasDateFilter && (
            <button
              type="button"
              className="vrp-btn"
              onClick={() => {
                setMonthFilter("");
                setYearFilter("");
              }}
            >
              <X size={14} />
            </button>
          )}
        </div>

        <button className="vrp-btn" onClick={fetchData} disabled={loading}>
          <RefreshCw size={14} className={loading ? "vrp-spin" : ""} />
          <span>{t("refresh")}</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="vrp-stats">
        <div className="vrp-box">
          <div className="vrp-box-body">
            <span>{isEn ? "Issued Vouchers" : "ប័ណ្ណចេញសរុប"}</span>
            <b>{loading ? "..." : totals.issuedCount}</b>
            <small>{isEn ? "active vouchers" : "ប័ណ្ណមានសុពលភាព"}</small>
          </div>
          <span className="vrp-box-ico sky">
            <Receipt size={19} />
          </span>
        </div>

        <div className="vrp-box">
          <div className="vrp-box-body">
            <span>{isEn ? "Issued Amount" : "ទឹកប្រាក់ប័ណ្ណចេញ"}</span>
            <b>{loading ? "..." : formatMoney(totals.issuedAmount)}</b>
            <small>≈ {formatKHR(totals.issuedAmount, activeRate)}</small>
          </div>
          <span className="vrp-box-ico teal">
            <DollarSign size={19} />
          </span>
        </div>

        <div className="vrp-box">
          <div className="vrp-box-body">
            <span>{isEn ? "Voided Vouchers" : "ប័ណ្ណមោឃៈ"}</span>
            <b>{loading ? "..." : totals.voidCount}</b>
            <small>{isEn ? "for review" : "សម្រាប់ត្រួតពិនិត្យ"}</small>
          </div>
          <span className="vrp-box-ico amber">
            <Ban size={19} />
          </span>
        </div>

        <div className="vrp-box">
          <div className="vrp-box-body">
            <span>{isEn ? "Voided Amount" : "ទឹកប្រាក់មោឃៈ"}</span>
            <b>{loading ? "..." : formatMoney(totals.voidAmount)}</b>
            <small>≈ {formatKHR(totals.voidAmount, activeRate)}</small>
          </div>
          <span className="vrp-box-ico coral">
            <Ban size={19} />
          </span>
        </div>
      </div>

      {/* Charts */}
      {showCharts && (
        <>
          <div className="vrp-charts">
            <div className="vrp-chart-card">
              <div className="vrp-chart-head">
                <h3>{isEn ? "Breakdown (Pie)" : "សមាមាត្រ (Pie Chart)"}</h3>
                <span>{isEn ? "Share" : "ភាគរយ"}</span>
              </div>
              <div className="vrp-chart-body">
                <DonutChart
                  key={activeTab}
                  segments={pieSegments}
                  centerLabel={isEn ? "Total" : "សរុប"}
                  centerValue={formatMoney(pieTotal)}
                />
                <div className="vrp-legend">
                  {pieSegments.map((seg) => {
                    const pct = pieTotal > 0 ? (seg.value / pieTotal) * 100 : 0;
                    return (
                      <div key={seg.key} className="vrp-legend-item">
                        <span className="vrp-legend-left">
                          <span
                            className="vrp-dot"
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

            <div className="vrp-chart-card">
              <div className="vrp-chart-head">
                <h3>{isEn ? "Comparison (Bar)" : "ប្រៀបធៀប (Bar Chart)"}</h3>
                <span>{yearFilter || "ALL"}</span>
              </div>
              <BarChart items={barItems} maxValue={barMax} />
            </div>
          </div>

          <div className="vrp-charts">
            <AreaTrendCard
              title={isEn ? "Issued Trend" : "និន្នាការប័ណ្ណចេញ"}
              icon={<TrendingUp size={16} />}
              values={trendSeries.issued}
              labels={trendSeries.labels}
              color="#0f766e"
              gradId="vrpIssuedGrad"
              range={trendRange}
              onRangeChange={setTrendRange}
              isEn={isEn}
            />
            <AreaTrendCard
              title={isEn ? "Void Trend" : "និន្នាការប័ណ្ណមោឃៈ"}
              icon={<TrendingDown size={16} />}
              values={trendSeries.voided}
              labels={trendSeries.labels}
              color="#c8483a"
              gradId="vrpVoidGrad"
              range={trendRange}
              onRangeChange={setTrendRange}
              isEn={isEn}
            />
          </div>
        </>
      )}

      {/* TAB 1: VOUCHER REGISTER */}
      {activeTab === "register" && (
        <div className="vrp-card">
          <div className="vrp-table-scroll">
            <table>
              <thead>
                <tr>
                  <SortableTh
                    label="voucher_no"
                    sortKey="voucher_no"
                    sortConfig={registerSort}
                    onSort={(k) => toggleSort(setRegisterSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Room" : "បន្ទប់"}
                    sortKey="room_number"
                    sortConfig={registerSort}
                    onSort={(k) => toggleSort(setRegisterSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Tenant" : "អ្នកជួល"}
                    sortKey="tenant"
                    sortConfig={registerSort}
                    onSort={(k) => toggleSort(setRegisterSort, k)}
                  />
                  <SortableTh
                    label={
                      isEn
                        ? "Invoice / Receipt Ref"
                        : "វិក្កយបត្រ / បង្កាន់ដៃយោង"
                    }
                    sortKey="ref"
                    sortConfig={registerSort}
                    onSort={(k) => toggleSort(setRegisterSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Date" : "កាលបរិច្ឆេទ"}
                    sortKey="date"
                    sortConfig={registerSort}
                    onSort={(k) => toggleSort(setRegisterSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Amount ($)" : "ទឹកប្រាក់ ($)"}
                    sortKey="amount"
                    sortConfig={registerSort}
                    onSort={(k) => toggleSort(setRegisterSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Amount (៛)" : "ទឹកប្រាក់ (៛)"}
                    sortKey="amount_khr"
                    sortConfig={registerSort}
                    onSort={(k) => toggleSort(setRegisterSort, k)}
                  />
                </tr>
              </thead>
              <tbody>
                {issuedRows.map((v) => {
                  const amt = getVoucherAmount(v);
                  const tenant =
                    v.tenant_name_kh ||
                    v.tenant_full_name ||
                    v.tenant_name_en ||
                    v.payee_name ||
                    "-";
                  return (
                    <tr key={v.voucher_id ?? v.voucher_no}>
                      <td style={{ fontWeight: 700, color: "var(--teal)" }}>
                        {v.voucher_no || `#${v.voucher_id}`}
                      </td>
                      <td style={{ fontWeight: 700 }}>
                        <span style={{ display: "inline-flex", gap: 5 }}>
                          <DoorOpen
                            size={14}
                            style={{ color: "var(--teal)" }}
                          />
                          {v.room_number ||
                            (v.contract_id ? `#${v.contract_id}` : "-")}
                        </span>
                      </td>
                      <td>{tenant}</td>
                      <td>{getVoucherReference(v)}</td>
                      <td>
                        <span style={{ display: "inline-flex", gap: 5 }}>
                          <CalendarDays
                            size={14}
                            style={{ color: "var(--muted)" }}
                          />
                          {getVoucherDate(v) || "-"}
                        </span>
                      </td>
                      <td className="vrp-money">{formatMoney(amt)}</td>
                      <td className="vrp-khr">{formatKHR(amt, activeRate)}</td>
                    </tr>
                  );
                })}
                {!loading && issuedRows.length === 0 && (
                  <tr>
                    <td colSpan={7} className="vrp-empty">
                      {isEn
                        ? "No issued vouchers found"
                        : "មិនមានប័ណ្ណចេញក្នុងកំឡុងពេលនេះ"}
                    </td>
                  </tr>
                )}
              </tbody>
              {issuedRows.length > 0 && (
                <tfoot>
                  <tr>
                    <td colSpan={5}>
                      {isEn
                        ? `Total (${totals.issuedCount} vouchers)`
                        : `សរុប (${totals.issuedCount} ប័ណ្ណ)`}
                    </td>
                    <td className="vrp-money">
                      {formatMoney(totals.issuedAmount)}
                    </td>
                    <td className="vrp-khr">
                      {formatKHR(totals.issuedAmount, activeRate)}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
          <div className="vrp-foot">
            <div className="vrp-rate-box">
              <span>
                {isEn
                  ? `Rate: $1 = ${activeRate.toLocaleString()} ៛`
                  : `អត្រាប្ដូរប្រាក់: $1 = ${activeRate.toLocaleString()} ៛`}
              </span>
              <span className="vrp-rate-override">
                <input
                  type="number"
                  min="1"
                  step="1"
                  className="vrp-rate-input"
                  placeholder={String(resolvedRate)}
                  value={customRate}
                  onChange={(e) => setCustomRate(e.target.value)}
                />
                {customRate && (
                  <button
                    type="button"
                    className="vrp-btn"
                    style={{
                      height: 30,
                      padding: "0 10px",
                      fontSize: ".76rem",
                    }}
                    onClick={() => setCustomRate("")}
                  >
                    {isEn ? "Reset" : "ដើម"}
                  </button>
                )}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: VOIDED VOUCHERS REPORT */}
      {activeTab === "void" && (
        <div className="vrp-card">
          <div className="vrp-table-scroll">
            <table>
              <thead>
                <tr>
                  <SortableTh
                    label="voucher_no"
                    sortKey="voucher_no"
                    sortConfig={voidSort}
                    onSort={(k) => toggleSort(setVoidSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Room" : "បន្ទប់"}
                    sortKey="room_number"
                    sortConfig={voidSort}
                    onSort={(k) => toggleSort(setVoidSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Tenant" : "អ្នកជួល"}
                    sortKey="tenant"
                    sortConfig={voidSort}
                    onSort={(k) => toggleSort(setVoidSort, k)}
                  />
                  <SortableTh
                    label={
                      isEn
                        ? "Invoice / Receipt Ref"
                        : "វិក្កយបត្រ / បង្កាន់ដៃយោង"
                    }
                    sortKey="ref"
                    sortConfig={voidSort}
                    onSort={(k) => toggleSort(setVoidSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Void / Issue Date" : "កាលបរិច្ឆេទ"}
                    sortKey="date"
                    sortConfig={voidSort}
                    onSort={(k) => toggleSort(setVoidSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Reason / Notes" : "មូលហេតុ"}
                    sortKey="reason"
                    sortConfig={voidSort}
                    onSort={(k) => toggleSort(setVoidSort, k)}
                  />
                  <th>{isEn ? "Status" : "ស្ថានភាព"}</th>
                  <SortableTh
                    label={isEn ? "Amount ($)" : "ទឹកប្រាក់ ($)"}
                    sortKey="amount"
                    sortConfig={voidSort}
                    onSort={(k) => toggleSort(setVoidSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Amount (៛)" : "ទឹកប្រាក់ (៛)"}
                    sortKey="amount_khr"
                    sortConfig={voidSort}
                    onSort={(k) => toggleSort(setVoidSort, k)}
                  />
                </tr>
              </thead>
              <tbody>
                {voidRows.map((v) => {
                  const amt = getVoucherAmount(v);
                  const tenant =
                    v.tenant_name_kh ||
                    v.tenant_full_name ||
                    v.tenant_name_en ||
                    v.payee_name ||
                    "-";
                  const reason = v.void_reason || v.reason || v.notes || "-";
                  return (
                    <tr key={v.voucher_id ?? v.voucher_no}>
                      <td style={{ fontWeight: 700, color: "var(--coral)" }}>
                        {v.voucher_no || `#${v.voucher_id}`}
                      </td>
                      <td style={{ fontWeight: 700 }}>
                        {v.room_number ||
                          (v.contract_id ? `#${v.contract_id}` : "-")}
                      </td>
                      <td>{tenant}</td>
                      <td>{getVoucherReference(v)}</td>
                      <td>{day(v.voided_at || getVoucherDate(v)) || "-"}</td>
                      <td>
                        <div className="vrp-clip vrp-muted" title={reason}>
                          {reason}
                        </div>
                      </td>
                      <td>
                        <span className="vrp-badge void">void</span>
                      </td>
                      <td style={{ fontWeight: 700, color: "var(--coral)" }}>
                        {formatMoney(amt)}
                      </td>
                      <td className="vrp-khr">{formatKHR(amt, activeRate)}</td>
                    </tr>
                  );
                })}
                {!loading && voidRows.length === 0 && (
                  <tr>
                    <td colSpan={9} className="vrp-empty">
                      {isEn
                        ? "No voided vouchers found"
                        : "មិនមានប័ណ្ណមោឃៈក្នុងកំឡុងពេលនេះ"}
                    </td>
                  </tr>
                )}
              </tbody>
              {voidRows.length > 0 && (
                <tfoot>
                  <tr>
                    <td colSpan={7}>
                      {isEn
                        ? `Total (${totals.voidCount} voided)`
                        : `សរុប (${totals.voidCount} ប័ណ្ណមោឃៈ)`}
                    </td>
                    <td style={{ color: "var(--coral)" }}>
                      {formatMoney(totals.voidAmount)}
                    </td>
                    <td className="vrp-khr">
                      {formatKHR(totals.voidAmount, activeRate)}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
          <div className="vrp-foot">
            <div className="vrp-rate-box">
              <span>
                {isEn
                  ? `Rate: $1 = ${activeRate.toLocaleString()} ៛`
                  : `អត្រាប្ដូរប្រាក់: $1 = ${activeRate.toLocaleString()} ៛`}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
