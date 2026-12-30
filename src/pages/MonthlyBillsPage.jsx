import { useEffect, useMemo, useRef, useState } from "react";
import toastr from "toastr";
import {
  Receipt,
  Zap,
  Droplets,
  Landmark,
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  Search,
  ChevronLeft,
  ChevronRight,
  X,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Save,
  CalendarDays,
  DollarSign,
  Wand2,
  Sparkles,
} from "lucide-react";
import {
  listMonthlyBills,
  createMonthlyBill,
  updateMonthlyBill,
  deleteMonthlyBill,
} from "../services/monthlyBillService";
import { listUtilityReadings } from "../services/utilityReadingService";
import { getCurrentUtilityPrice } from "../services/utilityPriceService";
import { useTranslate } from "../utils/translate";
import Swal from "sweetalert2";
const DEFAULT_RATE = 4000;
const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

const BILL_TYPES = [
  {
    value: "electricity",
    kh: "ភ្លើងរដ្ឋ (EDC)",
    en: "Electricity (EDC)",
    prefix: "EDC",
  },
  {
    value: "water",
    kh: "ទឹករដ្ឋ (PPWSA)",
    en: "Water (PPWSA)",
    prefix: "PPWSA",
  },
  { value: "tax", kh: "ពន្ធ", en: "Tax", prefix: "TAX" },
  { value: "trash", kh: "ថ្លៃសំរាម", en: "Trash", prefix: "TRASH" },
  { value: "internet", kh: "អ៊ីនធឺណិត", en: "Internet", prefix: "NET" },
  { value: "other", kh: "ផ្សេងៗ", en: "Other", prefix: "BILL" },
];

const PAYMENT_METHODS = [
  { value: "bank_transfer", kh: "ធនាគារ", en: "Bank Transfer" },
  { value: "aba", kh: "ABA", en: "ABA" },
  { value: "acleda", kh: "ACLEDA", en: "ACLEDA" },
  { value: "wing", kh: "Wing", en: "Wing" },
  { value: "cash", kh: "សាច់ប្រាក់", en: "Cash" },
  { value: "other", kh: "ផ្សេងៗ", en: "Other" },
];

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

const day = (d) => (d ? String(d).slice(0, 10) : "");

function shiftYearMonth(ym, deltaMonths) {
  const [y, m] = String(ym || "")
    .split("-")
    .map(Number);
  if (!y || !m) return new Date().toISOString().slice(0, 7);
  const d = new Date(y, m - 1 + deltaMonths, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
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

function buildInvoiceNo(billType, paidDate, billingMonth, existingBills = []) {
  const found = BILL_TYPES.find((b) => b.value === billType);
  const prefix = found?.prefix || "BILL";
  const todayStr = new Date().toISOString().slice(0, 10);
  const datePart = String(paidDate || "").slice(0, 10)
    ? String(paidDate).slice(0, 10).replaceAll("-", "")
    : billingMonth
      ? String(billingMonth).replaceAll("-", "")
      : todayStr.replaceAll("-", "");
  const base = `${prefix}-${datePart}-`;

  let maxSeq = 0;
  existingBills.forEach((b) => {
    const inv = String(b.invoice_no || "").trim();
    if (inv.startsWith(base)) {
      const tail = Number(inv.slice(base.length));
      if (Number.isFinite(tail) && tail > maxSeq) maxSeq = tail;
    }
  });

  return `${base}${String(maxSeq + 1).padStart(2, "0")}`;
}

function buildPageNumbers(current, total) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);

  if (left > 2) pages.push("...");
  for (let p = left; p <= right; p += 1) pages.push(p);
  if (right < total - 1) pages.push("...");
  pages.push(total);
  return pages;
}

function getEmptyForm(defaultMonth) {
  const today = new Date().toISOString().slice(0, 10);
  return {
    building_id: "",
    bill_type: "electricity",
    billing_month: defaultMonth || today.slice(0, 7),
    invoice_no: "",
    usage_unit: "",
    amount: "",
    tax_amount: "0",
    payment_method: "bank_transfer",
    paid_date: today,
    status: "paid",
    notes: "",
  };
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
        className={`mbp-th-btn ${active ? "on" : ""}`}
        onClick={() => onSort(sortKey)}
      >
        <span>{label}</span>
        <Icon size={13} />
      </button>
    </th>
  );
}

