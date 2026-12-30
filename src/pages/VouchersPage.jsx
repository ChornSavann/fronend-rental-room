import { useEffect, useMemo, useRef, useState } from "react";
import Swal from "sweetalert2";
import toastr from "toastr";
import {
  FileCheck2,
  CheckCircle2,
  Ban,
  DollarSign,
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
} from "lucide-react";
import {
  listVouchers,
  createVoucher,
  updateVoucher,
  deleteVoucher,
} from "../services/voucherService";
import { listInvoices } from "../services/invoiceService";
import { listPayments } from "../services/paymentService";
import { listRooms } from "../services/roomService";
import { listTenants } from "../services/tenantService";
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
.vcx {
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
.vcx.dark {
  --bg: #122825; --card: #15302c; --line: #25483f; --soft: #1b3a35;
  --section: #122926;
  --txt: #e3f3ef; --muted: #8fb0a9; --field: #102824;
  --teal: #5eead4; --teal-hover: #99f6e4; --teal-soft: rgba(94,234,212,.15);
  --sky: #67e8f9; --sky-soft: rgba(103,232,249,.14);
  --amber: #fcd34d; --amber-soft: rgba(252,211,77,.14);
  --coral: #fca5a5; --coral-soft: rgba(252,165,165,.14);
}
.vcx *, .vcx *::before, .vcx *::after { box-sizing: border-box; }
.vcx h2, .vcx h3, .vcx p, .vcx label { color: var(--txt); margin: 0; text-align: left; }

.vcx-head {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
  gap: 10px; margin-bottom: 14px;
}
.vcx-title { display: flex; align-items: center; gap: 11px; }
.vcx-title-ico {
  width: 40px; height: 40px; border-radius: 12px; flex: none;
  background: var(--teal-soft); color: var(--teal); display: grid; place-items: center;
}
.vcx-title h2 { font-size: 1.22rem; font-weight: 700; line-height: 1.3; }
.vcx-title p { margin-top: 2px; font-size: .82rem; color: var(--muted); }

/* stat cards */
.vcx-stats {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px; margin-bottom: 14px;
}
.vcx-box {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 14px 16px; min-width: 0;
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  box-shadow: 0 1px 3px rgba(18,65,60,.04);
}
.vcx-box-body span { display: block; font-size: .8rem; color: var(--muted); margin-bottom: 3px; }
.vcx-box-body b { display: block; font-size: 1.15rem; font-weight: 700; color: var(--txt); }
.vcx-box-body small { display: block; font-size: .75rem; font-weight: 600; color: var(--teal); margin-top: 2px; }
.vcx-box-ico { width: 42px; height: 42px; border-radius: 12px; flex: none; display: grid; place-items: center; }
.vcx-box-ico.sky { background: var(--sky-soft); color: var(--sky); }
.vcx-box-ico.teal { background: var(--teal-soft); color: var(--teal); }
.vcx-box-ico.amber { background: var(--amber-soft); color: var(--amber); }
.vcx-box-ico.coral { background: var(--coral-soft); color: var(--coral); }

/* buttons */
.vcx-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  height: 38px; padding: 0 15px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--card); color: var(--txt); font: inherit; font-size: .87rem; font-weight: 600; cursor: pointer;
}
.vcx-btn-ico { width: 34px; padding: 0; }
.vcx-btn:hover:not(:disabled) { background: var(--soft); }
.vcx-btn.primary { background: var(--teal); border-color: var(--teal); color: #fff; }
.vcx.dark .vcx-btn.primary { color: #06302b; }
.vcx-btn.primary:hover:not(:disabled) { background: var(--teal-hover); border-color: var(--teal-hover); }
.vcx-btn:disabled { opacity: .6; cursor: default; }
.vcx-spin { animation: vcx-rot 1s linear infinite; }
@keyframes vcx-rot { to { transform: rotate(360deg); } }

/* filters */
.vcx-filters { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; align-items: center; }
.vcx-search { position: relative; flex: 1 1 220px; }
.vcx-search svg { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--muted); pointer-events: none; }
.vcx-date-group { display: inline-flex; align-items: center; gap: 5px; }
.vcx-select {
  height: 38px; padding: 0 10px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--field); color: var(--txt); font: inherit; font-size: .84rem; font-weight: 600;
  cursor: pointer;
}
.vcx-select:focus { outline: none; border-color: var(--teal); box-shadow: 0 0 0 3px var(--teal-soft); }
.vcx-seg {
  display: inline-flex; padding: 3px; gap: 2px; border-radius: 10px;
  background: var(--card); border: 1px solid var(--line); flex-wrap: wrap;
}
.vcx-seg button {
  padding: 6px 11px; border: 0; border-radius: 7px; background: transparent;
  color: var(--muted); font: inherit; font-size: .8rem; font-weight: 600; cursor: pointer;
}
.vcx-seg button.on { background: var(--teal); color: #fff; }
.vcx.dark .vcx-seg button.on { color: #06302b; }

.vcx-input {
  width: 100%; height: 38px; padding: 0 12px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--field); color: var(--txt); font: inherit; font-size: .88rem;
}
.vcx-input:focus { outline: none; border-color: var(--teal); box-shadow: 0 0 0 3px var(--teal-soft); }
.vcx-search .vcx-input { padding-left: 36px; }
.vcx.dark .vcx-input, .vcx.dark .vcx-select { color-scheme: dark; }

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
.vcx-card {
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  overflow: hidden; box-shadow: 0 1px 3px rgba(18,65,60,.04);
}
.vcx-table-scroll {
  width: 100%;
  overflow-x: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--line) transparent;
}
.vcx table {
  width: max-content;
  min-width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  font-size: .85rem;
}
.vcx th {
  text-align: left;
  padding: 12px 16px;
  font-weight: 700;
  font-size: .78rem;
  color: var(--muted);
  background: var(--soft);
  white-space: nowrap;
  border-bottom: 1px solid var(--line);
}
.vcx-sort-btn {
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
.vcx-sort-btn:hover, .vcx-sort-btn.active { color: var(--teal); }
.vcx td {
  padding: 11px 16px;
  border-bottom: 1px solid var(--line);
  vertical-align: middle;
  white-space: nowrap;
  background: var(--card);
}
.vcx tbody tr:last-child td { border-bottom: 0; }
.vcx tbody tr:hover td { background: var(--soft); }
.vcx .num { text-align: right; }

.vcx th.sticky-r, .vcx td.sticky-r {
  position: sticky; right: 0; z-index: 3;
  box-shadow: -6px 0 12px -8px rgba(18, 65, 60, .14);
}
.vcx th.sticky-r { background: var(--soft); z-index: 4; }
.vcx tbody tr:hover td.sticky-r { background: var(--soft); }

.vcx-money { font-weight: 700; color: var(--teal); }
.vcx-khr-cell { font-weight: 600; color: var(--teal); }

.vcx-badge {
  display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px;
  border-radius: 999px; font-size: .76rem; font-weight: 600;
}
.vcx-badge::before { content: ''; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.vcx-badge.issued { background: var(--teal-soft); color: var(--teal); }
.vcx-badge.void { background: var(--coral-soft); color: var(--coral); }

.vcx-actions { display: inline-flex; gap: 6px; }
.vcx-icon-btn {
  width: 32px; height: 32px; display: grid; place-items: center; border-radius: 8px;
  border: 1px solid var(--line); background: var(--card); color: var(--muted); cursor: pointer;
}
.vcx-icon-btn:hover { background: var(--teal-soft); color: var(--teal); border-color: var(--teal); }
.vcx-icon-btn.danger:hover { background: var(--coral-soft); color: var(--coral); border-color: var(--coral); }
.vcx-empty { text-align: center; color: var(--muted); padding: 32px 14px !important; }

.vcx-table-foot {
  display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  padding: 9px 14px; font-size: .8rem; color: var(--muted);
  background: var(--section); border-top: 1px solid var(--line);
}

/* modal */
.vcx-overlay {
  position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; padding: 16px;
  background: rgba(10, 40, 36, .48); backdrop-filter: blur(3px);
}
.vcx-modal {
  width: 100%; max-width: 620px; max-height: calc(100vh - 32px);
  display: flex; flex-direction: column;
  background: var(--card); border: 1px solid var(--line); border-radius: 18px; overflow: hidden;
  box-shadow: 0 24px 60px rgba(0,0,0,.24);
}
.vcx-modal-head {
  flex: none;
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 16px 22px; border-bottom: 1px solid var(--line);
}
.vcx-modal form {
  display: flex; flex-direction: column; flex: 1; min-height: 0; overflow: hidden;
}
.vcx-modal-body {
  padding: 18px 22px; overflow-y: auto; flex: 1; min-height: 0;
  display: flex; flex-direction: column; gap: 12px;
}
.vcx-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.vcx-field label { display: block; margin-bottom: 5px; font-size: .79rem; font-weight: 600; color: var(--muted); }
.vcx-req { color: var(--coral); margin-left: 2px; }

.vcx-foot {
  flex: none;
  display: flex; justify-content: flex-end; gap: 10px;
  padding: 14px 22px; border-top: 1px solid var(--line);
}

@media (max-width: 1180px) { .vcx-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 640px) {
  .vcx-stats, .vcx-grid-2 { grid-template-columns: 1fr; }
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
  voucher_no: "",
  invoice_id: "",
  payment_id: "",
  room_id: "",
  tenant_id: "",
  issue_date: new Date().toISOString().slice(0, 10),
  amount: "0",
  description: "",
  status: "issued",
};

export default function VouchersPage() {
  const { lang, t, p } = useTranslate("vouchers");
  const isEn = lang === "en";

  const now = useMemo(() => new Date(), []);

  const [vouchers, setVouchers] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [payments, setPayments] = useState([]);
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
      const [vRes, rRes, tRes, iRes, pRes, priceRes] = await Promise.allSettled([
        listVouchers(),
        listRooms(),
        listTenants(),
        listInvoices(),
        listPayments(),
        getCurrentUtilityPrice(),
      ]);

      const extract = (res) =>
        res.status === "fulfilled"
          ? (res.value?.data?.data ?? res.value?.data ?? res.value ?? [])
          : [];

      const rawV = extract(vRes);
      const rawR = extract(rRes);
      const rawT = extract(tRes);
      const rawI = extract(iRes);
      const rawP = extract(pRes);
      const rawPrice =
        priceRes.status === "fulfilled"
          ? (priceRes.value?.data?.data ??
            priceRes.value?.data ??
            priceRes.value ??
            null)
          : null;

      setVouchers(Array.isArray(rawV) ? rawV : []);
      setRooms(Array.isArray(rawR) ? rawR : []);
      setTenants(Array.isArray(rawT) ? rawT : []);
      setInvoices(Array.isArray(rawI) ? rawI : []);
      setPayments(Array.isArray(rawP) ? rawP : []);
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

  const availableYears = useMemo(() => {
    const set = new Set([String(now.getFullYear())]);
    vouchers.forEach((v) => {
      const d = day(v.issue_date);
      if (d.length >= 4) set.add(d.slice(0, 4));
    });
    return Array.from(set).sort((a, b) => Number(b) - Number(a));
  }, [vouchers, now]);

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
        key === "amount" || key === "amount_khr" || key === "issue_date"
          ? "desc"
          : "asc",
      );
    }
  }

  const roomOptions = useMemo(
    () =>
      rooms.map((r) => ({
        value: String(r.room_id),
        title: `${r.room_number || r.room_id}`,
        badge: r.monthly_rent ? formatMoney(r.monthly_rent) : "",
        keywords: `${r.room_number || ""} ${r.room_id}`,
      })),
    [rooms],
  );

  const tenantOptions = useMemo(
    () =>
      tenants.map((tn) => {
        const name = tn.name_kh || tn.full_name || tn.name_en || `#${tn.id}`;
        return {
          value: String(tn.id),
          title: name,
          badge: tn.phone || "",
          keywords: `${name} ${tn.name_en || ""} ${tn.phone || ""} ${tn.id}`,
        };
      }),
    [tenants],
  );

  const invoiceOptions = useMemo(
    () =>
      invoices.map((inv) => ({
        value: String(inv.invoice_id),
        title: ` ${inv.room_number || inv.contract_id}`,
        badge: formatMoney(inv.total_amount),
        keywords: `${inv.invoice_no} ${inv.room_number || ""}`,
      })),
    [invoices],
  );

  const paymentOptions = useMemo(
    () =>
      payments.map((pay) => {
        const room = pay.room_number ? ` ${pay.room_number}` : "";
        const tenant =
          pay.tenant_name_kh ||
          pay.tenant_full_name ||
          pay.tenant_name_en ||
          "";
        const label = [room, tenant, pay.invoice_no]
          .filter(Boolean)
          .join(" — ");

        return {
          value: String(pay.payment_id),
          title: label || `#${pay.payment_id}`,
          badge: formatMoney(pay.amount),
          keywords: `${pay.receipt_no || ""} ${pay.invoice_no || ""} ${pay.room_number || ""} ${tenant}`,
        };
      }),
    [payments],
  );

  const filteredVouchers = useMemo(() => {
    const kw = search.trim().toLowerCase();
    const list = vouchers.filter((v) => {
      if (statusFilter && String(v.status || "") !== statusFilter) return false;

      const d = day(v.issue_date);
      if (yearFilter && d.slice(0, 4) !== yearFilter) return false;
      if (monthFilter && d.slice(5, 7) !== monthFilter) return false;

      if (!kw) return true;
      return (
        String(v.voucher_no ?? "")
          .toLowerCase()
          .includes(kw) ||
        String(v.room_number ?? "")
          .toLowerCase()
          .includes(kw) ||
        String(v.invoice_no ?? "")
          .toLowerCase()
          .includes(kw) ||
        String(v.receipt_no ?? "")
          .toLowerCase()
          .includes(kw) ||
        String(v.tenant_name_kh ?? v.tenant_full_name ?? v.tenant_name_en ?? "")
          .toLowerCase()
          .includes(kw)
      );
    });

    const getSortVal = (v) => {
      switch (sortBy) {
        case "voucher_no":
          return String(v.voucher_no || v.voucher_id || "");
        case "room":
          return String(v.room_number || v.room_id || "");
        case "tenant_name":
          return String(
            v.tenant_name_kh || v.tenant_full_name || v.tenant_name_en || "",
          );
        case "invoice_no":
          return String(v.invoice_no || "");
        case "receipt_no":
          return String(v.receipt_no || "");
        case "issue_date":
          return day(v.issue_date);
        case "amount":
        case "amount_khr":
          return Number(v.amount || 0);
        case "status":
          return String(v.status || "");
        default:
          return String(v.voucher_id || "");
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
        return day(b.issue_date).localeCompare(day(a.issue_date));
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [
    vouchers,
    statusFilter,
    yearFilter,
    monthFilter,
    search,
    sortBy,
    sortDir,
  ]);

  const stats = useMemo(() => {
    const totalVouchers = filteredVouchers.length;
    const issued = filteredVouchers.filter((v) => v.status === "issued");
    const voided = filteredVouchers.filter((v) => v.status === "void");
    const totalAmount = issued.reduce((s, v) => s + Number(v.amount || 0), 0);
    return {
      totalVouchers,
      issuedCount: issued.length,
      voidCount: voided.length,
      totalAmount,
    };
  }, [filteredVouchers]);

  function handleInvoiceChange(invoiceId) {
    const inv = invoices.find(
      (i) => String(i.invoice_id) === String(invoiceId),
    );
    setForm((prev) => ({
      ...prev,
      invoice_id: invoiceId,
      room_id: inv?.room_id ? String(inv.room_id) : prev.room_id,
      tenant_id: inv?.tenant_id ? String(inv.tenant_id) : prev.tenant_id,
      amount:
        !editingItem && inv
          ? String(inv.total_amount ?? prev.amount)
          : prev.amount,
    }));
  }

  function handlePaymentChange(paymentId) {
    const pay = payments.find(
      (x) => String(x.payment_id) === String(paymentId),
    );
    setForm((prev) => ({
      ...prev,
      payment_id: paymentId,
      invoice_id: pay?.invoice_id ? String(pay.invoice_id) : prev.invoice_id,
      room_id: pay?.room_id ? String(pay.room_id) : prev.room_id,
      amount:
        !editingItem && pay ? String(pay.amount ?? prev.amount) : prev.amount,
    }));
  }

  function openCreateModal() {
    setEditingItem(null);
    setForm({
      ...EMPTY_FORM,
      room_id: rooms[0] ? String(rooms[0].room_id) : "",
      tenant_id: tenants[0] ? String(tenants[0].id) : "",
      issue_date: new Date().toISOString().slice(0, 10),
    });
    setShowModal(true);
  }

  function openEditModal(item) {
    setEditingItem(item);
    setForm({
      voucher_no: item.voucher_no || "",
      invoice_id: item.invoice_id ? String(item.invoice_id) : "",
      payment_id: item.payment_id ? String(item.payment_id) : "",
      room_id: String(item.room_id ?? ""),
      tenant_id: String(item.tenant_id ?? ""),
      issue_date: day(item.issue_date),
      amount: String(item.amount ?? 0),
      description: item.description || "",
      status: item.status || "issued",
    });
    setShowModal(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!form.room_id || !form.tenant_id || !form.issue_date) {
      toastr.warning(p.messages.requiredError, t("missingFields"));
      return;
    }

    setSubmitting(true);
    const payload = {
      voucher_no: form.voucher_no.trim() || undefined,
      invoice_id: form.invoice_id ? Number(form.invoice_id) : null,
      payment_id: form.payment_id ? Number(form.payment_id) : null,
      room_id: Number(form.room_id),
      tenant_id: Number(form.tenant_id),
      issue_date: form.issue_date,
      amount: Number(form.amount || 0),
      description: form.description.trim() || null,
      status: form.status,
    };

    try {
      if (editingItem) {
        await updateVoucher(editingItem.voucher_id, payload);
        toastr.success(p.messages.updated);
      } else {
        await createVoucher(payload);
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
        item.voucher_no || String(item.voucher_id),
      ),
      showCancelButton: true,
      confirmButtonText: t("delete"),
      cancelButtonText: t("cancel"),
      confirmButtonColor: "#c8483a",
      cancelButtonColor: "#0f766e",
    });
    if (!confirm.isConfirmed) return;

    try {
      await deleteVoucher(item.voucher_id);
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
      key: "total",
      label: p.stats.totalVouchers,
      val: String(stats.totalVouchers),
      sub: isEn ? "vouchers" : "ប័ណ្ណ",
      tone: "sky",
      icon: FileCheck2,
    },
    {
      key: "issued",
      label: p.stats.issuedCount,
      val: String(stats.issuedCount),
      sub: isEn ? "active" : "ដំណើរការ",
      tone: "teal",
      icon: CheckCircle2,
    },
    {
      key: "void",
      label: p.stats.voidCount,
      val: String(stats.voidCount),
      sub: isEn ? "voided" : "មោឃៈ",
      tone: "coral",
      icon: Ban,
    },
    {
      key: "amount",
      label: p.stats.totalAmount,
      val: formatMoney(stats.totalAmount),
      sub: `≈ ${formatKHR(stats.totalAmount, activeExchangeRate)}`,
      tone: "amber",
      icon: DollarSign,
    },
  ];

  const renderSortIcon = (key) => {
    if (sortBy !== key)
      return <ArrowUpDown size={13} style={{ opacity: 0.55 }} />;
    return sortDir === "asc" ? <ArrowUp size={13} /> : <ArrowDown size={13} />;
  };

  const columns = [
    { key: "voucher_no", label: p.fields.voucherNo, minWidth: 165 },
    { key: "room", label: p.fields.room, minWidth: 115 },
    { key: "tenant_name", label: p.fields.tenant, minWidth: 155 },
    { key: "invoice_no", label: p.fields.invoice, minWidth: 165 },
    { key: "receipt_no", label: p.fields.payment, minWidth: 165 },
    { key: "issue_date", label: p.fields.issueDate, minWidth: 145 },
    { key: "amount", label: `${p.fields.amount} ($)`, minWidth: 130 },
    {
      key: "amount_khr",
      label: isEn ? "KHR (៛)" : "លុយខ្មែរ (៛)",
      minWidth: 135,
    },
    { key: "status", label: p.fields.status, minWidth: 120 },
  ];

  const hasDateFilter = Boolean(yearFilter || monthFilter);

  return (
    <div className={`vcx ${isDark ? "dark" : ""}`}>
      <style>{css}</style>

      {/* Header */}
      <div className="vcx-head">
        <div className="vcx-title">
          <span className="vcx-title-ico">
            <FileCheck2 size={20} strokeWidth={1.9} />
          </span>
          <div>
            <h2>{p.title}</h2>
            <p>{p.subtitle}</p>
          </div>
        </div>
        <button className="vcx-btn primary" onClick={openCreateModal}>
          <Plus size={16} strokeWidth={2.3} />
          <span>{p.addBtn}</span>
        </button>
      </div>

      {/* Stat Cards */}
      <div className="vcx-stats">
        {statCards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.key} className="vcx-box">
              <div className="vcx-box-body">
                <span>{c.label}</span>
                <b>{loading ? "..." : c.val}</b>
                {!loading && <small>{c.sub}</small>}
              </div>
              <span className={`vcx-box-ico ${c.tone}`}>
                <Icon size={19} />
              </span>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="vcx-filters">
        <div className="vcx-search">
          <Search size={15} />
          <input
            className="vcx-input"
            type="text"
            placeholder={p.searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="vcx-date-group">
          <button
            type="button"
            className="vcx-btn vcx-btn-ico"
            title={isEn ? "Previous month" : "ខែមុន"}
            onClick={() => handleStepMonth(-1)}
          >
            <ChevronLeft size={15} />
          </button>

          <select
            className="vcx-select"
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
            className="vcx-select"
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
            className="vcx-btn vcx-btn-ico"
            title={isEn ? "Next month" : "ខែបន្ទាប់"}
            onClick={() => handleStepMonth(1)}
          >
            <ChevronRight size={15} />
          </button>

          {hasDateFilter && (
            <button
              type="button"
              className="vcx-btn"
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

        <div className="vcx-seg">
          {[
            { val: "", label: p.statusLabel.all },
            { val: "issued", label: p.statusLabel.issued },
            { val: "void", label: p.statusLabel.void },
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

        <button className="vcx-btn" onClick={fetchData} disabled={loading}>
          <RefreshCw size={14} className={loading ? "vcx-spin" : ""} />
          <span>{t("refresh")}</span>
        </button>
      </div>

      {/* Table */}
      <div className="vcx-card">
        <div className="vcx-table-scroll">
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
                        className={`vcx-sort-btn ${isActive ? "active" : ""}`}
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
              {filteredVouchers.map((v) => {
                const tenantName =
                  v.tenant_name_kh ||
                  v.tenant_full_name ||
                  v.tenant_name_en ||
                  "-";
                const st = v.status || "issued";

                return (
                  <tr key={v.voucher_id}>
                    <td style={{ fontWeight: 700, color: "var(--teal)" }}>
                      {v.voucher_no}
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
                        {v.room_number || `#${v.room_id}`}
                      </span>
                    </td>
                    <td style={{ fontWeight: 600 }}>{tenantName}</td>
                    <td style={{ color: "var(--muted)" }}>
                      {v.invoice_no || "-"}
                    </td>
                    <td style={{ color: "var(--muted)" }}>
                      {v.receipt_no || "-"}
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
                        {day(v.issue_date)}
                      </span>
                    </td>
                    <td className="vcx-money">{formatMoney(v.amount)}</td>
                    <td className="vcx-khr-cell">
                      {formatKHR(v.amount, activeExchangeRate)}
                    </td>
                    <td>
                      <span className={`vcx-badge ${st}`}>
                        {p.statusLabel[st] || st}
                      </span>
                    </td>
                    <td className="num sticky-r">
                      <div className="vcx-actions">
                        <button
                          className="vcx-icon-btn"
                          title={t("edit")}
                          onClick={() => openEditModal(v)}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          className="vcx-icon-btn danger"
                          title={t("delete")}
                          onClick={() => handleDelete(v)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!loading && filteredVouchers.length === 0 && (
                <tr>
                  <td colSpan={10} className="vcx-empty">
                    {p.empty}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="vcx-table-foot">
          <span>
            {isEn
              ? `Showing ${filteredVouchers.length} of ${vouchers.length} vouchers • Rate: $1 = ${activeExchangeRate.toLocaleString()} ៛`
              : `កំពុងបង្ហាញ ${filteredVouchers.length} / ${vouchers.length} ប័ណ្ណ • អត្រា: $1 = ${activeExchangeRate.toLocaleString()} ៛`}
          </span>
          <span>{p.scrollHint}</span>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div
          className="vcx-overlay"
          onMouseDown={(e) =>
            e.target === e.currentTarget && setShowModal(false)
          }
        >
          <div className="vcx-modal" role="dialog" aria-modal="true">
            <div className="vcx-modal-head">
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
                className="vcx-icon-btn"
                onClick={() => setShowModal(false)}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="vcx-modal-body">
                <div className="vcx-grid-2">
                  <div className="vcx-field">
                    <label>{p.fields.invoice}</label>
                    <SearchSelect
                      value={form.invoice_id}
                      onChange={handleInvoiceChange}
                      options={invoiceOptions}
                      placeholder={p.placeholders.noInvoice}
                      searchPlaceholder={
                        isEn ? "Search invoice..." : "ស្វែងរកវិក្កយបត្រ..."
                      }
                      allowEmpty
                      emptyLabel={p.placeholders.noInvoice}
                    />
                  </div>
                  <div className="vcx-field">
                    <label>{p.fields.payment}</label>
                    <SearchSelect
                      value={form.payment_id}
                      onChange={handlePaymentChange}
                      options={paymentOptions}
                      placeholder={p.placeholders.noPayment}
                      searchPlaceholder={
                        isEn ? "Search receipt..." : "ស្វែងរកបង្កាន់ដៃ..."
                      }
                      allowEmpty
                      emptyLabel={p.placeholders.noPayment}
                    />
                  </div>
                </div>

                <div className="vcx-grid-2">
                  <div className="vcx-field">
                    <label>
                      {p.fields.room}
                      <span className="vcx-req">*</span>
                    </label>
                    <SearchSelect
                      value={form.room_id}
                      onChange={(val) => setForm({ ...form, room_id: val })}
                      options={roomOptions}
                      placeholder={p.placeholders.selectRoom}
                      searchPlaceholder={
                        isEn ? "Search room..." : "ស្វែងរកបន្ទប់..."
                      }
                    />
                  </div>
                  <div className="vcx-field">
                    <label>
                      {p.fields.tenant}
                      <span className="vcx-req">*</span>
                    </label>
                    <SearchSelect
                      value={form.tenant_id}
                      onChange={(val) => setForm({ ...form, tenant_id: val })}
                      options={tenantOptions}
                      placeholder={p.placeholders.selectTenant}
                      searchPlaceholder={
                        isEn ? "Search tenant..." : "ស្វែងរកអ្នកជួល..."
                      }
                    />
                  </div>
                </div>

                <div className="vcx-grid-2">
                  <div className="vcx-field">
                    <label>{p.fields.voucherNo}</label>
                    <input
                      className="vcx-input"
                      type="text"
                      placeholder={p.placeholders.autoVoucherNo}
                      value={form.voucher_no}
                      onChange={(e) =>
                        setForm({ ...form, voucher_no: e.target.value })
                      }
                    />
                  </div>
                  <div className="vcx-field">
                    <label>
                      {p.fields.issueDate}
                      <span className="vcx-req">*</span>
                    </label>
                    <input
                      className="vcx-input"
                      type="date"
                      required
                      value={form.issue_date}
                      onChange={(e) =>
                        setForm({ ...form, issue_date: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="vcx-grid-2">
                  <div className="vcx-field">
                    <label>{p.fields.amount}</label>
                    <input
                      className="vcx-input"
                      type="number"
                      step="0.01"
                      min="0"
                      value={form.amount}
                      onChange={(e) =>
                        setForm({ ...form, amount: e.target.value })
                      }
                    />
                  </div>
                  <div className="vcx-field">
                    <label>{p.fields.status}</label>
                    <select
                      className="vcx-input"
                      value={form.status}
                      onChange={(e) =>
                        setForm({ ...form, status: e.target.value })
                      }
                    >
                      <option value="issued">{p.statusLabel.issued}</option>
                      <option value="void">{p.statusLabel.void}</option>
                    </select>
                  </div>
                </div>

                <div className="vcx-field">
                  <label>{p.fields.description}</label>
                  <input
                    className="vcx-input"
                    type="text"
                    placeholder={p.placeholders.description}
                    value={form.description}
                    onChange={(e) =>
                      setForm({ ...form, description: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="vcx-foot">
                <button
                  type="button"
                  className="vcx-btn"
                  onClick={() => setShowModal(false)}
                >
                  {t("cancel")}
                </button>
                <button
                  type="submit"
                  className="vcx-btn primary"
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