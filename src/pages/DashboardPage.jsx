import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  LayoutDashboard,
  DoorOpen,
  FileText,
  Receipt,
  CreditCard,
  Wallet,
  TrendingUp,
  TrendingDown,
  RefreshCw,
  ArrowRight,
  Scale,
  Percent,
  Printer,
} from "lucide-react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { Bar, Doughnut } from "react-chartjs-2";
import { listRooms } from "../services/roomService";
import { listContracts } from "../services/contractService";
import { listInvoices } from "../services/invoiceService";
import { listPayments } from "../services/paymentService";
import { listExpenses } from "../services/expenseService";
import { listTenantRoomDetails } from "../services/tenantRoomDetailService";
import { getCurrentUtilityPrice } from "../services/utilityPriceService";
import { useTranslate } from "../utils/translate";
import InvoiceModal from "../components/InvoiceModal";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
);

const DEFAULT_RATE = 4000;

function formatCurrency(val) {
  const num = Number(val || 0);
  return `$${num.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatKHR(val, rate = DEFAULT_RATE) {
  const safeRate = Number(rate) > 0 ? Number(rate) : DEFAULT_RATE;
  const num = Number(val || 0);
  return `${Math.round(num * safeRate).toLocaleString("en-US")} ៛`;
}

function safeText(val, fallback = "-") {
  if (val === null || val === undefined || val === "") return fallback;
  if (typeof val === "object") {
    return val.name ?? val.title ?? val.room_number ?? JSON.stringify(val);
  }
  return String(val);
}

function resolveInvoiceStatus(inv) {
  const total = Number(inv?.total_amount ?? 0);
  const paid = Number(inv?.paid_amount ?? 0);
  const remaining =
    inv?.remaining_amount !== undefined && inv?.remaining_amount !== null
      ? Number(inv.remaining_amount)
      : total - paid;

  const raw = String(inv?.payment_status ?? inv?.status ?? "")
    .trim()
    .toLowerCase();

  if (raw === "paid" || (total > 0 && remaining <= 0)) return "paid";
  if (raw === "partial" || (paid > 0 && remaining > 0)) return "partial";
  if (raw === "overdue") return "overdue";
  return "unpaid";
}

function formatRoomLabel(inv, isEn) {
  const rawRoom = inv?.room_number ?? inv?.room_id;
  if (rawRoom !== null && rawRoom !== undefined && rawRoom !== "") {
    const str = String(rawRoom).trim();
    if (/^(បន្ទប់|room)\b/i.test(str)) return str;
    return `${isEn ? "Room" : "បន្ទប់"} ${str}`;
  }
  return `${isEn ? "Contract" : "កិច្ចសន្យា"} #${safeText(inv?.contract_id)}`;
}

const INVOICE_STATUS_LABEL = {
  paid: { label: "បានបង់", en: "Paid", cls: "paid" },
  unpaid: { label: "មិនទាន់បង់", en: "Unpaid", cls: "unpaid" },
  partial: { label: "បង់ខ្លះ", en: "Partial", cls: "other" },
  overdue: { label: "ហួសកំណត់", en: "Overdue", cls: "bad" },
};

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
    <svg className="db-gauge" viewBox="0 0 80 80" aria-hidden="true">
      <circle cx="40" cy="40" r="37" className="db-bezel" />
      <circle
        cx="40"
        cy="40"
        r={R}
        fill="none"
        className="db-track"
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
          className="db-tick"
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
        className="db-hub"
        stroke={color}
        strokeWidth="1.4"
      />
      <text x="40" y="67" textAnchor="middle" className="db-pct">
        {Math.round(p * 100)}%
      </text>
    </svg>
  );
}

