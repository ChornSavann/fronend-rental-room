import { useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import toastr from "toastr";
import {
  ShieldCheck,
  Search,
  RefreshCw,
  Scale,
  ReceiptText,
  Plus,
  Trash2,
  X,
  Printer,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import {
  listDeposits,
  createDeposit,
  settleDeposit,
  getDepositReceipt,
  deleteDeposit,
} from "../services/depositService";
import { listContracts } from "../services/contractService";
import { getCurrentUtilityPrice } from "../services/utilityPriceService";
import { useTranslate } from "../utils/translate";

const DEFAULT_RATE = 4000;

const EMPTY_CREATE = {
  contract_id: "",
  deposit_amount: "",
  currency: "USD",
  fx_rate_snapshot: String(DEFAULT_RATE),
  payment_method: "bank_transfer",
  received_at: new Date().toISOString().slice(0, 10),
  notes: "",
};

const SORTABLE_NUM = new Set([
  "deposit_id",
  "contract_id",
  "deposit_amount",
  "applied_amount",
  "remaining_amount",
  "utility_arrears",
  "damage_fee",
  "other_deductions",
  "refund_amount",
  "balance_due",
]);

function fmtMoney(amount, currency = "USD") {
  const num = Number(amount || 0);
  if (currency === "KHR") {
    return `${Math.round(num).toLocaleString("en-US")} ៛`;
  }
  return `$${num.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

const css = `
@import url('https://fonts.googleapis.com/css2?family=Battambang:wght@400;700&display=swap');
.dpx {
  --bg: #f1f8f6; --card: #ffffff; --line: #d9e9e5; --soft: #eaf5f2;
  --section: #f7fbfa; --txt: #12413c; --muted: #6b8a85; --field: #ffffff;
  --teal: #0f766e; --teal-hover: #0b5f58; --teal-soft: #cdebe4;
  --amber: #b7791f; --amber-soft: #fbefd5;
  --coral: #c8483a; --coral-soft: #fbe3df;
  width: 100%; color: var(--txt); text-align: left;
  font-family: 'Khmer OS Battambang', 'Battambang', system-ui, sans-serif;
}
.dpx.dark {
  --bg: #122825; --card: #15302c; --line: #25483f; --soft: #1b3a35;
  --section: #122926; --txt: #e3f3ef; --muted: #8fb0a9; --field: #102824;
  --teal: #5eead4; --teal-hover: #99f6e4; --teal-soft: rgba(94,234,212,.15);
  --amber: #fcd34d; --amber-soft: rgba(252,211,77,.14);
  --coral: #fca5a5; --coral-soft: rgba(252,165,165,.14);
}
.dpx *, .dpx *::before, .dpx *::after { box-sizing: border-box; }
.dpx h2, .dpx h3, .dpx p, .dpx label { color: var(--txt); margin: 0; }

.dpx-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 14px; }
.dpx-title { display: flex; align-items: center; gap: 11px; }
.dpx-title-ico {
  width: 40px; height: 40px; border-radius: 12px; flex: none;
  background: var(--teal-soft); color: var(--teal); display: grid; place-items: center;
}
.dpx-title h2 { font-size: 1.22rem; font-weight: 700; }
.dpx-title p { margin-top: 2px; font-size: .82rem; color: var(--muted); }

.dpx-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-bottom: 14px; }
.dpx-box {
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  padding: 14px 16px; box-shadow: 0 1px 3px rgba(18,65,60,.04);
}
.dpx-box span { display: block; font-size: .79rem; color: var(--muted); }
.dpx-box b { display: block; font-size: 1.15rem; margin-top: 4px; color: var(--txt); }
.dpx-scroll {
  width: 100%;
  overflow-x: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--line) transparent;
}
.dpx-scroll::-webkit-scrollbar { height: 6px; }
.dpx-scroll::-webkit-scrollbar-track { background: transparent; }
.dpx-scroll::-webkit-scrollbar-thumb { background: var(--line); border-radius: 999px; }
.dpx-scroll::-webkit-scrollbar-thumb:hover { background: var(--muted); }
.dpx-filters { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; align-items: center; }
.dpx-search { position: relative; flex: 1 1 240px; }
.dpx-search svg { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--muted); pointer-events: none; }

.dpx-input, .dpx-select {
  height: 38px; border: 1px solid var(--line); border-radius: 10px;
  background: var(--field); color: var(--txt); padding: 0 12px; font: inherit; font-size: .86rem;
}
.dpx-input:focus, .dpx-select:focus { outline: none; border-color: var(--teal); box-shadow: 0 0 0 3px var(--teal-soft); }
.dpx-search .dpx-input { width: 100%; padding-left: 36px; }
.dpx.dark .dpx-input, .dpx.dark .dpx-select { color-scheme: dark; }

