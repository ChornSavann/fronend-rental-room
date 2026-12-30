import { useEffect, useMemo, useRef, useState } from "react";
import Swal from "sweetalert2";
import toastr from "toastr";
import {
  Receipt,
  DollarSign,
  CheckCircle2,
  AlertCircle,
  Plus,
  Pencil,
  Trash2,
  Search,
  RefreshCw,
  X,
  CalendarDays,
  DoorOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Check,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import {
  listInvoices,
  createInvoice,
  updateInvoice,
  deleteInvoice,
} from "../services/invoiceService";
import { listContracts } from "../services/contractService";
import { listUtilityReadings } from "../services/utilityReadingService";
import { getCurrentUtilityPrice } from "../services/utilityPriceService";
import { useTranslate } from "../utils/translate";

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

function isInvoicePaid(inv) {
  const status = String(inv?.status ?? inv?.payment_status ?? "")
    .trim()
    .toLowerCase();
  const total = Number(inv?.total_amount ?? 0);
  const paid = Number(inv?.paid_amount ?? 0);
  const remaining =
    inv?.remaining_amount !== undefined && inv?.remaining_amount !== null
      ? Number(inv.remaining_amount)
      : total - paid;

  return status === "paid" || (total > 0 && remaining <= 0);
}

const day = (d) => (d ? String(d).slice(0, 10) : "");
const monthValue = (d) =>
  d ? String(d).slice(0, 7) : new Date().toISOString().slice(0, 7);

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
.ivx {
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
.ivx.dark {
  --bg: #122825; --card: #15302c; --line: #25483f; --soft: #1b3a35;
  --section: #122926;
  --txt: #e3f3ef; --muted: #8fb0a9; --field: #102824;
  --teal: #5eead4; --teal-hover: #99f6e4; --teal-soft: rgba(94,234,212,.15);
  --sky: #67e8f9; --sky-soft: rgba(103,232,249,.14);
  --amber: #fcd34d; --amber-soft: rgba(252,211,77,.14);
  --coral: #fca5a5; --coral-soft: rgba(252,165,165,.14);
}
.ivx *, .ivx *::before, .ivx *::after { box-sizing: border-box; }
.ivx h2, .ivx h3, .ivx p, .ivx label { color: var(--txt); margin: 0; text-align: left; }

.ivx-head {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
  gap: 10px; margin-bottom: 14px;
}
.ivx-title { display: flex; align-items: center; gap: 11px; }
.ivx-title-ico {
  width: 40px; height: 40px; border-radius: 12px; flex: none;
  background: var(--teal-soft); color: var(--teal); display: grid; place-items: center;
}
.ivx-title h2 { font-size: 1.22rem; font-weight: 700; line-height: 1.3; }
.ivx-title p { margin-top: 2px; font-size: .82rem; color: var(--muted); }

/* stat cards */
.ivx-stats {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px; margin-bottom: 14px;
}
.ivx-box {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 14px 16px; min-width: 0;
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  box-shadow: 0 1px 3px rgba(18,65,60,.04);
}
.ivx-box-body span { display: block; font-size: .8rem; color: var(--muted); margin-bottom: 3px; }
.ivx-box-body b { display: block; font-size: 1.15rem; font-weight: 700; color: var(--txt); }
.ivx-box-body small { display: block; font-size: .75rem; font-weight: 600; color: var(--teal); margin-top: 2px; }
.ivx-box-ico { width: 42px; height: 42px; border-radius: 12px; flex: none; display: grid; place-items: center; }
.ivx-box-ico.sky { background: var(--sky-soft); color: var(--sky); }
.ivx-box-ico.teal { background: var(--teal-soft); color: var(--teal); }
.ivx-box-ico.amber { background: var(--amber-soft); color: var(--amber); }
.ivx-box-ico.coral { background: var(--coral-soft); color: var(--coral); }

/* buttons */
.ivx-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  height: 38px; padding: 0 15px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--card); color: var(--txt); font: inherit; font-size: .87rem; font-weight: 600; cursor: pointer;
}
.ivx-btn-ico { width: 34px; padding: 0; }
.ivx-btn:hover:not(:disabled) { background: var(--soft); }
.ivx-btn.primary { background: var(--teal); border-color: var(--teal); color: #fff; }
.ivx.dark .ivx-btn.primary { color: #06302b; }
.ivx-btn.primary:hover:not(:disabled) { background: var(--teal-hover); border-color: var(--teal-hover); }
.ivx-btn:disabled { opacity: .6; cursor: default; }
.ivx-spin { animation: ivx-rot 1s linear infinite; }
@keyframes ivx-rot { to { transform: rotate(360deg); } }

/* filters */
.ivx-filters { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; align-items: center; }
.ivx-search { position: relative; flex: 1 1 220px; }
.ivx-search svg { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--muted); pointer-events: none; }
.ivx-date-group { display: inline-flex; align-items: center; gap: 5px; }
.ivx-select {
  height: 38px; padding: 0 10px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--field); color: var(--txt); font: inherit; font-size: .84rem; font-weight: 600;
  cursor: pointer;
}
.ivx-select:focus { outline: none; border-color: var(--teal); box-shadow: 0 0 0 3px var(--teal-soft); }
.ivx-seg {
  display: inline-flex; padding: 3px; gap: 2px; border-radius: 10px;
  background: var(--card); border: 1px solid var(--line); flex-wrap: wrap;
}
.ivx-seg button {
  padding: 6px 11px; border: 0; border-radius: 7px; background: transparent;
  color: var(--muted); font: inherit; font-size: .8rem; font-weight: 600; cursor: pointer;
}
.ivx-seg button.on { background: var(--teal); color: #fff; }
.ivx.dark .ivx-seg button.on { color: #06302b; }

.ivx-input {
  width: 100%; height: 38px; padding: 0 12px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--field); color: var(--txt); font: inherit; font-size: .88rem;
}
.ivx-input:focus { outline: none; border-color: var(--teal); box-shadow: 0 0 0 3px var(--teal-soft); }
.ivx-search .ivx-input { padding-left: 36px; }
.ivx.dark .ivx-input, .ivx.dark .ivx-select { color-scheme: dark; }

/* searchable dropdown (compact) */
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
.ss-opt-badge {
  font-size: .78rem; font-weight: 600; color: var(--teal); white-space: nowrap;
}
.ss-empty { padding: 10px; text-align: center; font-size: .8rem; color: var(--muted); }

/* table */
.ivx-card {
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  overflow: hidden; box-shadow: 0 1px 3px rgba(18,65,60,.04);
}
.ivx-table-scroll {
  width: 100%;
  overflow-x: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--line) transparent;
}
.ivx table {
  width: max-content;
  min-width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  font-size: .85rem;
}
.ivx th {
  text-align: left;
  padding: 12px 16px;
  font-weight: 700;
  font-size: .78rem;
  color: var(--muted);
  background: var(--soft);
  white-space: nowrap;
  border-bottom: 1px solid var(--line);
}
.ivx-sort-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
}
.ivx-sort-btn:hover, .ivx-sort-btn.active { color: var(--teal); }
.ivx td {
  padding: 11px 16px;
  border-bottom: 1px solid var(--line);
  vertical-align: middle;
  white-space: nowrap;
  background: var(--card);
}
.ivx tbody tr:last-child td { border-bottom: 0; }
.ivx tbody tr:hover td { background: var(--soft); }
.ivx .num { text-align: right; }

