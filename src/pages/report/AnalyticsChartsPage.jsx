import { useEffect, useMemo, useState } from "react";
import toastr from "toastr";
import {
  BarChart3,
  Coins,
  CheckCircle2,
  BookOpenCheck,
  AlertTriangle,
  RefreshCw,
  Search,
  ChevronLeft,
  ChevronRight,
  X,
  Download,
  DoorOpen,
  Zap,
  Droplets,
  Wallet,
  TrendingUp,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { listInvoices } from "../../services/invoiceService";
import {
  listPayments,
  listDepositApplications,
} from "../../services/paymentService";
import { listVouchers } from "../../services/voucherService";
import { listExpenses } from "../../services/expenseService";
import {
  getCurrentUtilityPrice,
  listUtilityPrices,
} from "../../services/utilityPriceService";
import { getAnalyticsChartsReport } from "../../services/reportService";
import { useTranslate } from "../../utils/translate";

const DEFAULT_RATE = 4000;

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

const day = (d) => (d ? String(d).slice(0, 10) : "");

function num(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function formatMoney(v) {
  const n = num(v);
  const prefix = n < 0 ? "-" : "";
  return `${prefix}$${Math.abs(n).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatKHR(v, rate = DEFAULT_RATE) {
  const safeRate = num(rate) > 0 ? num(rate) : DEFAULT_RATE;
  const n = num(v);
  const prefix = n < 0 ? "-" : "";
  return `${prefix}${Math.round(Math.abs(n) * safeRate).toLocaleString("en-US")} ៛`;
}

function shiftYearMonth(ym, deltaMonths) {
  const [y, m] = String(ym || "")
    .split("-")
    .map(Number);
  if (!y || !m) return new Date().toISOString().slice(0, 7);
  const d = new Date(y, m - 1 + deltaMonths, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function isVoided(row) {
  const st = String(row?.status || row?.voucher_status || "")
    .trim()
    .toLowerCase();
  return (
    st === "void" ||
    st === "voided" ||
    st === "cancelled" ||
    st === "canceled" ||
    Boolean(row?.voided_at) ||
    Number(row?.is_void) === 1
  );
}

function getPaymentAmount(p) {
  return num(p?.amount ?? p?.paid_amount ?? p?.total_amount ?? 0);
}

function getDepositAppAmount(d) {
  return num(
    d?.amount ?? d?.applied_amount ?? d?.deposit_amount ?? d?.total_amount ?? 0,
  );
}

function getVoucherAmount(v) {
  return num(
    v?.amount ?? v?.total_amount ?? v?.paid_amount ?? v?.voucher_amount ?? 0,
  );
}

function extractInvoiceBreakdown(inv, fallbackPrice) {
  const total = num(inv?.total_amount);
  const rent = num(
    inv?.room_rent ??
      inv?.room_fee ??
      inv?.rent_amount ??
      inv?.base_rent ??
      inv?.monthly_rent,
  );

  const elecUsage = num(
    inv?.electric_usage ??
      inv?.electric_used ??
      inv?.electricity_usage ??
      (num(inv?.electric_curr) > num(inv?.electric_prev)
        ? num(inv?.electric_curr) - num(inv?.electric_prev)
        : 0),
  );
  const waterUsage = num(
    inv?.water_usage ??
      inv?.water_used ??
      (num(inv?.water_curr) > num(inv?.water_prev)
        ? num(inv?.water_curr) - num(inv?.water_prev)
        : 0),
  );

  const elecRate = num(inv?.electric_price ?? fallbackPrice?.electric_price);
  const waterRate = num(inv?.water_price ?? fallbackPrice?.water_price);

  const electric =
    inv?.electric_amount !== undefined ||
    inv?.electric_fee !== undefined ||
    inv?.electricity_amount !== undefined
      ? num(inv?.electric_amount ?? inv?.electric_fee ?? inv?.electricity_amount)
      : elecUsage * elecRate;

  const water =
    inv?.water_amount !== undefined || inv?.water_fee !== undefined
      ? num(inv?.water_amount ?? inv?.water_fee)
      : waterUsage * waterRate;

  const trash = num(inv?.trash_fee ?? fallbackPrice?.trash_fee);
  const wifi = num(inv?.wifi_fee ?? fallbackPrice?.wifi_fee);

  const hasParts =
    rent > 0 || electric > 0 || water > 0 || trash > 0 || wifi > 0;
  if (!hasParts) {
    return {
      rent: total,
      electric: 0,
      water: 0,
      trash: 0,
      wifi: 0,
      elecUsage,
      waterUsage,
    };
  }

  return {
    rent,
    electric,
    water,
    trash,
    wifi,
    elecUsage,
    waterUsage,
  };
}

function csvEscape(v) {
  return `"${String(v ?? "").replace(/"/g, '""')}"`;
}

function compareValues(a, b, dir = "asc") {
  const mult = dir === "desc" ? -1 : 1;
  if (typeof a === "number" && typeof b === "number") return (a - b) * mult;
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
        className={`rxp-th-btn ${active ? "on" : ""}`}
        onClick={() => onSort(sortKey)}
      >
        <span>{label}</span>
        <Icon size={13} />
      </button>
    </th>
  );
}