const css = `
.db {
  --bg: #f1f8f6; --card: #ffffff; --line: #d9e9e5; --soft: #eaf5f2;
  --txt: #12413c; --muted: #6b8a85;
  --teal: #0f766e; --teal-hover: #0b5f58; --teal-soft: #cdebe4;
  --sky: #0e7490; --sky-soft: #d3eef5;
  --amber: #b7791f; --amber-soft: #fbefd5;
  --coral: #c8483a; --coral-soft: #fbe3df;
  --track: #e2ece9; --bezel: #f5faf8;
  --shadow: 0 4px 14px -10px rgba(18,65,60,.18), 0 1px 2px rgba(18,65,60,.04);
  width: 100%; color: var(--txt); text-align: left;
  font-family: 'Kantumruy Pro', system-ui, sans-serif;
}
.db.dark {
  --bg: #122825; --card: #15302c; --line: #25483f; --soft: #1b3a35;
  --txt: #e3f3ef; --muted: #8fb0a9;
  --teal: #5eead4; --teal-hover: #99f6e4; --teal-soft: rgba(94,234,212,.15);
  --sky: #67e8f9; --sky-soft: rgba(103,232,249,.14);
  --amber: #fcd34d; --amber-soft: rgba(252,211,77,.14);
  --coral: #fca5a5; --coral-soft: rgba(252,165,165,.14);
  --track: #25483f; --bezel: #102824;
  --shadow: 0 8px 20px -12px rgba(0,0,0,.55);
}
.db *, .db *::before, .db *::after { box-sizing: border-box; }
.db h1, .db h2, .db h3, .db p { color: inherit; text-align: left; margin: 0; }
.db button, .db select { font-family: inherit; }

/* header */
.db-top {
  display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center;
  gap: 10px; margin-bottom: 14px;
}
.db-top-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.db-select {
  height: 36px; padding: 0 10px; border-radius: 9px;
  border: 1px solid var(--line); background: var(--card); color: var(--txt);
  font-size: .84rem; font-weight: 600;
}
.db-title { display: flex; align-items: center; gap: 11px; }
.db-title-ico {
  width: 38px; height: 38px; border-radius: 11px; flex: none;
  background: var(--teal-soft); color: var(--teal); display: grid; place-items: center;
}
.db-title h1 { font-size: 1.2rem; font-weight: 700; line-height: 1.3; }
.db-crumb { font-size: .8rem; color: var(--muted); margin-top: 2px; }
.db-crumb b { color: var(--teal); font-weight: 600; }

.db-btn {
  display: inline-flex; align-items: center; gap: 7px; height: 36px; padding: 0 13px;
  border-radius: 9px; border: 1px solid var(--teal); background: var(--teal); color: #fff;
  font-size: .86rem; font-weight: 600; cursor: pointer;
  transition: background .15s ease, border-color .15s ease, opacity .15s ease;
}
.db.dark .db-btn { color: #06302b; }
.db-btn:hover:not(:disabled) { background: var(--teal-hover); border-color: var(--teal-hover); }
.db-btn:disabled { opacity: .65; cursor: default; }
.db-btn:focus-visible, .db a:focus-visible { outline: 2px solid var(--teal); outline-offset: 2px; }
.db-spin { animation: db-rot .9s linear infinite; }
@keyframes db-rot { to { transform: rotate(360deg); } }

.db-err {
  background: var(--coral-soft); color: var(--coral); border: 1px solid var(--line);
  border-radius: 10px; padding: 10px 14px; margin-bottom: 14px; font-size: .86rem; font-weight: 500;
}

/* gauge cards */
.db-gauges {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px; margin-bottom: 12px;
}
.db-gcard {
  display: flex; align-items: center; gap: 12px; padding: 12px 14px;
  border-radius: 14px; text-decoration: none; color: inherit; min-width: 0;
  background: var(--card); border: 1px solid var(--line); box-shadow: var(--shadow);
  transition: transform .16s ease, border-color .16s ease;
}
.db-gcard:hover { transform: translateY(-1px); border-color: var(--c); }
.db-gcard.t-teal { --c: var(--teal); --cs: var(--teal-soft); }
.db-gcard.t-sky { --c: var(--sky); --cs: var(--sky-soft); }
.db-gcard.t-amber { --c: var(--amber); --cs: var(--amber-soft); }
.db-gcard.t-coral { --c: var(--coral); --cs: var(--coral-soft); }

.db-gauge { width: 70px; height: 70px; flex: none; }
.db-bezel { fill: var(--bezel); stroke: var(--line); stroke-width: 1; }
.db-track { stroke: var(--track); }
.db-tick { stroke: var(--muted); opacity: .45; }
.db-hub { fill: var(--card); }
.db-pct { font-size: 8.5px; font-weight: 700; fill: var(--muted); font-family: inherit; }

.db-gbody { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.db-glabel { font-size: .92rem; font-weight: 700; color: var(--txt); line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.db-gval { font-size: .96rem; font-weight: 700; color: var(--c); line-height: 1.25; }
.db-gsub { font-size: .78rem; color: var(--muted); line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.db-gico {
  width: 38px; height: 38px; border-radius: 11px; flex: none; align-self: center;
  background: var(--cs); color: var(--c); display: grid; place-items: center;
  transition: transform .16s ease;
}
.db-gcard:hover .db-gico { transform: translateX(2px); }

/* money cards */
.db-money {
  display: grid; grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px; margin-bottom: 12px;
}
.db-mcard {
  display: flex; align-items: center; gap: 12px; padding: 12px 14px;
  border-radius: 14px; background: var(--card); border: 1px solid var(--line);
  box-shadow: var(--shadow); min-width: 0;
}
.db-mico {
  width: 38px; height: 38px; border-radius: 11px; flex: none;
  display: grid; place-items: center;
}
.db-mico.teal { background: var(--teal-soft); color: var(--teal); }
.db-mico.coral { background: var(--coral-soft); color: var(--coral); }
.db-mico.net { background: var(--teal); color: #fff; }
.db.dark .db-mico.net { color: #06302b; }
.db-mico.net.neg { background: var(--coral); }
.db-mbody { min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.db-mbody span { font-size: .78rem; color: var(--muted); font-weight: 500; }
.db-mbody b { font-size: 1.18rem; font-weight: 700; line-height: 1.2; word-break: break-word; }
.db-mbody b.pos { color: var(--teal); }
.db-mbody b.neg { color: var(--coral); }
.db-khr-sub {
  display: block;
  margin-top: 2px;
  font-size: .78rem !important;
  color: var(--teal) !important;
  font-weight: 600 !important;
}

/* charts & cards */
.db-row {
  display: grid; grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 12px; margin-bottom: 12px;
}
.db-span8 { grid-column: span 8; }
.db-span4 { grid-column: span 4; }
.db-card {
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  box-shadow: var(--shadow); min-width: 0; overflow: hidden;
}
.db-card-h {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding: 10px 14px; border-bottom: 1px solid var(--line); background: var(--soft);
}
.db-card-h h3 { display: flex; align-items: center; gap: 7px; font-size: .9rem; font-weight: 700; }
.db-card-b { padding: 12px 14px; }
.db-link {
  color: var(--teal); text-decoration: none; font-size: .82rem; font-weight: 600;
  display: inline-flex; align-items: center; gap: 4px;
}
.db-link:hover { text-decoration: underline; }

.db-donut { position: relative; height: 230px; }
.db-donut-c {
  position: absolute; left: 0; right: 0; top: 0; bottom: 38px; pointer-events: none;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
}
.db-donut-c b { font-size: 1.35rem; line-height: 1.1; }
.db-donut-c span { font-size: .74rem; color: var(--muted); }

/* table */
.db-wrap { overflow-x: auto; }
.db-table {
  width: 100%;
  table-layout: fixed;
  border-collapse: collapse;
  font-size: .86rem;
  min-width: 880px;
}
.db-table th {
  text-align: left;
  padding: 9px 14px;
  font-size: .78rem;
  font-weight: 600;
  color: var(--muted);
  background: var(--soft);
  border-bottom: 1px solid var(--line);
  white-space: nowrap;
}
.db-table td {
  padding: 10px 14px;
  border-bottom: 1px solid var(--line);
  vertical-align: middle;
  overflow: hidden;
  text-overflow: ellipsis;
}
.db-table td:first-child,
.db-table th:first-child {
  white-space: nowrap;
}
.db-table tbody tr:last-child td { border-bottom: 0; }
.db-table tbody tr:hover td { background: var(--soft); }
.db-sub-txt { display: block; font-size: .76rem; color: var(--muted); margin-top: 2px; }
.db-khr-cell { color: var(--teal); font-weight: 600; white-space: nowrap; }
.db-badge {
  display: inline-flex; align-items: center; gap: 5px; padding: 2px 10px;
  border-radius: 999px; font-size: .76rem; font-weight: 600; white-space: nowrap;
}
.db-badge::before { content: ''; width: 5px; height: 5px; border-radius: 50%; background: currentColor; }
.db-badge.paid { background: var(--teal-soft); color: var(--teal); }
.db-badge.unpaid { background: var(--amber-soft); color: var(--amber); }
.db-badge.other { background: var(--sky-soft); color: var(--sky); }
.db-badge.bad { background: var(--coral-soft); color: var(--coral); }
.db-ico-btn {
  width: 30px; height: 30px; display: inline-grid; place-items: center;
  border-radius: 8px; border: 1px solid var(--line); background: var(--card);
  color: var(--muted); cursor: pointer;
}
.db-ico-btn:hover { background: var(--soft); color: var(--teal); border-color: var(--teal); }
.db-empty { text-align: center; color: var(--muted); padding: 26px 14px !important; font-size: .84rem; }
.db-skel {
  display: inline-block; height: 1em; width: 6ch; border-radius: 6px; vertical-align: middle;
  background: linear-gradient(90deg, rgba(128,128,128,.2) 25%, rgba(128,128,128,.1) 50%, rgba(128,128,128,.2) 75%);
  background-size: 200% 100%; animation: db-sh 1.2s infinite;
}
@keyframes db-sh { to { background-position: -200% 0; } }

@media (max-width: 1180px) { .db-gauges { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 960px) {
  .db-money { grid-template-columns: 1fr; }
  .db-span8, .db-span4 { grid-column: span 12; }
  .db-table th, .db-table td { padding: 9px 10px; }
}
@media (max-width: 560px) { .db-gauges { grid-template-columns: 1fr; } }
@media (prefers-reduced-motion: reduce) {
  .db *, .db-gcard { animation: none !important; transition: none !important; }
}
`;