const css = `
.mbp {
  --bg: #f1f8f6; --card: #ffffff; --line: #d9e9e5; --soft: #eaf5f2;
  --section: #f7fbfa;
  --txt: #12413c; --muted: #6b8a85; --field: #ffffff;
  --teal: #0f766e; --teal-hover: #0b5d57; --teal-soft: #cdebe4;
  --sky: #0e7490; --sky-soft: #d3eef5;
  --amber: #b7791f; --amber-soft: #fbefd5;
  --coral: #c8483a; --coral-soft: #fbe3df;
  width: 100%; color: var(--txt); text-align: left;
  font-family: 'Kantumruy Pro', system-ui, sans-serif;
}
.mbp.dark {
  --bg: #122825; --card: #15302c; --line: #25483f; --soft: #1b3a35;
  --section: #122926;
  --txt: #e3f3ef; --muted: #8fb0a9; --field: #102824;
  --teal: #5eead4; --teal-hover: #4fd1c5; --teal-soft: rgba(94,234,212,.15);
  --sky: #67e8f9; --sky-soft: rgba(103,232,249,.14);
  --amber: #fcd34d; --amber-soft: rgba(252,211,77,.14);
  --coral: #fca5a5; --coral-soft: rgba(252,165,165,.14);
}
.mbp *, .mbp *::before, .mbp *::after { box-sizing: border-box; }
.mbp h2, .mbp h3, .mbp p { color: var(--txt); margin: 0; }

.mbp-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 14px; }
.mbp-title { display: flex; align-items: center; gap: 11px; }
.mbp-title-ico { width: 40px; height: 40px; border-radius: 12px; flex: none; background: var(--teal-soft); color: var(--teal); display: grid; place-items: center; }
.mbp-title h2 { font-size: 1.22rem; font-weight: 700; }
.mbp-title p { margin-top: 2px; font-size: .82rem; color: var(--muted); }
.mbp-head-actions { display: flex; gap: 8px; flex-wrap: wrap; }

.mbp-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-bottom: 14px; }
.mbp-box { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 16px; background: var(--card); border: 1px solid var(--line); border-radius: 14px; }
.mbp-box-body span { display: block; font-size: .8rem; color: var(--muted); margin-bottom: 3px; }
.mbp-box-body b { display: block; font-size: 1.15rem; font-weight: 700; color: var(--txt); }
.mbp-box-body small { display: block; font-size: .75rem; font-weight: 600; color: var(--teal); margin-top: 2px; }
.mbp-box-ico { width: 42px; height: 42px; border-radius: 12px; flex: none; display: grid; place-items: center; }
.mbp-box-ico.sky { background: var(--sky-soft); color: var(--sky); }
.mbp-box-ico.teal { background: var(--teal-soft); color: var(--teal); }
.mbp-box-ico.amber { background: var(--amber-soft); color: var(--amber); }
.mbp-box-ico.coral { background: var(--coral-soft); color: var(--coral); }

.mbp-filters { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; align-items: center; }
.mbp-search { position: relative; flex: 1 1 220px; }
.mbp-search svg { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--muted); pointer-events: none; }
.mbp-date-group { display: inline-flex; align-items: center; gap: 5px; }
.mbp-select, .mbp-input { height: 38px; border-radius: 10px; border: 1px solid var(--line); background: var(--field); color: var(--txt); font: inherit; font-size: .86rem; }
.mbp-select { padding: 0 10px; font-weight: 600; cursor: pointer; }
.mbp-input { width: 100%; padding: 0 12px 0 36px; }
.mbp.dark .mbp-input, .mbp.dark .mbp-select, .mbp.dark .mbp-field input, .mbp.dark .mbp-field select, .mbp.dark .mbp-field textarea { color-scheme: dark; }

.mbp-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 38px; padding: 0 14px; border-radius: 10px; border: 1px solid var(--line); background: var(--card); color: var(--txt); font: inherit; font-size: .85rem; font-weight: 600; cursor: pointer; transition: .15s ease; }
.mbp-btn-ico { width: 34px; padding: 0; }
.mbp-btn-sm { height: 28px; padding: 0 8px; border-radius: 7px; font-size: .74rem; }
.mbp-btn:hover:not(:disabled) { background: var(--soft); }
.mbp-btn:disabled { opacity: .6; cursor: not-allowed; }
.mbp-btn.primary { background: var(--teal); border-color: var(--teal); color: #fff; }
.mbp-btn.primary:hover:not(:disabled) { background: var(--teal-hover); border-color: var(--teal-hover); color: #fff; }
.mbp.dark .mbp-btn.primary { color: #06302b; }
.mbp.dark .mbp-btn.primary:hover:not(:disabled) { color: #06302b; }
.mbp-btn.danger { color: var(--coral); border-color: var(--coral-soft); }
.mbp-btn.danger:hover:not(:disabled) { background: var(--coral-soft); }
.mbp-spin { animation: mbp-rot 1s linear infinite; }
@keyframes mbp-rot { to { transform: rotate(360deg); } }

.mbp-card { background: var(--card); border: 1px solid var(--line); border-radius: 14px; overflow: hidden; }
.mbp-table-scroll { width: 100%; overflow-x: auto; }
.mbp table { width: max-content; min-width: 100%; border-collapse: separate; border-spacing: 0; font-size: .84rem; }
.mbp th { text-align: left; padding: 0; font-weight: 700; font-size: .78rem; color: var(--muted); background: var(--soft); white-space: nowrap; border-bottom: 1px solid var(--line); }
.mbp-th-btn { width: auto; height: 100%; padding: 11px 14px; border: 0; background: transparent; color: inherit; font: inherit; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; justify-content: flex-start; gap: 4px; white-space: nowrap; }
.mbp-th-btn svg { flex: none; opacity: 0.7; }
.mbp-th-btn:hover { color: var(--txt); background: rgba(15,118,110,.06); }
.mbp-th-btn.on { color: var(--teal); }
.mbp-th-btn.on svg { opacity: 1; }
.mbp td { padding: 10px 14px; border-bottom: 1px solid var(--line); vertical-align: middle; white-space: nowrap; background: var(--card); }
.mbp tbody tr:hover td { background: var(--soft); }
.mbp tfoot td { padding: 12px 14px; font-weight: 700; background: var(--section); border-top: 2px solid var(--line); color: var(--txt); }
.mbp-money { font-weight: 700; color: var(--teal); }
.mbp-empty { text-align: center; color: var(--muted); padding: 30px 14px !important; }

/* Pagination Bar */
.mbp-pager { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 14px; background: var(--section); border-top: 1px solid var(--line); font-size: .8rem; color: var(--muted); }
.mbp-pager-left { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.mbp-pager-select { height: 30px; padding: 0 8px; border-radius: 8px; border: 1px solid var(--line); background: var(--field); color: var(--txt); font: inherit; font-size: .78rem; font-weight: 600; cursor: pointer; }
.mbp-pager-nav { display: inline-flex; align-items: center; gap: 4px; }
.mbp-page-btn { min-width: 30px; height: 30px; padding: 0 8px; border-radius: 8px; border: 1px solid var(--line); background: var(--card); color: var(--txt); font: inherit; font-size: .78rem; font-weight: 600; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; transition: .15s ease; }
.mbp-page-btn:hover:not(:disabled) { background: var(--soft); }
.mbp-page-btn:disabled { opacity: .45; cursor: not-allowed; }
.mbp-page-btn.active { background: var(--teal); border-color: var(--teal); color: #fff; }
.mbp.dark .mbp-page-btn.active { color: #06302b; }
.mbp-page-dots { padding: 0 4px; color: var(--muted); user-select: none; }

.mbp-badge { display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px; border-radius: 999px; font-size: .75rem; font-weight: 600; }
.mbp-badge::before { content: ''; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.mbp-badge.paid { background: var(--teal-soft); color: var(--teal); }
.mbp-badge.pending { background: var(--amber-soft); color: var(--amber); }
.mbp-type { display: inline-flex; padding: 3px 9px; border-radius: 8px; font-size: .75rem; font-weight: 600; background: var(--sky-soft); color: var(--sky); }

/* Slim Clean Modal */
.mbp-backdrop { position: fixed; inset: 0; background: rgba(8, 22, 20, .55); backdrop-filter: blur(2px); display: grid; place-items: center; padding: 12px; z-index: 1000; }
.mbp-modal { width: 100%; max-width: 500px; max-height: 92vh; display: flex; flex-direction: column; background: var(--card); border: 1px solid var(--line); border-radius: 14px; overflow: hidden; box-shadow: 0 18px 44px rgba(0,0,0,.22); }
.mbp-modal-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 9px 14px; border-bottom: 1px solid var(--line); background: var(--section); }
.mbp-modal-head-left { display: flex; align-items: center; gap: 8px; min-width: 0; }
.mbp-modal-badge { width: 28px; height: 28px; border-radius: 8px; flex: none; background: var(--teal-soft); color: var(--teal); display: grid; place-items: center; }
.mbp-modal-head h3 { font-size: .9rem; font-weight: 700; line-height: 1.2; }
.mbp-modal-head p { font-size: .7rem; color: var(--muted); line-height: 1.2; }

.mbp-modal-scroll { padding: 10px 14px; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; }

.mbp-usage-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
  padding: 7px 9px;
  border-radius: 10px;
  background: var(--section);
  border: 1px solid var(--line);
}
.mbp-chip { flex: none; display: inline-flex; align-items: center; gap: 3px; padding: 2px 7px; border-radius: 999px; font-size: .69rem; font-weight: 600; background: var(--card); border: 1px solid var(--line); color: var(--txt); }
.mbp-chip.elec { color: var(--amber); background: var(--amber-soft); border-color: transparent; }
.mbp-chip.water { color: var(--sky); background: var(--sky-soft); border-color: transparent; }
.mbp-chip.trash { color: var(--teal); background: var(--teal-soft); border-color: transparent; }

.mbp-type-pills { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 5px; }
.mbp-pill { height: 29px; padding: 0 6px; border-radius: 8px; border: 1px solid var(--line); background: var(--field); color: var(--txt); font: inherit; font-size: .74rem; font-weight: 600; cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mbp-pill:hover { background: var(--soft); }
.mbp-pill.active { background: var(--teal-soft); border-color: var(--teal); color: var(--teal); }

.mbp-modal-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px 9px; }
.mbp-field { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.mbp-field.full { grid-column: 1 / -1; }
.mbp-field label { font-size: .71rem; font-weight: 600; color: var(--muted); }
.mbp-field input, .mbp-field select, .mbp-field textarea {
  height: 33px; padding: 0 9px; border-radius: 8px; border: 1px solid var(--line);
  background: var(--field); color: var(--txt); font: inherit; font-size: .81rem;
}
.mbp-field textarea { height: auto; min-height: 40px; padding: 6px 9px; resize: none; }

.mbp-inv-row { display: flex; gap: 5px; align-items: stretch; }
.mbp-inv-row input { flex: 1; min-width: 0; }
.mbp-gen-btn { flex: none; height: 33px; padding: 0 8px; border-radius: 8px; border: 1px solid var(--teal); background: var(--teal-soft); color: var(--teal); font: inherit; font-size: .71rem; font-weight: 700; display: inline-flex; align-items: center; gap: 3px; cursor: pointer; white-space: nowrap; }
.mbp-gen-btn:hover { background: var(--teal); color: #fff; }

.mbp-total-card { display: flex; align-items: center; justify-content: space-between; padding: 7px 11px; border-radius: 9px; background: var(--soft); border: 1px solid var(--line); }
.mbp-total-card span { font-size: .76rem; font-weight: 600; color: var(--muted); }
.mbp-total-card strong { display: block; font-size: .96rem; font-weight: 800; color: var(--teal); line-height: 1.15; }
.mbp-total-card small { display: block; font-size: .69rem; font-weight: 600; color: var(--muted); line-height: 1.15; }

.mbp-modal-foot { display: flex; justify-content: flex-end; gap: 7px; padding: 8px 14px; border-top: 1px solid var(--line); background: var(--section); }
.mbp-modal-foot .mbp-btn { height: 33px; padding: 0 12px; font-size: .8rem; }

@media (max-width: 1180px) { .mbp-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 540px) {
  .mbp-stats, .mbp-modal-grid { grid-template-columns: 1fr; }
  .mbp-type-pills { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
`;

