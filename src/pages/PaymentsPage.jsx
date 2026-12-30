import { useEffect, useMemo, useRef, useState } from "react";
import Swal from "sweetalert2";
import toastr from "toastr";
import {
  CreditCard,
  Banknote,
  QrCode,
  Receipt,
  Plus,
  Pencil,
  Trash2,
  Search,
  RefreshCw,
  X,
  DoorOpen,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Check,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ShieldCheck,
} from "lucide-react";
import {
  listPayments,
  createPayment,
  updatePayment,
  deletePayment,
  listDepositApplications,
} from "../services/paymentService";
import { listInvoices } from "../services/invoiceService";
import { listDeposits } from "../services/depositService";
import { getCurrentUtilityPrice } from "../services/utilityPriceService";
import { useTranslate } from "../utils/translate";

const DEFAULT_RATE = 4000;
const DEFAULT_ELECTRIC_PRICE = 1000;
const DEFAULT_WATER_PRICE = 2000;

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

function formatRielUnit(v) {
  return `${Number(v || 0).toLocaleString("en-US")}`;
}

function formatRielFromUsdOrRiel(val, rate = DEFAULT_RATE) {
  const n = Number(val || 0);
  if (n <= 0) return "0";
  const riel = n < 50 ? Math.round(n * rate) : Math.round(n);
  return `${riel.toLocaleString("en-US")} ៛`;
}

const day = (d) => (d ? String(d).slice(0, 10) : "");