.dpx-btn {
  height: 38px; padding: 0 14px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--card); color: var(--txt); font: inherit; font-size: .85rem; font-weight: 700;
  display: inline-flex; align-items: center; gap: 6px; cursor: pointer;
}
.dpx-btn:hover:not(:disabled) { background: var(--soft); }
.dpx-btn.primary { background: var(--teal); border-color: var(--teal); color: #fff; }
.dpx.dark .dpx-btn.primary { color: #06302b; }
.dpx-btn.primary:hover:not(:disabled) { background: var(--teal-hover); }
.dpx-btn:disabled { opacity: .6; cursor: default; }
.dpx-spin { animation: dpx-rot 1s linear infinite; }
@keyframes dpx-rot { to { transform: rotate(360deg); } }

.dpx-card { background: var(--card); border: 1px solid var(--line); border-radius: 14px; overflow: hidden; }
.dpx table { width: 100%; border-collapse: separate; border-spacing: 0; min-width: 1120px; font-size: .85rem; }
.dpx th {
  padding: 12px 13px; background: var(--soft); color: var(--muted); font-size: .78rem;
  font-weight: 700; text-align: left; border-bottom: 1px solid var(--line); white-space: nowrap;
}
.dpx th.sortable { cursor: pointer; user-select: none; }
.dpx th.sortable:hover, .dpx th.sortable.sorted { color: var(--teal); background: var(--teal-soft); }
.dpx-th-in { display: inline-flex; align-items: center; gap: 4px; }
.dpx td {
  padding: 10px 13px; border-bottom: 1px solid var(--line);
  vertical-align: middle; white-space: nowrap; background: var(--card);
}
.dpx tbody tr:last-child td { border-bottom: 0; }
.dpx tbody tr:hover td { background: var(--soft); }
.dpx .num { text-align: right; }
.dpx th.sticky-r, .dpx td.sticky-r {
  position: sticky; right: 0; z-index: 3;
  box-shadow: -6px 0 12px -8px rgba(18, 65, 60, .14);
}
.dpx th.sticky-r { background: var(--soft); z-index: 4; }
.dpx-sub { display: block; font-size: .74rem; color: var(--muted); margin-top: 1px; }

.dpx-badge { display: inline-flex; align-items: center; gap: 5px; padding: 3px 10px; border-radius: 999px; font-size: .76rem; font-weight: 700; }
.dpx-badge.hold { background: var(--amber-soft); color: var(--amber); }
.dpx-badge.settled { background: var(--soft); color: var(--teal); }
.dpx-badge.ok { background: var(--teal-soft); color: var(--teal); }

.dpx-actions { display: inline-flex; gap: 6px; }
.dpx-icon-btn {
  width: 32px; height: 32px; border-radius: 8px; border: 1px solid var(--line);
  background: var(--card); color: var(--muted); display: inline-grid; place-items: center; cursor: pointer;
}
.dpx-icon-btn:hover:not(:disabled) { border-color: var(--teal); color: var(--teal); background: var(--teal-soft); }
.dpx-icon-btn.danger:hover:not(:disabled) { border-color: var(--coral); color: var(--coral); background: var(--coral-soft); }
.dpx-icon-btn:disabled { opacity: .4; cursor: not-allowed; }
.dpx-foot-bar {
  display: flex; justify-content: space-between; padding: 9px 14px;
  font-size: .8rem; color: var(--muted); background: var(--section); border-top: 1px solid var(--line);
}

.dpx-overlay {
  position: fixed; inset: 0; z-index: 60; background: rgba(10, 40, 36, .48);
  backdrop-filter: blur(3px); display: grid; place-items: center; padding: 16px;
}
.dpx-modal {
  width: 100%; max-width: 660px; max-height: calc(100vh - 32px); overflow-y: auto;
  background: var(--card); border: 1px solid var(--line); border-radius: 16px; padding: 18px 20px;
}
.dpx-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.dpx-field label { display: block; margin-bottom: 5px; font-size: .8rem; font-weight: 700; color: var(--muted); }
.dpx-field .dpx-input, .dpx-field .dpx-select { width: 100%; }
.dpx-ded-row { display: grid; grid-template-columns: 155px 1fr 125px 34px; gap: 8px; margin-bottom: 8px; align-items: center; }
.dpx-summary {
  margin-top: 12px; padding: 12px 14px; border-radius: 12px; background: var(--section);
  border: 1px solid var(--line); display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px;
}
.dpx-summary span { display: block; font-size: .75rem; color: var(--muted); }
.dpx-summary b { font-size: 1rem; color: var(--teal); }
@media (max-width: 980px) { .dpx-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 640px) {
  .dpx-stats, .dpx-grid-2, .dpx-summary, .dpx-ded-row { grid-template-columns: 1fr; }
}
`;

export default function DepositsPage() {
  const { lang, p: td } = useTranslate("deposits");
  const isEn = lang === "en";

  const STATUS_META = useMemo(
    () => ({
      held: { label: td.status.held, cls: "hold" },
      settled: { label: td.status.settled, cls: "settled" },
      refunded: { label: td.status.refunded, cls: "ok" },
    }),
    [td],
  );

  const [rows, setRows] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [activePrice, setActivePrice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sort, setSort] = useState({ key: "deposit_id", dir: "desc" });
  const [isDark, setIsDark] = useState(() =>
    document.documentElement.classList.contains("dark"),
  );

  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState(EMPTY_CREATE);
  const [creating, setCreating] = useState(false);

  const [settleRow, setSettleRow] = useState(null);
  const [deductions, setDeductions] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState("bank_transfer");
  const [markRefunded, setMarkRefunded] = useState(true);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const [receiptData, setReceiptData] = useState(null);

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

  async function loadDeposits() {
    setLoading(true);
    try {
      const [depRes, conRes, priceRes] = await Promise.allSettled([
        listDeposits(),
        listContracts(),
        getCurrentUtilityPrice(),
      ]);

      const depData =
        depRes.status === "fulfilled"
          ? (depRes.value?.data?.data ?? depRes.value?.data ?? [])
          : [];
      const conData =
        conRes.status === "fulfilled"
          ? (conRes.value?.data?.data ?? conRes.value?.data ?? [])
          : [];
      const rawPrice =
        priceRes.status === "fulfilled"
          ? (priceRes.value?.data?.data ??
            priceRes.value?.data ??
            priceRes.value ??
            null)
          : null;

      setRows(Array.isArray(depData) ? depData : []);
      setContracts(Array.isArray(conData) ? conData : []);
      setActivePrice(
        rawPrice && typeof rawPrice === "object" ? rawPrice : null,
      );
    } catch (err) {
      toastr.error(err?.response?.data?.message || td.messages.loadError);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDeposits();
  }, []);

  const activeExchangeRate =
    Number(activePrice?.exchange_rate) > 0
      ? Number(activePrice.exchange_rate)
      : DEFAULT_RATE;

  function openCreateModal() {
    setCreateForm({
      ...EMPTY_CREATE,
      fx_rate_snapshot: String(activeExchangeRate),
      received_at: new Date().toISOString().slice(0, 10),
    });
    setShowCreate(true);
  }

  const contractMap = useMemo(() => {
    const map = new Map();
    contracts.forEach((c) => {
      const id = Number(c.contract_id ?? c.id);
      if (!Number.isNaN(id)) map.set(id, c);
    });
    return map;
  }, [contracts]);

  function getContractLabel(contractId) {
    const c = contractMap.get(Number(contractId));
    if (!c) return "-";
    const parts = [
      c.room_number ? `${c.room_number}` : null,
      c.tenant_name || c.full_name || null,
    ].filter(Boolean);
    return parts.join(" - ") || "-";
  }

  function toggleSort(key) {
    setSort((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === "asc" ? "desc" : "asc" }
        : { key, dir: "asc" },
    );
  }

  const filteredRows = useMemo(() => {
    const kw = search.trim().toLowerCase();
    const list = rows.filter((r) => {
      if (statusFilter && r.status !== statusFilter) return false;
      if (!kw) return true;
      const con = contractMap.get(Number(r.contract_id));
      const roomNo = String(con?.room_number || "").toLowerCase();
      const tenantName = String(
        con?.tenant_name || con?.full_name || "",
      ).toLowerCase();
      return (
        roomNo.includes(kw) ||
        tenantName.includes(kw) ||
        String(r.receipt_no || "")
          .toLowerCase()
          .includes(kw) ||
        String(r.payment_method || "")
          .toLowerCase()
          .includes(kw)
      );
    });
    const mult = sort.dir === "asc" ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sort.key === "room") {
        const ra = String(
          contractMap.get(Number(a.contract_id))?.room_number || "",
        );
        const rb = String(
          contractMap.get(Number(b.contract_id))?.room_number || "",
        );
        return (
          ra.localeCompare(rb, undefined, {
            numeric: true,
            sensitivity: "base",
          }) * mult
        );
      }
      if (sort.key === "tenant_name") {
        const ca = contractMap.get(Number(a.contract_id));
        const cb = contractMap.get(Number(b.contract_id));
        const ta = String(ca?.tenant_name || ca?.full_name || "");
        const tb = String(cb?.tenant_name || cb?.full_name || "");
        return ta.localeCompare(tb, undefined, { sensitivity: "base" }) * mult;
      }
      if (SORTABLE_NUM.has(sort.key)) {
        return (Number(a[sort.key] || 0) - Number(b[sort.key] || 0)) * mult;
      }
      return (
        String(a[sort.key] || "").localeCompare(String(b[sort.key] || "")) *
        mult
      );
    });
  }, [rows, search, statusFilter, sort, contractMap]);

  const summary = useMemo(() => {
    let heldRemaining = 0;
    let deductionsTotal = 0;
    let refunded = 0;
    rows.forEach((r) => {
      if (r.status === "held") {
        heldRemaining +=
          r.remaining_amount !== undefined
            ? Number(r.remaining_amount || 0)
            : Number(r.deposit_amount || 0);
      }
      deductionsTotal +=
        Number(r.applied_amount || 0) +
        Number(r.utility_arrears || 0) +
        Number(r.damage_fee || 0) +
        Number(r.other_deductions || 0);
      if (r.status === "refunded") refunded += Number(r.refund_amount || 0);
    });
    return { count: rows.length, heldRemaining, deductionsTotal, refunded };
  }, [rows]);

  async function handleCreate(e) {
    e.preventDefault();
    if (!createForm.contract_id || Number(createForm.deposit_amount) <= 0) {
      toastr.warning(td.messages.createValidation);
      return;
    }
    setCreating(true);
    try {
      await createDeposit({
        contract_id: Number(createForm.contract_id),
        deposit_amount: Number(createForm.deposit_amount),
        currency: createForm.currency,
        fx_rate_snapshot: Number(
          createForm.fx_rate_snapshot || activeExchangeRate,
        ),
        payment_method: createForm.payment_method,
        received_at: createForm.received_at || null,
        notes: createForm.notes.trim() || null,
      });
      toastr.success(td.messages.createSuccess);
      setShowCreate(false);
      setCreateForm({
        ...EMPTY_CREATE,
        fx_rate_snapshot: String(activeExchangeRate),
      });
      loadDeposits();
    } catch (err) {
      toastr.error(err?.response?.data?.message || td.messages.createError);
    } finally {
      setCreating(false);
    }
  }

  function openSettle(row) {
    if (row.status !== "held") return;
    setSettleRow(row);
    setDeductions([
      {
        category: "utility_arrears",
        description: td.deduction.defaultUtilityDesc,
        amount: Number(row.utility_arrears || 0),
      },
      {
        category: "damage_fee",
        description: td.deduction.defaultDamageDesc,
        amount: Number(row.damage_fee || 0),
      },
    ]);
    setPaymentMethod(row.payment_method || "bank_transfer");
    setMarkRefunded(true);
    setNotes(row.notes || "");
  }

  const appliedAmt = Number(settleRow?.applied_amount || 0);
  const totalDeduction = useMemo(
    () =>
      deductions.reduce(
        (sum, d) => sum + Math.max(0, Number(d.amount || 0)),
        0,
      ),
    [deductions],
  );
  const depositAmt = Number(settleRow?.deposit_amount || 0);
  const diffPreview = depositAmt - (appliedAmt + totalDeduction);
  const refundPreview = Math.max(0, diffPreview);
  const balanceDuePreview = Math.max(0, -diffPreview);

  async function submitSettle(e) {
    e.preventDefault();
    if (!settleRow) return;
    const confirm = await Swal.fire({
      icon: "question",
      title: td.confirm.settleTitle,
      text:
        balanceDuePreview > 0
          ? `${td.confirm.extraDue} ${fmtMoney(balanceDuePreview, settleRow.currency)}`
          : `${td.confirm.refundText} ${fmtMoney(refundPreview, settleRow.currency)}`,
      showCancelButton: true,
      confirmButtonText: td.actions.confirm,
      cancelButtonText: td.actions.cancel,
      confirmButtonColor: "#0f766e",
    });
    if (!confirm.isConfirmed) return;

    setSaving(true);
    try {
      await settleDeposit(settleRow.deposit_id, {
        deductions,
        payment_method: paymentMethod,
        mark_refunded: markRefunded,
        notes: notes.trim() || null,
      });
      toastr.success(td.messages.settleSuccess);
      setSettleRow(null);
      loadDeposits();
    } catch (err) {
      toastr.error(err?.response?.data?.message || td.messages.settleError);
    } finally {
      setSaving(false);
    }
  }

  async function handleOpenReceipt(row) {
    try {
      const res = await getDepositReceipt(row.deposit_id);
      setReceiptData(res?.data?.data ?? res?.data ?? row);
    } catch {
      setReceiptData(row);
    }
  }

  async function handleDelete(row) {
    const confirm = await Swal.fire({
      icon: "warning",
      title: td.confirm.deleteTitle,
      text: `${td.confirm.deleteText} ${getContractLabel(row.contract_id)}?`,
      showCancelButton: true,
      confirmButtonText: td.actions.delete,
      cancelButtonText: td.actions.cancel,
      confirmButtonColor: "#c8483a",
      cancelButtonColor: "#0f766e",
    });
    if (!confirm.isConfirmed) return;

    try {
      await deleteDeposit(row.deposit_id);
      toastr.success(td.messages.deleteSuccess);
      loadDeposits();
    } catch (err) {
      toastr.error(err?.response?.data?.message || td.messages.deleteError);
    }
  }

  function renderSortIcon(key) {
    if (sort.key !== key) return <ArrowUpDown size={13} />;
    return sort.dir === "asc" ? <ArrowUp size={13} /> : <ArrowDown size={13} />;
  }

  return (
    <div className={`dpx ${isDark ? "dark" : ""}`}>
      <style>{css}</style>

      {/* Header */}
      <div className="dpx-head">
        <div className="dpx-title">
          <span className="dpx-title-ico">
            <ShieldCheck size={20} strokeWidth={1.9} />
          </span>
          <div>
            <h2>{td.title}</h2>
            <p>{td.subtitle}</p>
          </div>
        </div>
        <button className="dpx-btn primary" onClick={openCreateModal}>
          <Plus size={16} />
          <span>{td.actions.add}</span>
        </button>
      </div>

      {/* Stat Cards */}
      <div className="dpx-stats">
        <div className="dpx-box">
          <span>{td.stats.total}</span>
          <b>{loading ? "..." : summary.count}</b>
        </div>
        <div className="dpx-box">
          <span>{td.stats.held}</span>
          <b>{loading ? "..." : fmtMoney(summary.heldRemaining)}</b>
        </div>
        <div className="dpx-box">
          <span>{td.stats.deductions}</span>
          <b>{loading ? "..." : fmtMoney(summary.deductionsTotal)}</b>
        </div>
        <div className="dpx-box">
          <span>{td.stats.refunded}</span>
          <b>{loading ? "..." : fmtMoney(summary.refunded)}</b>
        </div>
      </div>

      {/* Filters */}
      <div className="dpx-filters">
        <div className="dpx-search">
          <Search size={15} />
          <input
            className="dpx-input"
            placeholder={td.filters.searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="dpx-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">{td.filters.allStatus}</option>
          <option value="held">{td.status.heldShort}</option>
          <option value="settled">{td.status.settledShort}</option>
          <option value="refunded">{td.status.refundedShort}</option>
        </select>
        <button className="dpx-btn" onClick={loadDeposits} disabled={loading}>
          <RefreshCw size={14} className={loading ? "dpx-spin" : ""} />
          <span>{td.actions.refresh}</span>
        </button>
      </div>

      {/* Table */}
      <div className="dpx-card">
        <div className="dpx-scroll">
          <table>
            <thead>
              <tr>
                {[
                  ["room", isEn ? "Room" : "បន្ទប់"],
                  ["tenant_name", isEn ? "Tenant Name" : "ឈ្មោះអ្នកជួល"],
                  ["deposit_amount", td.table.depositAmount],
                  ["applied_amount", isEn ? "Offset" : "បង្រប់"],
                  ["remaining_amount", isEn ? "Remaining" : "នៅសល់"],
                  ["status", td.table.status],
                  ["utility_arrears", td.table.utilityArrears],
                  ["damage_fee", td.table.damageFee],
                  ["other_deductions", td.table.otherDeductions],
                  ["refund_amount", td.table.refundAmount],
                  ["balance_due", td.table.balanceDue],
                  ["settled_at", td.table.settledAt],
                ].map(([key, label]) => (
                  <th
                    key={key}
                    className={`sortable ${sort.key === key ? "sorted" : ""}`}
                    onClick={() => toggleSort(key)}
                  >
                    <span className="dpx-th-in">
                      {label} {renderSortIcon(key)}
                    </span>
                  </th>
                ))}
                <th className="num sticky-r">{td.table.actions}</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((r) => {
                const st = STATUS_META[r.status] || {
                  label: r.status,
                  cls: "hold",
                };
                const con = contractMap.get(Number(r.contract_id));
                const roomName = con?.room_number || "-";
                const tenantName = con?.tenant_name || con?.full_name || "-";
                const remaining =
                  r.remaining_amount !== undefined
                    ? Number(r.remaining_amount || 0)
                    : Math.max(
                        0,
                        Number(r.deposit_amount || 0) -
                          Number(r.applied_amount || 0) -
                          Number(r.utility_arrears || 0) -
                          Number(r.damage_fee || 0) -
                          Number(r.other_deductions || 0) -
                          Number(r.refund_amount || 0),
                      );

                return (
                  <tr key={r.deposit_id}>
                    <td>
                      <b>{roomName}</b>
                    </td>
                    <td>{tenantName}</td>
                    <td>
                      <b>{fmtMoney(r.deposit_amount, r.currency)}</b>
                    </td>
                    <td>{fmtMoney(r.applied_amount || 0, r.currency)}</td>
                    <td style={{ color: "var(--teal)" }}>
                      <b>{fmtMoney(remaining, r.currency)}</b>
                    </td>
                    <td>
                      <span className={`dpx-badge ${st.cls}`}>{st.label}</span>
                    </td>
                    <td>{fmtMoney(r.utility_arrears, r.currency)}</td>
                    <td>{fmtMoney(r.damage_fee, r.currency)}</td>
                    <td>{fmtMoney(r.other_deductions, r.currency)}</td>
                    <td style={{ color: "var(--teal)" }}>
                      <b>{fmtMoney(r.refund_amount, r.currency)}</b>
                    </td>
                    <td
                      style={{
                        color:
                          Number(r.balance_due) > 0
                            ? "var(--coral)"
                            : "var(--muted)",
                      }}
                    >
                      {fmtMoney(r.balance_due, r.currency)}
                    </td>
                    <td>
                      {r.settled_at ? String(r.settled_at).slice(0, 10) : "-"}
                    </td>
                    <td className="num sticky-r">
                      <div className="dpx-actions">
                        <button
                          className="dpx-icon-btn"
                          title={td.actions.settle}
                          disabled={r.status !== "held"}
                          onClick={() => openSettle(r)}
                        >
                          <Scale size={14} />
                        </button>
                        <button
                          className="dpx-icon-btn"
                          title={td.actions.receipt}
                          onClick={() => handleOpenReceipt(r)}
                        >
                          <ReceiptText size={14} />
                        </button>
                        <button
                          className="dpx-icon-btn danger"
                          title={td.actions.delete}
                          onClick={() => handleDelete(r)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!loading && filteredRows.length === 0 && (
                <tr>
                  <td
                    colSpan={13}
                    style={{
                      textAlign: "center",
                      padding: 30,
                      color: "var(--muted)",
                    }}
                  >
                    {td.table.empty}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="dpx-foot-bar">
          <span>
            {td.table.showing} {filteredRows.length} / {rows.length}{" "}
            {td.table.records} •{" "}
            {isEn
              ? `Rate: $1 = ${activeExchangeRate.toLocaleString()} ៛`
              : `អត្រា: $1 = ${activeExchangeRate.toLocaleString()} ៛`}
          </span>
          <span>{td.table.scrollHint}</span>
        </div>
      </div>

      {/* Create Modal */}
      {showCreate && (
        <div
          className="dpx-overlay"
          onMouseDown={(e) =>
            e.target === e.currentTarget && setShowCreate(false)
          }
        >
          <form
            className="dpx-modal"
            style={{ maxWidth: 520 }}
            onSubmit={handleCreate}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 14,
              }}
            >
              <h3>{td.modal.createTitle}</h3>
              <button
                type="button"
                className="dpx-icon-btn"
                onClick={() => setShowCreate(false)}
              >
                <X size={15} />
              </button>
            </div>
            <div className="dpx-grid-2">
              <div className="dpx-field">
                <label>{td.form.contract} *</label>
                <select
                  className="dpx-select"
                  required
                  value={createForm.contract_id}
                  onChange={(e) => {
                    const selectedId = e.target.value;
                    const found = contracts.find(
                      (c) => String(c.contract_id ?? c.id) === selectedId,
                    );
                    setCreateForm({
                      ...createForm,
                      contract_id: selectedId,
                      deposit_amount:
                        found?.deposit_amount ??
                        found?.deposit ??
                        createForm.deposit_amount,
                    });
                  }}
                >
                  <option value="">{td.form.selectContract}</option>
                  {contracts.map((c) => {
                    const id = String(c.contract_id ?? c.id);
                    const labelParts = [
                      c.room_number ? `${c.room_number}` : null,
                      c.tenant_name || c.full_name || null,
                    ].filter(Boolean);
                    return (
                      <option key={id} value={id}>
                        {labelParts.join(" - ") || id}
                      </option>
                    );
                  })}
                </select>
              </div>
              <div className="dpx-field">
                <label>{td.form.depositAmount} *</label>
                <input
                  className="dpx-input"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={createForm.deposit_amount}
                  onChange={(e) =>
                    setCreateForm({
                      ...createForm,
                      deposit_amount: e.target.value,
                    })
                  }
                />
              </div>
              <div className="dpx-field">
                <label>{td.form.currency}</label>
                <select
                  className="dpx-select"
                  value={createForm.currency}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, currency: e.target.value })
                  }
                >
                  <option value="USD">USD ($)</option>
                  <option value="KHR">KHR (៛)</option>
                </select>
              </div>
              <div className="dpx-field">
                <label>{td.form.fxRate}</label>
                <input
                  className="dpx-input"
                  type="number"
                  min="1"
                  value={createForm.fx_rate_snapshot}
                  onChange={(e) =>
                    setCreateForm({
                      ...createForm,
                      fx_rate_snapshot: e.target.value,
                    })
                  }
                />
              </div>
              <div className="dpx-field">
                <label>{td.form.paymentMethod}</label>
                <select
                  className="dpx-select"
                  value={createForm.payment_method}
                  onChange={(e) =>
                    setCreateForm({
                      ...createForm,
                      payment_method: e.target.value,
                    })
                  }
                >
                  <option value="bank_transfer">
                    {td.payment.bankTransfer}
                  </option>
                  <option value="bakong_khqr">{td.payment.khqr}</option>
                  <option value="cash">{td.payment.cash}</option>
                </select>
              </div>
              <div className="dpx-field">
                <label>{td.form.receivedAt}</label>
                <input
                  className="dpx-input"
                  type="date"
                  value={createForm.received_at}
                  onChange={(e) =>
                    setCreateForm({
                      ...createForm,
                      received_at: e.target.value,
                    })
                  }
                />
              </div>
            </div>
            <div className="dpx-field" style={{ marginTop: 12 }}>
              <label>{td.form.notes}</label>
              <textarea
                className="dpx-input"
                style={{ height: 68, paddingTop: 8 }}
                value={createForm.notes}
                onChange={(e) =>
                  setCreateForm({ ...createForm, notes: e.target.value })
                }
              />
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 8,
                marginTop: 14,
              }}
            >
              <button
                type="button"
                className="dpx-btn"
                onClick={() => setShowCreate(false)}
              >
                {td.actions.cancel}
              </button>
              <button
                type="submit"
                className="dpx-btn primary"
                disabled={creating}
              >
                {creating ? td.actions.saving : td.actions.save}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Settle Modal */}
      {settleRow && (
        <div
          className="dpx-overlay"
          onMouseDown={(e) =>
            e.target === e.currentTarget && setSettleRow(null)
          }
        >
          <form className="dpx-modal" onSubmit={submitSettle}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 12,
              }}
            >
              <h3>
                {td.modal.settleTitle} —{" "}
                {getContractLabel(settleRow.contract_id)}
              </h3>
              <button
                type="button"
                className="dpx-icon-btn"
                onClick={() => setSettleRow(null)}
              >
                <X size={15} />
              </button>
            </div>

            {deductions.map((d, idx) => (
              <div className="dpx-ded-row" key={idx}>
                <select
                  className="dpx-select"
                  value={d.category}
                  onChange={(e) => {
                    const next = [...deductions];
                    next[idx] = { ...next[idx], category: e.target.value };
                    setDeductions(next);
                  }}
                >
                  <option value="utility_arrears">
                    {td.deduction.utilityArrears}
                  </option>
                  <option value="damage_fee">{td.deduction.damageFee}</option>
                  <option value="cleaning">{td.deduction.cleaning}</option>
                  <option value="unpaid_rent">{td.deduction.unpaidRent}</option>
                  <option value="other">{td.deduction.other}</option>
                </select>
                <input
                  className="dpx-input"
                  placeholder={td.deduction.descriptionPlaceholder}
                  value={d.description}
                  onChange={(e) => {
                    const next = [...deductions];
                    next[idx] = { ...next[idx], description: e.target.value };
                    setDeductions(next);
                  }}
                />
                <input
                  className="dpx-input"
                  type="number"
                  step="0.01"
                  min="0"
                  value={d.amount}
                  onChange={(e) => {
                    const next = [...deductions];
                    next[idx] = { ...next[idx], amount: e.target.value };
                    setDeductions(next);
                  }}
                />
                <button
                  type="button"
                  className="dpx-icon-btn danger"
                  onClick={() =>
                    setDeductions(deductions.filter((_, i) => i !== idx))
                  }
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}

            <button
              type="button"
              className="dpx-btn"
              onClick={() =>
                setDeductions([
                  ...deductions,
                  { category: "other", description: "", amount: 0 },
                ])
              }
            >
              <Plus size={14} /> <span>{td.deduction.addRow}</span>
            </button>

            <div className="dpx-summary">
              <div>
                <span>{td.summary.originalDeposit}</span>
                <b>{fmtMoney(depositAmt, settleRow.currency)}</b>
              </div>
              <div>
                <span>{isEn ? "Applied Offset" : "បានបង្រប់"}</span>
                <b>{fmtMoney(appliedAmt, settleRow.currency)}</b>
              </div>
              <div>
                <span>{td.summary.totalDeduction}</span>
                <b>{fmtMoney(totalDeduction, settleRow.currency)}</b>
              </div>
              <div>
                <span>
                  {balanceDuePreview > 0
                    ? td.summary.extraDue
                    : td.summary.refundAmount}
                </span>
                <b>
                  {fmtMoney(
                    balanceDuePreview > 0 ? balanceDuePreview : refundPreview,
                    settleRow.currency,
                  )}
                </b>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                gap: 10,
                marginTop: 12,
                flexWrap: "wrap",
                alignItems: "center",
              }}
            >
              <select
                className="dpx-select"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                <option value="bank_transfer">{td.payment.bankTransfer}</option>
                <option value="bakong_khqr">{td.payment.khqr}</option>
                <option value="cash">{td.payment.cash}</option>
              </select>
              <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  fontSize: ".85rem",
                }}
              >
                <input
                  type="checkbox"
                  checked={markRefunded}
                  onChange={(e) => setMarkRefunded(e.target.checked)}
                />
                {td.form.markRefunded}
              </label>
            </div>

            <textarea
              className="dpx-input"
              style={{
                width: "100%",
                height: 68,
                paddingTop: 8,
                marginTop: 10,
              }}
              placeholder={td.form.notesPlaceholder}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 8,
                marginTop: 14,
              }}
            >
              <button
                type="button"
                className="dpx-btn"
                onClick={() => setSettleRow(null)}
              >
                {td.actions.close}
              </button>
              <button
                type="submit"
                className="dpx-btn primary"
                disabled={saving}
              >
                {saving ? td.actions.saving : td.actions.saveSettlement}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Receipt Modal */}
      {receiptData && (
        <div
          className="dpx-overlay"
          onMouseDown={(e) =>
            e.target === e.currentTarget && setReceiptData(null)
          }
        >
          <div className="dpx-modal" style={{ maxWidth: 460 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <h3>
                {td.modal.receiptTitle} {receiptData.receipt_no || ""}
              </h3>
              <button
                className="dpx-icon-btn"
                onClick={() => setReceiptData(null)}
              >
                <X size={15} />
              </button>
            </div>
            <hr
              style={{
                border: 0,
                borderTop: "1px solid var(--line)",
                margin: "12px 0",
              }}
            />
            <p style={{ margin: "4px 0" }}>
              {td.receipt.contract}:{" "}
              <b>{getContractLabel(receiptData.contract_id)}</b>
            </p>
            <p style={{ margin: "4px 0" }}>
              {td.receipt.originalDeposit}:{" "}
              <b>
                {fmtMoney(receiptData.deposit_amount, receiptData.currency)}
              </b>
            </p>
            <p style={{ margin: "4px 0" }}>
              {isEn ? "Applied Offset" : "បានបង្រប់ទៅវិក្កយបត្រ"}:{" "}
              <b>
                {fmtMoney(
                  receiptData.applied_amount || 0,
                  receiptData.currency,
                )}
              </b>
            </p>
            <p style={{ margin: "4px 0" }}>
              {td.receipt.utilityArrears}:{" "}
              <b>
                {fmtMoney(receiptData.utility_arrears, receiptData.currency)}
              </b>
            </p>
            <p style={{ margin: "4px 0" }}>
              {td.receipt.damageFee}:{" "}
              <b>{fmtMoney(receiptData.damage_fee, receiptData.currency)}</b>
            </p>
            <p style={{ margin: "4px 0" }}>
              {td.receipt.otherDeductions}:{" "}
              <b>
                {fmtMoney(receiptData.other_deductions, receiptData.currency)}
              </b>
            </p>
            <p style={{ margin: "4px 0" }}>
              {td.receipt.refundAmount}:{" "}
              <b>{fmtMoney(receiptData.refund_amount, receiptData.currency)}</b>
            </p>
            <p style={{ margin: "4px 0" }}>
              {td.receipt.balanceDue}:{" "}
              <b>{fmtMoney(receiptData.balance_due, receiptData.currency)}</b>
            </p>
            <p style={{ margin: "4px 0" }}>
              {td.receipt.status}:{" "}
              <b>
                {STATUS_META[receiptData.status]?.label || receiptData.status}
              </b>
            </p>
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 8,
                marginTop: 14,
              }}
            >
              <button
                className="dpx-btn primary"
                onClick={() => window.print()}
              >
                <Printer size={15} /> <span>{td.actions.print}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