export default function MonthlyBillsPage() {
  const { lang, t } = useTranslate("payments");
  const isEn = lang === "en";
  const now = useMemo(() => new Date(), []);

  const [bills, setBills] = useState([]);
  const [readings, setReadings] = useState([]);
  const [loadingReadings, setLoadingReadings] = useState(false);
  const [activePrice, setActivePrice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [billTypeFilter, setBillTypeFilter] = useState("");
  const [yearFilter, setYearFilter] = useState(() =>
    String(new Date().getFullYear()),
  );
  const [monthFilter, setMonthFilter] = useState(() =>
    String(new Date().getMonth() + 1).padStart(2, "0"),
  );
  const [sortConfig, setSortConfig] = useState({
    key: "paid_date",
    dir: "desc",
  });

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(() => getEmptyForm());
  const shouldAutoFillRef = useRef(false);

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

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalOpen]);

  async function fetchData() {
    setLoading(true);
    try {
      const [billRes, priceRes] = await Promise.allSettled([
        listMonthlyBills({
          year: yearFilter || undefined,
          month: monthFilter || undefined,
          bill_type: billTypeFilter || undefined,
        }),
        getCurrentUtilityPrice(),
      ]);

      const extract = (res, fallback = []) =>
        res.status === "fulfilled"
          ? (res.value?.data?.data ?? res.value?.data ?? res.value ?? fallback)
          : fallback;

      const rawBills = extract(billRes, []);
      const rawPrice = extract(priceRes, null);
      setBills(Array.isArray(rawBills) ? rawBills : []);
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
  }, [yearFilter, monthFilter, billTypeFilter]);

  useEffect(() => {
    setPage(1);
  }, [search, billTypeFilter, yearFilter, monthFilter, pageSize]);

  async function loadReadingsForMonth(ym) {
    if (!ym) return;
    setLoadingReadings(true);
    try {
      const res = await listUtilityReadings({
        billing_month: String(ym).slice(0, 7),
      });
      const rows = res?.data?.data ?? res?.data ?? res ?? [];
      setReadings(Array.isArray(rows) ? rows : []);
    } catch {
      setReadings([]);
    } finally {
      setLoadingReadings(false);
    }
  }

  useEffect(() => {
    if (modalOpen && form.billing_month) {
      loadReadingsForMonth(form.billing_month);
    }
  }, [modalOpen, form.billing_month]);

  const activeRate =
    Number(activePrice?.exchange_rate) > 0
      ? Number(activePrice.exchange_rate)
      : DEFAULT_RATE;

  const usageTotals = useMemo(() => {
    const rate = activeRate || DEFAULT_RATE;
    const uniqueRooms = new Set();

    let elecKwh = 0;
    let waterM3 = 0;
    let elecUsd = 0;
    let waterUsd = 0;

    const fallbackElecPrice = Number(
      activePrice?.electric_price ?? activePrice?.electricity_price ?? 0,
    );
    const fallbackWaterPrice = Number(activePrice?.water_price ?? 0);

    readings.forEach((r) => {
      if (r.room_id != null) uniqueRooms.add(Number(r.room_id));

      const eUsed = Math.max(
        0,
        Number(
          r.electric_used ??
            Number(r.electric_new || 0) - Number(r.electric_old || 0),
        ),
      );
      const wUsed = Math.max(
        0,
        Number(
          r.water_used ?? Number(r.water_new || 0) - Number(r.water_old || 0),
        ),
      );

      const ePrice =
        Number(r.electric_price) > 0
          ? Number(r.electric_price)
          : fallbackElecPrice;
      const wPrice =
        Number(r.water_price) > 0 ? Number(r.water_price) : fallbackWaterPrice;

      elecKwh += eUsed;
      waterM3 += wUsed;

      // បង្គត់តាមបន្ទប់នីមួយៗ ដើម្បីឲ្យស៊ីគ្នា 100% ជាមួយ Invoice Reports
      const eCostUsd = Number(
        (ePrice >= 50 ? (eUsed * ePrice) / rate : eUsed * ePrice).toFixed(2),
      );
      const wCostUsd = Number(
        (wPrice >= 50 ? (wUsed * wPrice) / rate : wUsed * wPrice).toFixed(2),
      );

      elecUsd += eCostUsd;
      waterUsd += wCostUsd;
    });

    const roomCount = uniqueRooms.size > 0 ? uniqueRooms.size : readings.length;
    const trashFeePerRoom = Number(activePrice?.trash_fee ?? 0);
    const trashPerRoomUsd = Number(
      (trashFeePerRoom >= 50
        ? trashFeePerRoom / rate
        : trashFeePerRoom
      ).toFixed(2),
    );
    const trashUsd = Number((roomCount * trashPerRoomUsd).toFixed(2));

    return {
      count: readings.length,
      roomCount,
      elecKwh,
      waterM3,
      elecUsd: Number(elecUsd.toFixed(2)),
      waterUsd: Number(waterUsd.toFixed(2)),
      trashUsd,
      totalUsd: Number((elecUsd + waterUsd + trashUsd).toFixed(2)),
    };
  }, [readings, activePrice, activeRate]);

  function applyUsageToForm(billType, prevForm, totals = usageTotals) {
    if (billType === "electricity") {
      return {
        ...prevForm,
        bill_type: "electricity",
        usage_unit: totals.elecKwh ? String(totals.elecKwh) : "",
        amount: totals.elecUsd ? String(totals.elecUsd) : "",
      };
    }
    if (billType === "water") {
      return {
        ...prevForm,
        bill_type: "water",
        usage_unit: totals.waterM3 ? String(totals.waterM3) : "",
        amount: totals.waterUsd ? String(totals.waterUsd) : "",
      };
    }
    if (billType === "trash") {
      return {
        ...prevForm,
        bill_type: "trash",
        usage_unit: totals.roomCount ? String(totals.roomCount) : "",
        amount: totals.trashUsd ? String(totals.trashUsd) : "",
      };
    }
    return {
      ...prevForm,
      bill_type: billType,
      usage_unit: "",
      amount: "",
    };
  }

  useEffect(() => {
    if (!modalOpen || editingId || !shouldAutoFillRef.current) return;
    setForm((prev) => applyUsageToForm(prev.bill_type, prev, usageTotals));
  }, [modalOpen, editingId, usageTotals]);

  function stepMonth(delta) {
    const base =
      yearFilter && monthFilter
        ? `${yearFilter}-${monthFilter}`
        : `${yearFilter || now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const [ny, nm] = shiftYearMonth(base, delta).split("-");
    setYearFilter(ny);
    setMonthFilter(nm);
  }

  function toggleSort(key) {
    setSortConfig((prev) => ({
      key,
      dir: prev.key === key && prev.dir === "asc" ? "desc" : "asc",
    }));
  }

  function getTypeLabel(val) {
    const found = BILL_TYPES.find((b) => b.value === val);
    return found ? (isEn ? found.en : found.kh) : val;
  }

  function getMethodLabel(val) {
    const found = PAYMENT_METHODS.find((m) => m.value === val);
    return found ? (isEn ? found.en : found.kh) : val;
  }

  const filteredBills = useMemo(() => {
    const kw = search.trim().toLowerCase();
    const list = bills.filter((b) => {
      if (!kw) return true;
      return (
        String(b.invoice_no || "")
          .toLowerCase()
          .includes(kw) ||
        String(b.notes || "")
          .toLowerCase()
          .includes(kw) ||
        String(b.bill_type || "")
          .toLowerCase()
          .includes(kw) ||
        String(b.building_name || "")
          .toLowerCase()
          .includes(kw)
      );
    });
    return [...list].sort((a, b) => {
      const valA =
        sortConfig.key === "total_amount" ||
        sortConfig.key === "amount" ||
        sortConfig.key === "tax_amount" ||
        sortConfig.key === "usage_unit"
          ? Number(a[sortConfig.key] || 0)
          : a[sortConfig.key];
      const valB =
        sortConfig.key === "total_amount" ||
        sortConfig.key === "amount" ||
        sortConfig.key === "tax_amount" ||
        sortConfig.key === "usage_unit"
          ? Number(b[sortConfig.key] || 0)
          : b[sortConfig.key];
      return compareValues(valA, valB, sortConfig.dir);
    });
  }, [bills, search, sortConfig]);

  const totalPages = Math.max(1, Math.ceil(filteredBills.length / pageSize));
  const safePage = Math.min(page, totalPages);

  const pagedBills = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredBills.slice(start, start + pageSize);
  }, [filteredBills, safePage, pageSize]);

  const pageNumbers = useMemo(
    () => buildPageNumbers(safePage, totalPages),
    [safePage, totalPages],
  );

  const totals = useMemo(() => {
    return filteredBills.reduce(
      (acc, b) => {
        const amt = Number(b.amount || 0);
        const tax = Number(b.tax_amount || 0);
        const tot = Number(b.total_amount ?? amt + tax);
        acc.amount += amt;
        acc.tax += tax;
        acc.grand += tot;
        if (b.bill_type === "electricity") acc.elec += tot;
        if (b.bill_type === "water") acc.water += tot;
        if (b.bill_type === "tax") acc.taxBill += tot;
        return acc;
      },
      { amount: 0, tax: 0, grand: 0, elec: 0, water: 0, taxBill: 0 },
    );
  }, [filteredBills]);

  function openCreate() {
    const defaultYm =
      yearFilter && monthFilter
        ? `${yearFilter}-${monthFilter}`
        : new Date().toISOString().slice(0, 7);
    shouldAutoFillRef.current = true;
    setEditingId(null);
    const empty = getEmptyForm(defaultYm);
    empty.invoice_no = buildInvoiceNo(
      empty.bill_type,
      empty.paid_date,
      empty.billing_month,
      bills,
    );
    setForm(empty);
    setModalOpen(true);
  }

  function openEdit(row) {
    shouldAutoFillRef.current = false;
    setEditingId(row.id);
    setForm({
      building_id: row.building_id || "",
      bill_type: row.bill_type || "electricity",
      billing_month: row.billing_month || new Date().toISOString().slice(0, 7),
      invoice_no: row.invoice_no || "",
      usage_unit: row.usage_unit ?? "",
      amount: row.amount ?? "",
      tax_amount: row.tax_amount ?? "0",
      payment_method: row.payment_method || "bank_transfer",
      paid_date: day(row.paid_date) || new Date().toISOString().slice(0, 10),
      status: row.status || "paid",
      notes: row.notes || "",
    });
    setModalOpen(true);
  }

  function handleGenerateInvoice() {
    const nextNo = buildInvoiceNo(
      form.bill_type,
      form.paid_date,
      form.billing_month,
      bills,
    );
    setForm((prev) => ({ ...prev, invoice_no: nextNo }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.billing_month || !form.paid_date || Number(form.amount) < 0) {
      toastr.warning(
        isEn
          ? "Please fill required fields correctly"
          : "សូមបំពេញព័ត៌មានឲ្យបានត្រឹមត្រូវ",
      );
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        building_id: form.building_id ? Number(form.building_id) : null,
        usage_unit: Number(form.usage_unit || 0),
        amount: Number(form.amount || 0),
        tax_amount: Number(form.tax_amount || 0),
      };

      if (editingId) {
        await updateMonthlyBill(editingId, payload);
        toastr.success(isEn ? "Updated successfully" : "កែប្រែបានជោគជ័យ");
      } else {
        await createMonthlyBill(payload);
        toastr.success(isEn ? "Created successfully" : "បន្ថែមបានជោគជ័យ");
      }
      setModalOpen(false);
      fetchData();
    } catch (err) {
      toastr.error(
        err?.response?.data?.message || err?.message || "Save failed",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(row) {
    const label = row.invoice_no || `#${row.id}`;
    const result = await Swal.fire({
      title: isEn ? "Delete Bill?" : "តើអ្នកចង់លុបមែនទេ?",
      text: isEn
        ? `Are you sure you want to delete bill ${label}?`
        : `តើអ្នកចង់លុបបញ្ជី ${label} នេះមែនទេ?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#c8483a",
      cancelButtonColor: "#6b8a85",
      confirmButtonText: isEn ? "Yes, delete" : "បាទ/ចាស, លុប",
      cancelButtonText: isEn ? "Cancel" : "បោះបង់",
      background: isDark ? "#15302c" : "#ffffff",
      color: isDark ? "#e3f3ef" : "#12413c",
    });

    if (!result.isConfirmed) return;

    try {
      await deleteMonthlyBill(row.id);
      toastr.success(isEn ? "Deleted successfully" : "លុបបានជោគជ័យ");
      fetchData();
    } catch (err) {
      toastr.error(
        err?.response?.data?.message || err?.message || "Delete failed",
      );
    }
  }
  const formPreviewTotal =
    Number(form.amount || 0) + Number(form.tax_amount || 0);

  const usageUnitSuffix =
    form.bill_type === "electricity"
      ? "kWh"
      : form.bill_type === "water"
        ? "m³"
        : form.bill_type === "trash"
          ? isEn
            ? "rooms"
            : "បន្ទប់"
          : "";

  const startRow =
    filteredBills.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endRow = Math.min(filteredBills.length, safePage * pageSize);

  return (
    <div className={`mbp ${isDark ? "dark" : ""}`}>
      <style>{css}</style>

      {/* Header */}
      <div className="mbp-head">
        <div className="mbp-title">
          <span className="mbp-title-ico">
            <Receipt size={20} strokeWidth={1.9} />
          </span>
          <div>
            <h2>
              {isEn
                ? "Monthly Bills & Tax"
                : "ចំណាយប្រចាំខែ (ភ្លើង-ទឹករដ្ឋ និងពន្ធ)"}
            </h2>
            <p>
              {isEn
                ? "Record state electricity (EDC), water (PPWSA), tax, and recurring bills"
                : "កត់ត្រាការបង់ភ្លើងរដ្ឋ (EDC) ទឹករដ្ឋ (PPWSA) ពន្ធ និងចំណាយប្រចាំខែ"}
            </p>
          </div>
        </div>
        <div className="mbp-head-actions">
          <button className="mbp-btn" onClick={fetchData} disabled={loading}>
            <RefreshCw size={14} className={loading ? "mbp-spin" : ""} />
            <span>{t("refresh")}</span>
          </button>
          <button className="mbp-btn primary" onClick={openCreate}>
            <Plus size={16} />
            <span>{isEn ? "Add Bill" : "បន្ថែមចំណាយ"}</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="mbp-stats">
        <div className="mbp-box">
          <div className="mbp-box-body">
            <span>{isEn ? "Grand Total" : "ចំណាយសរុប"}</span>
            <b>{loading ? "..." : formatMoney(totals.grand)}</b>
            <small>≈ {formatKHR(totals.grand, activeRate)}</small>
          </div>
          <span className="mbp-box-ico teal">
            <DollarSign size={19} />
          </span>
        </div>

        <div className="mbp-box">
          <div className="mbp-box-body">
            <span>{isEn ? "Electricity (EDC)" : "ភ្លើងរដ្ឋ (EDC)"}</span>
            <b>{loading ? "..." : formatMoney(totals.elec)}</b>
            <small>≈ {formatKHR(totals.elec, activeRate)}</small>
          </div>
          <span className="mbp-box-ico amber">
            <Zap size={19} />
          </span>
        </div>

        <div className="mbp-box">
          <div className="mbp-box-body">
            <span>{isEn ? "Water (PPWSA)" : "ទឹករដ្ឋ (PPWSA)"}</span>
            <b>{loading ? "..." : formatMoney(totals.water)}</b>
            <small>≈ {formatKHR(totals.water, activeRate)}</small>
          </div>
          <span className="mbp-box-ico sky">
            <Droplets size={19} />
          </span>
        </div>

        <div className="mbp-box">
          <div className="mbp-box-body">
            <span>{isEn ? "Tax / VAT" : "ពន្ធសរុប"}</span>
            <b>{loading ? "..." : formatMoney(totals.taxBill + totals.tax)}</b>
            <small>
              ≈ {formatKHR(totals.taxBill + totals.tax, activeRate)}
            </small>
          </div>
          <span className="mbp-box-ico coral">
            <Landmark size={19} />
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="mbp-filters">
        <div className="mbp-search">
          <Search size={15} />
          <input
            className="mbp-input"
            type="text"
            placeholder={
              isEn
                ? "Search invoice no, notes..."
                : "ស្វែងរកលេខវិក្កយបត្រ កំណត់ចំណាំ..."
            }
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          className="mbp-select"
          value={billTypeFilter}
          onChange={(e) => setBillTypeFilter(e.target.value)}
        >
          <option value="">{isEn ? "All Types" : "គ្រប់ប្រភេទ"}</option>
          {BILL_TYPES.map((b) => (
            <option key={b.value} value={b.value}>
              {isEn ? b.en : b.kh}
            </option>
          ))}
        </select>

        <div className="mbp-date-group">
          <button
            type="button"
            className="mbp-btn mbp-btn-ico"
            onClick={() => stepMonth(-1)}
          >
            <ChevronLeft size={15} />
          </button>
          <select
            className="mbp-select"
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
            className="mbp-select"
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
          >
            <option value="">{isEn ? "All Years" : "គ្រប់ឆ្នាំ"}</option>
            {[String(now.getFullYear()), String(now.getFullYear() - 1)].map(
              (y) => (
                <option key={y} value={y}>
                  {isEn ? y : `ឆ្នាំ ${y}`}
                </option>
              ),
            )}
          </select>
          <button
            type="button"
            className="mbp-btn mbp-btn-ico"
            onClick={() => stepMonth(1)}
          >
            <ChevronRight size={15} />
          </button>
          {(yearFilter || monthFilter || billTypeFilter || search) && (
            <button
              type="button"
              className="mbp-btn"
              onClick={() => {
                setMonthFilter("");
                setYearFilter("");
                setBillTypeFilter("");
                setSearch("");
              }}
              title={isEn ? "Reset filters" : "សម្អាតតម្រង"}
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="mbp-card">
        <div className="mbp-table-scroll">
          <table>
            <thead>
              <tr>
                <SortableTh
                  label={isEn ? "Month" : "ខែ"}
                  sortKey="billing_month"
                  sortConfig={sortConfig}
                  onSort={toggleSort}
                />
                <SortableTh
                  label={isEn ? "Type" : "ប្រភេទ"}
                  sortKey="bill_type"
                  sortConfig={sortConfig}
                  onSort={toggleSort}
                />
                <SortableTh
                  label={isEn ? "Invoice No" : "លេខវិក្កយបត្រ"}
                  sortKey="invoice_no"
                  sortConfig={sortConfig}
                  onSort={toggleSort}
                />
                <SortableTh
                  label={isEn ? "Usage" : "បរិមាណ"}
                  sortKey="usage_unit"
                  sortConfig={sortConfig}
                  onSort={toggleSort}
                />
                <SortableTh
                  label={isEn ? "Amount ($)" : "ដើម ($)"}
                  sortKey="amount"
                  sortConfig={sortConfig}
                  onSort={toggleSort}
                />
                <SortableTh
                  label={isEn ? "Tax ($)" : "ពន្ធ ($)"}
                  sortKey="tax_amount"
                  sortConfig={sortConfig}
                  onSort={toggleSort}
                />
                <SortableTh
                  label={isEn ? "Total ($)" : "សរុប ($)"}
                  sortKey="total_amount"
                  sortConfig={sortConfig}
                  onSort={toggleSort}
                />
                <SortableTh
                  label={isEn ? "Method" : "វិធីបង់"}
                  sortKey="payment_method"
                  sortConfig={sortConfig}
                  onSort={toggleSort}
                />
                <SortableTh
                  label={isEn ? "Paid Date" : "ថ្ងៃបង់"}
                  sortKey="paid_date"
                  sortConfig={sortConfig}
                  onSort={toggleSort}
                />
                <SortableTh
                  label={isEn ? "Status" : "ស្ថានភាព"}
                  sortKey="status"
                  sortConfig={sortConfig}
                  onSort={toggleSort}
                />
                <th style={{ padding: "11px 14px" }}>
                  {isEn ? "Actions" : "សកម្មភាព"}
                </th>
              </tr>
            </thead>
            <tbody>
              {pagedBills.map((row) => {
                const tot = Number(
                  row.total_amount ??
                    Number(row.amount || 0) + Number(row.tax_amount || 0),
                );
                return (
                  <tr key={row.id}>
                    <td style={{ fontWeight: 700 }}>{row.billing_month}</td>
                    <td>
                      <span className="mbp-type">
                        {getTypeLabel(row.bill_type)}
                      </span>
                    </td>
                    <td>{row.invoice_no || "-"}</td>
                    <td>
                      {Number(row.usage_unit || 0) > 0
                        ? `${row.usage_unit} ${
                            row.bill_type === "electricity"
                              ? "kWh"
                              : row.bill_type === "water"
                                ? "m³"
                                : row.bill_type === "trash"
                                  ? isEn
                                    ? "rooms"
                                    : "បន្ទប់"
                                  : ""
                          }`
                        : "-"}
                    </td>
                    <td>{formatMoney(row.amount)}</td>
                    <td>{formatMoney(row.tax_amount)}</td>
                    <td className="mbp-money">{formatMoney(tot)}</td>
                    <td>{getMethodLabel(row.payment_method)}</td>
                    <td>
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 5,
                        }}
                      >
                        <CalendarDays
                          size={13}
                          style={{ color: "var(--muted)" }}
                        />
                        {day(row.paid_date)}
                      </span>
                    </td>
                    <td>
                      <span className={`mbp-badge ${row.status || "paid"}`}>
                        {row.status === "pending"
                          ? isEn
                            ? "Pending"
                            : "មិនទាន់បង់"
                          : isEn
                            ? "Paid"
                            : "បានបង់"}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: "inline-flex", gap: 6 }}>
                        <button
                          type="button"
                          className="mbp-btn mbp-btn-sm"
                          onClick={() => openEdit(row)}
                          title={isEn ? "Edit" : "កែប្រែ"}
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          className="mbp-btn mbp-btn-sm danger"
                          onClick={() => handleDelete(row)}
                          title={isEn ? "Delete" : "លុប"}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!loading && filteredBills.length === 0 && (
                <tr>
                  <td colSpan={11} className="mbp-empty">
                    {isEn
                      ? "No monthly bills found"
                      : "មិនមានទិន្នន័យចំណាយប្រចាំខែទេ"}
                  </td>
                </tr>
              )}
            </tbody>
            {filteredBills.length > 0 && (
              <tfoot>
                <tr>
                  <td colSpan={4}>
                    {isEn
                      ? `Total (${filteredBills.length} bills)`
                      : `សរុប (${filteredBills.length} បញ្ជី)`}
                  </td>
                  <td>{formatMoney(totals.amount)}</td>
                  <td>{formatMoney(totals.tax)}</td>
                  <td className="mbp-money">{formatMoney(totals.grand)}</td>
                  <td colSpan={4} />
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        {/* Pagination */}
        {filteredBills.length > 0 && (
          <div className="mbp-pager">
            <div className="mbp-pager-left">
              <span>
                {isEn
                  ? `Showing ${startRow}–${endRow} of ${filteredBills.length}`
                  : `បង្ហាញ ${startRow}–${endRow} នៃ ${filteredBills.length} បញ្ជី`}
              </span>
              <select
                className="mbp-pager-select"
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                title={isEn ? "Rows per page" : "ចំនួនជួរក្នុងមួយទំព័រ"}
              >
                {PAGE_SIZE_OPTIONS.map((sz) => (
                  <option key={sz} value={sz}>
                    {sz} {isEn ? "/ page" : "/ ទំព័រ"}
                  </option>
                ))}
              </select>
            </div>

            <div className="mbp-pager-nav">
              <button
                type="button"
                className="mbp-page-btn"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                title={isEn ? "Previous" : "ទំព័រមុន"}
              >
                <ChevronLeft size={14} />
              </button>

              {pageNumbers.map((item, idx) =>
                item === "..." ? (
                  <span key={`dots-${idx}`} className="mbp-page-dots">
                    ...
                  </span>
                ) : (
                  <button
                    key={item}
                    type="button"
                    className={`mbp-page-btn ${safePage === item ? "active" : ""}`}
                    onClick={() => setPage(item)}
                  >
                    {item}
                  </button>
                ),
              )}

              <button
                type="button"
                className="mbp-page-btn"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                title={isEn ? "Next" : "ទំព័របន្ទាប់"}
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Slim Create / Edit Modal */}
      {modalOpen && (
        <div className="mbp-backdrop" onClick={() => setModalOpen(false)}>
          <div className="mbp-modal" onClick={(e) => e.stopPropagation()}>
            <div className="mbp-modal-head">
              <div className="mbp-modal-head-left">
                <span className="mbp-modal-badge">
                  <Sparkles size={14} />
                </span>
                <div>
                  <h3>
                    {editingId
                      ? isEn
                        ? "Edit Monthly Bill"
                        : "កែប្រែចំណាយប្រចាំខែ"
                      : isEn
                        ? "Add Monthly Bill"
                        : "បន្ថែមចំណាយប្រចាំខែ"}
                  </h3>
                  <p>
                    {isEn
                      ? "Auto-fills from selected month readings"
                      : "ទាញពីការប្រើប្រាស់តាមខែដែលជ្រើស"}
                  </p>
                </div>
              </div>
              <div style={{ display: "flex", gap: 5 }}>
                <button
                  type="button"
                  className="mbp-btn mbp-btn-sm"
                  disabled={loadingReadings}
                  onClick={() => {
                    shouldAutoFillRef.current = true;
                    setForm((prev) =>
                      applyUsageToForm(prev.bill_type, prev, usageTotals),
                    );
                  }}
                >
                  <Wand2 size={12} />
                  <span>{isEn ? "Pull" : "ទាញ"}</span>
                </button>
                <button
                  type="button"
                  className="mbp-btn mbp-btn-sm"
                  onClick={() => setModalOpen(false)}
                >
                  <X size={13} />
                </button>
              </div>
            </div>

            <form
              onSubmit={handleSubmit}
              style={{
                display: "flex",
                flexDirection: "column",
                flex: 1,
                minHeight: 0,
              }}
            >
              <div className="mbp-modal-scroll">
                <div className="mbp-usage-chips">
                  <span className="mbp-chip">
                    {loadingReadings
                      ? "..."
                      : `${form.billing_month} • ${usageTotals.roomCount}${isEn ? "r" : "ប"}`}
                  </span>
                  <span className="mbp-chip elec">
                    <Zap size={10} />
                    {usageTotals.elecKwh} kWh (
                    {formatMoney(usageTotals.elecUsd)})
                  </span>
                  <span className="mbp-chip water">
                    <Droplets size={10} />
                    {usageTotals.waterM3} m³ (
                    {formatMoney(usageTotals.waterUsd)})
                  </span>
                  <span className="mbp-chip trash">
                    {isEn ? "Trash" : "សំរាម"}{" "}
                    {formatMoney(usageTotals.trashUsd)}
                  </span>
                </div>

                <div className="mbp-type-pills">
                  {BILL_TYPES.map((b) => (
                    <button
                      key={b.value}
                      type="button"
                      className={`mbp-pill ${form.bill_type === b.value ? "active" : ""}`}
                      onClick={() => {
                        shouldAutoFillRef.current = true;
                        setForm((prev) =>
                          applyUsageToForm(b.value, prev, usageTotals),
                        );
                      }}
                    >
                      {isEn ? b.en : b.kh}
                    </button>
                  ))}
                </div>

                <div className="mbp-modal-grid">
                  <div className="mbp-field">
                    <label>{isEn ? "Month *" : "ខែត្រូវបង់ *"}</label>
                    <input
                      type="month"
                      required
                      value={form.billing_month}
                      onChange={(e) => {
                        shouldAutoFillRef.current = true;
                        setForm({ ...form, billing_month: e.target.value });
                      }}
                    />
                  </div>

                  <div className="mbp-field">
                    <label>{isEn ? "Invoice No" : "លេខវិក្កយបត្រ"}</label>
                    <div className="mbp-inv-row">
                      <input
                        type="text"
                        placeholder="EDC-20261228-01"
                        value={form.invoice_no}
                        onChange={(e) =>
                          setForm({ ...form, invoice_no: e.target.value })
                        }
                      />
                      <button
                        type="button"
                        className="mbp-gen-btn"
                        onClick={handleGenerateInvoice}
                        title={isEn ? "Generate" : "បង្កើតលេខ"}
                      >
                        <Sparkles size={11} />
                        <span>Gen</span>
                      </button>
                    </div>
                  </div>

                  <div className="mbp-field">
                    <label>
                      {isEn
                        ? `Usage${usageUnitSuffix ? ` (${usageUnitSuffix})` : ""}`
                        : `បរិមាណ${usageUnitSuffix ? ` (${usageUnitSuffix})` : ""}`}
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={form.usage_unit}
                      onChange={(e) =>
                        setForm({ ...form, usage_unit: e.target.value })
                      }
                    />
                  </div>

                  <div className="mbp-field">
                    <label>{isEn ? "Amount ($) *" : "ដើម ($) *"}</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={form.amount}
                      onChange={(e) =>
                        setForm({ ...form, amount: e.target.value })
                      }
                    />
                  </div>

                  <div className="mbp-field">
                    <label>{isEn ? "Tax ($)" : "ពន្ធ ($)"}</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={form.tax_amount}
                      onChange={(e) =>
                        setForm({ ...form, tax_amount: e.target.value })
                      }
                    />
                  </div>

                  <div className="mbp-field">
                    <label>{isEn ? "Method" : "វិធីបង់"}</label>
                    <select
                      value={form.payment_method}
                      onChange={(e) =>
                        setForm({ ...form, payment_method: e.target.value })
                      }
                    >
                      {PAYMENT_METHODS.map((m) => (
                        <option key={m.value} value={m.value}>
                          {isEn ? m.en : m.kh}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="mbp-field">
                    <label>{isEn ? "Paid Date *" : "ថ្ងៃបង់ *"}</label>
                    <input
                      type="date"
                      required
                      value={form.paid_date}
                      onChange={(e) =>
                        setForm({ ...form, paid_date: e.target.value })
                      }
                    />
                  </div>

                  <div className="mbp-field">
                    <label>{isEn ? "Status" : "ស្ថានភាព"}</label>
                    <select
                      value={form.status}
                      onChange={(e) =>
                        setForm({ ...form, status: e.target.value })
                      }
                    >
                      <option value="paid">{isEn ? "Paid" : "បានបង់"}</option>
                      <option value="pending">
                        {isEn ? "Pending" : "មិនទាន់បង់"}
                      </option>
                    </select>
                  </div>

                  <div className="mbp-field full">
                    <label>{isEn ? "Notes" : "កំណត់ចំណាំ"}</label>
                    <textarea
                      value={form.notes}
                      onChange={(e) =>
                        setForm({ ...form, notes: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="mbp-total-card">
                  <span>{isEn ? "Total" : "សរុប (ដើម + ពន្ធ)"}</span>
                  <div style={{ textAlign: "right" }}>
                    <strong>{formatMoney(formPreviewTotal)}</strong>
                    <small>≈ {formatKHR(formPreviewTotal, activeRate)}</small>
                  </div>
                </div>
              </div>

              <div className="mbp-modal-foot">
                <button
                  type="button"
                  className="mbp-btn"
                  onClick={() => setModalOpen(false)}
                >
                  {isEn ? "Cancel" : "បោះបង់"}
                </button>
                <button
                  type="submit"
                  className="mbp-btn primary"
                  disabled={saving}
                >
                  <Save size={13} />
                  <span>{saving ? "..." : isEn ? "Save" : "រក្សាទុក"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
