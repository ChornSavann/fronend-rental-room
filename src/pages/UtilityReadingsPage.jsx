import { useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import toastr from "toastr";
import {
  Gauge,
  Zap,
  Droplets,
  DollarSign,
  Plus,
  Pencil,
  Trash2,
  Search,
  RefreshCw,
  X,
  CalendarDays,
  DoorOpen,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  listUtilityReadings,
  getLatestReadingByRoom,
  createUtilityReading,
  updateUtilityReading,
  deleteUtilityReading,
} from "../services/utilityReadingService";
import { listRooms } from "../services/roomService";
import { getCurrentUtilityPrice } from "../services/utilityPriceService";
import { useTranslate } from "../utils/translate";

const DEFAULT_RATE = 4000;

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
const monthValue = (d) =>
  d ? String(d).slice(0, 7) : new Date().toISOString().slice(0, 7);

function shiftYearMonth(ym, deltaMonths) {
  const [y, m] = String(ym || "").split("-").map(Number);
  if (!y || !m) return new Date().toISOString().slice(0, 7);
  const d = new Date(y, m - 1 + deltaMonths, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

const css = `
@import url('https://fonts.googleapis.com/css2?family=Battambang:wght@400;700&display=swap');
.urx {
  --bg: #f1f8f6; --card: #ffffff; --line: #d9e9e5; --soft: #eaf5f2;
  --section: #f7fbfa;
  --txt: #12413c; --muted: #6b8a85; --field: #ffffff;
  --teal: #0f766e; --teal-hover: #0b5f58; --teal-soft: #cdebe4;
  --sky: #0e7490; --sky-soft: #d3eef5;
  --amber: #b7791f; --amber-soft: #fbefd5;
  --coral: #c8483a; --coral-soft: #fbe3df;
  width: 100%; color: var(--txt); text-align: left;
  font-family: 'Khmer OS Battambang', 'Battambang', system-ui, sans-serif;
}
.urx.dark {
  --bg: #122825; --card: #15302c; --line: #25483f; --soft: #1b3a35;
  --section: #122926;
  --txt: #e3f3ef; --muted: #8fb0a9; --field: #102824;
  --teal: #5eead4; --teal-hover: #99f6e4; --teal-soft: rgba(94,234,212,.15);
  --sky: #67e8f9; --sky-soft: rgba(103,232,249,.14);
  --amber: #fcd34d; --amber-soft: rgba(252,211,77,.14);
  --coral: #fca5a5; --coral-soft: rgba(252,165,165,.14);
}
.urx *, .urx *::before, .urx *::after { box-sizing: border-box; }
.urx h2, .urx h3, .urx p, .urx label { color: var(--txt); margin: 0; text-align: left; }

.urx-head {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
  gap: 8px; margin-bottom: 10px;
}
.urx-title { display: flex; align-items: center; gap: 10px; }
.urx-title-ico {
  width: 36px; height: 36px; border-radius: 10px; flex: none;
  background: var(--teal-soft); color: var(--teal); display: grid; place-items: center;
}
.urx-title h2 { font-size: 1.08rem; font-weight: 700; line-height: 1.25; }
.urx-title p { margin-top: 1px; font-size: .76rem; color: var(--muted); }

/* stat cards (compact) */
.urx-stats {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px; margin-bottom: 10px;
}
.urx-box {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding: 10px 14px; min-width: 0;
  background: var(--card); border: 1px solid var(--line); border-radius: 12px;
  box-shadow: 0 1px 2px rgba(18,65,60,.03);
  transition: border-color .15s ease;
}
.urx-box:hover { border-color: var(--teal); }
.urx-box-body { min-width: 0; }
.urx-box-body span {
  display: block; font-size: .74rem; color: var(--muted); font-weight: 400; margin-bottom: 2px;
}
.urx-box-body b {
  display: block; font-size: 1.06rem; font-weight: 700; color: var(--txt);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.2;
}
.urx-box-body small {
  display: block; font-size: .71rem; font-weight: 700; color: var(--teal); margin-top: 2px;
}
.urx-box-ico {
  width: 36px; height: 36px; border-radius: 10px; flex: none;
  display: grid; place-items: center;
}
.urx-box-ico.teal { background: var(--teal-soft); color: var(--teal); }
.urx-box-ico.amber { background: var(--amber-soft); color: var(--amber); }
.urx-box-ico.sky { background: var(--sky-soft); color: var(--sky); }
.urx-box-ico.coral { background: var(--coral-soft); color: var(--coral); }

/* buttons */
.urx-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 5px;
  height: 34px; padding: 0 12px; border-radius: 9px; border: 1px solid var(--line);
  background: var(--card); color: var(--txt); font: inherit; font-size: .8rem; font-weight: 700;
  cursor: pointer; white-space: nowrap; transition: background .15s ease, border-color .15s ease;
}
.urx-btn:hover:not(:disabled) { background: var(--soft); }
.urx-btn-ico { width: 32px; padding: 0; }
.urx-btn.primary { background: var(--teal); border-color: var(--teal); color: #fff; }
.urx.dark .urx-btn.primary { color: #06302b; }
.urx-btn.primary:hover:not(:disabled) { background: var(--teal-hover); border-color: var(--teal-hover); }
.urx-btn:disabled { opacity: .6; cursor: default; }
.urx-spin { animation: urx-rot 1s linear infinite; }
@keyframes urx-rot { to { transform: rotate(360deg); } }

/* filters */
.urx-filters { display: flex; flex-wrap: wrap; gap: 7px; margin-bottom: 10px; align-items: center; }
.urx-search { position: relative; flex: 1 1 210px; }
.urx-search svg { position: absolute; left: 10px; top: 50%; transform: translateY(-50%); color: var(--muted); pointer-events: none; }

.urx-input {
  width: 100%; height: 34px; padding: 0 10px; border-radius: 9px; border: 1px solid var(--line);
  background: var(--field); color: var(--txt); font: inherit; font-size: .8rem;
}
.urx-input:focus { outline: none; border-color: var(--teal); box-shadow: 0 0 0 3px var(--teal-soft); }
.urx-search .urx-input { padding-left: 32px; }
.urx textarea.urx-input { height: auto; padding: 8px 10px; resize: vertical; }
.urx.dark .urx-input { color-scheme: dark; }

.urx-month-nav {
  display: inline-flex; align-items: center; gap: 4px;
}

/* table (compact) */
.urx-card {
  background: var(--card); border: 1px solid var(--line); border-radius: 12px;
  overflow: hidden; box-shadow: 0 1px 2px rgba(18,65,60,.03);
}
.urx-table-scroll { width: 100%; overflow-x: auto; }
.urx table { width: max-content; min-width: 100%; border-collapse: separate; border-spacing: 0; font-size: .79rem; }
.urx th {
  text-align: left; padding: 9px 10px; font-weight: 700; font-size: .74rem;
  color: var(--muted); background: var(--soft); white-space: nowrap;
  border-bottom: 1px solid var(--line);
}
.urx th.sortable {
  cursor: pointer; user-select: none; transition: color .15s ease, background .15s ease;
}
.urx th.sortable:hover { color: var(--teal); background: var(--teal-soft); }
.urx th.sortable.sorted { color: var(--teal); }
.urx-th-in { display: inline-flex; align-items: center; gap: 4px; }
.urx-sort-ico { opacity: .45; flex: none; }
.urx th.sortable:hover .urx-sort-ico,
.urx th.sortable.sorted .urx-sort-ico { opacity: 1; color: var(--teal); }

.urx td {
  padding: 8px 10px; border-bottom: 1px solid var(--line);
  vertical-align: middle; white-space: nowrap; background: var(--card);
}
.urx tbody tr:last-child td { border-bottom: 0; }
.urx tbody tr:hover td { background: var(--soft); }
.urx .num { text-align: right; }

.urx th.sticky-r, .urx td.sticky-r {
  position: sticky; right: 0; z-index: 3;
  box-shadow: -6px 0 12px -8px rgba(18, 65, 60, .14);
}
.urx th.sticky-r { background: var(--soft); z-index: 4; }
.urx tbody tr:hover td.sticky-r { background: var(--soft); }

.urx-sub { display: block; font-size: .7rem; color: var(--muted); margin-top: 1px; }
.urx-used { font-weight: 700; color: var(--teal); }
.urx-money { font-weight: 700; color: var(--teal); line-height: 1.2; }
.urx-clip { max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.urx-actions { display: inline-flex; gap: 5px; }
.urx-icon-btn {
  width: 28px; height: 28px; display: grid; place-items: center; border-radius: 7px;
  border: 1px solid var(--line); background: var(--card); color: var(--muted); cursor: pointer;
}
.urx-icon-btn:hover { background: var(--teal-soft); color: var(--teal); border-color: var(--teal); }
.urx-icon-btn.danger:hover { background: var(--coral-soft); color: var(--coral); border-color: var(--coral); }
.urx-empty { text-align: center; color: var(--muted); padding: 26px 14px !important; }

.urx-table-foot {
  display: flex; align-items: center; justify-content: space-between;
  padding: 7px 12px; font-size: .75rem; color: var(--muted);
  background: var(--section); border-top: 1px solid var(--line);
}

/* modal */
.urx-overlay {
  position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; padding: 16px;
  background: rgba(10, 40, 36, .48); backdrop-filter: blur(3px);
}
.urx-modal {
  width: 100%; max-width: 580px; max-height: calc(100vh - 32px);
  display: flex; flex-direction: column;
  background: var(--card); border: 1px solid var(--line); border-radius: 16px; overflow: hidden;
  box-shadow: 0 24px 60px rgba(0,0,0,.24);
}
.urx-modal-head {
  flex: none;
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 14px 20px; border-bottom: 1px solid var(--line);
}
.urx-modal form {
  display: flex; flex-direction: column; flex: 1; min-height: 0; overflow: hidden;
}
.urx-modal-body {
  padding: 16px 20px; overflow-y: auto; flex: 1; min-height: 0;
  display: flex; flex-direction: column; gap: 12px;
}
.urx-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.urx-grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.urx-field label { display: block; margin-bottom: 4px; font-size: .78rem; font-weight: 700; color: var(--muted); }
.urx-req { color: var(--coral); margin-left: 2px; }

.urx-preview {
  display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px;
  padding: 10px 12px; border-radius: 10px;
  background: var(--section); border: 1px solid var(--line);
}
.urx-preview div span { display: block; font-size: .72rem; color: var(--muted); }
.urx-preview div b { display: block; font-size: .92rem; color: var(--teal); margin-top: 2px; }
.urx-preview div small { display: block; font-size: .71rem; color: var(--muted); }

.urx-foot {
  flex: none;
  display: flex; justify-content: flex-end; gap: 8px;
  padding: 12px 20px; border-top: 1px solid var(--line);
}

@media (max-width: 1180px) { .urx-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 640px) {
  .urx-stats, .urx-grid-2, .urx-grid-3, .urx-preview { grid-template-columns: 1fr; }
}
`;

const EMPTY_FORM = {
  room_id: "",
  price_id: "",
  billing_month: new Date().toISOString().slice(0, 7),
  electric_old: "0",
  electric_new: "0",
  electric_price: "0.25",
  water_old: "0",
  water_new: "0",
  water_price: "0.50",
  notes: "",
};

function getElectricUsed(item) {
  return Math.max(
    0,
    Number(
      item.electric_used ??
        Number(item.electric_new) - Number(item.electric_old),
    ),
  );
}

function getWaterUsed(item) {
  return Math.max(
    0,
    Number(item.water_used ?? Number(item.water_new) - Number(item.water_old)),
  );
}

function getElectricCost(item) {
  return getElectricUsed(item) * Number(item.electric_price || 0);
}

function getWaterCost(item) {
  return getWaterUsed(item) * Number(item.water_price || 0);
}

function getTotalCost(item) {
  return getElectricCost(item) + getWaterCost(item);
}

export default function UtilityReadingsPage() {
  const { lang, t, p } = useTranslate("utilityReadings");
  const isEn = lang === "en";

  const now = useMemo(() => new Date(), []);

  const [readings, setReadings] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [activePrice, setActivePrice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roomFilter, setRoomFilter] = useState("");
  const [yearFilter, setYearFilter] = useState(() =>
    String(new Date().getFullYear()),
  );
  const [monthFilter, setMonthFilter] = useState(() =>
    String(new Date().getMonth() + 1).padStart(2, "0"),
  );
  const [sort, setSort] = useState({ key: "room", dir: "asc" });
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
      const [readRes, roomRes, priceRes] = await Promise.allSettled([
        listUtilityReadings(),
        listRooms(),
        getCurrentUtilityPrice(),
      ]);

      const rawReadings =
        readRes.status === "fulfilled"
          ? (readRes.value?.data?.data ??
            readRes.value?.data ??
            readRes.value ??
            [])
          : [];
      const rawRooms =
        roomRes.status === "fulfilled"
          ? (roomRes.value?.data?.data ??
            roomRes.value?.data ??
            roomRes.value ??
            [])
          : [];
      const rawPrice =
        priceRes.status === "fulfilled"
          ? (priceRes.value?.data?.data ??
            priceRes.value?.data ??
            priceRes.value ??
            null)
          : null;

      setReadings(Array.isArray(rawReadings) ? rawReadings : []);
      setRooms(Array.isArray(rawRooms) ? rawRooms : []);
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

  const roomMap = useMemo(() => {
    const map = new Map();
    rooms.forEach((r) => map.set(Number(r.room_id), r));
    return map;
  }, [rooms]);

  // បញ្ជីឆ្នាំទាំងអស់ដែលមានក្នុងទិន្នន័យ + ឆ្នាំបច្ចុប្បន្ន
  const yearOptions = useMemo(() => {
    const set = new Set([String(now.getFullYear())]);
    readings.forEach((r) => {
      const y = day(r.billing_month).slice(0, 4);
      if (y) set.add(y);
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [readings, now]);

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
    setSort((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === "asc" ? "desc" : "asc" }
        : { key, dir: "asc" },
    );
  }

  const filteredReadings = useMemo(() => {
    const kw = search.trim().toLowerCase();
    const filtered = readings.filter((item) => {
      if (roomFilter && String(item.room_id) !== roomFilter) return false;

      const bm = day(item.billing_month); // YYYY-MM-DD
      if (yearFilter && bm.slice(0, 4) !== yearFilter) return false;
      if (monthFilter && bm.slice(5, 7) !== monthFilter) return false;

      if (!kw) return true;
      const roomNo = String(
        item.room_number ??
          roomMap.get(Number(item.room_id))?.room_number ??
          "",
      ).toLowerCase();
      return (
        roomNo.includes(kw) ||
        bm.includes(kw) ||
        String(item.notes ?? "")
          .toLowerCase()
          .includes(kw)
      );
    });

    const { key, dir } = sort;
    const mult = dir === "asc" ? 1 : -1;

    return [...filtered].sort((a, b) => {
      if (key === "room") {
        const ra = String(
          a.room_number ?? roomMap.get(Number(a.room_id))?.room_number ?? "",
        );
        const rb = String(
          b.room_number ?? roomMap.get(Number(b.room_id))?.room_number ?? "",
        );
        const cmp = ra.localeCompare(rb, undefined, { numeric: true });
        if (cmp !== 0) return cmp * mult;
        return day(b.billing_month).localeCompare(day(a.billing_month));
      }
      if (key === "billing_month") {
        return day(a.billing_month).localeCompare(day(b.billing_month)) * mult;
      }
      if (key === "electric_old") {
        return (
          (Number(a.electric_old ?? 0) - Number(b.electric_old ?? 0)) * mult
        );
      }
      if (key === "electric_new") {
        return (
          (Number(a.electric_new ?? 0) - Number(b.electric_new ?? 0)) * mult
        );
      }
      if (key === "electric_used") {
        return (getElectricUsed(a) - getElectricUsed(b)) * mult;
      }
      if (key === "electric_cost") {
        return (getElectricCost(a) - getElectricCost(b)) * mult;
      }
      if (key === "water_old") {
        return (Number(a.water_old ?? 0) - Number(b.water_old ?? 0)) * mult;
      }
      if (key === "water_new") {
        return (Number(a.water_new ?? 0) - Number(b.water_new ?? 0)) * mult;
      }
      if (key === "water_used") {
        return (getWaterUsed(a) - getWaterUsed(b)) * mult;
      }
      if (key === "water_cost") {
        return (getWaterCost(a) - getWaterCost(b)) * mult;
      }
      if (key === "total_cost" || key === "total_khr") {
        return (getTotalCost(a) - getTotalCost(b)) * mult;
      }
      return (
        String(a[key] ?? "").localeCompare(String(b[key] ?? ""), undefined, {
          sensitivity: "base",
        }) * mult
      );
    });
  }, [readings, roomFilter, yearFilter, monthFilter, search, roomMap, sort]);

  function renderSortIcon(key) {
    if (sort.key !== key) {
      return <ArrowUpDown size={12} className="urx-sort-ico" />;
    }
    return sort.dir === "asc" ? (
      <ArrowUp size={12} className="urx-sort-ico" />
    ) : (
      <ArrowDown size={12} className="urx-sort-ico" />
    );
  }

  function SortHeader({ colKey, label }) {
    const isSorted = sort.key === colKey;
    return (
      <th
        className={`sortable ${isSorted ? "sorted" : ""}`}
        onClick={() => handleSort(colKey)}
        aria-sort={
          isSorted ? (sort.dir === "asc" ? "ascending" : "descending") : "none"
        }
      >
        <span className="urx-th-in">
          <span>{label}</span>
          {renderSortIcon(colKey)}
        </span>
      </th>
    );
  }

  const stats = useMemo(() => {
    const totalRecords = filteredReadings.length;
    let electricUsed = 0;
    let waterUsed = 0;
    let totalCost = 0;

    filteredReadings.forEach((r) => {
      electricUsed += getElectricUsed(r);
      waterUsed += getWaterUsed(r);
      totalCost += getTotalCost(r);
    });

    return { totalRecords, electricUsed, waterUsed, totalCost };
  }, [filteredReadings]);

  async function handleRoomChange(roomId) {
    setForm((prev) => ({ ...prev, room_id: roomId }));
    if (editingItem || !roomId) return;

    try {
      const res = await getLatestReadingByRoom(roomId);
      const latest = res?.data?.data ?? res?.data ?? null;
      if (latest) {
        setForm((prev) => ({
          ...prev,
          room_id: roomId,
          electric_old: String(latest.electric_new ?? 0),
          electric_new: String(latest.electric_new ?? 0),
          water_old: String(latest.water_new ?? 0),
          water_new: String(latest.water_new ?? 0),
        }));
      }
    } catch {
      // មិនមានប្រវត្តិចាស់ ទុក 0
    }
  }

  function openCreateModal() {
    setEditingItem(null);
    setForm({
      ...EMPTY_FORM,
      price_id: activePrice?.price_id ? String(activePrice.price_id) : "",
      electric_price:
        activePrice?.electric_price !== undefined
          ? String(activePrice.electric_price)
          : "0.25",
      water_price:
        activePrice?.water_price !== undefined
          ? String(activePrice.water_price)
          : "0.50",
      billing_month:
        yearFilter && monthFilter
          ? `${yearFilter}-${monthFilter}`
          : new Date().toISOString().slice(0, 7),
    });
    setShowModal(true);
  }

  function openEditModal(item) {
    setEditingItem(item);
    setForm({
      room_id: String(item.room_id ?? ""),
      price_id: item.price_id ? String(item.price_id) : "",
      billing_month: monthValue(item.billing_month),
      electric_old: String(item.electric_old ?? 0),
      electric_new: String(item.electric_new ?? 0),
      electric_price: String(item.electric_price ?? 0),
      water_old: String(item.water_old ?? 0),
      water_new: String(item.water_new ?? 0),
      water_price: String(item.water_price ?? 0),
      notes: item.notes || "",
    });
    setShowModal(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!form.room_id || !form.billing_month) {
      toastr.warning(p.messages.requiredError, t("missingFields"));
      return;
    }

    const eOld = Number(form.electric_old || 0);
    const eNew = Number(form.electric_new || 0);
    const wOld = Number(form.water_old || 0);
    const wNew = Number(form.water_new || 0);

    if (eNew < eOld) {
      toastr.warning(p.messages.electricInvalid, t("error"));
      return;
    }
    if (wNew < wOld) {
      toastr.warning(p.messages.waterInvalid, t("error"));
      return;
    }

    setSubmitting(true);
    const payload = {
      room_id: Number(form.room_id),
      price_id: form.price_id ? Number(form.price_id) : null,
      billing_month: `${form.billing_month}-01`,
      electric_old: eOld,
      electric_new: eNew,
      electric_price: Number(Number(form.electric_price || 0).toFixed(6)),
      water_old: wOld,
      water_new: wNew,
      water_price: Number(Number(form.water_price || 0).toFixed(6)),
      notes: form.notes.trim() || null,
    };

    try {
      if (editingItem) {
        await updateUtilityReading(editingItem.reading_id, payload);
        toastr.success(p.messages.updated);
      } else {
        await createUtilityReading(payload);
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
      text: p.messages.deleteConfirm.replace("{name}", String(item.reading_id)),
      showCancelButton: true,
      confirmButtonText: t("delete"),
      cancelButtonText: t("cancel"),
      confirmButtonColor: "#c8483a",
      cancelButtonColor: "#0f766e",
    });
    if (!confirm.isConfirmed) return;

    try {
      await deleteUtilityReading(item.reading_id);
      toastr.success(p.messages.deleted);
      fetchData();
    } catch (err) {
      toastr.error(
        err?.response?.data?.message || err?.message || p.messages.deleteError,
        t("error"),
      );
    }
  }

  const previewElectricUsed = Math.max(
    0,
    Number(form.electric_new || 0) - Number(form.electric_old || 0),
  );
  const previewWaterUsed = Math.max(
    0,
    Number(form.water_new || 0) - Number(form.water_old || 0),
  );
  const previewTotal =
    previewElectricUsed * Number(form.electric_price || 0) +
    previewWaterUsed * Number(form.water_price || 0);

  const periodLabel =
    yearFilter && monthFilter
      ? `${yearFilter}-${monthFilter}`
      : yearFilter
        ? yearFilter
        : monthFilter
          ? isEn
            ? EN_MONTHS[Number(monthFilter) - 1]
            : KH_MONTHS[Number(monthFilter) - 1]
          : isEn
            ? "All time"
            : "គ្រប់ខែ";

  const statCards = [
    {
      key: "total",
      label: `${p.stats.totalRecords} (${periodLabel})`,
      val: String(stats.totalRecords),
      sub: isEn ? "readings" : "កំណត់ត្រា",
      tone: "teal",
      icon: Gauge,
    },
    {
      key: "electric",
      label: p.stats.electricUsed,
      val: `${stats.electricUsed.toLocaleString("en-US")} kWh`,
      sub: activePrice
        ? `${formatKHR(activePrice.electric_price, activeExchangeRate)} / kWh`
        : "",
      tone: "amber",
      icon: Zap,
    },
    {
      key: "water",
      label: p.stats.waterUsed,
      val: `${stats.waterUsed.toLocaleString("en-US")} m³`,
      sub: activePrice
        ? `${formatKHR(activePrice.water_price, activeExchangeRate)} / m³`
        : "",
      tone: "sky",
      icon: Droplets,
    },
    {
      key: "cost",
      label: p.stats.totalCost,
      val: formatMoney(stats.totalCost),
      sub: `≈ ${formatKHR(stats.totalCost, activeExchangeRate)}`,
      tone: "coral",
      icon: DollarSign,
    },
  ];

  return (
    <div className={`urx ${isDark ? "dark" : ""}`}>
      <style>{css}</style>

      {/* Header */}
      <div className="urx-head">
        <div className="urx-title">
          <span className="urx-title-ico">
            <Gauge size={18} strokeWidth={1.9} />
          </span>
          <div>
            <h2>{p.title}</h2>
            <p>{p.subtitle}</p>
          </div>
        </div>
        <button className="urx-btn primary" onClick={openCreateModal}>
          <Plus size={15} strokeWidth={2.3} />
          <span>{p.addBtn}</span>
        </button>
      </div>

      {/* Stat Cards (បង្ហាញសរុបតាមខែ/ឆ្នាំ ដែលកំពុងរើស) */}
      <div className="urx-stats">
        {statCards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.key} className="urx-box">
              <div className="urx-box-body">
                <span>{c.label}</span>
                <b>{loading ? "..." : c.val}</b>
                {!loading && c.sub && <small>{c.sub}</small>}
              </div>
              <span className={`urx-box-ico ${c.tone}`}>
                <Icon size={17} />
              </span>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="urx-filters">
        <div className="urx-search">
          <Search size={14} />
          <input
            className="urx-input"
            type="text"
            placeholder={p.searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          className="urx-input"
          style={{ width: 125 }}
          value={roomFilter}
          onChange={(e) => setRoomFilter(e.target.value)}
        >
          <option value="">{p.allRooms}</option>
          {rooms.map((r) => (
            <option key={r.room_id} value={String(r.room_id)}>
              {r.room_number}
            </option>
          ))}
        </select>

        {/* រើសឆ្នាំ + ខែ ជាមួយប៊ូតុង < > */}
        <div className="urx-month-nav">
          <button
            type="button"
            className="urx-btn urx-btn-ico"
            title={isEn ? "Previous month" : "ខែមុន"}
            onClick={() => handleStepMonth(-1)}
          >
            <ChevronLeft size={14} />
          </button>

          <select
            className="urx-input"
            style={{ width: 112 }}
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
          >
            <option value="">{isEn ? "All Months" : "គ្រប់ខែ"}</option>
            {(isEn ? EN_MONTHS : KH_MONTHS).map((lbl, idx) => {
              const val = String(idx + 1).padStart(2, "0");
              return (
                <option key={val} value={val}>
                  {lbl}
                </option>
              );
            })}
          </select>

          <select
            className="urx-input"
            style={{ width: 92 }}
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
          >
            <option value="">{isEn ? "All Years" : "គ្រប់ឆ្នាំ"}</option>
            {yearOptions.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="urx-btn urx-btn-ico"
            title={isEn ? "Next month" : "ខែបន្ទាប់"}
            onClick={() => handleStepMonth(1)}
          >
            <ChevronRight size={14} />
          </button>
        </div>

        {(yearFilter || monthFilter || roomFilter || search) && (
          <button
            type="button"
            className="urx-btn"
            onClick={() => {
              setYearFilter("");
              setMonthFilter("");
              setRoomFilter("");
              setSearch("");
            }}
          >
            {isEn ? "Clear" : "សម្អាត"}
          </button>
        )}

        <button className="urx-btn" onClick={fetchData} disabled={loading}>
          <RefreshCw size={13} className={loading ? "urx-spin" : ""} />
          <span>{t("refresh")}</span>
        </button>
      </div>

      {/* Table */}
      <div className="urx-card">
        <div className="urx-table-scroll">
          <table>
            <thead>
              <tr>
                <SortHeader colKey="room" label={p.fields.room} />
                <SortHeader
                  colKey="billing_month"
                  label={p.fields.billingMonth}
                />
                <SortHeader
                  colKey="electric_old"
                  label={isEn ? "Elec Old" : "ភ្លើងចាស់"}
                />
                <SortHeader
                  colKey="electric_new"
                  label={isEn ? "Elec New" : "ភ្លើងថ្មី"}
                />
                <SortHeader
                  colKey="electric_used"
                  label={isEn ? "Elec Used" : "ប្រើភ្លើង (kWh)"}
                />
                <SortHeader
                  colKey="electric_cost"
                  label={isEn ? "Elec Cost ($)" : "ថ្លៃភ្លើង ($)"}
                />
                <SortHeader
                  colKey="water_old"
                  label={isEn ? "Water Old" : "ទឹកចាស់"}
                />
                <SortHeader
                  colKey="water_new"
                  label={isEn ? "Water New" : "ទឹកថ្មី"}
                />
                <SortHeader
                  colKey="water_used"
                  label={isEn ? "Water Used" : "ប្រើទឹក (m³)"}
                />
                <SortHeader
                  colKey="water_cost"
                  label={isEn ? "Water Cost ($)" : "ថ្លៃទឹក ($)"}
                />
                <SortHeader
                  colKey="total_cost"
                  label={isEn ? "Total ($)" : "សរុប ($)"}
                />
                <SortHeader
                  colKey="total_khr"
                  label={isEn ? "Total (៛)" : "សរុប (៛)"}
                />
                <SortHeader colKey="notes" label={p.fields.notes} />
                <th className="num sticky-r">{t("actions")}</th>
              </tr>
            </thead>
            <tbody>
              {filteredReadings.map((item) => {
                const roomNo =
                  item.room_number ??
                  roomMap.get(Number(item.room_id))?.room_number ??
                  `#${item.room_id}`;
                const eUsed = getElectricUsed(item);
                const wUsed = getWaterUsed(item);
                const eCost = getElectricCost(item);
                const wCost = getWaterCost(item);
                const totalCost = eCost + wCost;

                return (
                  <tr key={item.reading_id}>
                    <td>
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 5,
                          fontWeight: 700,
                        }}
                      >
                        <DoorOpen size={13} style={{ color: "var(--teal)" }} />
                        {roomNo}
                      </span>
                    </td>
                    <td>
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 5,
                          fontWeight: 700,
                        }}
                      >
                        <CalendarDays
                          size={13}
                          style={{ color: "var(--muted)" }}
                        />
                        {day(item.billing_month).slice(0, 7)}
                      </span>
                    </td>
                    <td style={{ color: "var(--muted)" }}>
                      {item.electric_old}
                    </td>
                    <td style={{ fontWeight: 700 }}>{item.electric_new}</td>
                    <td>
                      <span className="urx-used">{eUsed} kWh</span>
                    </td>
                    <td>
                      <span className="urx-money">{formatMoney(eCost)}</span>
                      <span className="urx-sub">
                        {formatKHR(item.electric_price, activeExchangeRate)}/kWh
                      </span>
                    </td>
                    <td style={{ color: "var(--muted)" }}>{item.water_old}</td>
                    <td style={{ fontWeight: 700 }}>{item.water_new}</td>
                    <td>
                      <span className="urx-used">{wUsed} m³</span>
                    </td>
                    <td>
                      <span className="urx-money">{formatMoney(wCost)}</span>
                      <span className="urx-sub">
                        {formatKHR(item.water_price, activeExchangeRate)}/m³
                      </span>
                    </td>
                    <td>
                      <div className="urx-money">{formatMoney(totalCost)}</div>
                    </td>
                    <td>
                      <div className="urx-money">
                        {formatKHR(totalCost, activeExchangeRate)}
                      </div>
                    </td>
                    <td>
                      <div
                        className="urx-clip"
                        style={{ color: "var(--muted)" }}
                        title={item.notes || "-"}
                      >
                        {item.notes || "-"}
                      </div>
                    </td>
                    <td className="num sticky-r">
                      <div className="urx-actions">
                        <button
                          className="urx-icon-btn"
                          title={t("edit")}
                          onClick={() => openEditModal(item)}
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          className="urx-icon-btn danger"
                          title={t("delete")}
                          onClick={() => handleDelete(item)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!loading && filteredReadings.length === 0 && (
                <tr>
                  <td colSpan={14} className="urx-empty">
                    {p.empty}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="urx-table-foot">
          <span>
            {isEn
              ? `Showing ${filteredReadings.length} of ${readings.length} records • Rate: $1 = ${activeExchangeRate.toLocaleString()} ៛`
              : `កំពុងបង្ហាញ ${filteredReadings.length} / ${readings.length} កំណត់ត្រា • អត្រា: $1 = ${activeExchangeRate.toLocaleString()} ៛`}
          </span>
          <span>{p.scrollHint}</span>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div
          className="urx-overlay"
          onMouseDown={(e) =>
            e.target === e.currentTarget && setShowModal(false)
          }
        >
          <div className="urx-modal" role="dialog" aria-modal="true">
            <div className="urx-modal-head">
              <div>
                <h3>{editingItem ? p.editTitle : p.addTitle}</h3>
                <p
                  style={{
                    fontSize: ".76rem",
                    color: "var(--muted)",
                    marginTop: 2,
                  }}
                >
                  {p.modalDesc}
                </p>
              </div>
              <button
                type="button"
                className="urx-icon-btn"
                onClick={() => setShowModal(false)}
              >
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="urx-modal-body">
                <div className="urx-grid-2">
                  <div className="urx-field">
                    <label>
                      {p.fields.room}
                      <span className="urx-req">*</span>
                    </label>
                    <select
                      className="urx-input"
                      required
                      value={form.room_id}
                      onChange={(e) => handleRoomChange(e.target.value)}
                    >
                      <option value="">{p.placeholders.selectRoom}</option>
                      {rooms.map((r) => (
                        <option key={r.room_id} value={String(r.room_id)}>
                          {r.room_number}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="urx-field">
                    <label>
                      {p.fields.billingMonth}
                      <span className="urx-req">*</span>
                    </label>
                    <input
                      className="urx-input"
                      type="month"
                      required
                      value={form.billing_month}
                      onChange={(e) =>
                        setForm({ ...form, billing_month: e.target.value })
                      }
                    />
                  </div>
                </div>

                {/* Electric */}
                <div className="urx-grid-3">
                  <div className="urx-field">
                    <label>{p.fields.electricOld}</label>
                    <input
                      className="urx-input"
                      type="number"
                      min="0"
                      value={form.electric_old}
                      onChange={(e) =>
                        setForm({ ...form, electric_old: e.target.value })
                      }
                    />
                  </div>
                  <div className="urx-field">
                    <label>
                      {p.fields.electricNew}
                      <span className="urx-req">*</span>
                    </label>
                    <input
                      className="urx-input"
                      type="number"
                      min="0"
                      required
                      value={form.electric_new}
                      onChange={(e) =>
                        setForm({ ...form, electric_new: e.target.value })
                      }
                    />
                  </div>
                  <div className="urx-field">
                    <label>{p.fields.electricPrice}</label>
                    <input
                      className="urx-input"
                      type="number"
                      step="0.000001"
                      min="0"
                      value={form.electric_price}
                      onChange={(e) =>
                        setForm({ ...form, electric_price: e.target.value })
                      }
                    />
                    <span className="urx-sub">
                      ≈ {formatKHR(form.electric_price, activeExchangeRate)}/kWh
                    </span>
                  </div>
                </div>

                {/* Water */}
                <div className="urx-grid-3">
                  <div className="urx-field">
                    <label>{p.fields.waterOld}</label>
                    <input
                      className="urx-input"
                      type="number"
                      min="0"
                      value={form.water_old}
                      onChange={(e) =>
                        setForm({ ...form, water_old: e.target.value })
                      }
                    />
                  </div>
                  <div className="urx-field">
                    <label>
                      {p.fields.waterNew}
                      <span className="urx-req">*</span>
                    </label>
                    <input
                      className="urx-input"
                      type="number"
                      min="0"
                      required
                      value={form.water_new}
                      onChange={(e) =>
                        setForm({ ...form, water_new: e.target.value })
                      }
                    />
                  </div>
                  <div className="urx-field">
                    <label>{p.fields.waterPrice}</label>
                    <input
                      className="urx-input"
                      type="number"
                      step="0.000001"
                      min="0"
                      value={form.water_price}
                      onChange={(e) =>
                        setForm({ ...form, water_price: e.target.value })
                      }
                    />
                    <span className="urx-sub">
                      ≈ {formatKHR(form.water_price, activeExchangeRate)}/m³
                    </span>
                  </div>
                </div>

                {/* Live Preview */}
                <div className="urx-preview">
                  <div>
                    <span>{p.fields.electric}</span>
                    <b>{previewElectricUsed} kWh</b>
                    <small>
                      {formatMoney(
                        previewElectricUsed * Number(form.electric_price || 0),
                      )}
                    </small>
                  </div>
                  <div>
                    <span>{p.fields.water}</span>
                    <b>{previewWaterUsed} m³</b>
                    <small>
                      {formatMoney(
                        previewWaterUsed * Number(form.water_price || 0),
                      )}
                    </small>
                  </div>
                  <div>
                    <span>{p.fields.totalAmount}</span>
                    <b>{formatMoney(previewTotal)}</b>
                    <small>
                      ≈ {formatKHR(previewTotal, activeExchangeRate)}
                    </small>
                  </div>
                </div>

                <div className="urx-field">
                  <label>{p.fields.notes}</label>
                  <textarea
                    className="urx-input"
                    rows={2}
                    placeholder={p.placeholders.notes}
                    value={form.notes}
                    onChange={(e) =>
                      setForm({ ...form, notes: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="urx-foot">
                <button
                  type="button"
                  className="urx-btn"
                  onClick={() => setShowModal(false)}
                >
                  {t("cancel")}
                </button>
                <button
                  type="submit"
                  className="urx-btn primary"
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