function MonthlyBarChart({ data, isEn, mode = "finance" }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const maxVal = useMemo(() => {
    let m = 1;
    data.forEach((d) => {
      if (mode === "utility") {
        m = Math.max(m, d.electric, d.water);
      } else {
        m = Math.max(m, d.billed, d.paid, d.voucher, num(d.expense));
      }
    });
    return m;
  }, [data, mode]);

  const width = 760;
  const height = 230;
  const padL = 50;
  const padR = 16;
  const padT = 14;
  const padB = 32;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const groupW = plotW / Math.max(1, data.length);
  const barW =
    mode === "utility"
      ? Math.max(7, Math.min(18, groupW / 3.2))
      : Math.max(4, Math.min(11, groupW / 5.2));

  const hovered = hoverIdx !== null ? data[hoverIdx] : null;

  return (
    <div className="rxp-chart-wrap">
      {mode === "finance" ? (
        <div className="rxp-legend">
          <span>
            <i style={{ background: "var(--sky)" }} />
            {isEn ? "Billed" : "វិក្កយបត្រ"}
          </span>
          <span>
            <i style={{ background: "var(--teal)" }} />
            {isEn ? "Paid + Dep" : "បានបង់+កក់"}
          </span>
          <span>
            <i style={{ background: "var(--amber)" }} />
            {isEn ? "Vouchers" : "ប័ណ្ណចំណាយ"}
          </span>
          <span>
            <i style={{ background: "var(--violet)" }} />
            {isEn ? "Expenses" : "ចំណាយទូទៅ"}
          </span>
        </div>
      ) : (
        <div className="rxp-legend">
          <span>
            <i style={{ background: "var(--amber)" }} />
            {isEn ? "Electric ($)" : "ភ្លើង ($)"}
          </span>
          <span>
            <i style={{ background: "var(--sky)" }} />
            {isEn ? "Water ($)" : "ទឹក ($)"}
          </span>
        </div>
      )}

      <div className="rxp-svg-box">
        <svg viewBox={`0 0 ${width} ${height}`} className="rxp-svg">
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const y = padT + plotH * (1 - t);
            return (
              <g key={t}>
                <line
                  x1={padL}
                  x2={width - padR}
                  y1={y}
                  y2={y}
                  className="rxp-grid-line"
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="rxp-axis-txt"
                >
                  ${Math.round(maxVal * t)}
                </text>
              </g>
            );
          })}

          {data.map((d, i) => {
            const cx = padL + i * groupW + groupW / 2;
            const baseDelay = `${i * 35}ms`;
            const isHovered = hoverIdx === i;
            const expVal = num(d.expense);

            return (
              <g
                key={d.month}
                onMouseEnter={() => setHoverIdx(i)}
                onMouseLeave={() => setHoverIdx(null)}
                style={{ cursor: "pointer" }}
              >
                <rect
                  x={padL + i * groupW}
                  y={padT}
                  width={groupW}
                  height={plotH}
                  className="rxp-hover-band"
                  fill={isHovered ? "rgba(15,118,110,.07)" : "transparent"}
                />

                {mode === "finance" ? (
                  <>
                    <rect
                      className={`rxp-bar ${isHovered ? "is-hovered" : ""}`}
                      style={{
                        animationDelay: baseDelay,
                        transformOrigin: `${cx - barW * 1.65}px ${padT + plotH}px`,
                      }}
                      x={cx - barW * 2.15}
                      y={padT + plotH - (d.billed / maxVal) * plotH}
                      width={barW}
                      height={(d.billed / maxVal) * plotH}
                      rx={2.5}
                      fill="var(--sky)"
                    />
                    <rect
                      className={`rxp-bar ${isHovered ? "is-hovered" : ""}`}
                      style={{
                        animationDelay: `${i * 35 + 45}ms`,
                        transformOrigin: `${cx - barW * 0.55}px ${padT + plotH}px`,
                      }}
                      x={cx - barW * 1.05}
                      y={padT + plotH - (d.paid / maxVal) * plotH}
                      width={barW}
                      height={(d.paid / maxVal) * plotH}
                      rx={2.5}
                      fill="var(--teal)"
                    />
                    <rect
                      className={`rxp-bar ${isHovered ? "is-hovered" : ""}`}
                      style={{
                        animationDelay: `${i * 35 + 90}ms`,
                        transformOrigin: `${cx + barW * 0.55}px ${padT + plotH}px`,
                      }}
                      x={cx + barW * 0.05}
                      y={padT + plotH - (d.voucher / maxVal) * plotH}
                      width={barW}
                      height={(d.voucher / maxVal) * plotH}
                      rx={2.5}
                      fill="var(--amber)"
                    />
                    <rect
                      className={`rxp-bar ${isHovered ? "is-hovered" : ""}`}
                      style={{
                        animationDelay: `${i * 35 + 135}ms`,
                        transformOrigin: `${cx + barW * 1.65}px ${padT + plotH}px`,
                      }}
                      x={cx + barW * 1.15}
                      y={padT + plotH - (expVal / maxVal) * plotH}
                      width={barW}
                      height={(expVal / maxVal) * plotH}
                      rx={2.5}
                      fill="var(--violet)"
                    />
                  </>
                ) : (
                  <>
                    <rect
                      className={`rxp-bar ${isHovered ? "is-hovered" : ""}`}
                      style={{
                        animationDelay: baseDelay,
                        transformOrigin: `${cx - barW * 0.6}px ${padT + plotH}px`,
                      }}
                      x={cx - barW * 1.1}
                      y={padT + plotH - (d.electric / maxVal) * plotH}
                      width={barW}
                      height={(d.electric / maxVal) * plotH}
                      rx={3}
                      fill="var(--amber)"
                    />
                    <rect
                      className={`rxp-bar ${isHovered ? "is-hovered" : ""}`}
                      style={{
                        animationDelay: `${i * 35 + 80}ms`,
                        transformOrigin: `${cx + barW * 0.6}px ${padT + plotH}px`,
                      }}
                      x={cx + barW * 0.1}
                      y={padT + plotH - (d.water / maxVal) * plotH}
                      width={barW}
                      height={(d.water / maxVal) * plotH}
                      rx={3}
                      fill="var(--sky)"
                    />
                  </>
                )}

                <text
                  x={cx}
                  y={height - 10}
                  textAnchor="middle"
                  className={`rxp-axis-txt ${isHovered ? "is-active" : ""}`}
                >
                  {d.month}
                </text>
              </g>
            );
          })}
        </svg>

        {hovered && (
          <div className="rxp-tooltip rxp-anim-pop">
            <b>{hovered.label}</b>
            {mode === "finance" ? (
              <>
                <div>
                  {isEn ? "Billed" : "វិក្កយបត្រ"}:{" "}
                  {formatMoney(hovered.billed)}
                </div>
                <div>
                  {isEn ? "Paid + Dep" : "បានបង់+កក់"}:{" "}
                  {formatMoney(hovered.paid)}
                </div>
                <div>
                  {isEn ? "Vouchers" : "ប័ណ្ណចំណាយ"}:{" "}
                  {formatMoney(hovered.voucher)}
                </div>
                <div>
                  {isEn ? "Expenses" : "ចំណាយទូទៅ"}:{" "}
                  {formatMoney(num(hovered.expense))}
                </div>
              </>
            ) : (
              <>
                <div>
                  {isEn ? "Electric" : "ភ្លើង"}: {formatMoney(hovered.electric)}
                  {hovered.elecUsage > 0
                    ? ` (${hovered.elecUsage.toFixed(0)} kWh)`
                    : ""}
                </div>
                <div>
                  {isEn ? "Water" : "ទឹក"}: {formatMoney(hovered.water)}
                  {hovered.waterUsage > 0
                    ? ` (${hovered.waterUsage.toFixed(0)} m³)`
                    : ""}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function DonutBreakdown({ segments, centerValue, centerLabel }) {
  const [activeKey, setActiveKey] = useState(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const total = segments.reduce((s, x) => s + num(x.value), 0);
  const r = 60;
  const c = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="rxp-donut-wrap">
      <svg viewBox="0 0 176 176" className="rxp-donut-svg">
        <circle
          cx="88"
          cy="88"
          r={r}
          fill="none"
          stroke="var(--line)"
          strokeWidth="20"
        />
        {total > 0 &&
          segments.map((seg) => {
            const len = (num(seg.value) / total) * c;
            const isHovered = activeKey === seg.key;
            const el = (
              <circle
                key={seg.key}
                cx="88"
                cy="88"
                r={r}
                fill="none"
                stroke={seg.color}
                strokeWidth={isHovered ? "24" : "20"}
                strokeDasharray={`${mounted ? len : 0} ${c}`}
                strokeDashoffset={-offset}
                transform="rotate(-90 88 88)"
                className="rxp-donut-seg"
                style={{
                  opacity: activeKey && !isHovered ? 0.45 : 1,
                }}
                onMouseEnter={() => setActiveKey(seg.key)}
                onMouseLeave={() => setActiveKey(null)}
              />
            );
            offset += len;
            return el;
          })}
        <text x="88" y="84" textAnchor="middle" className="rxp-donut-total">
          {centerValue}
        </text>
        <text x="88" y="103" textAnchor="middle" className="rxp-axis-txt">
          {centerLabel}
        </text>
      </svg>

      <div className="rxp-donut-list">
        {segments.map((seg) => {
          const pct =
            total > 0 ? Math.round((num(seg.value) / total) * 100) : 0;
          const isHovered = activeKey === seg.key;
          return (
            <div
              key={seg.key}
              className={`rxp-donut-row ${isHovered ? "is-hovered" : ""}`}
              onMouseEnter={() => setActiveKey(seg.key)}
              onMouseLeave={() => setActiveKey(null)}
            >
              <span
                className="rxp-donut-dot"
                style={{ background: seg.color }}
              />
              <span className="rxp-donut-name">{seg.label}</span>
              <b>{seg.displayValue ?? seg.value}</b>
              <small>{pct}%</small>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const css = `
.rxp {
  --bg: #f1f8f6; --card: #ffffff; --line: #d9e9e5; --soft: #eaf5f2;
  --section: #f7fbfa;
  --txt: #12413c; --muted: #6b8a85; --field: #ffffff;
  --teal: #0f766e; --teal-hover: #0b5f58; --teal-soft: #cdebe4;
  --sky: #0e7490; --sky-soft: #d3eef5;
  --amber: #b7791f; --amber-soft: #fbefd5;
  --coral: #c8483a; --coral-soft: #fbe3df;
  --violet: #6d5dfc; --violet-soft: rgba(109,93,252,.12);
  width: 100%; color: var(--txt); text-align: left;
  font-family: 'Kantumruy Pro', system-ui, sans-serif;
}
.rxp.dark {
  --bg: #122825; --card: #15302c; --line: #25483f; --soft: #1b3a35;
  --section: #122926;
  --txt: #e3f3ef; --muted: #8fb0a9; --field: #102824;
  --teal: #5eead4; --teal-hover: #99f6e4; --teal-soft: rgba(94,234,212,.15);
  --sky: #67e8f9; --sky-soft: rgba(103,232,249,.14);
  --amber: #fcd34d; --amber-soft: rgba(252,211,77,.14);
  --coral: #fca5a5; --coral-soft: rgba(252,165,165,.14);
  --violet: #a5b4fc; --violet-soft: rgba(165,180,252,.15);
}
.rxp *, .rxp *::before, .rxp *::after { box-sizing: border-box; }
.rxp h2, .rxp h3, .rxp p { color: var(--txt); margin: 0; text-align: left; }

/* Animations */
@keyframes rxp-fade-up {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes rxp-bar-grow {
  from { transform: scaleY(0); opacity: 0.25; }
  to { transform: scaleY(1); opacity: 1; }
}
@keyframes rxp-pop {
  from { opacity: 0; transform: translateY(-4px) scale(0.96); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes rxp-rot { to { transform: rotate(360deg); } }

.rxp-bar {
  animation: rxp-bar-grow 650ms cubic-bezier(0.22, 1, 0.36, 1) both;
  transition: filter 180ms ease, opacity 180ms ease;
}
.rxp-bar.is-hovered {
  filter: brightness(1.12);
}
.rxp-hover-band {
  transition: fill 180ms ease;
}
.rxp-anim-pop {
  animation: rxp-pop 160ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

.rxp-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 12px; }
.rxp-title { display: flex; align-items: center; gap: 10px; }
.rxp-title-ico { width: 36px; height: 36px; border-radius: 10px; flex: none; background: var(--teal-soft); color: var(--teal); display: grid; place-items: center; }
.rxp-title h2 { font-size: 1.12rem; font-weight: 700; line-height: 1.3; }
.rxp-title p { margin-top: 2px; font-size: .78rem; color: var(--muted); }

.rxp-filters { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; align-items: center; }
.rxp-search { position: relative; flex: 1 1 220px; }
.rxp-search svg { position: absolute; left: 11px; top: 50%; transform: translateY(-50%); color: var(--muted); pointer-events: none; }
.rxp-input { width: 100%; height: 34px; padding: 0 12px 0 34px; border-radius: 8px; border: 1px solid var(--line); background: var(--field); color: var(--txt); font: inherit; font-size: .84rem; }
.rxp-date-group { display: inline-flex; align-items: center; gap: 5px; }
.rxp-select { height: 34px; padding: 0 10px; border-radius: 8px; border: 1px solid var(--line); background: var(--field); color: var(--txt); font: inherit; font-size: .8rem; font-weight: 600; cursor: pointer; }
.rxp.dark .rxp-input, .rxp.dark .rxp-select { color-scheme: dark; }

.rxp-btn { display: inline-flex; align-items: center; justify-content: center; gap: 5px; height: 33px; padding: 0 12px; border-radius: 8px; border: 1px solid var(--line); background: var(--card); color: var(--txt); font: inherit; font-size: .79rem; font-weight: 600; cursor: pointer; transition: background 150ms ease, transform 120ms ease; }
.rxp-btn:active:not(:disabled) { transform: scale(0.97); }
.rxp-btn-ico { width: 32px; padding: 0; }
.rxp-btn:hover:not(:disabled) { background: var(--soft); }
.rxp-btn.primary { background: var(--teal); border-color: var(--teal); color: #fff; }
.rxp-btn.primary span { color: #fff; }
.rxp-btn.primary:hover:not(:disabled) { background: var(--teal-hover); border-color: var(--teal-hover); color: #fff; }
.rxp.dark .rxp-btn.primary, .rxp.dark .rxp-btn.primary span, .rxp.dark .rxp-btn.primary:hover:not(:disabled) { color: #06302b; }
.rxp-spin { animation: rxp-rot 1s linear infinite; }

.rxp-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin-bottom: 12px; }
.rxp-box {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding: 12px 14px; min-width: 0; background: var(--card);
  border: 1px solid var(--line); border-radius: 12px;
  animation: rxp-fade-up 420ms cubic-bezier(0.22, 1, 0.36, 1) both;
  transition: transform 180ms ease, box-shadow 180ms ease;
}
.rxp-box:hover { transform: translateY(-2px); box-shadow: 0 8px 18px rgba(18,65,60,.08); }
.rxp-box-body span { display: block; font-size: .76rem; color: var(--muted); margin-bottom: 2px; }
.rxp-box-body b { display: block; font-size: 1.05rem; font-weight: 700; color: var(--txt); }
.rxp-box-body small { display: block; font-size: .72rem; font-weight: 600; color: var(--teal); margin-top: 2px; }
.rxp-box-ico { width: 38px; height: 38px; border-radius: 10px; flex: none; display: grid; place-items: center; }
.rxp-box-ico.sky { background: var(--sky-soft); color: var(--sky); }
.rxp-box-ico.teal { background: var(--teal-soft); color: var(--teal); }
.rxp-box-ico.amber { background: var(--amber-soft); color: var(--amber); }
.rxp-box-ico.coral { background: var(--coral-soft); color: var(--coral); }
.rxp-box-ico.violet { background: var(--violet-soft); color: var(--violet); }

.rxp-grid-chart { display: grid; grid-template-columns: 1.65fr 1fr; gap: 12px; margin-bottom: 12px; }
.rxp-card {
  background: var(--card); border: 1px solid var(--line); border-radius: 12px;
  overflow: hidden; margin-bottom: 12px;
  animation: rxp-fade-up 480ms cubic-bezier(0.22, 1, 0.36, 1) both;
}
.rxp-card-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 14px; border-bottom: 1px solid var(--line); background: var(--section); }
.rxp-card-head h3 { font-size: .92rem; font-weight: 700; }
.rxp-card-head > div > span { font-size: .76rem; color: var(--muted); }

.rxp-chart-wrap { padding: 12px 14px; }
.rxp-legend { display: flex; flex-wrap: wrap; gap: 14px; font-size: .76rem; color: var(--muted); margin-bottom: 8px; }
.rxp-legend span { display: inline-flex; align-items: center; gap: 6px; }
.rxp-legend i { width: 10px; height: 10px; border-radius: 3px; display: inline-block; }
.rxp-svg-box { position: relative; }
.rxp-svg { width: 100%; height: auto; display: block; }
.rxp-grid-line { stroke: var(--line); stroke-dasharray: 3 3; }
.rxp-axis-txt { fill: var(--muted); font-size: 10px; font-weight: 600; transition: fill 150ms ease; }
.rxp-axis-txt.is-active { fill: var(--teal); font-weight: 800; }
.rxp-tooltip { position: absolute; right: 10px; top: 8px; background: var(--card); border: 1px solid var(--line); border-radius: 8px; padding: 8px 10px; font-size: .76rem; box-shadow: 0 6px 16px rgba(18,65,60,.12); pointer-events: none; }

.rxp-donut-wrap { display: flex; flex-wrap: wrap; align-items: center; gap: 16px; padding: 14px; }
.rxp-donut-svg { width: 148px; height: 148px; flex: none; }
.rxp-donut-seg {
  cursor: pointer;
  transition: stroke-dasharray 750ms cubic-bezier(0.22, 1, 0.36, 1), stroke-width 180ms ease, opacity 180ms ease;
}
.rxp-donut-total { fill: var(--txt); font-size: 19px; font-weight: 800; }
.rxp-donut-list { flex: 1 1 165px; display: flex; flex-direction: column; gap: 7px; }
.rxp-donut-row {
  display: flex; align-items: center; gap: 8px; font-size: .8rem;
  padding: 4px 6px; border-radius: 6px; cursor: pointer;
  transition: background 150ms ease, transform 150ms ease;
}
.rxp-donut-row.is-hovered { background: var(--soft); transform: translateX(3px); }
.rxp-donut-dot { width: 10px; height: 10px; border-radius: 50%; flex: none; }
.rxp-donut-name { flex: 1; color: var(--muted); }
.rxp-donut-row small { color: var(--muted); font-size: .73rem; }

.rxp-table-scroll { width: 100%; overflow-x: auto; }
.rxp table { width: max-content; min-width: 100%; border-collapse: separate; border-spacing: 0; font-size: .81rem; }
.rxp th { text-align: left; padding: 0; font-weight: 700; font-size: .75rem; color: var(--muted); background: var(--soft); white-space: nowrap; border-bottom: 1px solid var(--line); }
.rxp-th-btn {
  width: auto;
  padding: 9px 12px;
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
.rxp-th-btn svg { flex: none; opacity: 0.7; }
.rxp-th-btn.on { color: var(--teal); }
.rxp-th-btn.on svg { opacity: 1; }
.rxp td { padding: 9px 12px; border-bottom: 1px solid var(--line); vertical-align: middle; white-space: nowrap; background: var(--card); transition: background 140ms ease; }
.rxp tbody tr:hover td { background: var(--soft); }
.rxp tfoot td { padding: 10px 12px; font-weight: 700; background: var(--section); border-top: 2px solid var(--line); color: var(--txt); }
.rxp-money { font-weight: 700; color: var(--teal); }
.rxp-empty { text-align: center; color: var(--muted); padding: 24px 12px !important; }

@media (max-width: 1120px) {
  .rxp-grid-chart { grid-template-columns: 1fr; }
  .rxp-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 680px) {
  .rxp-stats { grid-template-columns: 1fr; }
}
`;

export default function AnalyticsChartsPage() {
  const { lang, t } = useTranslate("invoices");
  const isEn = lang === "en";
  const now = useMemo(() => new Date(), []);

  const [apiReport, setApiReport] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [payments, setPayments] = useState([]);
  const [depositApps, setDepositApps] = useState([]);
  const [vouchers, setVouchers] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [activePrice, setActivePrice] = useState(null);
  const [priceList, setPriceList] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [yearFilter, setYearFilter] = useState(() =>
    String(new Date().getFullYear()),
  );
  const [monthFilter, setMonthFilter] = useState("");
  const [roomSort, setRoomSort] = useState({ key: "billed", dir: "desc" });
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

  async function fetchApiReport(params = {}) {
    try {
      const res = await getAnalyticsChartsReport({
        year: params.year ?? (yearFilter || undefined),
        month: params.month ?? (monthFilter || undefined),
        search: params.search ?? (search.trim() || undefined),
      });
      const payload = res?.data?.data ?? res?.data ?? null;
      if (payload && typeof payload === "object" && payload.summary) {
        setApiReport(payload);
        return true;
      }
      setApiReport(null);
      return false;
    } catch {
      setApiReport(null);
      return false;
    }
  }

  async function fetchFallbackData() {
    const [invRes, payRes, depRes, vouRes, expRes, priceRes, listRes] =
      await Promise.allSettled([
        listInvoices(),
        listPayments(),
        listDepositApplications(),
        listVouchers(),
        listExpenses(),
        getCurrentUtilityPrice(),
        listUtilityPrices(),
      ]);

    const extract = (res, fallback = []) =>
      res.status === "fulfilled"
        ? (res.value?.data?.data ?? res.value?.data ?? res.value ?? fallback)
        : fallback;

    const invData = extract(invRes, []);
    const payData = extract(payRes, []);
    const depData = extract(depRes, []);
    const vouData = extract(vouRes, []);
    const expData = extract(expRes, []);
    const p = extract(priceRes, null);
    const l = extract(listRes, []);

    setInvoices(Array.isArray(invData) ? invData : []);
    setPayments(Array.isArray(payData) ? payData : []);
    setDepositApps(Array.isArray(depData) ? depData : []);
    setVouchers(Array.isArray(vouData) ? vouData : []);
    setExpenses(Array.isArray(expData) ? expData : []);
    setActivePrice(p && typeof p === "object" ? p : null);
    setPriceList(Array.isArray(l) ? l : []);
  }

  async function fetchData() {
    setLoading(true);
    try {
      const ok = await fetchApiReport();
      if (!ok) {
        await fetchFallbackData();
      }
    } catch (err) {
      toastr.error(err?.message || "Load failed", t("error"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const ok = await fetchApiReport({
        year: yearFilter || undefined,
        month: monthFilter || undefined,
        search: search.trim() || undefined,
      });
      if (!ok && active && invoices.length === 0) {
        await fetchFallbackData();
      }
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [yearFilter, monthFilter, search]);

  const activeRate = useMemo(() => {
    if (apiReport && num(apiReport.exchangeRate) > 0) {
      return num(apiReport.exchangeRate);
    }
    if (num(activePrice?.exchange_rate) > 0)
      return num(activePrice.exchange_rate);
    const found = priceList.find((p) => num(p?.exchange_rate) > 0);
    return found ? num(found.exchange_rate) : DEFAULT_RATE;
  }, [apiReport, activePrice, priceList]);

  const fallbackPrice = useMemo(
    () => activePrice || priceList[0] || null,
    [activePrice, priceList],
  );

  const availableYears = useMemo(() => {
    const set = new Set([String(now.getFullYear())]);
    if (apiReport?.year) set.add(String(apiReport.year));
    invoices.forEach((inv) => {
      const d = day(inv.billing_month || inv.due_date);
      if (d.length >= 4) set.add(d.slice(0, 4));
    });
    expenses.forEach((ex) => {
      const d = day(ex.expense_date);
      if (d.length >= 4) set.add(d.slice(0, 4));
    });
    return Array.from(set).sort((a, b) => Number(b) - Number(a));
  }, [apiReport, invoices, expenses, now]);

  function stepMonth(delta) {
    const base =
      yearFilter && monthFilter
        ? `${yearFilter}-${monthFilter}`
        : `${yearFilter || now.getFullYear()}-01`;
    const [ny, nm] = shiftYearMonth(base, delta).split("-");
    setYearFilter(ny);
    setMonthFilter(nm);
  }

  const paidByInvoice = useMemo(() => {
    const map = new Map();
    payments.forEach((p) => {
      if (isVoided(p)) return;
      const k = String(p.invoice_id ?? "");
      if (k) map.set(k, (map.get(k) || 0) + getPaymentAmount(p));
    });
    depositApps.forEach((d) => {
      if (isVoided(d)) return;
      const k = String(d.invoice_id ?? "");
      if (k) map.set(k, (map.get(k) || 0) + getDepositAppAmount(d));
    });
    return map;
  }, [payments, depositApps]);

  const filteredInvoices = useMemo(() => {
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

  const localSummary = useMemo(() => {
    let billed = 0;
    let paid = 0;
    let rent = 0;
    let electric = 0;
    let water = 0;
    let trash = 0;
    let wifi = 0;
    let elecUsage = 0;
    let waterUsage = 0;
    const roomSet = new Set();

    filteredInvoices.forEach((inv) => {
      const room = String(inv.room_number || inv.contract_id || "").trim();
      if (room) roomSet.add(room);

      const id = String(inv.invoice_id ?? "");
      const tot = num(inv.total_amount);
      const pd = paidByInvoice.has(id)
        ? paidByInvoice.get(id)
        : num(inv.paid_amount);

      const bd = extractInvoiceBreakdown(inv, fallbackPrice);
      billed += tot;
      paid += pd;
      rent += bd.rent;
      electric += bd.electric;
      water += bd.water;
      trash += bd.trash;
      wifi += bd.wifi;
      elecUsage += bd.elecUsage;
      waterUsage += bd.waterUsage;
    });

    const voucherTotal = vouchers
      .filter((v) => {
        if (isVoided(v)) return false;
        const d = day(v.voucher_date || v.issue_date || v.created_at || "");
        if (yearFilter && d.slice(0, 4) !== yearFilter) return false;
        if (monthFilter && d.slice(5, 7) !== monthFilter) return false;
        return true;
      })
      .reduce((s, v) => s + getVoucherAmount(v), 0);

    const expenseTotal = expenses
      .filter((ex) => {
        const d = day(ex.expense_date);
        if (yearFilter && d.slice(0, 4) !== yearFilter) return false;
        if (monthFilter && d.slice(5, 7) !== monthFilter) return false;
        return true;
      })
      .reduce((s, ex) => s + num(ex.amount), 0);

    const balance = Math.max(0, billed - paid);
    const collectionRate =
      billed > 0 ? Math.min(100, (paid / billed) * 100) : 0;

    return {
      roomsCount: roomSet.size,
      invoicesCount: filteredInvoices.length,
      billed,
      paid,
      voucherTotal,
      expenseTotal,
      netProfit: paid - expenseTotal,
      balance,
      collectionRate,
      rent,
      electric,
      water,
      trash,
      wifi,
      electricUsed: elecUsage,
      waterUsed: waterUsage,
    };
  }, [
    filteredInvoices,
    paidByInvoice,
    vouchers,
    expenses,
    yearFilter,
    monthFilter,
    fallbackPrice,
  ]);

  const summary = useMemo(() => {
    const base = apiReport?.summary || localSummary;
    const expTotal =
      base.expenseTotal !== undefined
        ? num(base.expenseTotal)
        : num(localSummary.expenseTotal);
    const netProfit =
      base.netProfit !== undefined
        ? num(base.netProfit)
        : num(base.paid) - expTotal;
    return {
      ...base,
      expenseTotal: expTotal,
      netProfit,
    };
  }, [apiReport, localSummary]);

  const monthlySeries = useMemo(() => {
    if (
      Array.isArray(apiReport?.monthlySeries) &&
      apiReport.monthlySeries.length
    ) {
      return apiReport.monthlySeries.map((m) => ({
        ...m,
        expense: num(m.expense),
      }));
    }
    const targetYear = yearFilter || String(now.getFullYear());
    return MONTHS.map((m) => {
      const ym = `${targetYear}-${m.value}`;
      let billed = 0;
      let paid = 0;
      let electric = 0;
      let water = 0;
      let elecUsage = 0;
      let waterUsage = 0;

      invoices.forEach((inv) => {
        if (day(inv.billing_month).slice(0, 7) !== ym) return;
        const id = String(inv.invoice_id ?? "");
        billed += num(inv.total_amount);
        paid += paidByInvoice.has(id)
          ? paidByInvoice.get(id)
          : num(inv.paid_amount);
        const bd = extractInvoiceBreakdown(inv, fallbackPrice);
        electric += bd.electric;
        water += bd.water;
        elecUsage += bd.elecUsage;
        waterUsage += bd.waterUsage;
      });

      const voucher = vouchers
        .filter(
          (v) =>
            !isVoided(v) &&
            day(v.voucher_date || v.issue_date || v.created_at || "").slice(
              0,
              7,
            ) === ym,
        )
        .reduce((s, v) => s + getVoucherAmount(v), 0);

      const expense = expenses
        .filter((ex) => day(ex.expense_date).slice(0, 7) === ym)
        .reduce((s, ex) => s + num(ex.amount), 0);

      return {
        month: m.value,
        label: `${m.value}/${targetYear}`,
        billed,
        paid,
        voucher,
        expense,
        electric,
        water,
        elecUsage,
        waterUsage,
      };
    });
  }, [
    apiReport,
    invoices,
    paidByInvoice,
    vouchers,
    expenses,
    yearFilter,
    now,
    fallbackPrice,
  ]);

  const statusSegments = useMemo(() => {
    const labelMap = {
      paid: { label: isEn ? "Paid" : "បានបង់គ្រប់", color: "var(--teal)" },
      partial: { label: isEn ? "Partial" : "បង់ខ្លះ", color: "var(--amber)" },
      unpaid: { label: isEn ? "Unpaid" : "មិនទាន់បង់", color: "var(--coral)" },
    };

    if (Array.isArray(apiReport?.statusRatio)) {
      return apiReport.statusRatio.map((s) => ({
        key: s.key,
        label: labelMap[s.key]?.label || s.key,
        value: num(s.value),
        color: labelMap[s.key]?.color || "var(--teal)",
      }));
    }

    let paidCnt = 0;
    let partialCnt = 0;
    let unpaidCnt = 0;
    filteredInvoices.forEach((inv) => {
      const tot = num(inv.total_amount);
      const id = String(inv.invoice_id ?? "");
      const pd = paidByInvoice.has(id)
        ? paidByInvoice.get(id)
        : num(inv.paid_amount);
      if (tot > 0 && pd >= tot - 0.01) paidCnt += 1;
      else if (pd > 0) partialCnt += 1;
      else unpaidCnt += 1;
    });

    return [
      {
        key: "paid",
        label: labelMap.paid.label,
        value: paidCnt,
        color: labelMap.paid.color,
      },
      {
        key: "partial",
        label: labelMap.partial.label,
        value: partialCnt,
        color: labelMap.partial.color,
      },
      {
        key: "unpaid",
        label: labelMap.unpaid.label,
        value: unpaidCnt,
        color: labelMap.unpaid.color,
      },
    ];
  }, [apiReport, filteredInvoices, paidByInvoice, isEn]);

  const componentSegments = useMemo(
    () => [
      {
        key: "rent",
        label: isEn ? "Room Rent" : "ថ្លៃឈ្នួល",
        value: num(summary.rent),
        displayValue: formatMoney(summary.rent),
        color: "var(--teal)",
      },
      {
        key: "electric",
        label: isEn ? "Electric" : "ភ្លើង",
        value: num(summary.electric),
        displayValue: formatMoney(summary.electric),
        color: "var(--amber)",
      },
      {
        key: "water",
        label: isEn ? "Water" : "ទឹក",
        value: num(summary.water),
        displayValue: formatMoney(summary.water),
        color: "var(--sky)",
      },
      {
        key: "other",
        label: isEn ? "Trash & Wi-Fi" : "សំរាម & Wi-Fi",
        value: num(summary.trash) + num(summary.wifi),
        displayValue: formatMoney(num(summary.trash) + num(summary.wifi)),
        color: "var(--coral)",
      },
      {
        key: "expenses",
        label: isEn ? "General Expenses" : "ចំណាយទូទៅ",
        value: num(summary.expenseTotal),
        displayValue: formatMoney(summary.expenseTotal),
        color: "var(--violet)",
      },
    ],
    [summary, isEn],
  );

  const roomRows = useMemo(() => {
    let list;
    if (Array.isArray(apiReport?.rooms)) {
      list = apiReport.rooms.map((r) => ({
        room: r.room,
        tenant: r.tenant,
        invoices: num(r.invoices),
        rent: num(r.rent),
        electric: num(r.electric),
        water: num(r.water),
        otherFee: num(r.otherFee),
        billed: num(r.billed),
        paid: num(r.paid),
        balance: num(r.balance),
      }));
    } else {
      const map = new Map();
      filteredInvoices.forEach((inv) => {
        const room = String(inv.room_number || inv.contract_id || "-").trim();
        const tenant =
          inv.tenant_name_kh ||
          inv.tenant_full_name ||
          inv.tenant_name_en ||
          "-";
        const id = String(inv.invoice_id ?? "");
        const tot = num(inv.total_amount);
        const pd = paidByInvoice.has(id)
          ? paidByInvoice.get(id)
          : num(inv.paid_amount);
        const bd = extractInvoiceBreakdown(inv, fallbackPrice);

        const cur = map.get(room) || {
          room,
          tenant,
          invoices: 0,
          rent: 0,
          electric: 0,
          water: 0,
          otherFee: 0,
          billed: 0,
          paid: 0,
          balance: 0,
        };
        cur.invoices += 1;
        cur.rent += bd.rent;
        cur.electric += bd.electric;
        cur.water += bd.water;
        cur.otherFee += bd.trash + bd.wifi;
        cur.billed += tot;
        cur.paid += pd;
        cur.balance += Math.max(0, tot - pd);
        map.set(room, cur);
      });
      list = Array.from(map.values());
    }

    return [...list].sort((a, b) =>
      compareValues(a[roomSort.key], b[roomSort.key], roomSort.dir),
    );
  }, [apiReport, filteredInvoices, paidByInvoice, roomSort, fallbackPrice]);

  const roomTotals = useMemo(
    () =>
      roomRows.reduce(
        (acc, r) => {
          acc.invoices += r.invoices;
          acc.rent += r.rent;
          acc.electric += r.electric;
          acc.water += r.water;
          acc.otherFee += r.otherFee;
          acc.billed += r.billed;
          acc.paid += r.paid;
          acc.balance += r.balance;
          return acc;
        },
        {
          invoices: 0,
          rent: 0,
          electric: 0,
          water: 0,
          otherFee: 0,
          billed: 0,
          paid: 0,
          balance: 0,
        },
      ),
    [roomRows],
  );

  function handleExportCsv() {
    const headers = [
      "Room",
      "Tenant",
      "Invoices",
      "Rent ($)",
      "Electric ($)",
      "Water ($)",
      "Trash & Wi-Fi ($)",
      "Billed ($)",
      "Paid ($)",
      "Balance ($)",
    ];
    const rows = roomRows.map((r) => [
      r.room,
      r.tenant,
      r.invoices,
      r.rent.toFixed(2),
      r.electric.toFixed(2),
      r.water.toFixed(2),
      r.otherFee.toFixed(2),
      r.billed.toFixed(2),
      r.paid.toFixed(2),
      r.balance.toFixed(2),
    ]);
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
    a.download = `analytics-charts-full-${yearFilter || "ALL"}-${monthFilter || "ALL"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className={`rxp ${isDark ? "dark" : ""}`}>
      <style>{css}</style>

      <div className="rxp-head">
        <div className="rxp-title">
          <span className="rxp-title-ico">
            <BarChart3 size={18} strokeWidth={1.9} />
          </span>
          <div>
            <h2>
              {isEn
                ? "Analytics Charts"
                : "ក្រាហ្វិកវិភាគពេញលេញ (Analytics Charts)"}
            </h2>
            <p>
              {isEn
                ? "Rooms, collection rate, billing vs collections vs vouchers vs expenses, electric & water usage, and room breakdown"
                : "ចំនួនបន្ទប់ អត្រាប្រមូលប្រាក់ វិក្កយបត្រ-ទូទាត់-ប័ណ្ណ-ចំណាយទូទៅ ទឹក-ភ្លើង និងសង្ខេបតាមបន្ទប់"}
            </p>
          </div>
        </div>

        <button className="rxp-btn primary" onClick={handleExportCsv}>
          <Download size={14} />
          <span>CSV</span>
        </button>
      </div>

      <div className="rxp-filters">
        <div className="rxp-search">
          <Search size={14} />
          <input
            className="rxp-input"
            type="text"
            placeholder={
              isEn
                ? "Search invoice, room, tenant..."
                : "ស្វែងរកវិក្កយបត្រ បន្ទប់ អ្នកជួល..."
            }
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="rxp-date-group">
          <button
            type="button"
            className="rxp-btn rxp-btn-ico"
            onClick={() => stepMonth(-1)}
          >
            <ChevronLeft size={14} />
          </button>
          <select
            className="rxp-select"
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
            className="rxp-select"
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
            className="rxp-btn rxp-btn-ico"
            onClick={() => stepMonth(1)}
          >
            <ChevronRight size={14} />
          </button>
          {(yearFilter || monthFilter) && (
            <button
              type="button"
              className="rxp-btn"
              onClick={() => {
                setYearFilter("");
                setMonthFilter("");
              }}
            >
              <X size={13} />
            </button>
          )}
        </div>

        <button className="rxp-btn" onClick={fetchData} disabled={loading}>
          <RefreshCw size={13} className={loading ? "rxp-spin" : ""} />
          <span>{t("refresh")}</span>
        </button>
      </div>

      {/* Row 1 KPI: Financial */}
      <div className="rxp-stats">
        <div className="rxp-box" style={{ animationDelay: "0ms" }}>
          <div className="rxp-box-body">
            <span>{isEn ? "Billed Total" : "សរុបវិក្កយបត្រ"}</span>
            <b>{loading ? "..." : formatMoney(summary.billed)}</b>
            <small>≈ {formatKHR(summary.billed, activeRate)}</small>
          </div>
          <span className="rxp-box-ico sky">
            <Coins size={18} />
          </span>
        </div>

        <div className="rxp-box" style={{ animationDelay: "60ms" }}>
          <div className="rxp-box-body">
            <span>{isEn ? "Paid + Deposits" : "បានបង់ + កក់"}</span>
            <b>{loading ? "..." : formatMoney(summary.paid)}</b>
            <small>
              {isEn ? "Collection" : "ប្រមូលបាន"}{" "}
              {num(summary.collectionRate).toFixed(1)}%
            </small>
          </div>
          <span className="rxp-box-ico teal">
            <CheckCircle2 size={18} />
          </span>
        </div>

        <div className="rxp-box" style={{ animationDelay: "120ms" }}>
          <div className="rxp-box-body">
            <span>{isEn ? "Vouchers Total" : "ប័ណ្ណចំណាយ"}</span>
            <b>{loading ? "..." : formatMoney(summary.voucherTotal)}</b>
            <small>≈ {formatKHR(summary.voucherTotal, activeRate)}</small>
          </div>
          <span className="rxp-box-ico amber">
            <BookOpenCheck size={18} />
          </span>
        </div>

        <div className="rxp-box" style={{ animationDelay: "180ms" }}>
          <div className="rxp-box-body">
            <span>{isEn ? "Balance Due" : "នៅសល់"}</span>
            <b>{loading ? "..." : formatMoney(summary.balance)}</b>
            <small>≈ {formatKHR(summary.balance, activeRate)}</small>
          </div>
          <span className="rxp-box-ico coral">
            <AlertTriangle size={18} />
          </span>
        </div>
      </div>

      {/* Row 2 KPI: General Expenses, Net Profit, Rooms, Electric & Water */}
      <div className="rxp-stats">
        <div className="rxp-box" style={{ animationDelay: "220ms" }}>
          <div className="rxp-box-body">
            <span>{isEn ? "General Expenses" : "ចំណាយទូទៅ"}</span>
            <b>{loading ? "..." : formatMoney(summary.expenseTotal)}</b>
            <small>≈ {formatKHR(summary.expenseTotal, activeRate)}</small>
          </div>
          <span className="rxp-box-ico violet">
            <Wallet size={18} />
          </span>
        </div>

        <div className="rxp-box" style={{ animationDelay: "260ms" }}>
          <div className="rxp-box-body">
            <span>{isEn ? "Net Profit" : "ចំណេញសុទ្ធ"}</span>
            <b
              style={{
                color:
                  num(summary.netProfit) >= 0
                    ? "var(--teal)"
                    : "var(--coral)",
              }}
            >
              {loading ? "..." : formatMoney(summary.netProfit)}
            </b>
            <small>≈ {formatKHR(summary.netProfit, activeRate)}</small>
          </div>
          <span
            className={`rxp-box-ico ${
              num(summary.netProfit) >= 0 ? "teal" : "coral"
            }`}
          >
            <TrendingUp size={18} />
          </span>
        </div>

        <div className="rxp-box" style={{ animationDelay: "300ms" }}>
          <div className="rxp-box-body">
            <span>{isEn ? "Electric Total" : "សរុបថ្លៃភ្លើង"}</span>
            <b>{loading ? "..." : formatMoney(summary.electric)}</b>
            <small>
              {num(summary.electricUsed) > 0
                ? `${num(summary.electricUsed).toLocaleString("en-US")} kWh`
                : `≈ ${formatKHR(summary.electric, activeRate)}`}
            </small>
          </div>
          <span className="rxp-box-ico amber">
            <Zap size={18} />
          </span>
        </div>

        <div className="rxp-box" style={{ animationDelay: "340ms" }}>
          <div className="rxp-box-body">
            <span>{isEn ? "Water / Rooms" : "សរុបទឹក / បន្ទប់"}</span>
            <b>{loading ? "..." : formatMoney(summary.water)}</b>
            <small>
              {summary.roomsCount} {isEn ? "rooms" : "បន្ទប់"} ·{" "}
              {summary.invoicesCount} {isEn ? "inv" : "វិក្ក."}
            </small>
          </div>
          <span className="rxp-box-ico sky">
            <Droplets size={18} />
          </span>
        </div>
      </div>

      {/* Charts Row 1: Finance + Status */}
      <div className="rxp-grid-chart">
        <div className="rxp-card" style={{ animationDelay: "120ms" }}>
          <div className="rxp-card-head">
            <div>
              <h3>
                {isEn
                  ? "Monthly Comparison"
                  : "ប្រៀបធៀបវិក្កយបត្រ ទូទាត់ ប័ណ្ណ និងចំណាយទូទៅ"}
              </h3>
              <span>{yearFilter || now.getFullYear()}</span>
            </div>
          </div>
          <MonthlyBarChart
            key={`fin-${yearFilter}-${monthFilter}`}
            data={monthlySeries}
            isEn={isEn}
            mode="finance"
          />
        </div>

        <div className="rxp-card" style={{ animationDelay: "180ms" }}>
          <div className="rxp-card-head">
            <div>
              <h3>
                {isEn ? "Invoice Status Ratio" : "សមាមាត្រស្ថានភាពវិក្កយបត្រ"}
              </h3>
              <span>
                {summary.roomsCount} {isEn ? "rooms" : "បន្ទប់"}
              </span>
            </div>
          </div>
          <DonutBreakdown
            key={`st-${yearFilter}-${monthFilter}-${summary.invoicesCount}`}
            segments={statusSegments}
            centerValue={summary.invoicesCount}
            centerLabel={isEn ? "Invoices" : "វិក្កយបត្រ"}
          />
        </div>
      </div>

      {/* Charts Row 2: Electric & Water + Revenue Breakdown */}
      <div className="rxp-grid-chart">
        <div className="rxp-card" style={{ animationDelay: "240ms" }}>
          <div className="rxp-card-head">
            <div>
              <h3>
                {isEn
                  ? "Electric & Water Trend"
                  : "ក្រាហ្វិកទឹក និងភ្លើងប្រចាំខែ"}
              </h3>
              <span>{yearFilter || now.getFullYear()}</span>
            </div>
          </div>
          <MonthlyBarChart
            key={`util-${yearFilter}-${monthFilter}`}
            data={monthlySeries}
            isEn={isEn}
            mode="utility"
          />
        </div>

        <div className="rxp-card" style={{ animationDelay: "300ms" }}>
          <div className="rxp-card-head">
            <div>
              <h3>
                {isEn
                  ? "Billing & Expense Composition"
                  : "សមាមាត្រចំណូល និងចំណាយទូទៅ"}
              </h3>
              <span>$1 = {activeRate.toLocaleString("en-US")} ៛</span>
            </div>
          </div>
          <DonutBreakdown
            key={`comp-${yearFilter}-${monthFilter}-${summary.billed}-${summary.expenseTotal}`}
            segments={componentSegments}
            centerValue={formatMoney(
              num(summary.billed) + num(summary.expenseTotal),
            )}
            centerLabel={isEn ? "Total" : "សរុប"}
          />
        </div>
      </div>

      {/* Room Breakdown Table */}
      <div className="rxp-card" style={{ animationDelay: "360ms" }}>
        <div className="rxp-card-head">
          <div>
            <h3>
              {isEn
                ? "Room Breakdown"
                : "សង្ខេបតាមបន្ទប់ (ទឹក ភ្លើង ឈ្នួល នៅសល់)"}
            </h3>
            <span>
              {roomRows.length} {isEn ? "rooms" : "បន្ទប់"}
            </span>
          </div>
        </div>
        <div className="rxp-table-scroll">
          <table>
            <thead>
              <tr>
                <SortableTh
                  label={isEn ? "Room" : "បន្ទប់"}
                  sortKey="room"
                  sortConfig={roomSort}
                  onSort={(k) =>
                    setRoomSort((p) => ({
                      key: k,
                      dir: p.key === k && p.dir === "asc" ? "desc" : "asc",
                    }))
                  }
                />
                <SortableTh
                  label={isEn ? "Tenant" : "អ្នកជួល"}
                  sortKey="tenant"
                  sortConfig={roomSort}
                  onSort={(k) =>
                    setRoomSort((p) => ({
                      key: k,
                      dir: p.key === k && p.dir === "asc" ? "desc" : "asc",
                    }))
                  }
                />
                <SortableTh
                  label={isEn ? "Inv" : "វិក្ក."}
                  sortKey="invoices"
                  sortConfig={roomSort}
                  onSort={(k) =>
                    setRoomSort((p) => ({
                      key: k,
                      dir: p.key === k && p.dir === "asc" ? "desc" : "asc",
                    }))
                  }
                />
                <SortableTh
                  label={isEn ? "Rent" : "ឈ្នួល"}
                  sortKey="rent"
                  sortConfig={roomSort}
                  onSort={(k) =>
                    setRoomSort((p) => ({
                      key: k,
                      dir: p.key === k && p.dir === "asc" ? "desc" : "asc",
                    }))
                  }
                />
                <SortableTh
                  label={isEn ? "Electric" : "ភ្លើង"}
                  sortKey="electric"
                  sortConfig={roomSort}
                  onSort={(k) =>
                    setRoomSort((p) => ({
                      key: k,
                      dir: p.key === k && p.dir === "asc" ? "desc" : "asc",
                    }))
                  }
                />
                <SortableTh
                  label={isEn ? "Water" : "ទឹក"}
                  sortKey="water"
                  sortConfig={roomSort}
                  onSort={(k) =>
                    setRoomSort((p) => ({
                      key: k,
                      dir: p.key === k && p.dir === "asc" ? "desc" : "asc",
                    }))
                  }
                />
                <SortableTh
                  label={isEn ? "Other" : "សំរាម/Wi-Fi"}
                  sortKey="otherFee"
                  sortConfig={roomSort}
                  onSort={(k) =>
                    setRoomSort((p) => ({
                      key: k,
                      dir: p.key === k && p.dir === "asc" ? "desc" : "asc",
                    }))
                  }
                />
                <SortableTh
                  label={isEn ? "Billed" : "សរុប"}
                  sortKey="billed"
                  sortConfig={roomSort}
                  onSort={(k) =>
                    setRoomSort((p) => ({
                      key: k,
                      dir: p.key === k && p.dir === "asc" ? "desc" : "asc",
                    }))
                  }
                />
                <SortableTh
                  label={isEn ? "Paid" : "បានបង់"}
                  sortKey="paid"
                  sortConfig={roomSort}
                  onSort={(k) =>
                    setRoomSort((p) => ({
                      key: k,
                      dir: p.key === k && p.dir === "asc" ? "desc" : "asc",
                    }))
                  }
                />
                <SortableTh
                  label={isEn ? "Balance" : "នៅសល់"}
                  sortKey="balance"
                  sortConfig={roomSort}
                  onSort={(k) =>
                    setRoomSort((p) => ({
                      key: k,
                      dir: p.key === k && p.dir === "asc" ? "desc" : "asc",
                    }))
                  }
                />
              </tr>
            </thead>
            <tbody>
              {roomRows.map((r) => (
                <tr key={r.room}>
                  <td style={{ fontWeight: 700 }}>{r.room}</td>
                  <td>{r.tenant}</td>
                  <td>{r.invoices}</td>
                  <td>{formatMoney(r.rent)}</td>
                  <td>{formatMoney(r.electric)}</td>
                  <td>{formatMoney(r.water)}</td>
                  <td>{formatMoney(r.otherFee)}</td>
                  <td>{formatMoney(r.billed)}</td>
                  <td className="rxp-money">{formatMoney(r.paid)}</td>
                  <td
                    style={{
                      fontWeight: 700,
                      color: r.balance > 0 ? "var(--coral)" : "var(--teal)",
                    }}
                  >
                    {formatMoney(r.balance)}
                  </td>
                </tr>
              ))}
              {!loading && roomRows.length === 0 && (
                <tr>
                  <td colSpan={10} className="rxp-empty">
                    {isEn ? "No chart data" : "មិនមានទិន្នន័យក្រាហ្វិក"}
                  </td>
                </tr>
              )}
            </tbody>
            {roomRows.length > 0 && (
              <tfoot>
                <tr>
                  <td colSpan={2}>{isEn ? "Total" : "សរុប"}</td>
                  <td>{roomTotals.invoices}</td>
                  <td>{formatMoney(roomTotals.rent)}</td>
                  <td>{formatMoney(roomTotals.electric)}</td>
                  <td>{formatMoney(roomTotals.water)}</td>
                  <td>{formatMoney(roomTotals.otherFee)}</td>
                  <td>{formatMoney(roomTotals.billed)}</td>
                  <td className="rxp-money">{formatMoney(roomTotals.paid)}</td>
                  <td style={{ color: "var(--coral)" }}>
                    {formatMoney(roomTotals.balance)}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
}