import { useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  FileText,
  Send,
  CheckCircle2,
  Clock,
  AlertCircle,
  Wallet,
  ClipboardCheck,
  DollarSign,
  DoorClosed,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  getPaymentCompare,
  getInvoiceDetail,
} from "../services/paymentCompareService";
import InvoiceModal from "../components/InvoiceModal";

const pageCss = `
.pt-wrap {
  --pt-ink: #1e293b;
  --pt-ink-strong: #0f172a;
  --pt-muted: #64748b;
  --pt-subtle: #475569;
  --pt-card: #ffffff;
  --pt-line: #e2e8f0;
  --pt-row-line: #f1f5f9;
  --pt-fill: #f8fafc;
  --pt-fill-hover: #f1f5f9;
  --pt-th-bg: #f0f9f7;
  --pt-th-hover: #e2f3ef;
  --pt-btn-border: #d1d5db;
  --pt-teal: #0f766e;
  --pt-teal-hover: #0d625b;
  --pt-teal-soft: #e6f4f1;
  --pt-blue-soft: #e0f2fe;
  --pt-blue: #0284c7;
  --pt-green-soft: #dcfce7;
  --pt-amber-soft: #fef3c7;
  --pt-amber: #d97706;
  --pt-amber-text: #b45309;
  --pt-red-soft: #fee2e2;
  --pt-red: #dc2626;
  --pt-err-bg: #fef2f2;
  --pt-err-border: #fecaca;
  --pt-err-text: #b91c1c;
  --pt-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);
  --pt-focus: rgba(15, 118, 110, 0.12);
  --pt-accent-bg: #0f766e;
  --pt-accent-hover: #0d625b;
  --pt-accent-ink: #ffffff;

  padding: 4px 3px;
  font-family: 'Kantumruy Pro', system-ui, sans-serif;
  color: var(--pt-ink);
  display: flex;
  flex-direction: column;
  gap: 10px;
  transition: color .2s ease;
}

.pt-wrap.dark,
.dark .pt-wrap,
[data-theme="dark"] .pt-wrap {
  --pt-ink: #e2f1ee;
  --pt-ink-strong: #f0fdf9;
  --pt-muted: #8aa39e;
  --pt-subtle: #b7ccc7;
  --pt-card: #132925;
  --pt-line: rgba(94, 234, 212, 0.14);
  --pt-row-line: rgba(94, 234, 212, 0.08);
  --pt-fill: #0f211e;
  --pt-fill-hover: rgba(94, 234, 212, 0.1);
  --pt-th-bg: #17332e;
  --pt-th-hover: #1d3f39;
  --pt-btn-border: rgba(94, 234, 212, 0.18);
  --pt-teal: #5eead4;
  --pt-teal-hover: #2dd4bf;
  --pt-teal-soft: rgba(94, 234, 212, 0.13);
  --pt-blue-soft: rgba(56, 189, 248, 0.14);
  --pt-blue: #38bdf8;
  --pt-green-soft: rgba(94, 234, 212, 0.14);
  --pt-amber-soft: rgba(251, 191, 36, 0.15);
  --pt-amber: #fbbf24;
  --pt-amber-text: #fde047;
  --pt-red-soft: rgba(248, 113, 113, 0.14);
  --pt-red: #f87171;
  --pt-err-bg: rgba(239, 68, 68, 0.14);
  --pt-err-border: rgba(248, 113, 113, 0.35);
  --pt-err-text: #fca5a5;
  --pt-shadow: 0 2px 10px rgba(0, 0, 0, 0.32);
  --pt-focus: rgba(94, 234, 212, 0.18);
  --pt-accent-bg: #5eead4;
  --pt-accent-hover: #2dd4bf;
  --pt-accent-ink: #062f2a;
}

.pt-wrap *, .pt-wrap *::before, .pt-wrap *::after {
  box-sizing: border-box;
}

/* Header */
.pt-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.pt-header-left {
  display: flex;
  align-items: center;
  gap: 10px;
  text-align: left;
}
.pt-header-icon {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  background: var(--pt-teal-soft);
  color: var(--pt-teal);
  display: grid;
  place-items: center;
  flex: none;
}
.pt-title {
  margin: 0;
  font-size: 1.08rem;
  font-weight: 700;
  color: var(--pt-ink-strong);
  line-height: 1.25;
}
.pt-sub {
  margin: 1px 0 0;
  font-size: 0.76rem;
  color: var(--pt-muted);
}
.pt-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}
.pt-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  height: 34px;
  padding: 0 11px;
  border-radius: 8px;
  border: 1px solid var(--pt-btn-border);
  background: var(--pt-card);
  color: var(--pt-subtle);
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
  font-family: inherit;
  white-space: nowrap;
  transition: all 0.15s ease;
}
.pt-btn:hover:not(:disabled) {
  background: var(--pt-fill-hover);
  border-color: var(--pt-teal);
  color: var(--pt-ink-strong);
}
.pt-btn-icon {
  width: 32px;
  padding: 0;
}
.pt-btn-primary {
  background: var(--pt-accent-bg);
  border-color: var(--pt-accent-bg);
  color: var(--pt-accent-ink);
  font-weight: 700;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.18);
}
.pt-btn-primary:hover:not(:disabled) {
  background: var(--pt-accent-hover);
  border-color: var(--pt-accent-hover);
  color: var(--pt-accent-ink);
}
.pt-btn:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}
.pt-month-picker {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.pt-select {
  height: 34px;
  padding: 0 8px;
  border-radius: 8px;
  border: 1px solid var(--pt-line);
  background: var(--pt-card);
  color: var(--pt-ink);
  font-size: 0.78rem;
  font-weight: 600;
  font-family: inherit;
  outline: none;
  cursor: pointer;
}
.pt-select option {
  background: var(--pt-card);
  color: var(--pt-ink);
}
.pt-select:focus {
  border-color: var(--pt-teal);
  box-shadow: 0 0 0 3px var(--pt-focus);
}

/* Summary Cards */
.pt-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}
@media (max-width: 1024px) {
  .pt-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 560px) {
  .pt-stats { grid-template-columns: 1fr; }
}
.pt-stat-card {
  background: var(--pt-card);
  border: 1px solid var(--pt-line);
  border-radius: 12px;
  padding: 12px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  text-align: left;
  box-shadow: var(--pt-shadow);
}
.pt-stat-lbl {
  font-size: 0.76rem;
  font-weight: 500;
  color: var(--pt-muted);
}
.pt-stat-val {
  margin-top: 3px;
  font-size: 1.32rem;
  font-weight: 800;
  color: var(--pt-ink-strong);
  font-variant-numeric: tabular-nums;
  line-height: 1.15;
}
.pt-stat-hint {
  margin-top: 3px;
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--pt-teal);
}
.pt-stat-hint.amber { color: var(--pt-amber); }
.pt-stat-hint.red { color: var(--pt-red); }
.pt-stat-icon {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  flex: none;
}
.pt-stat-icon.blue { background: var(--pt-blue-soft); color: var(--pt-blue); }
.pt-stat-icon.green { background: var(--pt-green-soft); color: var(--pt-teal); }
.pt-stat-icon.amber { background: var(--pt-amber-soft); color: var(--pt-amber); }
.pt-stat-icon.red { background: var(--pt-red-soft); color: var(--pt-red); }

/* Toolbar */
.pt-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  background: var(--pt-card);
  border: 1px solid var(--pt-line);
  border-radius: 12px;
  padding: 8px 10px;
  box-shadow: var(--pt-shadow);
}
.pt-search-box {
  position: relative;
  flex: 1;
  min-width: 210px;
}
.pt-search-icon {
  position: absolute;
  left: 10px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--pt-muted);
  pointer-events: none;
}
.pt-search-input {
  width: 100%;
  height: 34px;
  padding: 0 10px 0 32px;
  border-radius: 8px;
  border: 1px solid var(--pt-line);
  font-size: 0.78rem;
  font-family: inherit;
  outline: none;
  background: var(--pt-fill);
  color: var(--pt-ink);
}
.pt-search-input::placeholder {
  color: var(--pt-muted);
}
.pt-search-input:focus {
  background: var(--pt-card);
  border-color: var(--pt-teal);
  box-shadow: 0 0 0 3px var(--pt-focus);
}
.pt-tabs {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 3px;
  padding: 3px;
  border-radius: 9px;
  border: 1px solid var(--pt-line);
  background: var(--pt-fill);
}
.pt-tab {
  height: 28px;
  padding: 0 10px;
  border-radius: 6px;
  border: 0;
  background: transparent;
  color: var(--pt-subtle);
  font-size: 0.76rem;
  font-weight: 600;
  cursor: pointer;
  font-family: inherit;
  white-space: nowrap;
  transition: all 0.15s ease;
}
.pt-tab:hover { color: var(--pt-teal); }
.pt-tab.active {
  background: var(--pt-accent-bg);
  color: var(--pt-accent-ink);
  font-weight: 700;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
}

.pt-error {
  background: var(--pt-err-bg);
  border: 1px solid var(--pt-err-border);
  color: var(--pt-err-text);
  border-radius: 9px;
  padding: 8px 12px;
  font-size: 0.78rem;
  font-weight: 600;
}

/* Table */
.pt-table-wrap {
  background: var(--pt-card);
  border: 1px solid var(--pt-line);
  border-radius: 12px;
  overflow-x: auto;
  box-shadow: var(--pt-shadow);
}
.pt-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.8rem;
  text-align: left;
}
.pt-table th {
  background: var(--pt-th-bg);
  color: var(--pt-teal);
  font-weight: 700;
  font-size: 0.76rem;
  padding: 10px 10px;
  border-bottom: 1px solid var(--pt-line);
  white-space: nowrap;
}
.pt-th-sort {
  cursor: pointer;
  user-select: none;
  transition: background 0.12s ease;
}
.pt-th-sort:hover {
  background: var(--pt-th-hover);
}
.pt-th-inner {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.pt-th-right .pt-th-inner {
  justify-content: flex-end;
  width: 100%;
}
.pt-table td {
  padding: 9px 10px;
  border-bottom: 1px solid var(--pt-row-line);
  vertical-align: middle;
  color: var(--pt-ink);
}
.pt-table tbody tr:last-child td { border-bottom: 0; }
.pt-table tbody tr:hover td { background: var(--pt-fill-hover); }

.pt-room-cell {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-weight: 700;
  color: var(--pt-teal);
  white-space: nowrap;
}
.pt-tenant-name {
  font-weight: 700;
  color: var(--pt-ink-strong);
  line-height: 1.25;
}
.pt-cell-muted {
  white-space: nowrap;
  color: var(--pt-subtle);
}

.pt-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 0.71rem;
  font-weight: 600;
  white-space: nowrap;
}
.pt-badge.paid { background: var(--pt-green-soft); color: var(--pt-teal); }
.pt-badge.partial { background: var(--pt-amber-soft); color: var(--pt-amber-text); }
.pt-badge.unpaid, .pt-badge.overdue { background: var(--pt-red-soft); color: var(--pt-red); }
.pt-badge.no_invoice { background: var(--pt-fill); color: var(--pt-muted); }

.pt-due-text {
  display: block;
  margin-top: 1px;
  font-size: 0.7rem;
  font-weight: 600;
  color: var(--pt-red);
}
.pt-num {
  text-align: right;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  font-weight: 700;
}
.pt-num.paid { color: var(--pt-teal); }
.pt-num.due { color: var(--pt-red); }

.pt-actions {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 5px;
}
.pt-act-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 28px;
  padding: 0 9px;
  border-radius: 7px;
  font-size: 0.72rem;
  font-weight: 600;
  cursor: pointer;
  font-family: inherit;
  white-space: nowrap;
  transition: all 0.15s ease;
}
.pt-act-inv {
  background: var(--pt-fill);
  border: 1px solid var(--pt-line);
  color: var(--pt-subtle);
}
.pt-act-inv:hover {
  background: var(--pt-teal-soft);
  border-color: var(--pt-teal);
  color: var(--pt-teal);
}
.pt-act-tg {
  background: #0088cc;
  border: 1px solid #0088cc;
  color: #ffffff;
}
.pt-act-tg:hover { background: #006da3; }

.pt-spin { animation: ptSpin 1s linear infinite; }
@keyframes ptSpin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
`;

