import { useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import toastr from "toastr";
import {
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  X,
  Search,
  Wrench,
  Banknote,
  MoreHorizontal,
  Wallet,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import {
  listExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
} from "../services/expenseService";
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

function safeText(val, fallback = "-") {
  if (val === null || val === undefined || val === "") return fallback;
  if (typeof val === "object") {
    return val.title ?? val.name ?? JSON.stringify(val);
  }
  return String(val);
}

const day = (d) => (d ? String(d).slice(0, 10) : "");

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

// value stays English (the API expects it); label adapts by language
// (Removed "utilities" to avoid duplicating Monthly Bills for EDC/PPWSA/tax)
const CATEGORIES = {
  maintenance: {
    label: "ជួសជុល/ថែទាំ",
    en: "Maintenance",
    icon: Wrench,
    tone: "amber",
    color: "#b7791f",
  },
  salary: {
    label: "ប្រាក់ខែ",
    en: "Salary",
    icon: Banknote,
    tone: "green",
    color: "#0f766e",
  },
  other: {
    label: "ផ្សេងៗ",
    en: "Other",
    icon: MoreHorizontal,
    tone: "gray",
    color: "#6b8a85",
  },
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
    <svg className="ep-gauge" viewBox="0 0 80 80" aria-hidden="true">
      <circle cx="40" cy="40" r="37" className="ep-bezel" />
      <circle
        cx="40"
        cy="40"
        r={R}
        fill="none"
        className="ep-track"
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
          className="ep-tick"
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
        className="ep-hub"
        stroke={color}
        strokeWidth="1.4"
      />
      <text x="40" y="67" textAnchor="middle" className="ep-pct">
        {Math.round(p * 100)}%
      </text>
    </svg>
  );
}

const css = `
.ep {
  --bg: #f1f8f6; --card: #ffffff; --line: #d9e9e5; --soft: #eaf5f2;
  --section: #f7fbfa;
  --txt: #12413c; --muted: #6b8a85; --field: #ffffff;
  --teal: #0f766e; --teal-hover: #0b5f58; --teal-soft: #cdebe4;
  --sky: #0e7490; --sky-soft: #d3eef5;
  --amber: #b7791f; --amber-soft: #fbefd5;
  --coral: #c8483a; --coral-soft: #fbe3df;
  --track: #d9e9e5; --bezel: #eaf5f2;
  width: 100%; color: var(--txt); text-align: left;
  font-family: 'Kantumruy Pro', system-ui, sans-serif;
}
.ep.dark {
  --bg: #122825; --card: #15302c; --line: #25483f; --soft: #1b3a35;
  --section: #122926;
  --txt: #e3f3ef; --muted: #8fb0a9; --field: #102824;
  --teal: #5eead4; --teal-hover: #99f6e4; --teal-soft: rgba(94,234,212,.15);
  --sky: #67e8f9; --sky-soft: rgba(103,232,249,.14);
  --amber: #fcd34d; --amber-soft: rgba(252,211,77,.14);
  --coral: #fca5a5; --coral-soft: rgba(252,165,165,.14);
  --track: #25483f; --bezel: #102824;
}
.ep *, .ep *::before, .ep *::after { box-sizing: border-box; }
.ep h2, .ep h3, .ep p, .ep label { color: var(--txt); text-align: left; margin: 0; }
.ep button, .ep input, .ep select, .ep textarea { font-family: inherit; }

/* header */
.ep-head {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
  gap: 10px; margin-bottom: 14px;
}
.ep-title { display: flex; align-items: center; gap: 11px; }
.ep-title-ico {
  width: 38px; height: 38px; border-radius: 11px; flex: none;
  background: var(--teal-soft); color: var(--teal); display: grid; place-items: center;
}
.ep-head h2 { font-size: 1.2rem; font-weight: 700; line-height: 1.3; }
.ep-head p { font-size: .82rem; color: var(--muted); margin-top: 2px; }

/* buttons */
.ep-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  height: 36px; padding: 0 13px; border-radius: 9px; border: 1px solid var(--line);
  background: var(--card); color: var(--txt); font-size: .86rem; font-weight: 600;
  cursor: pointer; transition: background .15s ease, border-color .15s ease;
}
.ep-btn:hover:not(:disabled) { background: var(--soft); }
.ep-btn.primary { background: var(--teal); border-color: var(--teal); color: #fff; }
.ep.dark .ep-btn.primary { color: #06302b; }
.ep-btn.primary:hover:not(:disabled) { background: var(--teal-hover); border-color: var(--teal-hover); }
.ep-btn:disabled { opacity: .6; cursor: default; }
.ep button:focus-visible, .ep-input:focus-visible, .ep-select:focus-visible { outline: 2px solid var(--teal); outline-offset: 2px; }
.ep-spin { animation: ep-rot 1s linear infinite; }
@keyframes ep-rot { to { transform: rotate(360deg); } }

/* gauge stat cards (3 columns for Maintenance, Salary, Other) */
.ep-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin-bottom: 12px; }
.ep-stat {
  display: flex; align-items: center; gap: 11px; padding: 10px 13px; min-width: 0; width: 100%;
  background: var(--card); border: 1px solid var(--line); border-radius: 12px; text-align: left; cursor: pointer;
  transition: border-color .15s ease;
}
.ep-stat:hover { border-color: var(--teal); }
.ep-stat.on { border-color: var(--teal); background: var(--soft); }
.ep-gauge { width: 62px; height: 62px; flex: none; }
.ep-bezel { fill: var(--bezel); stroke: var(--line); stroke-width: 1; }
.ep-track { stroke: var(--track); }
.ep-tick { stroke: var(--muted); opacity: .55; }
.ep-hub { fill: var(--card); }
.ep-pct { font-size: 8.5px; font-weight: 700; fill: var(--muted); font-family: inherit; }
.ep-stat-txt { flex: 1; min-width: 0; }
.ep-stat-txt b { display: block; font-size: .9rem; font-weight: 700; color: var(--txt); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ep-stat-txt span { display: block; font-size: .76rem; color: var(--muted); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ep-stat-ico { width: 32px; height: 32px; flex: none; border-radius: 9px; display: grid; place-items: center; }

.ep-pills { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
.ep-pill {
  display: inline-flex; align-items: center; gap: 6px; padding: 4px 11px;
  border-radius: 999px; background: var(--card); border: 1px solid var(--line);
  font-size: .8rem; color: var(--muted);
}
.ep-pill b { color: var(--txt); font-weight: 700; }
.ep-pill .ep-khr-inline { color: var(--teal); font-weight: 600; font-size: .76rem; }

/* toolbar */
.ep-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 12px; }
.ep-date-group { display: inline-flex; align-items: center; gap: 6px; }
.ep-select {
  height: 36px; padding: 0 10px; border-radius: 9px; border: 1px solid var(--line);
  background: var(--field); color: var(--txt); font: inherit; font-size: .83rem; font-weight: 600;
  cursor: pointer;
}
.ep-select:focus { outline: none; border-color: var(--teal); }
.ep-seg {
  display: inline-flex; flex-wrap: wrap; gap: 2px; padding: 3px;
  border-radius: 10px; background: var(--card); border: 1px solid var(--line);
}
.ep-seg button {
  display: inline-flex; align-items: center; gap: 5px; height: 30px; padding: 0 11px;
  border: 0; border-radius: 7px; background: transparent; color: var(--muted);
  font-size: .82rem; font-weight: 600; cursor: pointer; transition: background .15s ease, color .15s ease;
}
.ep-seg button:hover { color: var(--txt); background: var(--soft); }
.ep-seg button.on { background: var(--teal); color: #fff; }
.ep.dark .ep-seg button.on { color: #06302b; }

.ep-search { position: relative; margin-left: auto; }
.ep-search svg { position: absolute; left: 11px; top: 50%; transform: translateY(-50%); color: var(--muted); pointer-events: none; }
.ep-search .ep-input { padding-left: 33px; width: 220px; height: 36px; }

.ep-input {
  width: 100%; height: 36px; padding: 0 11px; border-radius: 9px; border: 1px solid var(--line);
  background: var(--field); color: var(--txt); font-size: .88rem;
  transition: border-color .15s ease;
}
.ep-input:focus { outline: 0; border-color: var(--teal); }
.ep-input::placeholder { color: var(--muted); }
.ep.dark .ep-input, .ep.dark .ep-select { color-scheme: dark; }
.ep textarea.ep-input { height: auto; padding: 8px 11px; }

/* table */
.ep-card {
  background: var(--card); border: 1px solid var(--line); border-radius: 12px;
  overflow: hidden; width: 100%;
}
.ep-table-scroll {
  width: 100%;
  overflow-x: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--line) transparent;
}
.ep table {
  width: max-content;
  min-width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  font-size: .86rem;
}
.ep th {
  text-align: left;
  padding: 11px 16px;
  font-size: .78rem;
  font-weight: 700;
  color: var(--muted);
  background: var(--soft);
  border-bottom: 1px solid var(--line);
  white-space: nowrap;
}
.ep-sort-btn {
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
.ep-sort-btn:hover, .ep-sort-btn.active { color: var(--teal); }
.ep td {
  padding: 11px 16px;
  border-bottom: 1px solid var(--line);
  vertical-align: middle;
  white-space: nowrap;
  background: var(--card);
}
.ep tbody tr:last-child td { border-bottom: 0; }
.ep tbody tr:hover td { background: var(--soft); }
.ep .num { text-align: right; }

.ep th.sticky-r, .ep td.sticky-r {
  position: sticky; right: 0; z-index: 3;
  box-shadow: -6px 0 12px -8px rgba(18, 65, 60, .14);
}
.ep th.sticky-r { background: var(--soft); z-index: 4; }
.ep tbody tr:hover td.sticky-r { background: var(--soft); }

.ep-id { color: var(--muted); font-size: .8rem; font-weight: 600; }
.ep-name { font-weight: 700; color: var(--txt); }
.ep-note { font-size: .76rem; color: var(--muted); margin-top: 2px; max-width: 260px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ep-amount { font-weight: 700; color: var(--teal); }
.ep-khr-cell { font-weight: 600; color: var(--teal); }

.ep-cat { display: inline-flex; align-items: center; gap: 5px; padding: 2px 10px 2px 8px; border-radius: 999px; font-size: .78rem; font-weight: 600; white-space: nowrap; }
.ep-cat.amber { background: var(--amber-soft); color: var(--amber); }
.ep-cat.blue  { background: var(--sky-soft); color: var(--sky); }
.ep-cat.green { background: var(--teal-soft); color: var(--teal); }
.ep-cat.gray  { background: var(--soft); color: var(--muted); border: 1px solid var(--line); }

.ep-actions { display: inline-flex; gap: 5px; }
.ep-icon-btn {
  width: 30px; height: 30px; display: grid; place-items: center; border-radius: 8px;
  border: 1px solid var(--line); background: var(--card); color: var(--muted); cursor: pointer;
  transition: background .15s ease, color .15s ease, border-color .15s ease;
}
.ep-icon-btn:hover { background: var(--soft); color: var(--teal); border-color: var(--teal); }
.ep-icon-btn.danger:hover { background: var(--coral-soft); color: var(--coral); border-color: var(--coral); }
.ep-empty { text-align: center; color: var(--muted); padding: 28px 16px !important; font-size: .86rem; }
.ep-skel div {
  height: 12px; border-radius: 6px;
  background: linear-gradient(90deg, rgba(128,128,128,.2) 25%, rgba(128,128,128,.1) 50%, rgba(128,128,128,.2) 75%);
  background-size: 200% 100%; animation: ep-sh 1.2s infinite;
}
@keyframes ep-sh { to { background-position: -200% 0; } }

.ep-table-foot {
  display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  padding: 9px 14px; font-size: .8rem; color: var(--muted);
  background: var(--section); border-top: 1px solid var(--line);
}

/* modal */
.ep-overlay {
  position: fixed; inset: 0; z-index: 70; display: grid; place-items: center; padding: 16px;
  background: rgba(10,40,36,.45); backdrop-filter: blur(2px);
}
.ep-modal {
  width: 100%; max-width: 460px; max-height: calc(100vh - 32px);
  display: flex; flex-direction: column; overflow: hidden;
  background: var(--card); color: var(--txt); border: 1px solid var(--line);
  border-radius: 14px; box-shadow: 0 20px 50px rgba(0,0,0,.22); animation: ep-in .15s ease-out;
}
@keyframes ep-in { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: none; } }
.ep-mh {
  flex: none;
  display: flex; align-items: center; justify-content: space-between;
  padding: 14px 18px; border-bottom: 1px solid var(--line); background: var(--soft);
}
.ep-mh h3 { font-size: 1.02rem; font-weight: 700; }
.ep-modal form {
  display: flex; flex-direction: column; flex: 1; min-height: 0; overflow: hidden;
}
.ep-mb { padding: 16px 18px 4px; overflow-y: auto; flex: 1; min-height: 0; }
.ep-field { margin-bottom: 12px; }
.ep-field label { display: block; margin-bottom: 4px; font-size: .82rem; font-weight: 600; color: var(--muted); }
.ep-row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.ep-mf {
  flex: none;
  display: flex; justify-content: flex-end; gap: 8px;
  padding: 12px 18px; border-top: 1px solid var(--line); background: var(--soft);
}

@media (max-width: 900px) { .ep-stats { grid-template-columns: 1fr; } }
@media (max-width: 760px) { .ep-search { margin-left: 0; flex: 1 1 100%; } .ep-search .ep-input { width: 100%; } }
@media (max-width: 520px) { .ep-row { grid-template-columns: 1fr; } }
@media (prefers-reduced-motion: reduce) { .ep * { animation: none !important; transition: none !important; } }
`;

export default function ExpensesPage() {
  const { lang } = useTranslate();
  const isEn = lang === "en";

  const [expenses, setExpenses] = useState([]);
  const [activePrice, setActivePrice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [yearFilter, setYearFilter] = useState("");
  const [monthFilter, setMonthFilter] = useState("");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("expense_date");
  const [sortDir, setSortDir] = useState("desc");
  const [showModal, setShowModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [isDark, setIsDark] = useState(() =>
    document.documentElement.classList.contains("dark"),
  );

  const [form, setForm] = useState({
    title: "",
    category: "maintenance",
    amount: "",
    expense_date: new Date().toISOString().slice(0, 10),
    notes: "",
  });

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

  async function fetchExpenses() {
    setLoading(true);
    try {
      const [expRes, priceRes] = await Promise.allSettled([
        listExpenses(),
        getCurrentUtilityPrice(),
      ]);

      const list =
        expRes.status === "fulfilled"
          ? (expRes.value?.data?.data ??
            expRes.value?.data ??
            expRes.value ??
            [])
          : [];
      const rawPrice =
        priceRes.status === "fulfilled"
          ? (priceRes.value?.data?.data ??
            priceRes.value?.data ??
            priceRes.value ??
            null)
          : null;

      setExpenses(Array.isArray(list) ? list : []);
      setActivePrice(
        rawPrice && typeof rawPrice === "object" ? rawPrice : null,
      );
    } catch (err) {
      toastr.error(
        err.message ||
          (isEn ? "Failed to load expenses" : "មិនអាចទាញបញ្ជីចំណាយបានទេ"),
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchExpenses();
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
    const set = new Set([String(new Date().getFullYear())]);
    expenses.forEach((ex) => {
      const d = day(ex.expense_date);
      if (d.length >= 4) set.add(d.slice(0, 4));
    });
    return Array.from(set).sort((a, b) => Number(b) - Number(a));
  }, [expenses]);

  function handleSort(key) {
    if (sortBy === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(key);
      setSortDir(
        key === "amount" || key === "amount_khr" || key === "expense_date"
          ? "desc"
          : "asc",
      );
    }
  }

  function openCreateModal() {
    setEditingExpense(null);
    setForm({
      title: "",
      category: "maintenance",
      amount: "",
      expense_date: new Date().toISOString().slice(0, 10),
      notes: "",
    });
    setShowModal(true);
  }

  function openEditModal(exp) {
    setEditingExpense(exp);
    const rawCat = safeText(exp.category, "maintenance");
    setForm({
      title: safeText(exp.title, ""),
      category: CATEGORIES[rawCat] ? rawCat : "other",
      amount: exp.amount ?? "",
      expense_date: exp.expense_date
        ? String(exp.expense_date).slice(0, 10)
        : "",
      notes: safeText(exp.notes, ""),
    });
    setShowModal(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSubmitting(true);

    const payload = {
      title: form.title.trim(),
      category: form.category.trim() || "maintenance",
      amount: Number(form.amount || 0),
      expense_date: form.expense_date,
      notes: form.notes.trim() || null,
    };

    try {
      if (editingExpense) {
        await updateExpense(editingExpense.id, payload);
        toastr.success(isEn ? "Expense updated" : "កែសម្រួលចំណាយជោគជ័យ");
      } else {
        await createExpense(payload);
        toastr.success(isEn ? "Expense added" : "បន្ថែមចំណាយជោគជ័យ");
      }

      setShowModal(false);
      fetchExpenses();
    } catch (err) {
      toastr.error(
        err.message ||
          (isEn ? "Failed to save expense" : "មានបញ្ហាក្នុងការរក្សាទុកចំណាយ"),
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(exp) {
    const expTitle = safeText(exp.title, isEn ? "this expense" : "ចំណាយនេះ");
    const confirm = await Swal.fire({
      icon: "warning",
      title: isEn ? "Confirm Delete" : "បញ្ជាក់ការលុប",
      text: isEn
        ? `Are you sure you want to delete expense "${expTitle}"?`
        : `តើអ្នកប្រាកដថាចង់លុបចំណាយ "${expTitle}" ឬទេ?`,
      showCancelButton: true,
      confirmButtonText: isEn ? "Delete" : "លុប",
      cancelButtonText: isEn ? "Cancel" : "បោះបង់",
      confirmButtonColor: "#c8483a",
      cancelButtonColor: "#0f766e",
    });

    if (!confirm.isConfirmed) return;

    try {
      await deleteExpense(exp.id);
      toastr.success(isEn ? "Expense deleted" : "លុបចំណាយជោគជ័យ");
      fetchExpenses();
    } catch (err) {
      toastr.error(
        err.message ||
          (isEn ? "Failed to delete expense" : "មិនអាចលុបចំណាយបានទេ"),
      );
    }
  }

  // Filter by year & month first so gauge cards reflect the selected period
  const periodExpenses = useMemo(() => {
    return expenses.filter((ex) => {
      const d = day(ex.expense_date);
      if (yearFilter && d.slice(0, 4) !== yearFilter) return false;
      if (monthFilter && d.slice(5, 7) !== monthFilter) return false;
      return true;
    });
  }, [expenses, yearFilter, monthFilter]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = periodExpenses.filter((ex) => {
      if (categoryFilter && safeText(ex.category, "") !== categoryFilter)
        return false;
      if (!q) return true;
      return (
        safeText(ex.title, "").toLowerCase().includes(q) ||
        safeText(ex.notes, "").toLowerCase().includes(q)
      );
    });

    const getSortVal = (ex) => {
      switch (sortBy) {
        case "id":
          return Number(ex.id || 0);
        case "title":
          return safeText(ex.title, "");
        case "category":
          return safeText(ex.category, "");
        case "expense_date":
          return day(ex.expense_date);
        case "amount":
        case "amount_khr":
          return Number(ex.amount || 0);
        default:
          return Number(ex.id || 0);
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
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [periodExpenses, categoryFilter, search, sortBy, sortDir]);

  const totalAmount = visible.reduce((s, ex) => s + Number(ex.amount || 0), 0);

  const thisMonthKey = new Date().toISOString().slice(0, 7);
  const thisMonthTotal = expenses
    .filter((ex) => String(ex.expense_date || "").slice(0, 7) === thisMonthKey)
    .reduce((s, ex) => s + Number(ex.amount || 0), 0);

  const periodTotal = periodExpenses.reduce(
    (s, ex) => s + Number(ex.amount || 0),
    0,
  );
  const catCards = Object.entries(CATEGORIES).map(([key, c]) => {
    const list = periodExpenses.filter(
      (ex) => safeText(ex.category, "other") === key,
    );
    const amount = list.reduce((s, ex) => s + Number(ex.amount || 0), 0);
    return {
      key,
      c,
      count: list.length,
      amount,
      pct: periodTotal ? (amount / periodTotal) * 100 : 0,
    };
  });

  const renderSortIcon = (key) => {
    if (sortBy !== key)
      return <ArrowUpDown size={13} style={{ opacity: 0.55 }} />;
    return sortDir === "asc" ? <ArrowUp size={13} /> : <ArrowDown size={13} />;
  };

  const columns = [
    { key: "id", label: "ID", minWidth: 80 },
    {
      key: "title",
      label: isEn ? "Title / Notes" : "ចំណងជើង / កំណត់សម្គាល់",
      minWidth: 220,
    },
    { key: "category", label: isEn ? "Category" : "ប្រភេទ", minWidth: 145 },
    {
      key: "expense_date",
      label: isEn ? "Date" : "កាលបរិច្ឆេទ",
      minWidth: 135,
    },
    {
      key: "amount",
      label: isEn ? "Amount ($)" : "ទឹកប្រាក់ ($)",
      minWidth: 125,
    },
    {
      key: "amount_khr",
      label: isEn ? "KHR (៛)" : "លុយខ្មែរ (៛)",
      minWidth: 135,
    },
  ];

  const hasDateFilter = Boolean(yearFilter || monthFilter);

  return (
    <div className={`ep ${isDark ? "dark" : ""}`}>
      <style>{css}</style>

      {/* Header */}
      <div className="ep-head">
        <div className="ep-title">
          <span className="ep-title-ico">
            <Wallet size={19} strokeWidth={1.9} />
          </span>
          <div>
            <h2>{isEn ? "General Expenses" : "ចំណាយទូទៅ"}</h2>
            <p>
              {isEn
                ? "Record daily operating expenses (maintenance, salary, other). Use Monthly Bills for EDC/PPWSA/tax."
                : "កត់ត្រាចំណាយប្រតិបត្តិការទូទៅ (ជួសជុល ប្រាក់ខែ ផ្សេងៗ)។ សម្រាប់ភ្លើង-ទឹករដ្ឋ និងពន្ធ សូមកត់ក្នុងចំណាយប្រចាំខែ។"}
            </p>
          </div>
        </div>
        <button className="ep-btn primary" onClick={openCreateModal}>
          <Plus size={15} strokeWidth={2.2} />
          {isEn ? "Add Expense" : "បន្ថែមចំណាយ"}
        </button>
      </div>

      {/* Gauge stat cards */}
      <div className="ep-stats">
        {catCards.map(({ key, c, count, amount, pct }) => {
          const Icon = c.icon;
          const catTitle = isEn ? c.en : c.label;
          const sub = `${count} ${isEn ? "txns" : "ប្រតិបត្តិការ"} · ${formatMoney(amount)}`;
          return (
            <button
              key={key}
              type="button"
              className={`ep-stat ${categoryFilter === key ? "on" : ""}`}
              aria-pressed={categoryFilter === key}
              onClick={() =>
                setCategoryFilter(categoryFilter === key ? "" : key)
              }
            >
              <Gauge percent={loading ? 0 : pct} color={c.color} />
              <div className="ep-stat-txt">
                <b>{catTitle}</b>
                <span title={sub}>{loading ? "..." : sub}</span>
              </div>
              <span
                className="ep-stat-ico"
                style={{ background: `${c.color}1f`, color: c.color }}
              >
                <Icon size={16} />
              </span>
            </button>
          );
        })}
      </div>

      <div className="ep-pills">
        <span className="ep-pill">
          {isEn ? "Total Expenses" : "ចំណាយសរុប"}
          {categoryFilter || search || hasDateFilter
            ? isEn
              ? " (filtered)"
              : " (តាមតម្រង)"
            : ""}{" "}
          <b>{formatMoney(totalAmount)}</b>
          <span className="ep-khr-inline">
            ≈ {formatKHR(totalAmount, activeExchangeRate)}
          </span>
        </span>
        <span className="ep-pill">
          {isEn ? "This Month" : "ខែនេះ"} <b>{formatMoney(thisMonthTotal)}</b>
          <span className="ep-khr-inline">
            ≈ {formatKHR(thisMonthTotal, activeExchangeRate)}
          </span>
        </span>
        <span className="ep-pill">
          <b>{visible.length}</b> {isEn ? "transactions" : "ប្រតិបត្តិការ"}
        </span>
      </div>

      {/* Toolbar */}
      <div className="ep-bar">
        <div
          className="ep-seg"
          role="group"
          aria-label={isEn ? "Expense category" : "ប្រភេទចំណាយ"}
        >
          <button
            type="button"
            className={categoryFilter === "" ? "on" : ""}
            aria-pressed={categoryFilter === ""}
            onClick={() => setCategoryFilter("")}
          >
            {isEn ? "All" : "ទាំងអស់"}
          </button>
          {Object.entries(CATEGORIES).map(([value, c]) => {
            const Icon = c.icon;
            return (
              <button
                key={value}
                type="button"
                className={categoryFilter === value ? "on" : ""}
                aria-pressed={categoryFilter === value}
                onClick={() => setCategoryFilter(value)}
              >
                <Icon size={13} />
                {isEn ? c.en : c.label}
              </button>
            );
          })}
        </div>

        <div className="ep-date-group">
          <select
            className="ep-select"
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
            className="ep-select"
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

          {hasDateFilter && (
            <button
              type="button"
              className="ep-btn"
              onClick={() => {
                setMonthFilter("");
                setYearFilter("");
              }}
              title={isEn ? "Clear month/year filter" : "សម្អាតខែ/ឆ្នាំ"}
              style={{ width: 34, padding: 0 }}
            >
              <X size={14} />
            </button>
          )}
        </div>

        <button
          className="ep-btn"
          onClick={fetchExpenses}
          disabled={loading}
          title={isEn ? "Refresh" : "ផ្ទុកឡើងវិញ"}
          aria-label={isEn ? "Refresh" : "ផ្ទុកឡើងវិញ"}
          style={{ width: 34, padding: 0 }}
        >
          <RefreshCw size={14} className={loading ? "ep-spin" : ""} />
        </button>

        <div className="ep-search">
          <Search size={14} />
          <input
            className="ep-input"
            type="text"
            placeholder={
              isEn ? "Search title or notes..." : "ស្វែងរកចំណងជើង..."
            }
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Table */}
      <div className="ep-card">
        <div className="ep-table-scroll">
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
                        className={`ep-sort-btn ${isActive ? "active" : ""}`}
                        onClick={() => handleSort(col.key)}
                      >
                        <span>{col.label}</span>
                        {renderSortIcon(col.key)}
                      </button>
                    </th>
                  );
                })}
                <th className="num sticky-r" style={{ minWidth: 100 }}>
                  {isEn ? "Actions" : "សកម្មភាព"}
                </th>
              </tr>
            </thead>
            <tbody>
              {loading &&
                visible.length === 0 &&
                [1, 2, 3].map((i) => (
                  <tr key={i} className="ep-skel">
                    {[40, 200, 90, 90, 80, 90, 60].map((w, j) => (
                      <td key={j}>
                        <div style={{ width: w }} />
                      </td>
                    ))}
                  </tr>
                ))}

              {visible.map((ex, idx) => {
                const key = safeText(ex.category, "other");
                const cat = CATEGORIES[key];
                const CIcon = cat?.icon;
                return (
                  <tr key={safeText(ex.id, idx)}>
                    <td className="ep-id">#{safeText(ex.id, idx + 1)}</td>
                    <td>
                      <div className="ep-name">{safeText(ex.title)}</div>
                      {ex.notes ? (
                        <div className="ep-note" title={safeText(ex.notes)}>
                          {safeText(ex.notes)}
                        </div>
                      ) : null}
                    </td>
                    <td>
                      <span className={`ep-cat ${cat?.tone ?? "gray"}`}>
                        {CIcon ? <CIcon size={13} /> : null}
                        {cat ? (isEn ? cat.en : cat.label) : key}
                      </span>
                    </td>
                    <td>{day(ex.expense_date) || "-"}</td>
                    <td className="ep-amount">{formatMoney(ex.amount)}</td>
                    <td className="ep-khr-cell">
                      {formatKHR(ex.amount, activeExchangeRate)}
                    </td>
                    <td className="num sticky-r">
                      <div className="ep-actions">
                        <button
                          className="ep-icon-btn"
                          onClick={() => openEditModal(ex)}
                          title={isEn ? "Edit" : "កែសម្រួល"}
                          aria-label={isEn ? "Edit" : "កែសម្រួល"}
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          className="ep-icon-btn danger"
                          onClick={() => handleDelete(ex)}
                          title={isEn ? "Delete" : "លុប"}
                          aria-label={isEn ? "Delete" : "លុប"}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {!loading && visible.length === 0 && (
                <tr>
                  <td colSpan={7} className="ep-empty">
                    {isEn ? "No expenses found" : "មិនមានទិន្នន័យចំណាយទេ"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="ep-table-foot">
          <span>
            {isEn
              ? `Showing ${visible.length} of ${expenses.length} expenses • Rate: $1 = ${activeExchangeRate.toLocaleString()} ៛`
              : `កំពុងបង្ហាញ ${visible.length} / ${expenses.length} ចំណាយ • អត្រា: $1 = ${activeExchangeRate.toLocaleString()} ៛`}
          </span>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {showModal && (
        <div
          className="ep-overlay"
          onMouseDown={(e) =>
            e.target === e.currentTarget && setShowModal(false)
          }
        >
          <div
            className="ep-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ep-modal-title"
          >
            <div className="ep-mh">
              <h3 id="ep-modal-title">
                {editingExpense
                  ? isEn
                    ? "Edit Expense"
                    : "កែសម្រួលចំណាយ"
                  : isEn
                    ? "Add New Expense"
                    : "បន្ថែមចំណាយថ្មី"}
              </h3>
              <button
                type="button"
                className="ep-icon-btn"
                onClick={() => setShowModal(false)}
                aria-label={isEn ? "Close" : "បិទ"}
              >
                <X size={14} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="ep-mb">
                <div className="ep-field">
                  <label>{isEn ? "Expense Title *" : "ចំណងជើងចំណាយ *"}</label>
                  <input
                    className="ep-input"
                    type="text"
                    required
                    autoFocus
                    value={form.title}
                    onChange={(e) =>
                      setForm({ ...form, title: e.target.value })
                    }
                  />
                </div>

                <div className="ep-row ep-field">
                  <div>
                    <label>{isEn ? "Category" : "ប្រភេទ"}</label>
                    <select
                      className="ep-input"
                      value={form.category}
                      onChange={(e) =>
                        setForm({ ...form, category: e.target.value })
                      }
                    >
                      {Object.entries(CATEGORIES).map(([value, c]) => (
                        <option key={value} value={value}>
                          {isEn ? c.en : c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label>{isEn ? "Amount ($) *" : "ទឹកប្រាក់ ($) *"}</label>
                    <input
                      className="ep-input"
                      type="number"
                      step="0.01"
                      required
                      value={form.amount}
                      onChange={(e) =>
                        setForm({ ...form, amount: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="ep-field">
                  <label>{isEn ? "Date *" : "កាលបរិច្ឆេទ *"}</label>
                  <input
                    className="ep-input"
                    type="date"
                    required
                    value={form.expense_date}
                    onChange={(e) =>
                      setForm({ ...form, expense_date: e.target.value })
                    }
                  />
                </div>

                <div className="ep-field">
                  <label>{isEn ? "Notes" : "កំណត់សម្គាល់"}</label>
                  <textarea
                    className="ep-input"
                    rows={2}
                    value={form.notes}
                    onChange={(e) =>
                      setForm({ ...form, notes: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="ep-mf">
                <button
                  type="button"
                  className="ep-btn"
                  onClick={() => setShowModal(false)}
                >
                  {isEn ? "Cancel" : "បោះបង់"}
                </button>
                <button
                  type="submit"
                  className="ep-btn primary"
                  disabled={submitting}
                >
                  {submitting
                    ? isEn
                      ? "Saving..."
                      : "កំពុងរក្សា..."
                    : isEn
                      ? "Save"
                      : "រក្សាទុក"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}