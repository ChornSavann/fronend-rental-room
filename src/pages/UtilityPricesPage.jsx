import { useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import toastr from "toastr";
import {
  Zap,
  Droplets,
  Trash2,
  Wifi,
  Plus,
  Pencil,
  Search,
  RefreshCw,
  X,
  CheckCircle2,
  CalendarDays,
  Power,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import {
  listUtilityPrices,
  createUtilityPrice,
  updateUtilityPrice,
  activateUtilityPrice,
  deleteUtilityPrice,
} from "../services/utilityPriceService";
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

const css = `
@import url('https://fonts.googleapis.com/css2?family=Battambang:wght@400;700&display=swap');
.upx {
  --bg: #f1f8f6; --card: #ffffff; --line: #d9e9e5; --soft: #eaf5f2;
  --section: #f7fbfa;
  --txt: #12413c; --muted: #6b8a85; --field: #ffffff;
  --teal: #0f766e; --teal-hover: #0b5f58; --teal-soft: #cdebe4;
  --sky: #0e7490; --sky-soft: #d3eef5;
  --amber: #b7791f; --amber-soft: #fbefd5;
  --slate: #4b6360; --slate-soft: #e3ecea;
  --coral: #c8483a; --coral-soft: #fbe3df;
  width: 100%; color: var(--txt); text-align: left;
  font-family: 'Khmer OS Battambang', 'Battambang', system-ui, sans-serif;
}
.upx.dark {
  --bg: #122825; --card: #15302c; --line: #25483f; --soft: #1b3a35;
  --section: #122926;
  --txt: #e3f3ef; --muted: #8fb0a9; --field: #102824;
  --teal: #5eead4; --teal-hover: #99f6e4; --teal-soft: rgba(94,234,212,.15);
  --sky: #67e8f9; --sky-soft: rgba(103,232,249,.14);
  --amber: #fcd34d; --amber-soft: rgba(252,211,77,.14);
  --slate: #a9c2bd; --slate-soft: rgba(169,194,189,.14);
  --coral: #fca5a5; --coral-soft: rgba(252,165,165,.14);
}
.upx *, .upx *::before, .upx *::after { box-sizing: border-box; }
.upx h2, .upx h3, .upx p, .upx label { color: var(--txt); margin: 0; text-align: left; }

.upx-head {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
  gap: 10px; margin-bottom: 14px;
}
.upx-title { display: flex; align-items: center; gap: 11px; }
.upx-title-ico {
  width: 40px; height: 40px; border-radius: 12px; flex: none;
  background: var(--teal-soft); color: var(--teal); display: grid; place-items: center;
}
.upx-title h2 { font-size: 1.22rem; font-weight: 700; line-height: 1.3; }
.upx-title p { margin-top: 2px; font-size: .82rem; color: var(--muted); }

/* stat cards */
.upx-stats {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px; margin-bottom: 14px;
}
.upx-box {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 14px 16px; min-width: 0;
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  box-shadow: 0 1px 3px rgba(18,65,60,.04);
  transition: border-color .15s ease, transform .15s ease;
}
.upx-box:hover { border-color: var(--teal); transform: translateY(-1px); }
.upx-box-body { min-width: 0; }
.upx-box-body span {
  display: block; font-size: .8rem; color: var(--muted); font-weight: 400; margin-bottom: 3px;
}
.upx-box-body b {
  display: block; font-size: 1.15rem; font-weight: 700; color: var(--txt);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.upx-box-body small {
  display: block; font-size: .78rem; font-weight: 700; color: var(--teal);
  margin-top: 2px; white-space: nowrap;
}
.upx-box-ico {
  width: 42px; height: 42px; border-radius: 12px; flex: none;
  display: grid; place-items: center;
}
.upx-box-ico.amber { background: var(--amber-soft); color: var(--amber); }
.upx-box-ico.sky { background: var(--sky-soft); color: var(--sky); }
.upx-box-ico.coral { background: var(--coral-soft); color: var(--coral); }
.upx-box-ico.teal { background: var(--teal-soft); color: var(--teal); }

/* buttons */
.upx-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  height: 38px; padding: 0 15px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--card); color: var(--txt); font: inherit; font-size: .87rem; font-weight: 700;
  cursor: pointer; transition: background .15s ease, border-color .15s ease;
}
.upx-btn:hover:not(:disabled) { background: var(--soft); }
.upx-btn.primary { background: var(--teal); border-color: var(--teal); color: #fff; }
.upx.dark .upx-btn.primary { color: #06302b; }
.upx-btn.primary:hover:not(:disabled) { background: var(--teal-hover); border-color: var(--teal-hover); }
.upx-btn:disabled { opacity: .6; cursor: default; }
.upx-spin { animation: upx-rot 1s linear infinite; }
@keyframes upx-rot { to { transform: rotate(360deg); } }

/* filters */
.upx-filters { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; align-items: center; }
.upx-search { position: relative; flex: 1 1 240px; }
.upx-search svg { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--muted); pointer-events: none; }
.upx-seg {
  display: inline-flex; padding: 3px; gap: 2px; border-radius: 10px;
  background: var(--card); border: 1px solid var(--line);
}
.upx-seg button {
  padding: 6px 12px; border: 0; border-radius: 7px; background: transparent;
  color: var(--muted); font: inherit; font-size: .81rem; font-weight: 700; cursor: pointer;
}
.upx-seg button.on { background: var(--teal); color: #fff; }
.upx.dark .upx-seg button.on { color: #06302b; }

.upx-input {
  width: 100%; height: 38px; padding: 0 12px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--field); color: var(--txt); font: inherit; font-size: .88rem;
}
.upx-input:focus { outline: none; border-color: var(--teal); box-shadow: 0 0 0 3px var(--teal-soft); }
.upx-search .upx-input { padding-left: 36px; }
.upx textarea.upx-input { height: auto; padding: 9px 12px; resize: vertical; }
.upx.dark .upx-input { color-scheme: dark; }

/* table */
.upx-card {
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  overflow: hidden; box-shadow: 0 1px 3px rgba(18,65,60,.04);
}
.upx-table-scroll { width: 100%; overflow-x: auto; }
.upx table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: .86rem; min-width: 960px; }
.upx th {
  text-align: left; padding: 12px 14px; font-weight: 700; font-size: .78rem;
  color: var(--muted); background: var(--soft); white-space: nowrap;
  border-bottom: 1px solid var(--line);
}
.upx th.sortable {
  cursor: pointer; user-select: none; transition: color .15s ease, background .15s ease;
}
.upx th.sortable:hover { color: var(--teal); background: var(--teal-soft); }
.upx th.sortable.sorted { color: var(--teal); }
.upx-th-in {
  display: inline-flex; align-items: center; gap: 5px;
}
.upx-sort-ico { opacity: .45; flex: none; }
.upx th.sortable:hover .upx-sort-ico,
.upx th.sortable.sorted .upx-sort-ico { opacity: 1; color: var(--teal); }

.upx td {
  padding: 10px 14px; border-bottom: 1px solid var(--line);
  vertical-align: middle; white-space: nowrap; background: var(--card);
}
.upx tbody tr:last-child td { border-bottom: 0; }
.upx tbody tr:hover td { background: var(--soft); }
.upx .num { text-align: right; }

.upx th.sticky-r, .upx td.sticky-r {
  position: sticky; right: 0; z-index: 3;
  box-shadow: -6px 0 12px -8px rgba(18, 65, 60, .14);
}
.upx th.sticky-r { background: var(--soft); z-index: 4; }
.upx tbody tr:hover td.sticky-r { background: var(--soft); }

.upx-money { font-weight: 700; color: var(--teal); line-height: 1.25; }
.upx-money-plain { font-weight: 700; color: var(--txt); line-height: 1.25; }
.upx-khr { display: block; font-size: .76rem; font-weight: 400; color: var(--muted); margin-top: 2px; }
.upx-muted { color: var(--muted); }
.upx-clip { max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.upx-badge {
  display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px;
  border-radius: 999px; font-size: .77rem; font-weight: 700;
}
.upx-badge::before { content: ''; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.upx-badge.ok { background: var(--teal-soft); color: var(--teal); }
.upx-badge.off { background: var(--slate-soft); color: var(--slate); }

.upx-actions { display: inline-flex; gap: 6px; }
.upx-icon-btn {
  width: 32px; height: 32px; display: grid; place-items: center; border-radius: 8px;
  border: 1px solid var(--line); background: var(--card); color: var(--muted); cursor: pointer;
}
.upx-icon-btn:hover { background: var(--teal-soft); color: var(--teal); border-color: var(--teal); }
.upx-icon-btn.danger:hover { background: var(--coral-soft); color: var(--coral); border-color: var(--coral); }
.upx-empty { text-align: center; color: var(--muted); padding: 32px 14px !important; }

.upx-table-foot {
  display: flex; align-items: center; justify-content: space-between;
  padding: 9px 14px; font-size: .8rem; color: var(--muted);
  background: var(--section); border-top: 1px solid var(--line);
}

/* modal */
.upx-overlay {
  position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; padding: 16px;
  background: rgba(10, 40, 36, .48); backdrop-filter: blur(3px);
}
.upx-modal {
  width: 100%; max-width: 560px; max-height: calc(100vh - 32px);
  display: flex; flex-direction: column;
  background: var(--card); border: 1px solid var(--line); border-radius: 18px; overflow: hidden;
  box-shadow: 0 24px 60px rgba(0,0,0,.24);
}
.upx-modal-head {
  flex: none;
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 16px 22px; border-bottom: 1px solid var(--line);
}
.upx-modal form {
  display: flex; flex-direction: column; flex: 1; min-height: 0; overflow: hidden;
}
.upx-modal-body {
  padding: 18px 22px; overflow-y: auto; flex: 1; min-height: 0;
  display: flex; flex-direction: column; gap: 12px;
}
.upx-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.upx-span-2 { grid-column: 1 / -1; }
.upx-field label { display: block; margin-bottom: 5px; font-size: .8rem; font-weight: 700; color: var(--muted); }
.upx-hint-khr { display: block; margin-top: 4px; font-size: .75rem; font-weight: 700; color: var(--teal); }
.upx-req { color: var(--coral); margin-left: 2px; }
.upx-check {
  display: flex; align-items: center; gap: 8px; padding: 10px 12px;
  border: 1px solid var(--line); border-radius: 10px; background: var(--section);
  font-size: .85rem; font-weight: 700; cursor: pointer;
}
.upx-check input { width: 16px; height: 16px; accent-color: var(--teal); cursor: pointer; }
.upx-foot {
  flex: none; display: flex; justify-content: flex-end; gap: 10px;
  padding: 14px 22px; border-top: 1px solid var(--line);
}

@media (max-width: 1180px) { .upx-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 640px) { .upx-stats, .upx-grid-2 { grid-template-columns: 1fr; } }
`;

const EMPTY_FORM = {
  electric_price: "0.25",
  water_price: "0.50",
  exchange_rate: String(DEFAULT_RATE),
  trash_fee: "2.00",
  wifi_fee: "5.00",
  effective_date: new Date().toISOString().slice(0, 10),
  is_active: 1,
  notes: "",
};

const NUMERIC_COLS = new Set([
  "price_id",
  "electric_price",
  "water_price",
  "exchange_rate",
  "trash_fee",
  "wifi_fee",
  "is_active",
]);

export default function UtilityPricesPage() {
  const { lang, t, p } = useTranslate("utilityPrices");
  const isEn = lang === "en";

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState({ key: "price_id", dir: "desc" });
  const [isDark, setIsDark] = useState(() =>
    document.documentElement.classList.contains("dark"),
  );

  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [inputCurrency, setInputCurrency] = useState("KHR");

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

  async function fetchPrices() {
    setLoading(true);
    try {
      const res = await listUtilityPrices();
      const raw = res?.data?.data ?? res?.data ?? res ?? [];
      setItems(Array.isArray(raw) ? raw : []);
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
    fetchPrices();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!showModal) return undefined;
    const onKey = (e) => e.key === "Escape" && setShowModal(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showModal]);

  const currentRate = useMemo(() => {
    return items.find((i) => Number(i.is_active) === 1) || items[0] || null;
  }, [items]);

  const activeExchangeRate =
    Number(currentRate?.exchange_rate) > 0
      ? Number(currentRate.exchange_rate)
      : DEFAULT_RATE;

  const formRate =
    Number(form.exchange_rate) > 0 ? Number(form.exchange_rate) : DEFAULT_RATE;

  function getDisplayValue(usdVal) {
    if (usdVal === "" || usdVal === null || usdVal === undefined) return "";
    const num = Number(usdVal);
    if (!Number.isFinite(num)) return "";
    return inputCurrency === "KHR"
      ? String(Math.round(num * formRate))
      : String(usdVal);
  }

  function handleMoneyChange(field, rawValue) {
    if (rawValue === "") {
      setForm((prev) => ({ ...prev, [field]: "" }));
      return;
    }
    const num = Number(rawValue);
    if (!Number.isFinite(num)) return;

    if (inputCurrency === "KHR") {
      const usd = num / formRate;
      setForm((prev) => ({ ...prev, [field]: String(Number(usd.toFixed(6))) }));
    } else {
      setForm((prev) => ({ ...prev, [field]: rawValue }));
    }
  }

  function handleSort(key) {
    setSort((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === "asc" ? "desc" : "asc" }
        : { key, dir: "asc" },
    );
  }

  const filteredAndSortedItems = useMemo(() => {
    const kw = search.trim().toLowerCase();
    const filtered = items.filter((item) => {
      const activeStr = Number(item.is_active) === 1 ? "1" : "0";
      if (activeFilter && activeStr !== activeFilter) return false;
      if (!kw) return true;
      return (
        String(item.price_id ?? "").includes(kw) ||
        day(item.effective_date).includes(kw) ||
        String(item.notes ?? "")
          .toLowerCase()
          .includes(kw)
      );
    });

    const { key, dir } = sort;
    const mult = dir === "asc" ? 1 : -1;

    return [...filtered].sort((a, b) => {
      if (NUMERIC_COLS.has(key)) {
        return (Number(a[key] ?? 0) - Number(b[key] ?? 0)) * mult;
      }
      if (key === "effective_date") {
        return day(a[key]).localeCompare(day(b[key])) * mult;
      }
      return (
        String(a[key] ?? "").localeCompare(String(b[key] ?? ""), undefined, {
          sensitivity: "base",
        }) * mult
      );
    });
  }, [items, activeFilter, search, sort]);

  function renderSortIcon(key) {
    if (sort.key !== key) {
      return <ArrowUpDown size={13} className="upx-sort-ico" />;
    }
    return sort.dir === "asc" ? (
      <ArrowUp size={13} className="upx-sort-ico" />
    ) : (
      <ArrowDown size={13} className="upx-sort-ico" />
    );
  }

  function SortHeader({ colKey, label }) {
    const isSorted = sort.key === colKey;
    return (
      <th
        className={`sortable ${isSorted ? "sorted" : ""}`}
        onClick={() => handleSort(colKey)}
        aria-sort={
          isSorted
            ? sort.dir === "asc"
              ? "ascending"
              : "descending"
            : "none"
        }
      >
        <span className="upx-th-in">
          <span>{label}</span>
          {renderSortIcon(colKey)}
        </span>
      </th>
    );
  }

  function openCreateModal() {
    setEditingItem(null);
    setForm({
      ...EMPTY_FORM,
      electric_price: currentRate ? String(currentRate.electric_price) : "0.25",
      water_price: currentRate ? String(currentRate.water_price) : "0.50",
      exchange_rate: String(activeExchangeRate),
      trash_fee: currentRate ? String(currentRate.trash_fee) : "2.00",
      wifi_fee: currentRate ? String(currentRate.wifi_fee) : "5.00",
      effective_date: new Date().toISOString().slice(0, 10),
    });
    setShowModal(true);
  }

  function openEditModal(item) {
    setEditingItem(item);
    setForm({
      electric_price: String(item.electric_price ?? "0"),
      water_price: String(item.water_price ?? "0"),
      exchange_rate: String(item.exchange_rate ?? DEFAULT_RATE),
      trash_fee: String(item.trash_fee ?? "0"),
      wifi_fee: String(item.wifi_fee ?? "0"),
      effective_date: day(item.effective_date),
      is_active: Number(item.is_active) === 1 ? 1 : 0,
      notes: item.notes || "",
    });
    setShowModal(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!form.effective_date) {
      toastr.warning(p.messages.requiredError, t("missingFields"));
      return;
    }

    const rateNum = Number(form.exchange_rate);
    if (!Number.isFinite(rateNum) || rateNum <= 0) {
      toastr.warning(
        isEn
          ? "Exchange rate must be greater than 0"
          : "អត្រាប្តូរប្រាក់ត្រូវតែធំជាង 0",
        t("error"),
      );
      return;
    }

    setSubmitting(true);
    const payload = {
      electric_price: Number(Number(form.electric_price || 0).toFixed(6)),
      water_price: Number(Number(form.water_price || 0).toFixed(6)),
      exchange_rate: Math.round(rateNum),
      trash_fee: Number(Number(form.trash_fee || 0).toFixed(6)),
      wifi_fee: Number(Number(form.wifi_fee || 0).toFixed(6)),
      effective_date: form.effective_date,
      is_active: form.is_active ? 1 : 0,
      notes: form.notes.trim() || null,
    };

    try {
      if (editingItem) {
        await updateUtilityPrice(editingItem.price_id, payload);
        toastr.success(p.messages.updated);
      } else {
        await createUtilityPrice(payload);
        toastr.success(p.messages.created);
      }
      setShowModal(false);
      fetchPrices();
    } catch (err) {
      toastr.error(
        err?.response?.data?.message || err?.message || p.messages.saveError,
        t("error"),
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleActivate(item) {
    try {
      await activateUtilityPrice(item.price_id);
      toastr.success(p.messages.activated);
      fetchPrices();
    } catch (err) {
      toastr.error(
        err?.response?.data?.message ||
          err?.message ||
          p.messages.activateError,
        t("error"),
      );
    }
  }

  async function handleDelete(item) {
    const confirm = await Swal.fire({
      icon: "warning",
      title: t("confirmDelete"),
      text: p.messages.deleteConfirm.replace("{name}", String(item.price_id)),
      showCancelButton: true,
      confirmButtonText: t("delete"),
      cancelButtonText: t("cancel"),
      confirmButtonColor: "#c8483a",
      cancelButtonColor: "#0f766e",
    });
    if (!confirm.isConfirmed) return;

    try {
      await deleteUtilityPrice(item.price_id);
      toastr.success(p.messages.deleted);
      fetchPrices();
    } catch (err) {
      toastr.error(
        err?.response?.data?.message || err?.message || p.messages.deleteError,
        t("error"),
      );
    }
  }

  const statCards = [
    {
      key: "electric",
      label: p.stats.electric,
      val: `${formatMoney(currentRate?.electric_price)} / kWh`,
      khr: `≈ ${formatKHR(currentRate?.electric_price, activeExchangeRate)} / kWh`,
      tone: "amber",
      icon: Zap,
    },
    {
      key: "water",
      label: p.stats.water,
      val: `${formatMoney(currentRate?.water_price)} / m³`,
      khr: `≈ ${formatKHR(currentRate?.water_price, activeExchangeRate)} / m³`,
      tone: "sky",
      icon: Droplets,
    },
    {
      key: "trash",
      label: p.stats.trash,
      val: formatMoney(currentRate?.trash_fee),
      khr: `≈ ${formatKHR(currentRate?.trash_fee, activeExchangeRate)}`,
      tone: "coral",
      icon: Trash2,
    },
    {
      key: "wifi",
      label: p.stats.wifi,
      val: formatMoney(currentRate?.wifi_fee),
      khr: `≈ ${formatKHR(currentRate?.wifi_fee, activeExchangeRate)}`,
      tone: "teal",
      icon: Wifi,
    },
  ];

  const unitSymbol = inputCurrency === "KHR" ? "៛" : "$";

  return (
    <div className={`upx ${isDark ? "dark" : ""}`}>
      <style>{css}</style>

      {/* Header */}
      <div className="upx-head">
        <div className="upx-title">
          <span className="upx-title-ico">
            <Zap size={20} strokeWidth={1.9} />
          </span>
          <div>
            <h2>{p.title}</h2>
            <p>{p.subtitle}</p>
          </div>
        </div>
        <button className="upx-btn primary" onClick={openCreateModal}>
          <Plus size={16} strokeWidth={2.3} />
          <span>{p.addBtn}</span>
        </button>
      </div>

      {/* Stat Cards */}
      <div className="upx-stats">
        {statCards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.key} className="upx-box">
              <div className="upx-box-body">
                <span>{c.label}</span>
                <b>{loading ? "..." : c.val}</b>
                {!loading && <small>{c.khr}</small>}
              </div>
              <span className={`upx-box-ico ${c.tone}`}>
                <Icon size={19} />
              </span>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="upx-filters">
        <div className="upx-search">
          <Search size={15} />
          <input
            className="upx-input"
            type="text"
            placeholder={p.searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="upx-seg">
          {[
            { val: "", label: p.statusLabel.all },
            { val: "1", label: p.statusLabel.active },
            { val: "0", label: p.statusLabel.inactive },
          ].map((opt) => (
            <button
              key={opt.val}
              type="button"
              className={activeFilter === opt.val ? "on" : ""}
              onClick={() => setActiveFilter(opt.val)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <button className="upx-btn" onClick={fetchPrices} disabled={loading}>
          <RefreshCw size={14} className={loading ? "upx-spin" : ""} />
          <span>{t("refresh")}</span>
        </button>
      </div>

      {/* Table */}
      <div className="upx-card">
        <div className="upx-table-scroll">
          <table>
            <thead>
              <tr>
                <SortHeader colKey="price_id" label="ID" />
                <SortHeader
                  colKey="effective_date"
                  label={p.fields.effectiveDate}
                />
                <SortHeader
                  colKey="exchange_rate"
                  label={isEn ? "Exchange Rate" : "អត្រាប្តូរប្រាក់"}
                />
                <SortHeader colKey="electric_price" label={p.fields.electric} />
                <SortHeader colKey="water_price" label={p.fields.water} />
                <SortHeader colKey="trash_fee" label={p.fields.trash} />
                <SortHeader colKey="wifi_fee" label={p.fields.wifi} />
                <SortHeader colKey="is_active" label={t("status")} />
                <SortHeader colKey="notes" label={p.fields.notes} />
                <th className="num sticky-r">{t("actions")}</th>
              </tr>
            </thead>
            <tbody>
              {filteredAndSortedItems.map((item) => {
                const isActive = Number(item.is_active) === 1;
                const rowRate =
                  Number(item.exchange_rate) > 0
                    ? Number(item.exchange_rate)
                    : DEFAULT_RATE;
                return (
                  <tr key={item.price_id}>
                    <td className="upx-muted">#{item.price_id}</td>
                    <td>
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          fontWeight: 700,
                        }}
                      >
                        <CalendarDays size={14} className="upx-muted" />
                        {day(item.effective_date) || "-"}
                      </span>
                    </td>
                    <td>
                      <div className="upx-money-plain">
                        {rowRate.toLocaleString("en-US")} ៛
                      </div>
                      <span className="upx-khr">/ $1</span>
                    </td>
                    <td>
                      <div className="upx-money">
                        {formatMoney(item.electric_price)}
                      </div>
                      <span className="upx-khr">
                        {formatKHR(item.electric_price, rowRate)}
                      </span>
                    </td>
                    <td>
                      <div className="upx-money">
                        {formatMoney(item.water_price)}
                      </div>
                      <span className="upx-khr">
                        {formatKHR(item.water_price, rowRate)}
                      </span>
                    </td>
                    <td>
                      <div className="upx-money-plain">
                        {formatMoney(item.trash_fee)}
                      </div>
                      <span className="upx-khr">
                        {formatKHR(item.trash_fee, rowRate)}
                      </span>
                    </td>
                    <td>
                      <div className="upx-money-plain">
                        {formatMoney(item.wifi_fee)}
                      </div>
                      <span className="upx-khr">
                        {formatKHR(item.wifi_fee, rowRate)}
                      </span>
                    </td>
                    <td>
                      <span className={`upx-badge ${isActive ? "ok" : "off"}`}>
                        {isActive
                          ? p.statusLabel.active
                          : p.statusLabel.inactive}
                      </span>
                    </td>
                    <td>
                      <div
                        className="upx-clip upx-muted"
                        title={item.notes || "-"}
                      >
                        {item.notes || "-"}
                      </div>
                    </td>
                    <td className="num sticky-r">
                      <div className="upx-actions">
                        {!isActive && (
                          <button
                            className="upx-icon-btn"
                            title={p.activateBtn}
                            onClick={() => handleActivate(item)}
                          >
                            <Power size={14} />
                          </button>
                        )}
                        <button
                          className="upx-icon-btn"
                          title={t("edit")}
                          onClick={() => openEditModal(item)}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          className="upx-icon-btn danger"
                          title={t("delete")}
                          onClick={() => handleDelete(item)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!loading && filteredAndSortedItems.length === 0 && (
                <tr>
                  <td colSpan={10} className="upx-empty">
                    {p.empty}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="upx-table-foot">
          <span>
            {isEn
              ? `Showing ${filteredAndSortedItems.length} of ${items.length} records • Rate: $1 = ${activeExchangeRate.toLocaleString()} ៛`
              : `កំពុងបង្ហាញ ${filteredAndSortedItems.length} / ${items.length} កំណត់ត្រា • អត្រា: $1 = ${activeExchangeRate.toLocaleString()} ៛`}
          </span>
          <span>{p.scrollHint}</span>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div
          className="upx-overlay"
          onMouseDown={(e) =>
            e.target === e.currentTarget && setShowModal(false)
          }
        >
          <div className="upx-modal" role="dialog" aria-modal="true">
            <div className="upx-modal-head">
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
                className="upx-icon-btn"
                onClick={() => setShowModal(false)}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="upx-modal-body">
                <div className="upx-grid-2">
                  <div className="upx-field upx-span-2">
                    <label>
                      {isEn ? "Input Currency" : "រូបិយប័ណ្ណសម្រាប់បញ្ចូល"}
                    </label>
                    <div className="upx-seg" style={{ width: "fit-content" }}>
                      <button
                        type="button"
                        className={inputCurrency === "KHR" ? "on" : ""}
                        onClick={() => setInputCurrency("KHR")}
                      >
                        រៀល (៛)
                      </button>
                      <button
                        type="button"
                        className={inputCurrency === "USD" ? "on" : ""}
                        onClick={() => setInputCurrency("USD")}
                      >
                        ដុល្លារ ($)
                      </button>
                    </div>
                  </div>

                  <div className="upx-field upx-span-2">
                    <label>
                      {isEn
                        ? "Exchange Rate (KHR / $1)"
                        : "អត្រាប្តូរប្រាក់ (រៀល / $1)"}
                      <span className="upx-req">*</span>
                    </label>
                    <input
                      className="upx-input"
                      type="number"
                      step="1"
                      min="1"
                      required
                      value={form.exchange_rate}
                      onChange={(e) =>
                        setForm({ ...form, exchange_rate: e.target.value })
                      }
                    />
                    <span className="upx-hint-khr">
                      $1 = {formRate.toLocaleString("en-US")} ៛
                    </span>
                  </div>

                  <div className="upx-field">
                    <label>
                      {isEn
                        ? `Electric (${unitSymbol}/kWh)`
                        : `ភ្លើង (${unitSymbol}/kWh)`}
                      <span className="upx-req">*</span>
                    </label>
                    <input
                      className="upx-input"
                      type="number"
                      step={inputCurrency === "KHR" ? "1" : "0.01"}
                      min="0"
                      required
                      value={getDisplayValue(form.electric_price)}
                      onChange={(e) =>
                        handleMoneyChange("electric_price", e.target.value)
                      }
                    />
                    <span className="upx-hint-khr">
                      {inputCurrency === "KHR"
                        ? `≈ ${formatMoney(form.electric_price)} / kWh`
                        : `≈ ${formatKHR(form.electric_price, formRate)} / kWh`}
                    </span>
                  </div>

                  <div className="upx-field">
                    <label>
                      {isEn
                        ? `Water (${unitSymbol}/m³)`
                        : `ទឹក (${unitSymbol}/m³)`}
                      <span className="upx-req">*</span>
                    </label>
                    <input
                      className="upx-input"
                      type="number"
                      step={inputCurrency === "KHR" ? "1" : "0.01"}
                      min="0"
                      required
                      value={getDisplayValue(form.water_price)}
                      onChange={(e) =>
                        handleMoneyChange("water_price", e.target.value)
                      }
                    />
                    <span className="upx-hint-khr">
                      {inputCurrency === "KHR"
                        ? `≈ ${formatMoney(form.water_price)} / m³`
                        : `≈ ${formatKHR(form.water_price, formRate)} / m³`}
                    </span>
                  </div>

                  <div className="upx-field">
                    <label>
                      {isEn
                        ? `Trash (${unitSymbol}/mo)`
                        : `សំរាម (${unitSymbol}/ខែ)`}
                    </label>
                    <input
                      className="upx-input"
                      type="number"
                      step={inputCurrency === "KHR" ? "1" : "0.01"}
                      min="0"
                      value={getDisplayValue(form.trash_fee)}
                      onChange={(e) =>
                        handleMoneyChange("trash_fee", e.target.value)
                      }
                    />
                    <span className="upx-hint-khr">
                      {inputCurrency === "KHR"
                        ? `≈ ${formatMoney(form.trash_fee)}`
                        : `≈ ${formatKHR(form.trash_fee, formRate)}`}
                    </span>
                  </div>

                  <div className="upx-field">
                    <label>
                      {isEn
                        ? `Wi-Fi (${unitSymbol}/mo)`
                        : `Wi-Fi (${unitSymbol}/ខែ)`}
                    </label>
                    <input
                      className="upx-input"
                      type="number"
                      step={inputCurrency === "KHR" ? "1" : "0.01"}
                      min="0"
                      value={getDisplayValue(form.wifi_fee)}
                      onChange={(e) =>
                        handleMoneyChange("wifi_fee", e.target.value)
                      }
                    />
                    <span className="upx-hint-khr">
                      {inputCurrency === "KHR"
                        ? `≈ ${formatMoney(form.wifi_fee)}`
                        : `≈ ${formatKHR(form.wifi_fee, formRate)}`}
                    </span>
                  </div>

                  <div className="upx-field upx-span-2">
                    <label>
                      {p.fields.effectiveDate}
                      <span className="upx-req">*</span>
                    </label>
                    <input
                      className="upx-input"
                      type="date"
                      required
                      value={form.effective_date}
                      onChange={(e) =>
                        setForm({ ...form, effective_date: e.target.value })
                      }
                    />
                  </div>

                  <div className="upx-field upx-span-2">
                    <label className="upx-check">
                      <input
                        type="checkbox"
                        checked={Boolean(form.is_active)}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            is_active: e.target.checked ? 1 : 0,
                          })
                        }
                      />
                      <CheckCircle2
                        size={16}
                        style={{ color: "var(--teal)" }}
                      />
                      <span>{p.fields.activeNow}</span>
                    </label>
                  </div>

                  <div className="upx-field upx-span-2">
                    <label>{p.fields.notes}</label>
                    <textarea
                      className="upx-input"
                      rows={2}
                      placeholder={p.placeholders.notes}
                      value={form.notes}
                      onChange={(e) =>
                        setForm({ ...form, notes: e.target.value })
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="upx-foot">
                <button
                  type="button"
                  className="upx-btn"
                  onClick={() => setShowModal(false)}
                >
                  {t("cancel")}
                </button>
                <button
                  type="submit"
                  className="upx-btn primary"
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