.ivx th.sticky-r, .ivx td.sticky-r {
  position: sticky; right: 0; z-index: 3;
  box-shadow: -6px 0 12px -8px rgba(18, 65, 60, .14);
}
.ivx th.sticky-r { background: var(--soft); z-index: 4; }
.ivx tbody tr:hover td.sticky-r { background: var(--soft); }

.ivx-money { font-weight: 700; color: var(--teal); }
.ivx-khr-cell { font-weight: 600; color: var(--teal); }

.ivx-badge {
  display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px;
  border-radius: 999px; font-size: .76rem; font-weight: 600;
}
.ivx-badge::before { content: ''; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.ivx-badge.paid { background: var(--teal-soft); color: var(--teal); }
.ivx-badge.partial { background: var(--sky-soft); color: var(--sky); }
.ivx-badge.unpaid { background: var(--amber-soft); color: var(--amber); }
.ivx-badge.overdue { background: var(--coral-soft); color: var(--coral); }

.ivx-actions { display: inline-flex; gap: 6px; }
.ivx-icon-btn {
  width: 32px; height: 32px; display: grid; place-items: center; border-radius: 8px;
  border: 1px solid var(--line); background: var(--card); color: var(--muted); cursor: pointer;
}
.ivx-icon-btn:hover { background: var(--teal-soft); color: var(--teal); border-color: var(--teal); }
.ivx-icon-btn.danger:hover { background: var(--coral-soft); color: var(--coral); border-color: var(--coral); }
.ivx-empty { text-align: center; color: var(--muted); padding: 32px 14px !important; }

.ivx-table-foot {
  display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  padding: 9px 14px; font-size: .8rem; color: var(--muted);
  background: var(--section); border-top: 1px solid var(--line);
}

/* modal */
.ivx-overlay {
  position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; padding: 16px;
  background: rgba(10, 40, 36, .48); backdrop-filter: blur(3px);
}
.ivx-modal {
  width: 100%; max-width: 660px; max-height: calc(100vh - 32px);
  display: flex; flex-direction: column;
  background: var(--card); border: 1px solid var(--line); border-radius: 18px; overflow: hidden;
  box-shadow: 0 24px 60px rgba(0,0,0,.24);
}
.ivx-modal-head {
  flex: none;
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 16px 22px; border-bottom: 1px solid var(--line);
}
.ivx-modal form {
  display: flex; flex-direction: column; flex: 1; min-height: 0; overflow: hidden;
}
.ivx-modal-body {
  padding: 18px 22px; overflow-y: auto; flex: 1; min-height: 0;
  display: flex; flex-direction: column; gap: 12px;
}
.ivx-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.ivx-grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.ivx-field label { display: block; margin-bottom: 5px; font-size: .79rem; font-weight: 600; color: var(--muted); }
.ivx-req { color: var(--coral); margin-left: 2px; }

.ivx-preview {
  display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px;
  padding: 12px 14px; border-radius: 12px;
  background: var(--section); border: 1px solid var(--line);
}
.ivx-preview div span { display: block; font-size: .74rem; color: var(--muted); }
.ivx-preview div b { display: block; font-size: 1rem; color: var(--teal); margin-top: 2px; }
.ivx-preview div small { display: block; font-size: .73rem; color: var(--muted); }

.ivx-foot {
  flex: none;
  display: flex; justify-content: flex-end; gap: 10px;
  padding: 14px 22px; border-top: 1px solid var(--line);
}

@media (max-width: 1180px) { .ivx-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 640px) {
  .ivx-stats, .ivx-grid-2, .ivx-grid-3, .ivx-preview { grid-template-columns: 1fr; }
}
`;

function SearchSelect({
  value,
  onChange,
  options,
  placeholder,
  searchPlaceholder,
  emptyText = "មិនមានទិន្នន័យ",
  allowEmpty = false,
  emptyLabel = "",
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
    if (open && inputRef.current) {
      inputRef.current.focus();
    } else {
      setQuery("");
    }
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
            {allowEmpty && (
              <button
                type="button"
                className={`ss-opt ${!value ? "selected" : ""}`}
                onClick={() => {
                  onChange("");
                  setOpen(false);
                }}
              >
                <span className="ss-opt-title">{emptyLabel}</span>
                {!value && <Check size={14} />}
              </button>
            )}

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
  invoice_no: "",
  contract_id: "",
  reading_id: "",
  billing_month: new Date().toISOString().slice(0, 7),
  due_date: "",
  room_fee: "0",
  electric_fee: "0",
  water_fee: "0",
  trash_fee: "0",
  wifi_fee: "0",
  other_fee: "0",
  discount: "0",
  paid_amount: "0",
};

export default function InvoicesPage() {
  const { lang, t, p } = useTranslate("invoices");
  const isEn = lang === "en";

  const now = useMemo(() => new Date(), []);

  const [invoices, setInvoices] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [readings, setReadings] = useState([]);
  const [activePrice, setActivePrice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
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
      const [invRes, conRes, readRes, priceRes] = await Promise.allSettled([
        listInvoices(),
        listContracts(),
        listUtilityReadings(),
        getCurrentUtilityPrice(),
      ]);

      const rawInv =
        invRes.status === "fulfilled"
          ? (invRes.value?.data?.data ??
            invRes.value?.data ??
            invRes.value ??
            [])
          : [];
      const rawCon =
        conRes.status === "fulfilled"
          ? (conRes.value?.data?.data ??
            conRes.value?.data ??
            conRes.value ??
            [])
          : [];
      const rawRead =
        readRes.status === "fulfilled"
          ? (readRes.value?.data?.data ??
            readRes.value?.data ??
            readRes.value ??
            [])
          : [];
      const rawPrice =
        priceRes.status === "fulfilled"
          ? (priceRes.value?.data?.data ??
            priceRes.value?.data ??
            priceRes.value ??
            null)
          : null;

      setInvoices(Array.isArray(rawInv) ? rawInv : []);
      setContracts(Array.isArray(rawCon) ? rawCon : []);
      setReadings(Array.isArray(rawRead) ? rawRead : []);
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

  const readingMap = useMemo(() => {
    const map = new Map();
    readings.forEach((r) => {
      map.set(String(r.reading_id), r);
    });
    return map;
  }, [readings]);

  const availableYears = useMemo(() => {
    const set = new Set([String(now.getFullYear())]);
    invoices.forEach((inv) => {
      const ym = day(inv.billing_month || inv.due_date);
      if (ym.length >= 4) set.add(ym.slice(0, 4));
    });
    return Array.from(set).sort((a, b) => Number(b) - Number(a));
  }, [invoices, now]);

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
        key === "room_fee" ||
          key === "electric_old" ||
          key === "electric_new" ||
          key === "water_old" ||
          key === "water_new" ||
          key === "electric_fee" ||
          key === "water_fee" ||
          key === "other_total" ||
          key === "total_amount" ||
          key === "total_khr" ||
          key === "paid_amount" ||
          key === "balance" ||
          key === "balance_khr" ||
          key === "billing_month" ||
          key === "due_date"
          ? "desc"
          : "asc",
      );
    }
  }

  // បង្ហាញតែបន្ទប់ណាដែលមិនទាន់បានបង់សម្រាប់ខែដែលជ្រើសរើស (ពេល Create)
  const contractOptions = useMemo(() => {
    const selectedMonth = form.billing_month;

    const paidContractIds = new Set(
      invoices
        .filter((inv) => {
          const invMonth = day(inv.billing_month).slice(0, 7);
          const isSameMonth = selectedMonth ? invMonth === selectedMonth : true;
          const isNotEditing = editingItem
            ? Number(inv.invoice_id) !== Number(editingItem.invoice_id)
            : true;
          return isInvoicePaid(inv) && isSameMonth && isNotEditing;
        })
        .map((inv) => String(inv.contract_id)),
    );

    const availableContracts = editingItem
      ? contracts
      : contracts.filter((c) => !paidContractIds.has(String(c.contract_id)));

    return availableContracts.map((c) => {
      const roomLabel = String(c.room_number || c.room_id).replace(
        /^(បន្ទប់|room)\s*/i,
        "",
      );
      const tenant =
        c.tenant_name_kh || c.tenant_full_name || c.tenant_name_en || "";
      return {
        value: String(c.contract_id),
        title: `${isEn ? "Room" : "បន្ទប់"} ${roomLabel}${tenant ? ` — ${tenant}` : ""}`,
        badge: formatMoney(c.monthly_rent),
        keywords: `${roomLabel} ${tenant} ${c.contract_id}`,
      };
    });
  }, [contracts, invoices, form.billing_month, editingItem, isEn]);

  const readingOptions = useMemo(
    () =>
      readings.map((r) => {
        const roomLabel = String(r.room_number || r.room_id).replace(
          /^(បន្ទប់|room)\s*/i,
          "",
        );
        const ym = day(r.billing_month).slice(0, 7);
        const eUsed = Math.max(
          0,
          Number(
            r.electric_used ?? Number(r.electric_new) - Number(r.electric_old),
          ),
        );
        const wUsed = Math.max(
          0,
          Number(r.water_used ?? Number(r.water_new) - Number(r.water_old)),
        );
        const estCost =
          eUsed * Number(r.electric_price || 0) +
          wUsed * Number(r.water_price || 0);
        return {
          value: String(r.reading_id),
          title: `${isEn ? "Room" : "បន្ទប់"} ${roomLabel} — ${ym}`,
          badge: formatMoney(estCost),
          keywords: `${roomLabel} ${ym} ${r.reading_id}`,
        };
      }),
    [readings, isEn],
  );

  const filteredInvoices = useMemo(() => {
    const kw = search.trim().toLowerCase();
    const list = invoices.filter((inv) => {
      if (
        statusFilter &&
        String(inv.status || "").toLowerCase() !== statusFilter
      ) {
        return false;
      }

      const ym = day(inv.billing_month);
      if (yearFilter && ym.slice(0, 4) !== yearFilter) return false;
      if (monthFilter && ym.slice(5, 7) !== monthFilter) return false;

      if (!kw) return true;
      const roomNo = String(inv.room_number ?? "").toLowerCase();
      const tenantName = String(
        inv.tenant_name_kh ?? inv.tenant_full_name ?? inv.tenant_name_en ?? "",
      ).toLowerCase();
      return (
        String(inv.invoice_no ?? "")
          .toLowerCase()
          .includes(kw) ||
        roomNo.includes(kw) ||
        tenantName.includes(kw) ||
        ym.includes(kw)
      );
    });

    const getSortVal = (inv) => {
      const reading = readingMap.get(String(inv.reading_id)) || null;
      const total = Number(inv.total_amount || 0);
      const paid = Number(inv.paid_amount || 0);
      const balance = Math.max(0, total - paid);
      const otherTotal =
        Number(inv.trash_fee || 0) +
        Number(inv.wifi_fee || 0) +
        Number(inv.other_fee || 0) -
        Number(inv.discount || 0);

      switch (sortBy) {
        case "invoice_no":
          return String(inv.invoice_no || inv.invoice_id || "");
        case "room":
          return String(inv.room_number || inv.contract_id || "");
        case "tenant_name":
          return String(
            inv.tenant_name_kh ||
              inv.tenant_full_name ||
              inv.tenant_name_en ||
              "",
          );
        case "billing_month":
          return day(inv.billing_month);
        case "room_fee":
          return Number(inv.room_fee || 0);
        case "electric_old":
          return Number(inv.electric_old ?? reading?.electric_old ?? 0);
        case "electric_new":
          return Number(inv.electric_new ?? reading?.electric_new ?? 0);
        case "water_old":
          return Number(inv.water_old ?? reading?.water_old ?? 0);
        case "water_new":
          return Number(inv.water_new ?? reading?.water_new ?? 0);
        case "electric_fee":
          return Number(inv.electric_fee || 0);
        case "water_fee":
          return Number(inv.water_fee || 0);
        case "other_total":
          return otherTotal;
        case "total_amount":
        case "total_khr":
          return total;
        case "paid_amount":
          return paid;
        case "balance":
        case "balance_khr":
          return balance;
        case "status":
          return String(inv.status || "");
        case "due_date":
          return day(inv.due_date);
        default:
          return String(inv.invoice_id || "");
      }
    };

    return [...list].sort((a, b) => {
      const av = getSortVal(a);
      const bv = getSortVal(b);
      let cmp = 0;
      if (typeof av === "number" && typeof bv === "number") {
        cmp = av - bv;
      } else {
        cmp = String(av).localeCompare(String(bv), undefined, {
          numeric: true,
          sensitivity: "base",
        });
      }
      if (cmp === 0 && sortBy === "room") {
        return day(b.billing_month).localeCompare(day(a.billing_month));
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [
    invoices,
    statusFilter,
    yearFilter,
    monthFilter,
    search,
    sortBy,
    sortDir,
    readingMap,
  ]);

  const stats = useMemo(() => {
    const totalInvoices = filteredInvoices.length;
    const totalAmount = filteredInvoices.reduce(
      (s, i) => s + Number(i.total_amount || 0),
      0,
    );
    const paidAmount = filteredInvoices.reduce(
      (s, i) => s + Number(i.paid_amount || 0),
      0,
    );
    const balanceDue = Math.max(0, totalAmount - paidAmount);
    return { totalInvoices, totalAmount, paidAmount, balanceDue };
  }, [filteredInvoices]);

  function handleContractChange(contractId) {
    const selected = contracts.find(
      (c) => String(c.contract_id) === String(contractId),
    );
    setForm((prev) => ({
      ...prev,
      contract_id: contractId,
      room_fee: selected ? String(selected.monthly_rent ?? 0) : prev.room_fee,
    }));
  }

  function handleReadingChange(readingId) {
    const r = readings.find((x) => String(x.reading_id) === String(readingId));
    if (!r) {
      setForm((prev) => ({ ...prev, reading_id: "" }));
      return;
    }
    const eUsed = Math.max(
      0,
      Number(
        r.electric_used ?? Number(r.electric_new) - Number(r.electric_old),
      ),
    );
    const wUsed = Math.max(
      0,
      Number(r.water_used ?? Number(r.water_new) - Number(r.water_old)),
    );
    setForm((prev) => ({
      ...prev,
      reading_id: readingId,
      electric_fee: (eUsed * Number(r.electric_price || 0)).toFixed(6),
      water_fee: (wUsed * Number(r.water_price || 0)).toFixed(6),
    }));
  }

  function openCreateModal() {
    const targetMonth =
      yearFilter && monthFilter
        ? `${yearFilter}-${monthFilter}`
        : new Date().toISOString().slice(0, 7);
    const paidContractIds = new Set(
      invoices
        .filter(
          (inv) =>
            day(inv.billing_month).slice(0, 7) === targetMonth &&
            isInvoicePaid(inv),
        )
        .map((inv) => String(inv.contract_id)),
    );

    const unpaidContracts = contracts.filter(
      (c) => !paidContractIds.has(String(c.contract_id)),
    );
    const firstContract =
      unpaidContracts.find((c) => c.status === "active") ||
      unpaidContracts[0] ||
      null;

    setEditingItem(null);
    setForm({
      ...EMPTY_FORM,
      contract_id: firstContract ? String(firstContract.contract_id) : "",
      room_fee: firstContract ? String(firstContract.monthly_rent ?? 0) : "0",
      trash_fee: activePrice ? String(activePrice.trash_fee ?? 0) : "0",
      wifi_fee: activePrice ? String(activePrice.wifi_fee ?? 0) : "0",
      billing_month: targetMonth,
    });
    setShowModal(true);
  }

  function openEditModal(item) {
    setEditingItem(item);
    setForm({
      invoice_no: item.invoice_no || "",
      contract_id: String(item.contract_id ?? ""),
      reading_id: item.reading_id ? String(item.reading_id) : "",
      billing_month: monthValue(item.billing_month),
      due_date: day(item.due_date),
      room_fee: String(item.room_fee ?? 0),
      electric_fee: String(item.electric_fee ?? 0),
      water_fee: String(item.water_fee ?? 0),
      trash_fee: String(item.trash_fee ?? 0),
      wifi_fee: String(item.wifi_fee ?? 0),
      other_fee: String(item.other_fee ?? 0),
      discount: String(item.discount ?? 0),
      paid_amount: String(item.paid_amount ?? 0),
    });
    setShowModal(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!form.contract_id || !form.billing_month) {
      toastr.warning(p.messages.requiredError, t("missingFields"));
      return;
    }

    setSubmitting(true);
    const payload = {
      invoice_no: form.invoice_no.trim() || undefined,
      contract_id: Number(form.contract_id),
      reading_id: form.reading_id ? Number(form.reading_id) : null,
      billing_month: `${form.billing_month}-01`,
      due_date: form.due_date || null,
      room_fee: Number(form.room_fee || 0),
      electric_fee: Number(Number(form.electric_fee || 0).toFixed(6)),
      water_fee: Number(Number(form.water_fee || 0).toFixed(6)),
      trash_fee: Number(Number(form.trash_fee || 0).toFixed(6)),
      wifi_fee: Number(Number(form.wifi_fee || 0).toFixed(6)),
      other_fee: Number(form.other_fee || 0),
      discount: Number(form.discount || 0),
      paid_amount: Number(form.paid_amount || 0),
    };

    try {
      if (editingItem) {
        await updateInvoice(editingItem.invoice_id, payload);
        toastr.success(p.messages.updated);
      } else {
        await createInvoice(payload);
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
        item.invoice_no || String(item.invoice_id),
      ),
      showCancelButton: true,
      confirmButtonText: t("delete"),
      cancelButtonText: t("cancel"),
      confirmButtonColor: "#c8483a",
      cancelButtonColor: "#0f766e",
    });
    if (!confirm.isConfirmed) return;

    try {
      await deleteInvoice(item.invoice_id);
      toastr.success(p.messages.deleted);
      fetchData();
    } catch (err) {
      toastr.error(
        err?.response?.data?.message || err?.message || p.messages.deleteError,
        t("error"),
      );
    }
  }

  const previewTotal = Math.max(
    0,
    Number(form.room_fee || 0) +
      Number(form.electric_fee || 0) +
      Number(form.water_fee || 0) +
      Number(form.trash_fee || 0) +
      Number(form.wifi_fee || 0) +
      Number(form.other_fee || 0) -
      Number(form.discount || 0),
  );
  const previewBalance = Math.max(
    0,
    previewTotal - Number(form.paid_amount || 0),
  );

  const statCards = [
    {
      key: "total",
      label: p.stats.totalInvoices,
      val: String(stats.totalInvoices),
      sub: isEn ? "invoices" : "វិក្កយបត្រ",
      tone: "sky",
      icon: Receipt,
    },
    {
      key: "billed",
      label: p.stats.totalAmount,
      val: formatMoney(stats.totalAmount),
      sub: `≈ ${formatKHR(stats.totalAmount, activeExchangeRate)}`,
      tone: "amber",
      icon: DollarSign,
    },
    {
      key: "paid",
      label: p.stats.paidAmount,
      val: formatMoney(stats.paidAmount),
      sub: `≈ ${formatKHR(stats.paidAmount, activeExchangeRate)}`,
      tone: "teal",
      icon: CheckCircle2,
    },
    {
      key: "due",
      label: p.stats.balanceDue,
      val: formatMoney(stats.balanceDue),
      sub: `≈ ${formatKHR(stats.balanceDue, activeExchangeRate)}`,
      tone: "coral",
      icon: AlertCircle,
    },
  ];

  const renderSortIcon = (key) => {
    if (sortBy !== key)
      return <ArrowUpDown size={13} style={{ opacity: 0.55 }} />;
    return sortDir === "asc" ? <ArrowUp size={13} /> : <ArrowDown size={13} />;
  };

  const columns = [
    {
      key: "billing_month",
      label: isEn ? "Month" : "ខែ (ឆឆឆឆ-ខខ)",
      minWidth: 115,
    },
    { key: "room", label: isEn ? "Room" : "បន្ទប់", minWidth: 100 },
    {
      key: "tenant_name",
      label: isEn ? "Tenant Name" : "ឈ្មោះអ្នកជួល",
      minWidth: 150,
    },
    {
      key: "room_fee",
      label: isEn ? "Room Fee ($)" : "ថ្លៃបន្ទប់ ($)",
      minWidth: 115,
    },
    {
      key: "electric_old",
      label: isEn ? "Elec Old" : "ភ្លើងចាស់",
      minWidth: 95,
    },
    {
      key: "electric_new",
      label: isEn ? "Elec New" : "ភ្លើងថ្មី",
      minWidth: 95,
    },
    {
      key: "water_old",
      label: isEn ? "Water Old" : "ទឹកចាស់",
      minWidth: 95,
    },
    {
      key: "water_new",
      label: isEn ? "Water New" : "ទឹកថ្មី",
      minWidth: 95,
    },
    {
      key: "electric_fee",
      label: isEn ? "Elec Fee ($)" : "ថ្លៃភ្លើង ($)",
      minWidth: 110,
    },
    {
      key: "water_fee",
      label: isEn ? "Water Fee ($)" : "ថ្លៃទឹក ($)",
      minWidth: 110,
    },
    {
      key: "other_total",
      label: isEn ? "Other ($)" : "ផ្សេងៗ ($)",
      minWidth: 100,
    },
    {
      key: "total_amount",
      label: isEn ? "Total ($)" : "សរុប ($)",
      minWidth: 115,
    },
    { key: "total_khr", label: isEn ? "Total (៛)" : "សរុប (៛)", minWidth: 125 },
    {
      key: "paid_amount",
      label: isEn ? "Paid ($)" : "បានបង់ ($)",
      minWidth: 110,
    },
    {
      key: "balance",
      label: isEn ? "Balance ($)" : "នៅខ្វះ ($)",
      minWidth: 110,
    },
    { key: "status", label: t("status"), minWidth: 115 },
  ];

  const hasDateFilter = Boolean(yearFilter || monthFilter);

  return (
    <div className={`ivx ${isDark ? "dark" : ""}`}>
      <style>{css}</style>

      {/* Header */}
      <div className="ivx-head">
        <div className="ivx-title">
          <span className="ivx-title-ico">
            <Receipt size={20} strokeWidth={1.9} />
          </span>
          <div>
            <h2>{p.title}</h2>
            <p>{p.subtitle}</p>
          </div>
        </div>
        <button className="ivx-btn primary" onClick={openCreateModal}>
          <Plus size={16} strokeWidth={2.3} />
          <span>{p.addBtn}</span>
        </button>
      </div>

      {/* Stat Cards */}
      <div className="ivx-stats">
        {statCards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.key} className="ivx-box">
              <div className="ivx-box-body">
                <span>{c.label}</span>
                <b>{loading ? "..." : c.val}</b>
                {!loading && <small>{c.sub}</small>}
              </div>
              <span className={`ivx-box-ico ${c.tone}`}>
                <Icon size={19} />
              </span>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="ivx-filters">
        <div className="ivx-search">
          <Search size={15} />
          <input
            className="ivx-input"
            type="text"
            placeholder={p.searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="ivx-date-group">
          <button
            type="button"
            className="ivx-btn ivx-btn-ico"
            title={isEn ? "Previous month" : "ខែមុន"}
            onClick={() => handleStepMonth(-1)}
          >
            <ChevronLeft size={15} />
          </button>

          <select
            className="ivx-select"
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
            className="ivx-select"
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
            className="ivx-btn ivx-btn-ico"
            title={isEn ? "Next month" : "ខែបន្ទាប់"}
            onClick={() => handleStepMonth(1)}
          >
            <ChevronRight size={15} />
          </button>

          {hasDateFilter && (
            <button
              type="button"
              className="ivx-btn"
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

        <div className="ivx-seg">
          {[
            { val: "", label: p.statusLabel.all },
            { val: "unpaid", label: p.statusLabel.unpaid },
            { val: "partial", label: p.statusLabel.partial },
            { val: "paid", label: p.statusLabel.paid },
            { val: "overdue", label: p.statusLabel.overdue },
          ].map((opt) => (
            <button
              key={opt.val}
              type="button"
              className={statusFilter === opt.val ? "on" : ""}
              onClick={() => setStatusFilter(opt.val)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <button className="ivx-btn" onClick={fetchData} disabled={loading}>
          <RefreshCw size={14} className={loading ? "ivx-spin" : ""} />
          <span>{t("refresh")}</span>
        </button>
      </div>

      {/* Table */}
      <div className="ivx-card">
        <div className="ivx-table-scroll">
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
                        className={`ivx-sort-btn ${isActive ? "active" : ""}`}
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
              {filteredInvoices.map((inv) => {
                const reading = readingMap.get(String(inv.reading_id)) || null;
                const electricOld =
                  inv.electric_old ?? reading?.electric_old ?? "-";
                const electricNew =
                  inv.electric_new ?? reading?.electric_new ?? "-";
                const waterOld = inv.water_old ?? reading?.water_old ?? "-";
                const waterNew = inv.water_new ?? reading?.water_new ?? "-";
                const otherTotal =
                  Number(inv.trash_fee || 0) +
                  Number(inv.wifi_fee || 0) +
                  Number(inv.other_fee || 0) -
                  Number(inv.discount || 0);

                const total = Number(inv.total_amount || 0);
                const paid = Number(inv.paid_amount || 0);
                const balance = Math.max(0, total - paid);
                const tenantName =
                  inv.tenant_name_kh ||
                  inv.tenant_full_name ||
                  inv.tenant_name_en ||
                  "-";
                const st = String(inv.status || "unpaid").toLowerCase();

                return (
                  <tr key={inv.invoice_id}>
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
                        {day(inv.billing_month).slice(0, 7)}
                      </span>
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
                        {inv.room_number || `#${inv.contract_id}`}
                      </span>
                    </td>
                    <td style={{ fontWeight: 600 }}>{tenantName}</td>
                    <td>{formatMoney(inv.room_fee)}</td>
                    <td style={{ color: "var(--muted)" }}>{electricOld}</td>
                    <td style={{ fontWeight: 600 }}>{electricNew}</td>
                    <td style={{ color: "var(--muted)" }}>{waterOld}</td>
                    <td style={{ fontWeight: 600 }}>{waterNew}</td>
                    <td>{formatMoney(inv.electric_fee)}</td>
                    <td>{formatMoney(inv.water_fee)}</td>
                    <td>{formatMoney(otherTotal)}</td>
                    <td className="ivx-money">{formatMoney(total)}</td>
                    <td className="ivx-khr-cell">
                      {formatKHR(total, activeExchangeRate)}
                    </td>
                    <td style={{ fontWeight: 600 }}>{formatMoney(paid)}</td>
                    <td
                      style={{
                        fontWeight: 700,
                        color: balance > 0 ? "var(--coral)" : "var(--teal)",
                      }}
                    >
                      {formatMoney(balance)}
                    </td>
                    <td>
                      <span className={`ivx-badge ${st}`}>
                        {p.statusLabel[st] || st}
                      </span>
                    </td>
                    <td className="num sticky-r">
                      <div className="ivx-actions">
                        <button
                          className="ivx-icon-btn"
                          title={t("edit")}
                          onClick={() => openEditModal(inv)}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          className="ivx-icon-btn danger"
                          title={t("delete")}
                          onClick={() => handleDelete(inv)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!loading && filteredInvoices.length === 0 && (
                <tr>
                  <td colSpan={17} className="ivx-empty">
                    {p.empty}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="ivx-table-foot">
          <span>
            {isEn
              ? `Showing ${filteredInvoices.length} of ${invoices.length} invoices • Rate: $1 = ${activeExchangeRate.toLocaleString()} ៛`
              : `កំពុងបង្ហាញ ${filteredInvoices.length} / ${invoices.length} វិក្កយបត្រ • អត្រា: $1 = ${activeExchangeRate.toLocaleString()} ៛`}
          </span>
          <span>{p.scrollHint}</span>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div
          className="ivx-overlay"
          onMouseDown={(e) =>
            e.target === e.currentTarget && setShowModal(false)
          }
        >
          <div className="ivx-modal" role="dialog" aria-modal="true">
            <div className="ivx-modal-head">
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
                className="ivx-icon-btn"
                onClick={() => setShowModal(false)}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="ivx-modal-body">
                <div className="ivx-grid-2">
                  <div className="ivx-field">
                    <label>
                      {p.fields.contract}
                      <span className="ivx-req">*</span>
                    </label>
                    <SearchSelect
                      value={form.contract_id}
                      onChange={handleContractChange}
                      options={contractOptions}
                      placeholder={p.placeholders.selectContract}
                      searchPlaceholder={
                        isEn
                          ? "Search room or tenant..."
                          : "ស្វែងរកបន្ទប់ ឬអ្នកជួល..."
                      }
                      emptyText={
                        isEn
                          ? "No unpaid rooms found"
                          : "គ្មានបន្ទប់មិនទាន់បង់ទេ"
                      }
                    />
                  </div>
                  <div className="ivx-field">
                    <label>{p.fields.reading}</label>
                    <SearchSelect
                      value={form.reading_id}
                      onChange={handleReadingChange}
                      options={readingOptions}
                      placeholder={p.placeholders.noReading}
                      searchPlaceholder={
                        isEn
                          ? "Search room or month..."
                          : "ស្វែងរកបន្ទប់ ឬខែ..."
                      }
                      emptyText={
                        isEn ? "No readings found" : "រកមិនឃើញកំណត់ត្រាកុងទ័រ"
                      }
                      allowEmpty
                      emptyLabel={p.placeholders.noReading}
                    />
                  </div>
                </div>

                <div className="ivx-grid-3">
                  <div className="ivx-field">
                    <label>{p.fields.invoiceNo}</label>
                    <input
                      className="ivx-input"
                      type="text"
                      placeholder={p.placeholders.autoInvoiceNo}
                      value={form.invoice_no}
                      onChange={(e) =>
                        setForm({ ...form, invoice_no: e.target.value })
                      }
                    />
                  </div>
                  <div className="ivx-field">
                    <label>
                      {p.fields.billingMonth}
                      <span className="ivx-req">*</span>
                    </label>
                    <input
                      className="ivx-input"
                      type="month"
                      required
                      value={form.billing_month}
                      onChange={(e) =>
                        setForm({ ...form, billing_month: e.target.value })
                      }
                    />
                  </div>
                  <div className="ivx-field">
                    <label>{p.fields.dueDate}</label>
                    <input
                      className="ivx-input"
                      type="date"
                      value={form.due_date}
                      onChange={(e) =>
                        setForm({ ...form, due_date: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="ivx-grid-3">
                  <div className="ivx-field">
                    <label>{p.fields.roomFee}</label>
                    <input
                      className="ivx-input"
                      type="number"
                      step="0.01"
                      min="0"
                      value={form.room_fee}
                      onChange={(e) =>
                        setForm({ ...form, room_fee: e.target.value })
                      }
                    />
                  </div>
                  <div className="ivx-field">
                    <label>{p.fields.electricFee}</label>
                    <input
                      className="ivx-input"
                      type="number"
                      step="0.000001"
                      min="0"
                      value={form.electric_fee}
                      onChange={(e) =>
                        setForm({ ...form, electric_fee: e.target.value })
                      }
                    />
                  </div>
                  <div className="ivx-field">
                    <label>{p.fields.waterFee}</label>
                    <input
                      className="ivx-input"
                      type="number"
                      step="0.000001"
                      min="0"
                      value={form.water_fee}
                      onChange={(e) =>
                        setForm({ ...form, water_fee: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="ivx-grid-3">
                  <div className="ivx-field">
                    <label>{p.fields.trashFee}</label>
                    <input
                      className="ivx-input"
                      type="number"
                      step="0.000001"
                      min="0"
                      value={form.trash_fee}
                      onChange={(e) =>
                        setForm({ ...form, trash_fee: e.target.value })
                      }
                    />
                  </div>
                  <div className="ivx-field">
                    <label>{p.fields.wifiFee}</label>
                    <input
                      className="ivx-input"
                      type="number"
                      step="0.000001"
                      min="0"
                      value={form.wifi_fee}
                      onChange={(e) =>
                        setForm({ ...form, wifi_fee: e.target.value })
                      }
                    />
                  </div>
                  <div className="ivx-field">
                    <label>{p.fields.otherFee}</label>
                    <input
                      className="ivx-input"
                      type="number"
                      step="0.01"
                      min="0"
                      value={form.other_fee}
                      onChange={(e) =>
                        setForm({ ...form, other_fee: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="ivx-grid-2">
                  <div className="ivx-field">
                    <label>{p.fields.discount}</label>
                    <input
                      className="ivx-input"
                      type="number"
                      step="0.01"
                      min="0"
                      value={form.discount}
                      onChange={(e) =>
                        setForm({ ...form, discount: e.target.value })
                      }
                    />
                  </div>
                  <div className="ivx-field">
                    <label>{p.fields.paidAmount}</label>
                    <input
                      className="ivx-input"
                      type="number"
                      step="0.01"
                      min="0"
                      value={form.paid_amount}
                      onChange={(e) =>
                        setForm({ ...form, paid_amount: e.target.value })
                      }
                    />
                  </div>
                </div>

                {/* Live Summary */}
                <div className="ivx-preview">
                  <div>
                    <span>{p.fields.totalAmount}</span>
                    <b>{formatMoney(previewTotal)}</b>
                    <small>
                      ≈ {formatKHR(previewTotal, activeExchangeRate)}
                    </small>
                  </div>
                  <div>
                    <span>{p.fields.paidAmount}</span>
                    <b>{formatMoney(form.paid_amount)}</b>
                    <small>
                      ≈ {formatKHR(form.paid_amount, activeExchangeRate)}
                    </small>
                  </div>
                  <div>
                    <span>{p.fields.balance}</span>
                    <b
                      style={{
                        color:
                          previewBalance > 0 ? "var(--coral)" : "var(--teal)",
                      }}
                    >
                      {formatMoney(previewBalance)}
                    </b>
                    <small>
                      ≈ {formatKHR(previewBalance, activeExchangeRate)}
                    </small>
                  </div>
                </div>
              </div>

              <div className="ivx-foot">
                <button
                  type="button"
                  className="ivx-btn"
                  onClick={() => setShowModal(false)}
                >
                  {t("cancel")}
                </button>
                <button
                  type="submit"
                  className="ivx-btn primary"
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