const STATUS_META = {
  paid: { labelKh: "បង់រួច", labelEn: "PAID", icon: CheckCircle2, rank: 1 },
  partial: { labelKh: "បង់ខ្លះ", labelEn: "PARTIAL", icon: Clock, rank: 3 },
  unpaid: {
    labelKh: "មិនទាន់បង់",
    labelEn: "UNPAID",
    icon: AlertCircle,
    rank: 4,
  },
  overdue: {
    labelKh: "ហួសកំណត់",
    labelEn: "OVERDUE",
    icon: AlertCircle,
    rank: 5,
  },
  no_invoice: {
    labelKh: "មិនទាន់ចេញ",
    labelEn: "NO INVOICE",
    icon: Clock,
    rank: 2,
  },
};

const KH_MONTHS = [
  "ខែមករា",
  "ខែកុម្ភៈ",
  "ខែមីនា",
  "ខែមេសា",
  "ខែឧសភា",
  "ខែមិថុនា",
  "ខែកក្កដា",
  "ខែសីហា",
  "ខែកញ្ញា",
  "ខែតុលា",
  "ខែវិច្ឆិកា",
  "ខែធ្នូ",
];

const EN_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function getMonthOffset(ym, offsetMonths) {
  const [y, m] = String(ym || "")
    .split("-")
    .map(Number);
  if (!y || !m) return "";
  const d = new Date(y, m - 1 + offsetMonths, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function formatUsd(v) {
  return `$${Number(v || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function StatusCell({ status, balance, isEn }) {
  const key = String(status || "no_invoice").toLowerCase();
  const meta = STATUS_META[key] || STATUS_META.no_invoice;
  const Icon = meta.icon;
  const bal = Number(balance || 0);

  return (
    <div>
      <span className={`pt-badge ${key}`}>
        <Icon size={11} />
        {isEn ? meta.labelEn : meta.labelKh}
      </span>
      {bal > 0 && (
        <span className="pt-due-text">
          {isEn ? "Due" : "ខ្វះ"} {formatUsd(bal)}
        </span>
      )}
    </div>
  );
}

function SortIcon({ active, dir }) {
  if (!active) return <ArrowUpDown size={12} style={{ opacity: 0.45 }} />;
  return dir === "asc" ? <ArrowUp size={12} /> : <ArrowDown size={12} />;
}

export default function PaymentTrackerPage({ isEn = false, isDark = false }) {
  const now = useMemo(() => new Date(), []);
  const currentYm = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  const [month, setMonth] = useState(currentYm);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [floorFilter, setFloorFilter] = useState("all");
  const [sortBy, setSortBy] = useState({ key: "total_due", dir: "desc" });
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  const [selectedYear, selectedMonthNum] = useMemo(() => {
    const [y, m] = String(month || currentYm)
      .split("-")
      .map(Number);
    return [y || now.getFullYear(), m || now.getMonth() + 1];
  }, [month, currentYm, now]);

  const yearOptions = useMemo(() => {
    const base = now.getFullYear();
    return [base - 2, base - 1, base, base + 1];
  }, [now]);

  const prevMonth = useMemo(() => getMonthOffset(month, -1), [month]);

  async function fetchTracker(targetMonth = month) {
    setLoading(true);
    setError("");
    try {
      const res = await getPaymentCompare(targetMonth);
      const list = res?.data?.data ?? res?.data ?? [];
      setRows(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          (isEn
            ? "Could not load payment comparison data."
            : "មិនអាចទាញទិន្នន័យប្រៀបធៀបការបង់ប្រាក់បានទេ។"),
      );
      setRows([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchTracker(month);
  }, [month]);

  const floorOptions = useMemo(() => {
    const set = new Set();
    rows.forEach((r) => {
      if (r.floor !== null && r.floor !== undefined && r.floor !== "") {
        set.add(String(r.floor));
      }
    });
    return Array.from(set).sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true }),
    );
  }, [rows]);

  function handleSort(key) {
    setSortBy((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === "asc" ? "desc" : "asc" }
        : {
            key,
            dir:
              key === "room" ||
              key === "floor" ||
              key === "tenant" ||
              key === "phone"
                ? "asc"
                : "desc",
          },
    );
  }

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = rows.filter((r) => {
      const currStatus = String(r.curr_status || "no_invoice").toLowerCase();
      const prevBal = Number(r.prev_balance || 0);
      const currBal = Number(r.curr_balance || 0);

      if (floorFilter !== "all" && String(r.floor) !== floorFilter) {
        return false;
      }

      if (filter === "debtors" && prevBal + currBal <= 0) return false;
      if (filter === "paid" && currStatus !== "paid") return false;
      if (filter === "partial" && currStatus !== "partial") return false;
      if (
        filter === "unpaid" &&
        currStatus !== "unpaid" &&
        currStatus !== "overdue"
      ) {
        return false;
      }

      if (!q) return true;
      return (
        String(r.room_number || "")
          .toLowerCase()
          .includes(q) ||
        String(r.name_kh || "")
          .toLowerCase()
          .includes(q) ||
        String(r.name_en || "")
          .toLowerCase()
          .includes(q) ||
        String(r.phone || "")
          .toLowerCase()
          .includes(q)
      );
    });

    const mult = sortBy.dir === "asc" ? 1 : -1;
    return list.sort((a, b) => {
      switch (sortBy.key) {
        case "room":
          return (
            String(a.room_number || "").localeCompare(
              String(b.room_number || ""),
              undefined,
              { numeric: true },
            ) * mult
          );
        case "floor":
          return (
            String(a.floor || "").localeCompare(
              String(b.floor || ""),
              undefined,
              { numeric: true },
            ) * mult
          );
        case "tenant":
          return (
            String(a.name_kh || "").localeCompare(String(b.name_kh || "")) *
            mult
          );
        case "phone":
          return (
            String(a.phone || "").localeCompare(String(b.phone || "")) * mult
          );
        case "prev_status": {
          const ra =
            STATUS_META[String(a.prev_status || "no_invoice").toLowerCase()]
              ?.rank || 0;
          const rb =
            STATUS_META[String(b.prev_status || "no_invoice").toLowerCase()]
              ?.rank || 0;
          return (ra - rb) * mult;
        }
        case "curr_status": {
          const ra =
            STATUS_META[String(a.curr_status || "no_invoice").toLowerCase()]
              ?.rank || 0;
          const rb =
            STATUS_META[String(b.curr_status || "no_invoice").toLowerCase()]
              ?.rank || 0;
          return (ra - rb) * mult;
        }
        case "curr_total":
          return (
            (Number(a.curr_total_amount || 0) -
              Number(b.curr_total_amount || 0)) *
            mult
          );
        case "curr_paid":
          return (
            (Number(a.curr_paid_amount || 0) -
              Number(b.curr_paid_amount || 0)) *
            mult
          );
        case "total_due":
        default: {
          const balA =
            Number(a.prev_balance || 0) + Number(a.curr_balance || 0);
          const balB =
            Number(b.prev_balance || 0) + Number(b.curr_balance || 0);
          if (balA !== balB) return (balA - balB) * mult;
          return String(a.room_number || "").localeCompare(
            String(b.room_number || ""),
            undefined,
            { numeric: true },
          );
        }
      }
    });
  }, [rows, search, filter, floorFilter, sortBy]);

  const stats = useMemo(() => {
    const totalRooms = rows.length;
    const paidCount = rows.filter(
      (r) => String(r.curr_status || "").toLowerCase() === "paid",
    ).length;
    const unpaidCount = rows.filter((r) =>
      ["unpaid", "partial", "overdue"].includes(
        String(r.curr_status || "").toLowerCase(),
      ),
    ).length;
    const totalDue = rows.reduce(
      (sum, r) =>
        sum + Number(r.prev_balance || 0) + Number(r.curr_balance || 0),
      0,
    );
    return { totalRooms, paidCount, unpaidCount, totalDue };
  }, [rows]);

  async function handleOpenInvoice(row, period = "curr") {
    const invoiceId =
      period === "prev" ? row.prev_invoice_id : row.curr_invoice_id;
    if (!invoiceId) return;
    try {
      const res = await getInvoiceDetail(invoiceId);
      const detail = res?.data?.data ?? res?.data ?? null;
      if (detail) {
        setSelectedInvoice({
          ...detail,
          name_kh: detail.name_kh ?? row.name_kh,
          name_en: detail.name_en ?? row.name_en,
          phone: detail.phone ?? row.phone,
          telegram: detail.telegram ?? row.telegram,
          room_number: detail.room_number ?? row.room_number,
          floor: detail.floor ?? row.floor,
        });
      }
    } catch {
      setSelectedInvoice({
        invoice_id: invoiceId,
        invoice_no:
          period === "prev" ? row.prev_invoice_no : row.curr_invoice_no,
        billing_month: period === "prev" ? `${prevMonth}-01` : `${month}-01`,
        name_kh: row.name_kh,
        name_en: row.name_en,
        phone: row.phone,
        telegram: row.telegram,
        room_number: row.room_number,
        floor: row.floor,
        total_amount:
          period === "prev" ? row.prev_total_amount : row.curr_total_amount,
        paid_amount:
          period === "prev" ? row.prev_paid_amount : row.curr_paid_amount,
        payment_status: period === "prev" ? row.prev_status : row.curr_status,
      });
    }
  }

  function handleQuickTelegram(row) {
    const totalDue =
      Number(row.prev_balance || 0) + Number(row.curr_balance || 0);
    const msg = [
      `📌 រំលឹកការបង់ប្រាក់ (${prevMonth} vs ${month})`,
      `បន្ទប់: ${row.room_number} | អ្នកជួល: ${row.name_kh}`,
      `ខែមុន (${prevMonth}): ${row.prev_status || "no_invoice"} (ខ្វះ ${formatUsd(row.prev_balance)})`,
      `ខែនេះ (${month}): ${row.curr_status || "no_invoice"} (ខ្វះ ${formatUsd(row.curr_balance)})`,
      `សរុបនៅខ្វះ: ${formatUsd(totalDue)}`,
    ].join("\n");

    const cleanUser = String(row.telegram || "")
      .trim()
      .replace(/^@/, "")
      .replace(/^https?:\/\/t\.me\//i, "");
    const url =
      cleanUser && !cleanUser.includes(" ")
        ? `https://t.me/${cleanUser}?text=${encodeURIComponent(msg)}`
        : `https://t.me/share/url?url=${encodeURIComponent(" ")}&text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  return (
    <div className={`pt-wrap ${isDark ? "dark" : ""}`}>
      <style>{pageCss}</style>

      {/* Header */}
      <div className="pt-header">
        <div className="pt-header-left">
          <div className="pt-header-icon">
            <ClipboardCheck size={20} />
          </div>
          <div>
            <h1 className="pt-title">
              {isEn ? "Payment Tracker" : "តាមដានការបង់ប្រាក់"}
            </h1>
            <p className="pt-sub">
              {isEn
                ? `Compare payment status between ${prevMonth} and ${month}`
                : `ប្រៀបធៀបស្ថានភាពបង់ប្រាក់រវាងខែមុន (${prevMonth}) និងខែនេះ (${month})`}
            </p>
          </div>
        </div>

        <div className="pt-controls">
          <button
            type="button"
            className="pt-btn"
            onClick={() => setMonth(currentYm)}
          >
            {isEn ? "This Month" : "ខែនេះ"}
          </button>
          <button
            type="button"
            className="pt-btn"
            onClick={() => setMonth(getMonthOffset(currentYm, -1))}
          >
            {isEn ? "Last Month" : "ខែមុន"}
          </button>

          {/* Select ខែ + ឆ្នាំ ជាមួយប៊ូតុង < > */}
          <div className="pt-month-picker">
            <button
              type="button"
              className="pt-btn pt-btn-icon"
              title={isEn ? "Previous month" : "ខែមុន"}
              onClick={() => setMonth(getMonthOffset(month, -1))}
            >
              <ChevronLeft size={15} />
            </button>

            <select
              className="pt-select"
              value={selectedMonthNum}
              onChange={(e) =>
                setMonth(
                  `${selectedYear}-${String(e.target.value).padStart(2, "0")}`,
                )
              }
            >
              {(isEn ? EN_MONTHS : KH_MONTHS).map((label, idx) => (
                <option key={idx + 1} value={idx + 1}>
                  {label}
                </option>
              ))}
            </select>

            <select
              className="pt-select"
              value={selectedYear}
              onChange={(e) =>
                setMonth(
                  `${e.target.value}-${String(selectedMonthNum).padStart(2, "0")}`,
                )
              }
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>

            <button
              type="button"
              className="pt-btn pt-btn-icon"
              title={isEn ? "Next month" : "ខែបន្ទាប់"}
              onClick={() => setMonth(getMonthOffset(month, 1))}
            >
              <ChevronRight size={15} />
            </button>
          </div>

          <button
            type="button"
            className="pt-btn pt-btn-primary"
            onClick={() => fetchTracker(month)}
            disabled={loading}
          >
            <RefreshCw size={13} className={loading ? "pt-spin" : ""} />
            {isEn ? "Refresh" : "ផ្ទុកឡើងវិញ"}
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="pt-stats">
        <div className="pt-stat-card">
          <div>
            <div className="pt-stat-lbl">
              {isEn ? "Active Rooms" : "បន្ទប់កំពុងជួល"}
            </div>
            <div className="pt-stat-val">{stats.totalRooms}</div>
            <div className="pt-stat-hint">{isEn ? "Rooms" : "បន្ទប់សកម្ម"}</div>
          </div>
          <div className="pt-stat-icon blue">
            <DoorClosed size={18} />
          </div>
        </div>

        <div className="pt-stat-card">
          <div>
            <div className="pt-stat-lbl">
              {isEn ? "Paid This Month" : "បង់រួច (ខែនេះ)"}
            </div>
            <div className="pt-stat-val">{stats.paidCount}</div>
            <div className="pt-stat-hint">
              {isEn ? "Completed" : "ទូទាត់រួចរាល់"}
            </div>
          </div>
          <div className="pt-stat-icon green">
            <CheckCircle2 size={18} />
          </div>
        </div>

        <div className="pt-stat-card">
          <div>
            <div className="pt-stat-lbl">
              {isEn ? "Pending / Partial" : "មិនទាន់បង់ / បង់ខ្លះ"}
            </div>
            <div className="pt-stat-val">{stats.unpaidCount}</div>
            <div className="pt-stat-hint amber">
              {isEn ? "Need follow-up" : "ត្រូវតាមដាន"}
            </div>
          </div>
          <div className="pt-stat-icon amber">
            <DollarSign size={18} />
          </div>
        </div>

        <div className="pt-stat-card">
          <div>
            <div className="pt-stat-lbl">
              {isEn ? "Total Balance Due" : "សរុបនៅខ្វះ (២ ខែ)"}
            </div>
            <div className="pt-stat-val">{formatUsd(stats.totalDue)}</div>
            <div className="pt-stat-hint red">
              {isEn ? "Unpaid balance" : "ទឹកប្រាក់នៅខ្វះ"}
            </div>
          </div>
          <div className="pt-stat-icon red">
            <Wallet size={18} />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="pt-toolbar">
        <div className="pt-search-box">
          <Search size={14} className="pt-search-icon" />
          <input
            type="text"
            className="pt-search-input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              isEn
                ? "Search room, tenant, phone..."
                : "ស្វែងរកបន្ទប់ ឈ្មោះអ្នកជួល ឬលេខទូរសព្ទ..."
            }
          />
        </div>

        <select
          className="pt-select"
          value={floorFilter}
          onChange={(e) => setFloorFilter(e.target.value)}
        >
          <option value="all">{isEn ? "All Floors" : "គ្រប់ជាន់"}</option>
          {floorOptions.map((fl) => (
            <option key={fl} value={fl}>
              {isEn ? `Floor ${fl}` : `ជាន់ ${fl}`}
            </option>
          ))}
        </select>

        <div className="pt-tabs">
          {[
            { id: "all", kh: "ទាំងអស់", en: "All" },
            { id: "debtors", kh: "អ្នកនៅខ្វះ", en: "Has Balance" },
            { id: "unpaid", kh: "មិនទាន់បង់", en: "Unpaid" },
            { id: "partial", kh: "បង់ខ្លះ", en: "Partial" },
            { id: "paid", kh: "បង់រួច", en: "Paid" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`pt-tab ${filter === tab.id ? "active" : ""}`}
            >
              {isEn ? tab.en : tab.kh}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="pt-error">{error}</div>}

      {/* Table */}
      <div className="pt-table-wrap">
        <table className="pt-table">
          <thead>
            <tr>
              <th className="pt-th-sort" onClick={() => handleSort("room")}>
                <span className="pt-th-inner">
                  {isEn ? "Room" : "បន្ទប់"}
                  <SortIcon active={sortBy.key === "room"} dir={sortBy.dir} />
                </span>
              </th>
              <th className="pt-th-sort" onClick={() => handleSort("floor")}>
                <span className="pt-th-inner">
                  {isEn ? "Floor" : "ជាន់"}
                  <SortIcon active={sortBy.key === "floor"} dir={sortBy.dir} />
                </span>
              </th>
              <th className="pt-th-sort" onClick={() => handleSort("tenant")}>
                <span className="pt-th-inner">
                  {isEn ? "Tenant" : "ឈ្មោះអ្នកជួល"}
                  <SortIcon active={sortBy.key === "tenant"} dir={sortBy.dir} />
                </span>
              </th>
              <th className="pt-th-sort" onClick={() => handleSort("phone")}>
                <span className="pt-th-inner">
                  {isEn ? "Phone" : "លេខទូរសព្ទ"}
                  <SortIcon active={sortBy.key === "phone"} dir={sortBy.dir} />
                </span>
              </th>
              <th
                className="pt-th-sort"
                onClick={() => handleSort("prev_status")}
              >
                <span className="pt-th-inner">
                  {isEn ? `Prev (${prevMonth})` : `ខែមុន (${prevMonth})`}
                  <SortIcon
                    active={sortBy.key === "prev_status"}
                    dir={sortBy.dir}
                  />
                </span>
              </th>
              <th
                className="pt-th-sort"
                onClick={() => handleSort("curr_status")}
              >
                <span className="pt-th-inner">
                  {isEn ? `Curr (${month})` : `ខែនេះ (${month})`}
                  <SortIcon
                    active={sortBy.key === "curr_status"}
                    dir={sortBy.dir}
                  />
                </span>
              </th>
              <th
                className="pt-th-sort pt-th-right"
                onClick={() => handleSort("curr_total")}
                style={{ textAlign: "right" }}
              >
                <span className="pt-th-inner">
                  {isEn ? "Total ($)" : "សរុបខែនេះ ($)"}
                  <SortIcon
                    active={sortBy.key === "curr_total"}
                    dir={sortBy.dir}
                  />
                </span>
              </th>
              <th
                className="pt-th-sort pt-th-right"
                onClick={() => handleSort("curr_paid")}
                style={{ textAlign: "right" }}
              >
                <span className="pt-th-inner">
                  {isEn ? "Paid ($)" : "បានបង់ ($)"}
                  <SortIcon
                    active={sortBy.key === "curr_paid"}
                    dir={sortBy.dir}
                  />
                </span>
              </th>
              <th
                className="pt-th-sort pt-th-right"
                onClick={() => handleSort("total_due")}
                style={{ textAlign: "right" }}
              >
                <span className="pt-th-inner">
                  {isEn ? "Total Due" : "នៅខ្វះសរុប"}
                  <SortIcon
                    active={sortBy.key === "total_due"}
                    dir={sortBy.dir}
                  />
                </span>
              </th>
              <th style={{ textAlign: "right" }}>
                {isEn ? "Actions" : "សកម្មភាព"}
              </th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td
                  colSpan={10}
                  style={{
                    textAlign: "center",
                    padding: "24px",
                    color: "var(--pt-muted)",
                  }}
                >
                  {isEn ? "Loading..." : "កំពុងទាញទិន្នន័យ..."}
                </td>
              </tr>
            ) : filteredRows.length === 0 ? (
              <tr>
                <td
                  colSpan={10}
                  style={{
                    textAlign: "center",
                    padding: "24px",
                    color: "var(--pt-muted)",
                  }}
                >
                  {isEn
                    ? "No matching records."
                    : "មិនមានទិន្នន័យត្រូវនឹងការស្វែងរកទេ។"}
                </td>
              </tr>
            ) : (
              filteredRows.map((row) => {
                const totalDue =
                  Number(row.prev_balance || 0) + Number(row.curr_balance || 0);
                return (
                  <tr key={row.contract_id}>
                    <td>
                      <div className="pt-room-cell">
                        <DoorClosed size={14} />
                        <span>{row.room_number}</span>
                      </div>
                    </td>
                    <td className="pt-cell-muted">
                      {row.floor
                        ? isEn
                          ? `Fl ${row.floor}`
                          : `ជាន់ ${row.floor}`
                        : "-"}
                    </td>
                    <td>
                      <div className="pt-tenant-name">{row.name_kh}</div>
                    </td>
                    <td
                      className="pt-cell-muted"
                      style={{ fontVariantNumeric: "tabular-nums" }}
                    >
                      {row.phone || "-"}
                    </td>
                    <td>
                      <StatusCell
                        status={row.prev_status}
                        balance={row.prev_balance}
                        isEn={isEn}
                      />
                    </td>
                    <td>
                      <StatusCell
                        status={row.curr_status}
                        balance={row.curr_balance}
                        isEn={isEn}
                      />
                    </td>
                    <td className="pt-num">
                      {formatUsd(row.curr_total_amount)}
                    </td>
                    <td className="pt-num paid">
                      {formatUsd(row.curr_paid_amount)}
                    </td>
                    <td className={`pt-num ${totalDue > 0 ? "due" : "paid"}`}>
                      {formatUsd(totalDue)}
                    </td>
                    <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                      <div className="pt-actions">
                        {row.curr_invoice_id && (
                          <button
                            type="button"
                            className="pt-act-btn pt-act-inv"
                            onClick={() => handleOpenInvoice(row, "curr")}
                          >
                            <FileText size={12} />
                            {isEn ? "Invoice" : "វិក្កយបត្រ"}
                          </button>
                        )}
                        <button
                          type="button"
                          className="pt-act-btn pt-act-tg"
                          onClick={() => handleQuickTelegram(row)}
                        >
                          <Send size={12} />
                          Telegram
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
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