function shiftYearMonth(ym, deltaMonths) {
  const [y, m] = String(ym || "").split("-").map(Number);
  if (!y || !m) return new Date().toISOString().slice(0, 7);
  const d = new Date(y, m - 1 + deltaMonths, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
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

const css = `
.pmx {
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
.pmx.dark {
  --bg: #122825; --card: #15302c; --line: #25483f; --soft: #1b3a35;
  --section: #122926;
  --txt: #e3f3ef; --muted: #8fb0a9; --field: #102824;
  --teal: #5eead4; --teal-hover: #99f6e4; --teal-soft: rgba(94,234,212,.15);
  --sky: #67e8f9; --sky-soft: rgba(103,232,249,.14);
  --amber: #fcd34d; --amber-soft: rgba(252,211,77,.14);
  --coral: #fca5a5; --coral-soft: rgba(252,165,165,.14);
}
.pmx *, .pmx *::before, .pmx *::after { box-sizing: border-box; }
.pmx h2, .pmx h3, .pmx p, .pmx label { color: var(--txt); margin: 0; text-align: left; }

.pmx-head {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
  gap: 10px; margin-bottom: 14px;
}
.pmx-title { display: flex; align-items: center; gap: 11px; }
.pmx-title-ico {
  width: 40px; height: 40px; border-radius: 12px; flex: none;
  background: var(--teal-soft); color: var(--teal); display: grid; place-items: center;
}
.pmx-title h2 { font-size: 1.22rem; font-weight: 700; line-height: 1.3; }
.pmx-title p { margin-top: 2px; font-size: .82rem; color: var(--muted); }

/* stat cards */
.pmx-stats {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px; margin-bottom: 14px;
}
.pmx-box {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 14px 16px; min-width: 0;
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  box-shadow: 0 1px 3px rgba(18,65,60,.04);
}
.pmx-box-body span { display: block; font-size: .8rem; color: var(--muted); margin-bottom: 3px; }
.pmx-box-body b { display: block; font-size: 1.15rem; font-weight: 700; color: var(--txt); }
.pmx-box-body small { display: block; font-size: .75rem; font-weight: 600; color: var(--teal); margin-top: 2px; }
.pmx-box-ico { width: 42px; height: 42px; border-radius: 12px; flex: none; display: grid; place-items: center; }
.pmx-box-ico.sky { background: var(--sky-soft); color: var(--sky); }
.pmx-box-ico.teal { background: var(--teal-soft); color: var(--teal); }
.pmx-box-ico.amber { background: var(--amber-soft); color: var(--amber); }

/* buttons */
.pmx-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  height: 38px; padding: 0 15px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--card); color: var(--txt); font: inherit; font-size: .87rem; font-weight: 600; cursor: pointer;
}
.pmx-btn-ico { width: 34px; padding: 0; }
.pmx-btn:hover:not(:disabled) { background: var(--soft); }
.pmx-btn.primary { background: var(--teal); border-color: var(--teal); color: #fff; }
.pmx.dark .pmx-btn.primary { color: #06302b; }
.pmx-btn.primary:hover:not(:disabled) { background: var(--teal-hover); border-color: var(--teal-hover); }
.pmx-btn:disabled { opacity: .6; cursor: default; }
.pmx-spin { animation: pmx-rot 1s linear infinite; }
@keyframes pmx-rot { to { transform: rotate(360deg); } }

/* filters */
.pmx-filters { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; align-items: center; }
.pmx-search { position: relative; flex: 1 1 220px; }
.pmx-search svg { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--muted); pointer-events: none; }
.pmx-date-group { display: inline-flex; align-items: center; gap: 5px; }
.pmx-select {
  height: 38px; padding: 0 10px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--field); color: var(--txt); font: inherit; font-size: .84rem; font-weight: 600;
  cursor: pointer;
}
.pmx-select:focus { outline: none; border-color: var(--teal); box-shadow: 0 0 0 3px var(--teal-soft); }
.pmx-seg {
  display: inline-flex; padding: 3px; gap: 2px; border-radius: 10px;
  background: var(--card); border: 1px solid var(--line); flex-wrap: wrap;
}
.pmx-seg button {
  padding: 6px 11px; border: 0; border-radius: 7px; background: transparent;
  color: var(--muted); font: inherit; font-size: .8rem; font-weight: 600; cursor: pointer;
}
.pmx-seg button.on { background: var(--teal); color: #fff; }
.pmx.dark .pmx-seg button.on { color: #06302b; }

.pmx-input {
  width: 100%; height: 38px; padding: 0 12px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--field); color: var(--txt); font: inherit; font-size: .88rem;
}
.pmx-input:focus { outline: none; border-color: var(--teal); box-shadow: 0 0 0 3px var(--teal-soft); }
.pmx-search .pmx-input { padding-left: 36px; }
.pmx.dark .pmx-input, .pmx.dark .pmx-select { color-scheme: dark; }

/* searchable dropdown */
.ss-wrap { position: relative; width: 100%; }
.ss-trigger {
  width: 100%; height: 38px; padding: 0 12px; border-radius: 10px;
  border: 1px solid var(--line); background: var(--field); color: var(--txt);
  font: inherit; font-size: .86rem; cursor: pointer;
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  text-align: left; transition: border-color .15s, box-shadow .15s;
}
.ss-trigger:hover { border-color: var(--teal); }
.ss-trigger.open { border-color: var(--teal); box-shadow: 0 0 0 3px var(--teal-soft); }
.ss-trigger-main {
  flex: 1; min-width: 0; font-weight: 500;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.ss-trigger-ph { color: var(--muted); font-weight: 400; }
.ss-chevron { flex: none; color: var(--muted); transition: transform .15s ease; }
.ss-trigger.open .ss-chevron { transform: rotate(180deg); color: var(--teal); }

.ss-panel {
  position: absolute; top: calc(100% + 5px); left: 0; right: 0; z-index: 80;
  background: var(--card); border: 1px solid var(--line); border-radius: 10px;
  box-shadow: 0 10px 26px rgba(10, 40, 36, .16); overflow: hidden;
}
.ss-search-box {
  position: relative; padding: 6px; border-bottom: 1px solid var(--line);
  background: var(--section);
}
.ss-search-box svg {
  position: absolute; left: 15px; top: 50%; transform: translateY(-50%);
  color: var(--muted); pointer-events: none;
}
.ss-search-input {
  width: 100%; height: 32px; padding: 0 10px 0 30px; border-radius: 7px;
  border: 1px solid var(--line); background: var(--field); color: var(--txt);
  font: inherit; font-size: .82rem; outline: none;
}
.ss-search-input:focus { border-color: var(--teal); }
.ss-list { max-height: 190px; overflow-y: auto; padding: 4px; }
.ss-opt {
  width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding: 7px 10px; border: 0; border-radius: 7px; background: transparent;
  color: var(--txt); font: inherit; font-size: .84rem; cursor: pointer; text-align: left;
  transition: background .12s ease;
}
.ss-opt:hover { background: var(--soft); }
.ss-opt.selected { background: var(--teal-soft); color: var(--teal); font-weight: 600; }
.ss-opt-title {
  flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.ss-opt-right { flex: none; display: inline-flex; align-items: center; gap: 5px; }
.ss-opt-badge { font-size: .78rem; font-weight: 600; color: var(--teal); white-space: nowrap; }
.ss-empty { padding: 10px; text-align: center; font-size: .8rem; color: var(--muted); }

/* table */
.pmx-card {
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  overflow: hidden; box-shadow: 0 1px 3px rgba(18,65,60,.04);
}
.pmx-table-scroll {
  width: 100%;
  overflow-x: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--line) transparent;
}
.pmx-table-scroll::-webkit-scrollbar { height: 6px; }
.pmx-table-scroll::-webkit-scrollbar-track { background: transparent; }
.pmx-table-scroll::-webkit-scrollbar-thumb { background: var(--line); border-radius: 999px; }
.pmx table {
  width: max-content; min-width: 100%;
  border-collapse: separate; border-spacing: 0; font-size: .85rem;
}
.pmx th {
  text-align: left; padding: 12px 16px; font-weight: 700; font-size: .78rem;
  color: var(--muted); background: var(--soft); white-space: nowrap;
  border-bottom: 1px solid var(--line);
}
.pmx-sort-btn {
  display: inline-flex; align-items: center; gap: 6px; padding: 0; border: 0;
  background: transparent; color: inherit; font: inherit; font-weight: 700;
  cursor: pointer; white-space: nowrap;
}
.pmx-sort-btn:hover, .pmx-sort-btn.active { color: var(--teal); }
.pmx td {
  padding: 11px 16px; border-bottom: 1px solid var(--line);
  vertical-align: middle; white-space: nowrap; background: var(--card);
}
.pmx tbody tr:last-child td { border-bottom: 0; }
.pmx tbody tr:hover td { background: var(--soft); }
.pmx .num { text-align: right; }

.pmx th.sticky-r, .pmx td.sticky-r {
  position: sticky; right: 0; z-index: 3;
  box-shadow: -6px 0 12px -8px rgba(18, 65, 60, .14);
}
.pmx th.sticky-r { background: var(--soft); z-index: 4; }
.pmx tbody tr:hover td.sticky-r { background: var(--soft); }

.pmx-money { font-weight: 700; color: var(--teal); }
.pmx-khr-cell { font-weight: 600; color: var(--teal); }

.pmx-badge {
  display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px;
  border-radius: 999px; font-size: .76rem; font-weight: 600;
}
.pmx-badge::before { content: ''; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.pmx-badge.completed { background: var(--teal-soft); color: var(--teal); }
.pmx-badge.cancelled { background: var(--coral-soft); color: var(--coral); }

.pmx-method {
  display: inline-flex; align-items: center; gap: 5px; padding: 3px 9px;
  border-radius: 8px; font-size: .76rem; font-weight: 600;
  background: var(--sky-soft); color: var(--sky);
}
.pmx-method.cash { background: var(--amber-soft); color: var(--amber); }
.pmx-offset-chip {
  display: inline-flex; align-items: center;
  padding: 2px 8px; border-radius: 999px;
  font-size: .73rem; font-weight: 700;
  background: var(--teal-soft); color: var(--teal);
}

.pmx-actions { display: inline-flex; gap: 6px; }
.pmx-icon-btn {
  width: 32px; height: 32px; display: grid; place-items: center; border-radius: 8px;
  border: 1px solid var(--line); background: var(--card); color: var(--muted); cursor: pointer;
}
.pmx-icon-btn:hover { background: var(--teal-soft); color: var(--teal); border-color: var(--teal); }
.pmx-icon-btn.danger:hover { background: var(--coral-soft); color: var(--coral); border-color: var(--coral); }
.pmx-empty { text-align: center; color: var(--muted); padding: 32px 14px !important; }

.pmx-table-foot {
  display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  padding: 9px 14px; font-size: .8rem; color: var(--muted);
  background: var(--section); border-top: 1px solid var(--line);
}

/* modal */
.pmx-overlay {
  position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; padding: 16px;
  background: rgba(10, 40, 36, .48); backdrop-filter: blur(3px);
}
.pmx-modal {
  width: 100%; max-width: 580px; max-height: calc(100vh - 32px);
  display: flex; flex-direction: column;
  background: var(--card); border: 1px solid var(--line); border-radius: 18px; overflow: hidden;
  box-shadow: 0 24px 60px rgba(0,0,0,.24);
}
.pmx-modal-head {
  flex: none; display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 16px 22px; border-bottom: 1px solid var(--line);
}
.pmx-modal form { display: flex; flex-direction: column; flex: 1; min-height: 0; overflow: hidden; }
.pmx-modal-body {
  padding: 18px 22px; overflow-y: auto; flex: 1; min-height: 0;
  display: flex; flex-direction: column; gap: 12px;
}
.pmx-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.pmx-field label { display: block; margin-bottom: 5px; font-size: .79rem; font-weight: 600; color: var(--muted); }
.pmx-req { color: var(--coral); margin-left: 2px; }

/* deposit offset box */
.pmx-offset-box {
  border: 1px solid var(--line); background: var(--soft); border-radius: 12px; padding: 12px;
}
.pmx-offset-toggle {
  display: flex; align-items: center; gap: 8px; font-weight: 700; font-size: .86rem; cursor: pointer;
}
.pmx-offset-row {
  display: grid; grid-template-columns: 1fr 145px; gap: 8px; margin-top: 10px;
}
.pmx-offset-meta {
  display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap;
  margin-top: 8px; font-size: .8rem; color: var(--muted);
}
.pmx-offset-history {
  margin-top: 8px; padding-top: 8px; border-top: 1px dashed var(--line);
  font-size: .78rem; color: var(--muted);
}

.pmx-preview {
  display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px;
  padding: 12px 14px; border-radius: 12px;
  background: var(--section); border: 1px solid var(--line);
}
.pmx-preview div span { display: block; font-size: .74rem; color: var(--muted); }
.pmx-preview div b { display: block; font-size: 1rem; color: var(--teal); margin-top: 2px; }
.pmx-preview div small { display: block; font-size: .73rem; color: var(--muted); }

.pmx-foot {
  flex: none; display: flex; justify-content: flex-end; gap: 10px;
  padding: 14px 22px; border-top: 1px solid var(--line);
}

@media (max-width: 1180px) { .pmx-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 640px) {
  .pmx-stats, .pmx-grid-2, .pmx-preview, .pmx-offset-row { grid-template-columns: 1fr; }
}
`;

function SearchSelect({
  value,
  onChange,
  options,
  placeholder,
  searchPlaceholder,
  emptyText = "មិនមានទិន្នន័យ",
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const wrapRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  useEffect(() => {
    if (open && inputRef.current) inputRef.current.focus();
    else setQuery("");
  }, [open]);

  const selected = useMemo(
    () => options.find((o) => String(o.value) === String(value)) || null,
    [options, value],
  );

  const filtered = useMemo(() => {
    const kw = query.trim().toLowerCase();
    if (!kw) return options;
    return options.filter((o) =>
      `${o.title} ${o.badge || ""} ${o.keywords || ""}`
        .toLowerCase()
        .includes(kw),
    );
  }, [options, query]);

  return (
    <div className="ss-wrap" ref={wrapRef}>
      <button
        type="button"
        className={`ss-trigger ${open ? "open" : ""}`}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="ss-trigger-main">
          {selected ? (
            <>
              {selected.title}
              {selected.badge ? ` (${selected.badge})` : ""}
            </>
          ) : (
            <span className="ss-trigger-ph">{placeholder}</span>
          )}
        </span>
        <ChevronDown size={15} className="ss-chevron" />
      </button>

      {open && (
        <div className="ss-panel">
          <div className="ss-search-box">
            <Search size={13} />
            <input
              ref={inputRef}
              type="text"
              className="ss-search-input"
              placeholder={searchPlaceholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="ss-list">
            {filtered.map((opt) => {
              const isSelected = String(opt.value) === String(value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  className={`ss-opt ${isSelected ? "selected" : ""}`}
                  onClick={() => {
                    onChange(String(opt.value));
                    setOpen(false);
                  }}
                >
                  <span className="ss-opt-title">{opt.title}</span>
                  <span className="ss-opt-right">
                    {opt.badge && (
                      <span className="ss-opt-badge">{opt.badge}</span>
                    )}
                    {isSelected && <Check size={14} />}
                  </span>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <div className="ss-empty">{emptyText}</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const EMPTY_FORM = {
  receipt_no: "",
  invoice_id: "",
  amount: "",
  payment_method: "cash",
  reference_no: "",
  status: "completed",
  note: "",
  offset_enabled: false,
  offset_deposit_id: "",
  offset_amount: "0",
};

export default function PaymentsPage() {
  const { lang, t, p } = useTranslate("payments");
  const isEn = lang === "en";

  const now = useMemo(() => new Date(), []);

  const [payments, setPayments] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [deposits, setDeposits] = useState([]);
  const [depositApps, setDepositApps] = useState([]);
  const [activePrice, setActivePrice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [methodFilter, setMethodFilter] = useState("");
  const [yearFilter, setYearFilter] = useState(() =>
    String(new Date().getFullYear()),
  );
  const [monthFilter, setMonthFilter] = useState(() =>
    String(new Date().getMonth() + 1).padStart(2, "0"),
  );
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("room");
  const [sortDir, setSortDir] = useState("asc");
  const [isDark, setIsDark] = useState(() =>
    document.documentElement.classList.contains("dark"),
  );

  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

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
      const [payRes, invRes, depRes, appRes, priceRes] =
        await Promise.allSettled([
          listPayments(),
          listInvoices(),
          listDeposits(),
          listDepositApplications(),
          getCurrentUtilityPrice(),
        ]);

      const extract = (res, fallback = []) =>
        res.status === "fulfilled"
          ? (res.value?.data?.data ?? res.value?.data ?? res.value ?? fallback)
          : fallback;

      const rawPay = extract(payRes, []);
      const rawInv = extract(invRes, []);
      const rawDep = extract(depRes, []);
      const rawApps = extract(appRes, []);
      const rawPrice = extract(priceRes, null);

      setPayments(Array.isArray(rawPay) ? rawPay : []);
      setInvoices(Array.isArray(rawInv) ? rawInv : []);
      setDeposits(Array.isArray(rawDep) ? rawDep : []);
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

  useEffect(() => {
    if (!showModal) return undefined;
    const onKey = (e) => e.key === "Escape" && setShowModal(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showModal]);

  const activeExchangeRate =
    Number(activePrice?.exchange_rate) > 0
      ? Number(activePrice.exchange_rate)
      : DEFAULT_RATE;

  const activeElectricPrice =
    Number(
      activePrice?.electricity_price ??
        activePrice?.electric_price ??
        activePrice?.electricity_rate ??
        activePrice?.power_price,
    ) || DEFAULT_ELECTRIC_PRICE;

  const activeWaterPrice =
    Number(
      activePrice?.water_price ??
        activePrice?.water_rate ??
        activePrice?.water_unit_price,
    ) || DEFAULT_WATER_PRICE;

  const availableYears = useMemo(() => {
    const set = new Set([String(now.getFullYear())]);
    payments.forEach((pay) => {
      const d = day(pay.payment_date || pay.paid_at || pay.created_at);
      if (d.length >= 4) set.add(d.slice(0, 4));
    });
    return Array.from(set).sort((a, b) => Number(b) - Number(a));
  }, [payments, now]);

  function handleStepMonth(delta) {
    const base =
      yearFilter && monthFilter
        ? `${yearFilter}-${monthFilter}`
        : new Date().toISOString().slice(0, 7);
    const next = shiftYearMonth(base, delta);
    const [ny, nm] = next.split("-");
    setYearFilter(ny);
    setMonthFilter(nm);
  }

  function handleSort(key) {
    if (sortBy === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(key);
      setSortDir(
        key === "amount" ||
          key === "amount_khr" ||
          key === "deposit_offset" ||
          key === "payment_date" ||
          key === "exchange_rate" ||
          key === "electric_price" ||
          key === "water_price"
          ? "desc"
          : "asc",
      );
    }
  }

  const invoiceOptions = useMemo(
    () =>
      invoices
        .filter((inv) => {
          const balance = Math.max(
            0,
            Number(inv.total_amount || 0) - Number(inv.paid_amount || 0),
          );
          const isUnpaid =
            String(inv.status || "").toLowerCase() !== "paid" && balance > 0;
          const isCurrentEditing =
            editingItem &&
            String(inv.invoice_id) === String(editingItem.invoice_id);
          return editingItem ? isUnpaid || isCurrentEditing : isUnpaid;
        })
        .map((inv) => {
          const roomLabel = inv.room_number || inv.contract_id;
          const balance = Math.max(
            0,
            Number(inv.total_amount || 0) - Number(inv.paid_amount || 0),
          );
          return {
            value: String(inv.invoice_id),
            title: `${inv.invoice_no} — ${isEn ? "Room" : "បន្ទប់"} ${roomLabel}`,
            badge: `${isEn ? "Due" : "ខ្វះ"} ${formatMoney(balance)}`,
            keywords: `${inv.invoice_no} ${roomLabel} ${inv.tenant_name_kh || ""} ${inv.tenant_full_name || ""}`,
          };
        }),
    [invoices, isEn, editingItem],
  );

  const selectedInvoice = useMemo(
    () =>
      invoices.find((i) => String(i.invoice_id) === String(form.invoice_id)) ||
      null,
    [invoices, form.invoice_id],
  );

  const contractDeposits = useMemo(() => {
    if (!selectedInvoice?.contract_id) return [];
    return deposits
      .filter(
        (d) => Number(d.contract_id) === Number(selectedInvoice.contract_id),
      )
      .map((d) => {
        const avail =
          d.remaining_amount !== undefined
            ? Math.max(0, Number(d.remaining_amount || 0))
            : Math.max(
                0,
                Number(d.deposit_amount || 0) -
                  Number(d.applied_amount || 0) -
                  Number(d.utility_arrears || 0) -
                  Number(d.damage_fee || 0) -
                  Number(d.other_deductions || 0) -
                  Number(d.refund_amount || 0),
              );
        return { ...d, avail };
      })
      .filter((d) => d.avail > 0);
  }, [deposits, selectedInvoice]);

  const selectedInvoiceApps = useMemo(() => {
    if (!selectedInvoice?.invoice_id) return [];
    return depositApps.filter(
      (a) => Number(a.invoice_id) === Number(selectedInvoice.invoice_id),
    );
  }, [depositApps, selectedInvoice]);

  const selectedDeposit = useMemo(
    () =>
      contractDeposits.find(
        (d) => String(d.deposit_id) === String(form.offset_deposit_id),
      ) ||
      contractDeposits[0] ||
      null,
    [contractDeposits, form.offset_deposit_id],
  );

  const invTotal = Number(selectedInvoice?.total_amount || 0);
  const invPaid = Number(selectedInvoice?.paid_amount || 0);
  const invDue = Math.max(0, invTotal - invPaid);

  const maxOffset = Math.min(selectedDeposit?.avail || 0, invDue);
  const offsetApplied =
    !editingItem && form.offset_enabled
      ? Math.min(maxOffset, Math.max(0, Number(form.offset_amount || 0)))
      : 0;

  const cashAmt = Math.max(0, Number(form.amount || 0));
  const balanceAfter = Math.max(0, invDue - cashAmt - offsetApplied);

  const offsetByInvoiceId = useMemo(() => {
    const map = new Map();
    depositApps.forEach((a) => {
      const k = Number(a.invoice_id);
      map.set(k, (map.get(k) || 0) + Number(a.amount || 0));
    });
    return map;
  }, [depositApps]);

  const filteredPayments = useMemo(() => {
    const kw = search.trim().toLowerCase();
    const list = payments.filter((pay) => {
      if (methodFilter && String(pay.payment_method || "") !== methodFilter) {
        return false;
      }
      const d = day(pay.payment_date || pay.paid_at || pay.created_at);
      if (yearFilter && d.slice(0, 4) !== yearFilter) return false;
      if (monthFilter && d.slice(5, 7) !== monthFilter) return false;

      if (!kw) return true;
      return (
        String(pay.receipt_no ?? "")
          .toLowerCase()
          .includes(kw) ||
        String(pay.invoice_no ?? "")
          .toLowerCase()
          .includes(kw) ||
        String(pay.room_number ?? "")
          .toLowerCase()
          .includes(kw) ||
        String(pay.reference_no ?? "")
          .toLowerCase()
          .includes(kw) ||
        String(
          pay.tenant_name_kh ??
            pay.tenant_full_name ??
            pay.tenant_name_en ??
            "",
        )
          .toLowerCase()
          .includes(kw)
      );
    });

    const getSortVal = (pay) => {
      switch (sortBy) {
        case "receipt_no":
          return String(pay.receipt_no || pay.payment_id || "");
        case "invoice_no":
          return String(pay.invoice_no || pay.invoice_id || "");
        case "deposit_offset":
          return Number(offsetByInvoiceId.get(Number(pay.invoice_id)) || 0);
        case "room":
          return String(pay.room_number || "");
        case "tenant_name":
          return String(
            pay.tenant_name_kh ??
              pay.tenant_full_name ??
              pay.tenant_name_en ??
              "",
          );
        case "amount":
        case "amount_khr":
          return Number(pay.amount || 0);
        case "exchange_rate":
          return Number(pay.exchange_rate || activeExchangeRate);
        case "electric_price":
          return Number(
            pay.electricity_price ?? pay.electric_price ?? activeElectricPrice,
          );
        case "water_price":
          return Number(pay.water_price ?? activeWaterPrice);
        case "method":
          return String(pay.payment_method || "");
        case "reference_no":
          return String(pay.reference_no || "");
        case "payment_date":
          return day(pay.payment_date || pay.paid_at || pay.created_at);
        case "status":
          return String(pay.status || "");
        default:
          return String(pay.payment_id || "");
      }
    };

    return [...list].sort((a, b) => {
      const av = getSortVal(a);
      const bv = getSortVal(b);
      let cmp = 0;
      if (typeof av === "number" && typeof bv === "number") cmp = av - bv;
      else {
        cmp = String(av).localeCompare(String(bv), undefined, {
          numeric: true,
          sensitivity: "base",
        });
      }
      if (cmp === 0 && sortBy === "room") {
        const da = day(a.payment_date || a.paid_at || a.created_at);
        const db = day(b.payment_date || b.paid_at || b.created_at);
        return db.localeCompare(da);
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [
    payments,
    methodFilter,
    yearFilter,
    monthFilter,
    search,
    sortBy,
    sortDir,
    offsetByInvoiceId,
    activeExchangeRate,
    activeElectricPrice,
    activeWaterPrice,
  ]);

  const stats = useMemo(() => {
    const completed = filteredPayments.filter(
      (x) => x.status === "completed" && !Number(x.is_deposit_offset),
    );
    const totalCollected = completed.reduce(
      (s, x) => s + Number(x.amount || 0),
      0,
    );
    const khqrBank = completed
      .filter(
        (x) =>
          x.payment_method === "khqr" || x.payment_method === "bank_transfer",
      )
      .reduce((s, x) => s + Number(x.amount || 0), 0);
    const cash = completed
      .filter((x) => x.payment_method === "cash")
      .reduce((s, x) => s + Number(x.amount || 0), 0);
    return { count: filteredPayments.length, totalCollected, khqrBank, cash };
  }, [filteredPayments]);

  function handleInvoiceChange(invoiceId) {
    const inv = invoices.find(
      (i) => String(i.invoice_id) === String(invoiceId),
    );
    const balance = inv
      ? Math.max(
          0,
          Number(inv.total_amount || 0) - Number(inv.paid_amount || 0),
        )
      : 0;
    const deps = inv
      ? deposits.filter(
          (d) => Number(d.contract_id) === Number(inv.contract_id),
        )
      : [];
    setForm((prev) => ({
      ...prev,
      invoice_id: invoiceId,
      amount: !editingItem && balance > 0 ? balance.toFixed(2) : prev.amount,
      offset_enabled: false,
      offset_deposit_id: deps[0] ? String(deps[0].deposit_id) : "",
      offset_amount: "0",
    }));
  }

  function openCreateModal() {
    const unpaidInv = invoices.find((inv) => {
      const balance = Math.max(
        0,
        Number(inv.total_amount || 0) - Number(inv.paid_amount || 0),
      );
      return String(inv.status || "").toLowerCase() !== "paid" && balance > 0;
    });
    const balance = unpaidInv
      ? Math.max(
          0,
          Number(unpaidInv.total_amount || 0) -
            Number(unpaidInv.paid_amount || 0),
        )
      : 0;
    const deps = unpaidInv
      ? deposits.filter(
          (d) => Number(d.contract_id) === Number(unpaidInv.contract_id),
        )
      : [];
    setEditingItem(null);
    setForm({
      ...EMPTY_FORM,
      invoice_id: unpaidInv ? String(unpaidInv.invoice_id) : "",
      amount: balance > 0 ? balance.toFixed(2) : "",
      offset_deposit_id: deps[0] ? String(deps[0].deposit_id) : "",
    });
    setShowModal(true);
  }

  function openEditModal(item) {
    setEditingItem(item);
    setForm({
      ...EMPTY_FORM,
      receipt_no: item.receipt_no || "",
      invoice_id: String(item.invoice_id ?? ""),
      amount: String(item.amount ?? ""),
      payment_method: item.payment_method || "cash",
      reference_no: item.reference_no || "",
      status: item.status || "completed",
      note: item.note || "",
    });
    setShowModal(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    const hasOffset = !editingItem && form.offset_enabled && offsetApplied > 0;
    if (!form.invoice_id || (cashAmt <= 0 && !hasOffset)) {
      toastr.warning(p.messages.requiredError, t("missingFields"));
      return;
    }

    setSubmitting(true);
    const payload = {
      receipt_no: form.receipt_no.trim() || undefined,
      invoice_id: Number(form.invoice_id),
      amount: cashAmt,
      payment_method:
        hasOffset && cashAmt === 0 ? "deposit_offset" : form.payment_method,
      reference_no: form.reference_no.trim() || null,
      status: form.status,
      note: form.note.trim() || null,
      ...(hasOffset && selectedDeposit
        ? {
            deposit_offset: {
              enabled: true,
              deposit_id: Number(selectedDeposit.deposit_id),
              contract_id: Number(selectedInvoice?.contract_id || 0),
              amount: offsetApplied,
              currency: selectedDeposit.currency || "USD",
              fx_rate_snapshot: activeExchangeRate,
              notes: form.note.trim() || null,
            },
          }
        : {}),
    };

    try {
      if (editingItem) {
        await updatePayment(editingItem.payment_id, payload);
        toastr.success(p.messages.updated);
      } else {
        await createPayment(payload);
        toastr.success(p.messages.created);
      }
      setShowModal(false);
      fetchData();
    } catch (err) {
      toastr.error(
        err?.response?.data?.message || err?.message || p.messages.saveError,
        t("error"),
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(item) {
    const confirm = await Swal.fire({
      icon: "warning",
      title: t("confirmDelete"),
      text: p.messages.deleteConfirm.replace(
        "{name}",
        item.receipt_no || String(item.payment_id),
      ),
      showCancelButton: true,
      confirmButtonText: t("delete"),
      cancelButtonText: t("cancel"),
      confirmButtonColor: "#c8483a",
      cancelButtonColor: "#0f766e",
    });
    if (!confirm.isConfirmed) return;

    try {
      await deletePayment(item.payment_id);
      toastr.success(p.messages.deleted);
      fetchData();
    } catch (err) {
      toastr.error(
        err?.response?.data?.message || err?.message || p.messages.deleteError,
        t("error"),
      );
    }
  }

  const statCards = [
    {
      key: "count",
      label: p.stats.totalPayments,
      val: String(stats.count),
      sub: isEn ? "receipts" : "បង្កាន់ដៃ",
      tone: "sky",
      icon: Receipt,
    },
    {
      key: "total",
      label: p.stats.totalCollected,
      val: formatMoney(stats.totalCollected),
      sub: `≈ ${formatKHR(stats.totalCollected, activeExchangeRate)}`,
      tone: "teal",
      icon: CreditCard,
    },
    {
      key: "khqr",
      label: p.stats.khqrBank,
      val: formatMoney(stats.khqrBank),
      sub: `≈ ${formatKHR(stats.khqrBank, activeExchangeRate)}`,
      tone: "sky",
      icon: QrCode,
    },
    {
      key: "cash",
      label: p.stats.cash,
      val: formatMoney(stats.cash),
      sub: `≈ ${formatKHR(stats.cash, activeExchangeRate)}`,
      tone: "amber",
      icon: Banknote,
    },
  ];

  const renderSortIcon = (key) => {
    if (sortBy !== key)
      return <ArrowUpDown size={13} style={{ opacity: 0.55 }} />;
    return sortDir === "asc" ? <ArrowUp size={13} /> : <ArrowDown size={13} />;
  };

  const columns = [
    { key: "receipt_no", label: p.fields.receiptNo, minWidth: 165 },
    { key: "invoice_no", label: p.fields.invoice, minWidth: 160 },
    {
      key: "deposit_offset",
      label: isEn ? "Deposit Offset" : "បង្រប់ប្រាក់កក់",
      minWidth: 130,
    },
    { key: "room", label: isEn ? "Room" : "បន្ទប់", minWidth: 115 },
    {
      key: "tenant_name",
      label: isEn ? "Tenant Name" : "ឈ្មោះអ្នកជួល",
      minWidth: 155,
    },
    {
      key: "amount",
      label: isEn ? "Amount ($)" : "ទឹកប្រាក់ ($)",
      minWidth: 120,
    },
    {
      key: "amount_khr",
      label: isEn ? "KHR (៛)" : "លុយខ្មែរ (៛)",
      minWidth: 130,
    },
    {
      key: "exchange_rate",
      label: isEn ? "Rate ៛/$" : "អត្រា ៛/$",
      minWidth: 110,
    },
    {
      key: "electric_price",
      label: isEn ? "Electric ៛" : "ថ្លៃភ្លើង ៛",
      minWidth: 115,
    },
    {
      key: "water_price",
      label: isEn ? "Water ៛" : "ថ្លៃទឹក ៛",
      minWidth: 110,
    },
    { key: "method", label: p.fields.paymentMethod, minWidth: 130 },
    { key: "reference_no", label: p.fields.referenceNo, minWidth: 185 },
    { key: "payment_date", label: p.fields.paymentDate, minWidth: 145 },
    { key: "status", label: p.fields.status, minWidth: 125 },
  ];

  const hasDateFilter = Boolean(yearFilter || monthFilter);

  return (
    <div className={`pmx ${isDark ? "dark" : ""}`}>
      <style>{css}</style>

      {/* Header */}
      <div className="pmx-head">
        <div className="pmx-title">
          <span className="pmx-title-ico">
            <CreditCard size={20} strokeWidth={1.9} />
          </span>
          <div>
            <h2>{p.title}</h2>
            <p>{p.subtitle}</p>
          </div>
        </div>
        <button className="pmx-btn primary" onClick={openCreateModal}>
          <Plus size={16} strokeWidth={2.3} />
          <span>{p.addBtn}</span>
        </button>
      </div>

      {/* Stat Cards */}
      <div className="pmx-stats">
        {statCards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.key} className="pmx-box">
              <div className="pmx-box-body">
                <span>{c.label}</span>
                <b>{loading ? "..." : c.val}</b>
                {!loading && <small>{c.sub}</small>}
              </div>
              <span className={`pmx-box-ico ${c.tone}`}>
                <Icon size={19} />
              </span>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="pmx-filters">
        <div className="pmx-search">
          <Search size={15} />
          <input
            className="pmx-input"
            type="text"
            placeholder={p.searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="pmx-date-group">
          <button
            type="button"
            className="pmx-btn pmx-btn-ico"
            title={isEn ? "Previous month" : "ខែមុន"}
            onClick={() => handleStepMonth(-1)}
          >
            <ChevronLeft size={15} />
          </button>

          <select
            className="pmx-select"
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
            className="pmx-select"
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

          <button
            type="button"
            className="pmx-btn pmx-btn-ico"
            title={isEn ? "Next month" : "ខែបន្ទាប់"}
            onClick={() => handleStepMonth(1)}
          >
            <ChevronRight size={15} />
          </button>

          {hasDateFilter && (
            <button
              type="button"
              className="pmx-btn"
              onClick={() => {
                setMonthFilter("");
                setYearFilter("");
              }}
              title={isEn ? "Clear month/year filter" : "សម្អាតខែ/ឆ្នាំ"}
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="pmx-seg">
          {[
            { val: "", label: p.methodLabel.all },
            { val: "cash", label: p.methodLabel.cash },
            { val: "khqr", label: p.methodLabel.khqr },
            { val: "bank_transfer", label: p.methodLabel.bank_transfer },
          ].map((opt) => (
            <button
              key={opt.val}
              type="button"
              className={methodFilter === opt.val ? "on" : ""}
              onClick={() => setMethodFilter(opt.val)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <button className="pmx-btn" onClick={fetchData} disabled={loading}>
          <RefreshCw size={14} className={loading ? "pmx-spin" : ""} />
          <span>{t("refresh")}</span>
        </button>
      </div>

      {/* Table */}
      <div className="pmx-card">
        <div className="pmx-table-scroll">
          <table>
            <thead>
              <tr>
                {columns.map((col) => {
                  const isActive = sortBy === col.key;
                  return (
                    <th
                      key={col.key}
                      style={{ minWidth: col.minWidth }}
                      aria-sort={
                        isActive
                          ? sortDir === "asc"
                            ? "ascending"
                            : "descending"
                          : "none"
                      }
                    >
                      <button
                        type="button"
                        className={`pmx-sort-btn ${isActive ? "active" : ""}`}
                        onClick={() => handleSort(col.key)}
                      >
                        <span>{col.label}</span>
                        {renderSortIcon(col.key)}
                      </button>
                    </th>
                  );
                })}
                <th className="num sticky-r" style={{ minWidth: 108 }}>
                  {t("actions")}
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredPayments.map((pay) => {
                const tenantName =
                  pay.tenant_name_kh ??
                  pay.tenant_full_name ??
                  pay.tenant_name_en ??
                  "-";
                const method = pay.payment_method || "cash";
                const st = pay.status || "completed";
                const invOffset =
                  offsetByInvoiceId.get(Number(pay.invoice_id)) || 0;

                const rowRate =
                  Number(pay.exchange_rate) > 0
                    ? Number(pay.exchange_rate)
                    : activeExchangeRate;
                const rowElectric =
                  Number(pay.electricity_price ?? pay.electric_price) > 0
                    ? Number(pay.electricity_price ?? pay.electric_price)
                    : activeElectricPrice;
                const rowWater =
                  Number(pay.water_price) > 0
                    ? Number(pay.water_price)
                    : activeWaterPrice;

                return (
                  <tr key={pay.payment_id}>
                    <td style={{ fontWeight: 700, color: "var(--teal)" }}>
                      {pay.receipt_no || `#${pay.payment_id}`}
                    </td>
                    <td style={{ fontWeight: 600 }}>
                      {pay.invoice_no || `#${pay.invoice_id}`}
                    </td>
                    <td>
                      {invOffset > 0 ? (
                        <span className="pmx-offset-chip">
                          -{formatMoney(invOffset)}
                        </span>
                      ) : (
                        <span style={{ color: "var(--muted)" }}>-</span>
                      )}
                    </td>
                    <td>
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          fontWeight: 700,
                        }}
                      >
                        <DoorOpen size={14} style={{ color: "var(--teal)" }} />
                        {pay.room_number || "-"}
                      </span>
                    </td>
                    <td style={{ fontWeight: 600 }}>{tenantName}</td>
                    <td className="pmx-money">{formatMoney(pay.amount)}</td>
                    <td className="pmx-khr-cell">
                      {formatKHR(pay.amount, rowRate)}
                    </td>
                    <td style={{ fontWeight: 600 }}>
                      {formatRielUnit(rowRate)}
                    </td>
                    <td style={{ fontWeight: 600 }}>
                      {formatRielFromUsdOrRiel(rowElectric, rowRate)}
                    </td>
                    <td style={{ fontWeight: 600 }}>
                      {formatRielFromUsdOrRiel(rowWater, rowRate)}
                    </td>
                    <td>
                      <span
                        className={`pmx-method ${method === "cash" ? "cash" : ""}`}
                      >
                        {method === "cash" ? (
                          <Banknote size={13} />
                        ) : (
                          <QrCode size={13} />
                        )}
                        {p.methodLabel[method] || method}
                      </span>
                    </td>
                    <td style={{ color: "var(--muted)" }}>
                      {pay.reference_no || "-"}
                    </td>
                    <td>
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          fontWeight: 600,
                        }}
                      >
                        <CalendarDays
                          size={14}
                          style={{ color: "var(--muted)" }}
                        />
                        {day(pay.payment_date || pay.paid_at || pay.created_at)}
                      </span>
                    </td>
                    <td>
                      <span className={`pmx-badge ${st}`}>
                        {p.statusLabel[st] || st}
                      </span>
                    </td>
                    <td className="num sticky-r">
                      <div className="pmx-actions">
                        <button
                          className="pmx-icon-btn"
                          title={t("edit")}
                          onClick={() => openEditModal(pay)}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          className="pmx-icon-btn danger"
                          title={t("delete")}
                          onClick={() => handleDelete(pay)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!loading && filteredPayments.length === 0 && (
                <tr>
                  <td colSpan={15} className="pmx-empty">
                    {p.empty}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="pmx-table-foot">
          <span>
            {isEn
              ? `Showing ${filteredPayments.length} of ${payments.length} payments • Rate: $1 = ${activeExchangeRate.toLocaleString()} ៛`
              : `កំពុងបង្ហាញ ${filteredPayments.length} / ${payments.length} ប្រតិបត្តិការ • អត្រា: $1 = ${activeExchangeRate.toLocaleString()} ៛`}
          </span>
          <span>{p.scrollHint}</span>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div
          className="pmx-overlay"
          onMouseDown={(e) =>
            e.target === e.currentTarget && setShowModal(false)
          }
        >
          <div className="pmx-modal" role="dialog" aria-modal="true">
            <div className="pmx-modal-head">
              <div>
                <h3>{editingItem ? p.editTitle : p.addTitle}</h3>
                <p
                  style={{
                    fontSize: ".79rem",
                    color: "var(--muted)",
                    marginTop: 2,
                  }}
                >
                  {p.modalDesc}
                </p>
              </div>
              <button
                type="button"
                className="pmx-icon-btn"
                onClick={() => setShowModal(false)}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="pmx-modal-body">
                <div className="pmx-field">
                  <label>
                    {p.fields.invoice}
                    <span className="pmx-req">*</span>
                  </label>
                  <SearchSelect
                    value={form.invoice_id}
                    onChange={handleInvoiceChange}
                    options={invoiceOptions}
                    placeholder={p.placeholders.selectInvoice}
                    searchPlaceholder={
                      isEn
                        ? "Search invoice, room or tenant..."
                        : "ស្វែងរកវិក្កយបត្រ បន្ទប់ ឬអ្នកជួល..."
                    }
                    emptyText={
                      isEn
                        ? "All invoices are already paid"
                        : "វិក្កយបត្រទាំងអស់បានបង់រួចរាល់"
                    }
                  />
                </div>

                <div className="pmx-grid-2">
                  <div className="pmx-field">
                    <label>{p.fields.receiptNo}</label>
                    <input
                      className="pmx-input"
                      type="text"
                      placeholder={p.placeholders.autoReceiptNo}
                      value={form.receipt_no}
                      onChange={(e) =>
                        setForm({ ...form, receipt_no: e.target.value })
                      }
                    />
                  </div>
                  <div className="pmx-field">
                    <label>
                      {p.fields.amount}
                      <span className="pmx-req">*</span>
                    </label>
                    <input
                      className="pmx-input"
                      type="number"
                      step="0.01"
                      min="0"
                      required={!form.offset_enabled}
                      value={form.amount}
                      onChange={(e) =>
                        setForm({ ...form, amount: e.target.value })
                      }
                    />
                  </div>
                </div>

                {!editingItem && selectedInvoice && (
                  <div className="pmx-offset-box">
                    {contractDeposits.length === 0 ? (
                      <div style={{ fontSize: ".8rem", color: "var(--muted)" }}>
                        {isEn
                          ? `No available deposit for contract #${selectedInvoice.contract_id ?? "-"}`
                          : `គ្មានប្រាក់កក់នៅសល់សម្រាប់កិច្ចសន្យា #${selectedInvoice.contract_id ?? "-"}`}
                      </div>
                    ) : (
                      <>
                        <label className="pmx-offset-toggle">
                          <input
                            type="checkbox"
                            checked={form.offset_enabled}
                            onChange={(e) => {
                              const enabled = e.target.checked;
                              const defAmt = enabled
                                ? Math.min(
                                    maxOffset,
                                    Number(form.offset_amount || maxOffset),
                                  )
                                : 0;
                              setForm((prev) => ({
                                ...prev,
                                offset_enabled: enabled,
                                offset_deposit_id:
                                  prev.offset_deposit_id ||
                                  (selectedDeposit
                                    ? String(selectedDeposit.deposit_id)
                                    : ""),
                                offset_amount: String(defAmt),
                                amount:
                                  enabled && invDue > 0
                                    ? Math.max(0, invDue - defAmt).toFixed(2)
                                    : prev.amount,
                              }));
                            }}
                          />
                          <ShieldCheck
                            size={16}
                            style={{ color: "var(--teal)" }}
                          />
                          <span>
                            {isEn
                              ? "Apply from security deposit (Offset)"
                              : "បង្រប់ពីប្រាក់កក់ (Deposit Offset)"}
                          </span>
                        </label>

                        {form.offset_enabled && (
                          <>
                            <div className="pmx-offset-row">
                              <select
                                className="pmx-select"
                                value={
                                  selectedDeposit
                                    ? String(selectedDeposit.deposit_id)
                                    : ""
                                }
                                onChange={(e) => {
                                  const nextDep = contractDeposits.find(
                                    (d) =>
                                      String(d.deposit_id) === e.target.value,
                                  );
                                  const nextMax = Math.min(
                                    nextDep?.avail || 0,
                                    invDue,
                                  );
                                  const nextOffset = Math.min(
                                    nextMax,
                                    Math.max(
                                      0,
                                      Number(form.offset_amount || 0),
                                    ),
                                  );
                                  setForm((prev) => ({
                                    ...prev,
                                    offset_deposit_id: e.target.value,
                                    offset_amount: String(nextOffset),
                                    amount:
                                      invDue > 0
                                        ? Math.max(
                                            0,
                                            invDue - nextOffset,
                                          ).toFixed(2)
                                        : prev.amount,
                                  }));
                                }}
                              >
                                {contractDeposits.map((d) => (
                                  <option
                                    key={d.deposit_id}
                                    value={d.deposit_id}
                                  >
                                    #{d.deposit_id} — {isEn ? "Avail" : "សល់"}:{" "}
                                    {formatMoney(d.avail)}
                                  </option>
                                ))}
                              </select>
                              <input
                                className="pmx-input"
                                type="number"
                                step="0.01"
                                min="0"
                                max={maxOffset}
                                value={form.offset_amount}
                                onChange={(e) => {
                                  const nextAmt = Math.min(
                                    maxOffset,
                                    Math.max(0, Number(e.target.value || 0)),
                                  );
                                  setForm((prev) => ({
                                    ...prev,
                                    offset_amount: String(nextAmt),
                                    amount:
                                      invDue > 0
                                        ? Math.max(0, invDue - nextAmt).toFixed(
                                            2,
                                          )
                                        : prev.amount,
                                  }));
                                }}
                              />
                            </div>
                            <div className="pmx-offset-meta">
                              <span>
                                {isEn ? "Deposit used" : "កាត់ប្រាក់កក់"}:{" "}
                                <b>{formatMoney(offsetApplied)}</b>
                              </span>
                              <span>
                                {isEn ? "Cash/Transfer" : "សាច់ប្រាក់"}:{" "}
                                <b>{formatMoney(cashAmt)}</b>
                              </span>
                            </div>
                          </>
                        )}
                      </>
                    )}

                    {selectedInvoiceApps.length > 0 && (
                      <div className="pmx-offset-history">
                        {isEn ? "Previously applied:" : "ធ្លាប់បង្រប់រួច:"}{" "}
                        {selectedInvoiceApps
                          .map(
                            (a) =>
                              `#${a.deposit_id} (${formatMoney(a.amount)})`,
                          )
                          .join(", ")}
                      </div>
                    )}
                  </div>
                )}

                <div className="pmx-grid-2">
                  <div className="pmx-field">
                    <label>{p.fields.paymentMethod}</label>
                    <select
                      className="pmx-input"
                      value={form.payment_method}
                      onChange={(e) =>
                        setForm({ ...form, payment_method: e.target.value })
                      }
                    >
                      <option value="cash">{p.methodLabel.cash}</option>
                      <option value="khqr">{p.methodLabel.khqr}</option>
                      <option value="bank_transfer">
                        {p.methodLabel.bank_transfer}
                      </option>
                    </select>
                  </div>
                  <div className="pmx-field">
                    <label>{p.fields.status}</label>
                    <select
                      className="pmx-input"
                      value={form.status}
                      onChange={(e) =>
                        setForm({ ...form, status: e.target.value })
                      }
                    >
                      <option value="completed">
                        {p.statusLabel.completed}
                      </option>
                      <option value="cancelled">
                        {p.statusLabel.cancelled}
                      </option>
                    </select>
                  </div>
                </div>

                <div className="pmx-field">
                  <label>{p.fields.referenceNo}</label>
                  <input
                    className="pmx-input"
                    type="text"
                    placeholder={p.placeholders.referenceNo}
                    value={form.reference_no}
                    onChange={(e) =>
                      setForm({ ...form, reference_no: e.target.value })
                    }
                  />
                </div>

                <div className="pmx-field">
                  <label>{p.fields.note}</label>
                  <input
                    className="pmx-input"
                    type="text"
                    placeholder={p.placeholders.note}
                    value={form.note}
                    onChange={(e) => setForm({ ...form, note: e.target.value })}
                  />
                </div>

                {selectedInvoice && (
                  <div className="pmx-preview">
                    <div>
                      <span>{p.fields.invoiceTotal}</span>
                      <b>{formatMoney(invTotal)}</b>
                      <small>≈ {formatKHR(invTotal, activeExchangeRate)}</small>
                    </div>
                    <div>
                      <span>{p.fields.alreadyPaid}</span>
                      <b>{formatMoney(invPaid + offsetApplied)}</b>
                      <small>
                        ≈{" "}
                        {formatKHR(invPaid + offsetApplied, activeExchangeRate)}
                      </small>
                    </div>
                    <div>
                      <span>{p.fields.balanceAfter}</span>
                      <b
                        style={{
                          color:
                            balanceAfter > 0 ? "var(--coral)" : "var(--teal)",
                        }}
                      >
                        {formatMoney(balanceAfter)}
                      </b>
                      <small>
                        ≈ {formatKHR(balanceAfter, activeExchangeRate)}
                      </small>
                    </div>
                  </div>
                )}
              </div>

              <div className="pmx-foot">
                <button
                  type="button"
                  className="pmx-btn"
                  onClick={() => setShowModal(false)}
                >
                  {t("cancel")}
                </button>
                <button
                  type="submit"
                  className="pmx-btn primary"
                  disabled={submitting}
                >
                  {submitting
                    ? t("saving")
                    : editingItem
                      ? p.updateBtn
                      : p.saveBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}