export default function DashboardPage() {
  const { lang } = useTranslate();
  const isEn = lang === "en";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currencyView, setCurrencyView] = useState("both"); // both | usd | khr
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [payments, setPayments] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [tenantRoomDetails, setTenantRoomDetails] = useState([]);
  const [activePrice, setActivePrice] = useState(null);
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

  async function fetchDashboardData() {
    setLoading(true);
    setError("");
    try {
      const results = await Promise.allSettled([
        listRooms(),
        listContracts(),
        listInvoices(),
        listPayments(),
        listExpenses(),
        listTenantRoomDetails(),
        getCurrentUtilityPrice(),
      ]);

      const extractList = (res) => {
        if (res.status !== "fulfilled") return [];
        const raw = res.value;
        const candidate =
          raw?.data?.data ??
          raw?.data?.items ??
          raw?.data?.invoices ??
          raw?.data?.rows ??
          raw?.items ??
          raw?.invoices ??
          raw?.rows ??
          raw?.data ??
          raw ??
          [];
        return Array.isArray(candidate) ? candidate : [];
      };

      const rawPrice =
        results[6].status === "fulfilled"
          ? (results[6].value?.data?.data ??
            results[6].value?.data ??
            results[6].value ??
            null)
          : null;

      setRooms(extractList(results[0]));
      setContracts(extractList(results[1]));
      setInvoices(extractList(results[2]));
      setPayments(extractList(results[3]));
      setExpenses(extractList(results[4]));
      setTenantRoomDetails(extractList(results[5]));
      setActivePrice(
        rawPrice && typeof rawPrice === "object" ? rawPrice : null,
      );
    } catch (err) {
      setError(
        err.message ||
          (isEn
            ? "Failed to load dashboard data"
            : "មិនអាចទាញទិន្នន័យ Dashboard បានទេ"),
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchDashboardData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeExchangeRate =
    Number(activePrice?.exchange_rate) > 0
      ? Number(activePrice.exchange_rate)
      : DEFAULT_RATE;

  function handlePrintInvoice(inv) {
    const invId = Number(inv?.id ?? inv?.invoice_id);
    const fullRow = tenantRoomDetails.find(
      (r) =>
        (invId && Number(r.invoice_id) === invId) ||
        (r.invoice_no && inv.invoice_no && r.invoice_no === inv.invoice_no),
    );
    setSelectedInvoice(fullRow ? { ...inv, ...fullRow } : inv);
  }

  const stats = useMemo(() => {
    const totalRooms = rooms.length;
    const occupiedRooms = rooms.filter(
      (r) => String(r.status || "").toLowerCase() === "occupied",
    ).length;
    const availableRooms = rooms.filter(
      (r) => String(r.status || "").toLowerCase() === "available",
    ).length;

    const activeContracts = contracts.filter(
      (c) =>
        Boolean(c.is_active) ||
        String(c.status || "").toLowerCase() === "active",
    ).length;

    const paidInvoices = invoices.filter(
      (inv) => resolveInvoiceStatus(inv) === "paid",
    ).length;
    const unpaidInvoicesCount = invoices.length - paidInvoices;

    const paymentTotal = payments.reduce((sum, p) => {
      const raw = p?.amount_paid ?? p?.paid_amount ?? p?.amount ?? 0;
      return sum + Number(raw || 0);
    }, 0);

    const invoicePaidTotal = invoices.reduce((sum, inv) => {
      const total = Number(inv?.total_amount ?? 0);
      const status = resolveInvoiceStatus(inv);
      const paid =
        inv?.paid_amount !== undefined && inv?.paid_amount !== null
          ? Number(inv.paid_amount)
          : status === "paid"
            ? total
            : 0;
      return sum + Math.max(0, paid);
    }, 0);

    const totalPaid = paymentTotal > 0 ? paymentTotal : invoicePaidTotal;
    const totalExpenses = expenses.reduce(
      (sum, ex) => sum + Number(ex.amount || 0),
      0,
    );
    const netBalance = totalPaid - totalExpenses;

    const pct = (a, b) => (b ? (a / b) * 100 : 0);

    return {
      totalRooms,
      occupiedRooms,
      availableRooms,
      activeContracts,
      paidInvoices,
      unpaidInvoicesCount,
      totalPaid,
      totalExpenses,
      netBalance,
      occupancyRate: pct(occupiedRooms, totalRooms),
      contractRate: pct(activeContracts, contracts.length),
      collectionRate: pct(paidInvoices, invoices.length),
      expenseRatio: Math.min(100, pct(totalExpenses, totalPaid)),
    };
  }, [rooms, contracts, invoices, payments, expenses]);

  const monthlyChartData = useMemo(() => {
    const monthMap = new Map();
    const ensureMonth = (key) => {
      if (!monthMap.has(key)) monthMap.set(key, { income: 0, expense: 0 });
      return monthMap.get(key);
    };

    const hasPaymentDates = payments.some((p) => p?.paid_at || p?.created_at);
    if (payments.length > 0 && hasPaymentDates) {
      payments.forEach((p) => {
        const dateStr = p.paid_at || p.created_at;
        const key = dateStr ? String(dateStr).slice(0, 7) : "Unknown";
        const raw = p?.amount_paid ?? p?.paid_amount ?? p?.amount ?? 0;
        ensureMonth(key).income += Number(raw || 0);
      });
    } else {
      invoices.forEach((inv) => {
        const status = resolveInvoiceStatus(inv);
        const total = Number(inv?.total_amount ?? 0);
        const paid =
          inv?.paid_amount !== undefined && inv?.paid_amount !== null
            ? Number(inv.paid_amount)
            : status === "paid"
              ? total
              : 0;
        if (paid > 0) {
          const key = inv.billing_month
            ? String(inv.billing_month).slice(0, 7)
            : "Unknown";
          ensureMonth(key).income += paid;
        }
      });
    }

    expenses.forEach((ex) => {
      const dateStr = ex.expense_date || ex.created_at;
      const key = dateStr ? String(dateStr).slice(0, 7) : "Unknown";
      ensureMonth(key).expense += Number(ex.amount || 0);
    });

    const labels = Array.from(monthMap.keys()).sort();
    const factor = currencyView === "khr" ? activeExchangeRate : 1;
    const unit = currencyView === "khr" ? "៛" : "$";
    const incomeColor = isDark ? "#5eead4" : "#0f766e";
    const expenseColor = isDark ? "#fca5a5" : "#c8483a";

    return {
      labels: labels.length ? labels : [isEn ? "No Data" : "គ្មានទិន្នន័យ"],
      datasets: [
        {
          label: isEn ? `Income Collected (${unit})` : `ចំណូលបានទទួល (${unit})`,
          data: labels.length
            ? labels.map((m) => monthMap.get(m).income * factor)
            : [0],
          backgroundColor: incomeColor,
          borderRadius: 6,
          maxBarThickness: 34,
        },
        {
          label: isEn ? `Expenses (${unit})` : `ចំណាយ (${unit})`,
          data: labels.length
            ? labels.map((m) => monthMap.get(m).expense * factor)
            : [0],
          backgroundColor: expenseColor,
          borderRadius: 6,
          maxBarThickness: 34,
        },
      ],
    };
  }, [
    payments,
    invoices,
    expenses,
    isDark,
    isEn,
    currencyView,
    activeExchangeRate,
  ]);

  const roomStatusChartData = useMemo(() => {
    const otherRooms = Math.max(
      stats.totalRooms - stats.occupiedRooms - stats.availableRooms,
      0,
    );
    return {
      labels: isEn
        ? ["Occupied", "Available", "Maintenance / Other"]
        : ["កំពុងជួល", "ទំនេរ", "ជួសជុល / ផ្សេងៗ"],
      datasets: [
        {
          data: [stats.occupiedRooms, stats.availableRooms, otherRooms],
          backgroundColor: [
            isDark ? "#67e8f9" : "#0e7490",
            isDark ? "#5eead4" : "#0f766e",
            isDark ? "#fcd34d" : "#b7791f",
          ],
          borderWidth: 0,
        },
      ],
    };
  }, [
    stats.totalRooms,
    stats.occupiedRooms,
    stats.availableRooms,
    isDark,
    isEn,
  ]);

  const tickColor = isDark ? "#8fb0a9" : "#6b8a85";
  const gridColor = isDark ? "rgba(255,255,255,.08)" : "rgba(18,65,60,.08)";
  const legend = (position) => ({
    position,
    labels: {
      color: isDark ? "#e3f3ef" : "#12413c",
      usePointStyle: true,
      boxWidth: 8,
      font: { family: "Kantumruy Pro", size: 11.5 },
    },
  });

  const val = (v) => (loading ? <span className="db-skel" /> : v);

  const renderMoney = (amount) => {
    if (currencyView === "khr") return formatKHR(amount, activeExchangeRate);
    if (currencyView === "usd") return formatCurrency(amount);
    return (
      <>
        {formatCurrency(amount)}
        <span className="db-khr-sub">
          {formatKHR(amount, activeExchangeRate)}
        </span>
      </>
    );
  };

  const gauges = [
    {
      title: isEn ? "Occupied Rooms" : "បន្ទប់កំពុងជួល",
      value: `${stats.occupiedRooms} / ${stats.totalRooms}`,
      sub: isEn
        ? `${stats.availableRooms} available`
        : `ទំនេរ ${stats.availableRooms} បន្ទប់`,
      pct: stats.occupancyRate,
      color: isDark ? "#5eead4" : "#0f766e",
      icon: DoorOpen,
      tone: "teal",
      to: "/rooms",
    },
    {
      title: isEn ? "Active Contracts" : "កិច្ចសន្យាដំណើរការ",
      value: `${stats.activeContracts} / ${contracts.length}`,
      sub: isEn ? "Total contracts" : "កិច្ចសន្យាសរុប",
      pct: stats.contractRate,
      color: isDark ? "#67e8f9" : "#0e7490",
      icon: FileText,
      tone: "sky",
      to: "/contracts",
    },
    {
      title: isEn ? "Paid Invoices" : "វិក្កយបត្របានបង់",
      value: `${stats.paidInvoices} / ${invoices.length}`,
      sub: isEn
        ? `${stats.unpaidInvoicesCount} unpaid`
        : `មិនទាន់បង់ ${stats.unpaidInvoicesCount}`,
      pct: stats.collectionRate,
      color: isDark ? "#fcd34d" : "#b7791f",
      icon: Receipt,
      tone: "amber",
      to: "/invoices",
    },
    {
      title: isEn ? "Expense vs Income" : "ចំណាយធៀបនឹងចំណូល",
      value:
        currencyView === "khr"
          ? formatKHR(stats.totalExpenses, activeExchangeRate)
          : formatCurrency(stats.totalExpenses),
      sub: isEn
        ? `From ${expenses.length} txns`
        : `ពី ${expenses.length} ប្រតិបត្តិការ`,
      pct: stats.expenseRatio,
      color: isDark ? "#fca5a5" : "#c8483a",
      icon: Wallet,
      tone: "coral",
      to: "/expenses",
    },
  ];

  const netPositive = stats.netBalance >= 0;
  const occRounded = Math.round(stats.occupancyRate);

  return (
    <div className={`db ${isDark ? "dark" : ""}`}>
      <style>{css}</style>

      {/* Header */}
      <div className="db-top">
        <div className="db-title">
          <span className="db-title-ico">
            <LayoutDashboard size={19} strokeWidth={1.9} />
          </span>
          <div>
            <h1>{isEn ? "Dashboard" : "ផ្ទាំងគ្រប់គ្រង"}</h1>
            <div className="db-crumb">
              <b>{isEn ? "Home" : "ទំព័រដើម"}</b> /{" "}
              {isEn ? "Dashboard" : "Dashboard"}
            </div>
          </div>
        </div>

        <div className="db-top-actions">
          <select
            className="db-select"
            value={currencyView}
            onChange={(e) => setCurrencyView(e.target.value)}
            title={isEn ? "Currency" : "រូបិយប័ណ្ណ"}
          >
            <option value="both">{isEn ? "USD + KHR" : "ដុល្លារ + រៀល"}</option>
            <option value="usd">{isEn ? "USD ($)" : "ដុល្លារ ($)"}</option>
            <option value="khr">{isEn ? "KHR (៛)" : "លុយខ្មែរ (៛)"}</option>
          </select>

          <button
            className="db-btn"
            onClick={fetchDashboardData}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? "db-spin" : ""} />
            <span>
              {loading
                ? isEn
                  ? "Loading..."
                  : "កំពុងទាញ..."
                : isEn
                  ? "Refresh"
                  : "ធ្វើបច្ចុប្បន្នភាព"}
            </span>
          </button>
        </div>
      </div>

      {error && <div className="db-err">{error}</div>}

      {/* Gauge cards */}
      <div className="db-gauges">
        {gauges.map((g) => {
          const Icon = g.icon;
          return (
            <Link key={g.title} to={g.to} className={`db-gcard t-${g.tone}`}>
              <Gauge percent={loading ? 0 : g.pct} color={g.color} />
              <div className="db-gbody">
                <span className="db-glabel">{g.title}</span>
                <b className="db-gval">{val(g.value)}</b>
                <span className="db-gsub">{g.sub}</span>
              </div>
              <span className="db-gico">
                <Icon size={17} />
              </span>
            </Link>
          );
        })}
      </div>

      {/* Money cards */}
      <div className="db-money">
        <div className="db-mcard">
          <span className="db-mico teal">
            <CreditCard size={18} />
          </span>
          <div className="db-mbody">
            <span>{isEn ? "Total Income" : "ចំណូលបានទទួល"}</span>
            <b>{val(renderMoney(stats.totalPaid))}</b>
          </div>
        </div>

        <div className="db-mcard">
          <span className="db-mico coral">
            <Wallet size={18} />
          </span>
          <div className="db-mbody">
            <span>{isEn ? "Total Expenses" : "ចំណាយសរុប"}</span>
            <b>{val(renderMoney(stats.totalExpenses))}</b>
          </div>
        </div>

        <div className="db-mcard">
          <span className={`db-mico net ${netPositive ? "" : "neg"}`}>
            {netPositive ? (
              <TrendingUp size={18} />
            ) : (
              <TrendingDown size={18} />
            )}
          </span>
          <div className="db-mbody">
            <span>
              <Scale
                size={12}
                style={{ verticalAlign: "-1px", marginRight: 4 }}
              />
              {isEn ? "Net Balance" : "សមតុល្យសុទ្ធ"}
            </span>
            <b className={netPositive ? "pos" : "neg"}>
              {val(renderMoney(stats.netBalance))}
            </b>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="db-row">
        <div className="db-card db-span8">
          <div className="db-card-h">
            <h3>
              <TrendingUp size={16} style={{ color: "var(--teal)" }} />
              {isEn
                ? "Monthly Income vs Expenses"
                : "ប្រៀបធៀបចំណូល និងចំណាយតាមខែ"}
            </h3>
          </div>
          <div className="db-card-b">
            <div style={{ height: 230 }}>
              <Bar
                data={monthlyChartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: legend("top") },
                  scales: {
                    x: {
                      ticks: { color: tickColor },
                      grid: { display: false },
                    },
                    y: {
                      ticks: { color: tickColor },
                      grid: { color: gridColor },
                      beginAtZero: true,
                    },
                  },
                }}
              />
            </div>
          </div>
        </div>

        <div className="db-card db-span4">
          <div className="db-card-h">
            <h3>
              <DoorOpen size={16} style={{ color: "var(--sky)" }} />
              {isEn ? "Room Status" : "ស្ថានភាពបន្ទប់"}
            </h3>
            <Percent size={14} style={{ color: "var(--muted)" }} />
          </div>
          <div className="db-card-b">
            <div className="db-donut">
              <Doughnut
                data={roomStatusChartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  cutout: "68%",
                  plugins: { legend: legend("bottom") },
                }}
              />
              <div className="db-donut-c">
                <b>{loading ? "…" : `${occRounded}%`}</b>
                <span>{isEn ? "Occupancy" : "អត្រាជួល"}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Invoices */}
      <div className="db-card">
        <div className="db-card-h">
          <h3>
            <Receipt size={16} style={{ color: "var(--teal)" }} />
            {isEn ? "Recent Invoices" : "វិក្កយបត្រថ្មីៗ"}
          </h3>
          <Link to="/invoices" className="db-link">
            {isEn ? "View all" : "មើលទាំងអស់"} <ArrowRight size={13} />
          </Link>
        </div>

        <div className="db-wrap">
          <table className="db-table">
            <thead>
              <tr>
                <th style={{ width: 160 }}>
                  {isEn ? "Invoice #" : "លេខវិក្កយបត្រ"}
                </th>
                <th style={{ width: "22%" }}>
                  {isEn ? "Room / Tenant" : "បន្ទប់ / អ្នកជួល"}
                </th>
                <th style={{ width: "12%" }}>
                  {isEn ? "Billing Month" : "ខែគិតប្រាក់"}
                </th>
                <th style={{ width: "13%" }}>
                  {isEn ? "Total (USD)" : "សរុប ($)"}
                </th>
                <th style={{ width: "15%" }}>
                  {isEn ? "Total (KHR)" : "លុយខ្មែរ (៛)"}
                </th>
                <th style={{ width: "13%" }}>{isEn ? "Status" : "ស្ថានភាព"}</th>
                <th style={{ width: 76, textAlign: "right" }}>
                  {isEn ? "Print" : "បោះពុម្ព"}
                </th>
              </tr>
            </thead>
            <tbody>
              {invoices.slice(0, 6).map((inv, index) => {
                const statusKey = resolveInvoiceStatus(inv);
                const st = INVOICE_STATUS_LABEL[statusKey] ?? {
                  label: statusKey,
                  en: statusKey,
                  cls: "other",
                };
                const tenantLabel = isEn
                  ? inv.name_en || inv.tenant_name || inv.name_kh
                  : inv.name_kh || inv.tenant_name || inv.name_en;
                const monthLabel = inv.billing_month
                  ? String(inv.billing_month).slice(0, 7)
                  : "-";

                return (
                  <tr key={safeText(inv.id ?? inv.invoice_id, index)}>
                    <td style={{ color: "var(--muted)", fontWeight: 600 }}>
                      {safeText(
                        inv.invoice_no,
                        `#${safeText(inv.id, index + 1)}`,
                      )}
                    </td>
                    <td>
                      <strong>{formatRoomLabel(inv, isEn)}</strong>
                      {tenantLabel && (
                        <span className="db-sub-txt">
                          {safeText(tenantLabel)}
                        </span>
                      )}
                    </td>
                    <td>{monthLabel}</td>
                    <td style={{ fontWeight: 700 }}>
                      {formatCurrency(inv.total_amount)}
                    </td>
                    <td className="db-khr-cell">
                      {formatKHR(inv.total_amount, activeExchangeRate)}
                    </td>
                    <td>
                      <span className={`db-badge ${st.cls}`}>
                        {isEn ? st.en : st.label}
                      </span>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <button
                        type="button"
                        className="db-ico-btn"
                        onClick={() => handlePrintInvoice(inv)}
                        title={
                          isEn
                            ? "Preview / Print Invoice"
                            : "មើល / បោះពុម្ពវិក្កយបត្រ"
                        }
                      >
                        <Printer size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {!loading && invoices.length === 0 && (
                <tr>
                  <td colSpan={7} className="db-empty">
                    {isEn ? "No invoices yet" : "មិនទាន់មានវិក្កយបត្រនៅឡើយទេ"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedInvoice && (
        <InvoiceModal
          data={selectedInvoice}
          isEn={isEn}
          onClose={() => setSelectedInvoice(null)}
        />
      )}
    </div>
  );
}
