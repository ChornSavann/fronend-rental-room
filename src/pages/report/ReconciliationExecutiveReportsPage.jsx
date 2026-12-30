import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import toastr from "toastr";
import {
  Scale,
  BookOpenCheck,
  Coins,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Search,
  ChevronLeft,
  ChevronRight,
  X,
  Send,
  FileDown,
  Download,
  DoorOpen,
  Zap,
  Droplets,
  Trash2,
  Wifi,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { listInvoices } from "../../services/invoiceService";
import {
  listPayments,
  listDepositApplications,
} from "../../services/paymentService";
import { listVouchers } from "../../services/voucherService";
import { getReconciliationReport } from "../../services/reportService";
import {
  getCurrentUtilityPrice,
  listUtilityPrices,
} from "../../services/utilityPriceService";
import { useTranslate } from "../../utils/translate";
import modalCss from "../../components/invoiceModal.Css";

const DEFAULT_RATE = 4000;
const EPS = 0.01;

function formatMoney(v, signedMinus = false) {
  const n = Number(v || 0);
  const prefix = signedMinus && n > 0 ? "-" : n < 0 ? "-" : "";
  return `${prefix}$${Math.abs(n).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatKHR(v, rate = DEFAULT_RATE, signedMinus = false) {
  const safeRate = Number(rate) > 0 ? Number(rate) : DEFAULT_RATE;
  const n = Number(v || 0);
  const prefix = signedMinus && n > 0 ? "-" : n < 0 ? "-" : "";
  const riel = Math.round(Math.abs(n) * safeRate);
  return `${prefix}${riel.toLocaleString("en-US")} ៛`;
}

function safeText(val, fallback = "-") {
  if (val === null || val === undefined || val === "") return fallback;
  return String(val);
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

function csvEscape(v) {
  const s = String(v ?? "");
  return `"${s.replace(/"/g, '""')}"`;
}

function compareValues(a, b, dir = "asc") {
  const mult = dir === "desc" ? -1 : 1;
  if (typeof a === "number" && typeof b === "number") {
    return (a - b) * mult;
  }
  return (
    String(a ?? "").localeCompare(String(b ?? ""), undefined, {
      numeric: true,
      sensitivity: "base",
    }) * mult
  );
}

function isVoided(row) {
  const st = String(row?.status || row?.voucher_status || "")
    .trim()
    .toLowerCase();
  return (
    st === "void" ||
    st === "voided" ||
    st === "cancelled" ||
    st === "canceled" ||
    Boolean(row?.voided_at) ||
    Number(row?.is_void) === 1
  );
}

function getPaymentAmount(p) {
  return Number(p?.amount ?? p?.paid_amount ?? p?.total_amount ?? 0);
}

function getDepositAppAmount(d) {
  return Number(
    d?.amount ?? d?.applied_amount ?? d?.deposit_amount ?? d?.total_amount ?? 0,
  );
}

function getVoucherAmount(v) {
  return Number(
    v?.amount ?? v?.total_amount ?? v?.paid_amount ?? v?.voucher_amount ?? 0,
  );
}

function getVoucherDate(v) {
  return day(
    v?.voucher_date ||
      v?.issued_date ||
      v?.payment_date ||
      v?.created_at ||
      v?.date ||
      "",
  );
}

function resolveRateForPeriod(yearFilter, monthFilter, priceList, activePrice) {
  const validList = Array.isArray(priceList)
    ? priceList.filter((p) => Number(p?.exchange_rate) > 0)
    : [];

  if (yearFilter && monthFilter && validList.length > 0) {
    const targetEnd = `${yearFilter}-${monthFilter}-31`;
    const sorted = [...validList].sort((a, b) =>
      day(b.effective_date).localeCompare(day(a.effective_date)),
    );
    const matched = sorted.find((p) => day(p.effective_date) <= targetEnd);
    if (matched) return Number(matched.exchange_rate);
  }

  if (Number(activePrice?.exchange_rate) > 0) {
    return Number(activePrice.exchange_rate);
  }
  const activeRow = validList.find((p) => Number(p.is_active) === 1);
  if (activeRow) return Number(activeRow.exchange_rate);
  if (validList.length > 0) return Number(validList[0].exchange_rate);
  return DEFAULT_RATE;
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
        className={`rxp-th-btn ${active ? "on" : ""}`}
        onClick={() => onSort(sortKey)}
      >
        <span>{label}</span>
        <Icon size={13} />
      </button>
    </th>
  );
}

function RoomSearchSelect({
  options,
  value,
  onChange,
  placeholder,
  emptyText,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const boxRef = useRef(null);

  const selected = useMemo(
    () => options.find((o) => o.key === value) || null,
    [options, value],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.room.toLowerCase().includes(q) ||
        o.tenant.toLowerCase().includes(q) ||
        o.label.toLowerCase().includes(q),
    );
  }, [options, query]);

  useEffect(() => {
    if (!open) return undefined;
    const onDocClick = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="rxp-combo" ref={boxRef}>
      <button
        type="button"
        className="rxp-combo-trigger"
        onClick={() => setOpen((o) => !o)}
      >
        <Search size={13} className="rxp-combo-ico" />
        <span className="rxp-combo-text">
          {selected ? selected.label : placeholder}
        </span>
        {value && (
          <span
            className="rxp-combo-clear"
            title="Clear"
            onClick={(e) => {
              e.stopPropagation();
              onChange("");
              setQuery("");
            }}
          >
            <X size={12} />
          </span>
        )}
      </button>

      {open && (
        <div className="rxp-combo-menu">
          <div className="rxp-combo-search">
            <Search size={13} />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={placeholder}
            />
          </div>
          <div className="rxp-combo-list">
            {filtered.map((opt) => (
              <button
                key={opt.key}
                type="button"
                className={`rxp-combo-item ${opt.key === value ? "on" : ""}`}
                onClick={() => {
                  onChange(opt.key);
                  setOpen(false);
                  setQuery("");
                }}
              >
                <b>{opt.room}</b>
                {opt.tenant && <span>— {opt.tenant}</span>}
              </button>
            ))}
            {filtered.length === 0 && (
              <div className="rxp-combo-empty">{emptyText}</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function RoomStatementModal({ statement, onClose, isEn = false }) {
  const sheetRef = useRef(null);
  const [paperSize, setPaperSize] = useState("a4");
  const [currencyMode, setCurrencyMode] = useState("both");
  const [showSignatures, setShowSignatures] = useState(true);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  useEffect(() => {
    if (!statement) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [statement, onClose]);

  if (!statement) return null;

  const fxRate =
    Number(statement.exchange_rate) > 0
      ? Number(statement.exchange_rate)
      : DEFAULT_RATE;

  const showUsd = currencyMode === "both" || currencyMode === "usd";
  const showKhr = currencyMode === "both" || currencyMode === "khr";

  const roomInvoices = Array.isArray(statement.roomInvoices)
    ? statement.roomInvoices
    : [];
  const roomVouchers = Array.isArray(statement.roomVouchers)
    ? statement.roomVouchers
    : [];

  const totalBilled = Number(statement.totalBilled || 0);
  const totalPaid = Number(statement.totalPaid || 0);
  const totalBalance = Number(statement.totalBalance || 0);
  const totalVoucher = Number(statement.totalVoucher || 0);

  function handleSendTelegram() {
    const lines = [
      `📒 បញ្ជីគណនីសង្ខេបបន្ទប់ / អ្នកជួល`,
      `━━━━━━━━━━━━━━━━`,
      `បន្ទប់: ${safeText(statement.room)}`,
      `អ្នកជួល: ${safeText(statement.tenant)}`,
      `វិក្កយបត្រសរុប: ${formatMoney(totalBilled)} (${formatKHR(totalBilled, fxRate)})`,
      `បានបង់សរុប: ${formatMoney(totalPaid)}`,
      `នៅសល់: ${formatMoney(totalBalance)} (${formatKHR(totalBalance, fxRate)})`,
      `ប័ណ្ណចេញសរុប: ${formatMoney(totalVoucher)}`,
      `អត្រាប្តូរប្រាក់: $1 = ${fxRate.toLocaleString("en-US")} ៛`,
    ];

    const encodedText = encodeURIComponent(lines.join("\n"));
    const rawTelegram = String(statement.telegram || "").trim();
    const cleanUsername = rawTelegram
      .replace(/^@/, "")
      .replace(/^https?:\/\/t\.me\//i, "");

    const tgUrl =
      cleanUsername && !cleanUsername.includes(" ")
        ? `https://t.me/${cleanUsername}?text=${encodedText}`
        : `https://t.me/share/url?url=${encodeURIComponent(" ")}&text=${encodedText}`;

    window.open(tgUrl, "_blank", "noopener,noreferrer");
  }

  async function handleDownloadPdf() {
    if (!sheetRef.current) return;
    setDownloadingPdf(true);
    try {
      const mod = await import("html2pdf.js");
      const html2pdf = mod?.default || mod;
      const fileName = `statement-room-${safeText(statement.room, "room")}.pdf`;
      await html2pdf()
        .set({
          margin: 6,
          filename: fileName,
          image: { type: "jpeg", quality: 0.98 },
          html2canvas: { scale: 2, useCORS: true },
          jsPDF: {
            unit: "mm",
            format: paperSize === "80mm" ? [80, 200] : paperSize,
            orientation: "portrait",
          },
        })
        .from(sheetRef.current)
        .save();
    } catch (err) {
      toastr.error(err?.message || "PDF export failed");
    } finally {
      setDownloadingPdf(false);
    }
  }

  return createPortal(
    <div
      id="statement-modal-portal"
      className="inv-portal-overlay"
      onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}
    >
      <style>{modalCss}</style>
      <div className="inv-portal-modal" role="dialog" aria-modal="true">
        <div className="inv-portal-head">
          <h3>
            {isEn ? "Room Statement" : "បញ្ជីគណនីបន្ទប់"} —{" "}
            {safeText(statement.room)}
          </h3>
          <div className="inv-portal-actions">
            <select
              className="inv-portal-select"
              value={currencyMode}
              onChange={(e) => setCurrencyMode(e.target.value)}
            >
              <option value="both">{isEn ? "USD + KHR" : "$ + ៛"}</option>
              <option value="khr">{isEn ? "KHR (៛) Only" : "តែរៀល (៛)"}</option>
              <option value="usd">
                {isEn ? "USD ($) Only" : "តែដុល្លារ ($)"}
              </option>
            </select>
            <select
              className="inv-portal-select"
              value={paperSize}
              onChange={(e) => setPaperSize(e.target.value)}
            >
              <option value="a4">A4</option>
              <option value="a5">A5</option>
              <option value="80mm">80mm</option>
            </select>
            <label
              style={{
                fontSize: ".74rem",
                fontWeight: 600,
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                whiteSpace: "nowrap",
                flex: "none",
              }}
            >
              <input
                type="checkbox"
                checked={showSignatures}
                onChange={(e) => setShowSignatures(e.target.checked)}
              />
              {isEn ? "Sign" : "ហត្ថលេខា"}
            </label>
            <button
              type="button"
              className="inv-portal-btn pdf"
              disabled={downloadingPdf}
              onClick={handleDownloadPdf}
            >
              <FileDown size={13} />
              {downloadingPdf ? "..." : "PDF"}
            </button>
            <button
              type="button"
              className="inv-portal-btn telegram"
              onClick={handleSendTelegram}
            >
              <Send size={13} />
              Telegram
            </button>
            <button
              type="button"
              className="inv-portal-close"
              onClick={onClose}
              aria-label="Close"
            >
              <X size={14} />
            </button>
          </div>
        </div>

        <div className="inv-portal-body">
          <div
            ref={sheetRef}
            className={`inv-sheet paper-${paperSize}`}
            style={{ padding: 18, background: "#fff", color: "#12413c" }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                borderBottom: "2px solid #0f766e",
                paddingBottom: 10,
                marginBottom: 14,
              }}
            >
              <div>
                <h2
                  style={{ margin: 0, fontSize: "1.15rem", color: "#12413c" }}
                >
                  {isEn
                    ? "Room / Tenant Statement"
                    : "បញ្ជីគណនីសង្ខេបតាមបន្ទប់ / អ្នកជួល"}
                </h2>
                <div
                  style={{
                    fontSize: ".85rem",
                    color: "#12413c",
                    opacity: 0.85,
                    marginTop: 4,
                  }}
                >
                  {isEn ? "Room" : "បន្ទប់"}: <b>{safeText(statement.room)}</b>{" "}
                  — {safeText(statement.tenant)}
                </div>
              </div>
              <div
                style={{
                  textAlign: "right",
                  fontSize: ".8rem",
                  color: "#12413c",
                }}
              >
                <div>
                  {isEn ? "Rate" : "អត្រា"}: $1 ={" "}
                  {fxRate.toLocaleString("en-US")} ៛
                </div>
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
                gap: 8,
                marginBottom: 14,
              }}
            >
              <div
                style={{
                  border: "1px solid #d9e9e5",
                  borderRadius: 8,
                  padding: 8,
                }}
              >
                <div style={{ fontSize: ".74rem", opacity: 0.75 }}>
                  {isEn ? "Total Billed" : "វិក្កយបត្រសរុប"}
                </div>
                {showUsd && <b>{formatMoney(totalBilled)}</b>}
                {showKhr && (
                  <div style={{ fontSize: ".75rem" }}>
                    {formatKHR(totalBilled, fxRate)}
                  </div>
                )}
              </div>
              <div
                style={{
                  border: "1px solid #d9e9e5",
                  borderRadius: 8,
                  padding: 8,
                }}
              >
                <div style={{ fontSize: ".74rem", opacity: 0.75 }}>
                  {isEn ? "Total Paid" : "បានបង់សរុប"}
                </div>
                {showUsd && (
                  <b style={{ color: "#0f766e" }}>{formatMoney(totalPaid)}</b>
                )}
                {showKhr && (
                  <div style={{ fontSize: ".75rem" }}>
                    {formatKHR(totalPaid, fxRate)}
                  </div>
                )}
              </div>
              <div
                style={{
                  border: "1px solid #d9e9e5",
                  borderRadius: 8,
                  padding: 8,
                }}
              >
                <div style={{ fontSize: ".74rem", opacity: 0.75 }}>
                  {isEn ? "Balance Due" : "នៅសល់"}
                </div>
                {showUsd && (
                  <b style={{ color: "#c8483a" }}>
                    {formatMoney(totalBalance)}
                  </b>
                )}
                {showKhr && (
                  <div style={{ fontSize: ".75rem" }}>
                    {formatKHR(totalBalance, fxRate)}
                  </div>
                )}
              </div>
              <div
                style={{
                  border: "1px solid #d9e9e5",
                  borderRadius: 8,
                  padding: 8,
                }}
              >
                <div style={{ fontSize: ".74rem", opacity: 0.75 }}>
                  {isEn ? "Issued Vouchers" : "ប័ណ្ណចេញសរុប"}
                </div>
                {showUsd && <b>{formatMoney(totalVoucher)}</b>}
                {showKhr && (
                  <div style={{ fontSize: ".75rem" }}>
                    {formatKHR(totalVoucher, fxRate)}
                  </div>
                )}
              </div>
            </div>

            <h4 style={{ margin: "12px 0 6px", color: "#12413c" }}>
              {isEn ? "Invoices" : "ប្រវត្តិវិក្កយបត្រ"} ({roomInvoices.length})
            </h4>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: ".8rem",
                marginBottom: 14,
              }}
            >
              <thead>
                <tr style={{ background: "#eaf5f2" }}>
                  <th style={{ padding: 6, textAlign: "left" }}>
                    {isEn ? "Invoice No" : "លេខវិក្កយបត្រ"}
                  </th>
                  <th style={{ padding: 6, textAlign: "left" }}>
                    {isEn ? "Month" : "ខែ"}
                  </th>
                  {showUsd && (
                    <th style={{ padding: 6, textAlign: "right" }}>
                      {isEn ? "Total ($)" : "សរុប ($)"}
                    </th>
                  )}
                  {showUsd && (
                    <th style={{ padding: 6, textAlign: "right" }}>
                      {isEn ? "Paid ($)" : "បានបង់ ($)"}
                    </th>
                  )}
                  {showUsd && (
                    <th style={{ padding: 6, textAlign: "right" }}>
                      {isEn ? "Balance ($)" : "នៅសល់ ($)"}
                    </th>
                  )}
                  {showKhr && (
                    <th style={{ padding: 6, textAlign: "right" }}>
                      {isEn ? "Balance (៛)" : "នៅសល់ (៛)"}
                    </th>
                  )}
                  <th style={{ padding: 6, textAlign: "left" }}>
                    {isEn ? "Status" : "ស្ថានភាព"}
                  </th>
                </tr>
              </thead>
              <tbody>
                {roomInvoices.map((inv) => {
                  const tot = Number(inv.total_amount || 0);
                  const pd = Number(inv.paid_amount || 0);
                  const bal = Math.max(0, tot - pd);
                  return (
                    <tr
                      key={inv.invoice_id}
                      style={{ borderBottom: "1px solid #d9e9e5" }}
                    >
                      <td style={{ padding: 6, fontWeight: 700 }}>
                        {inv.invoice_no || `#${inv.invoice_id}`}
                      </td>
                      <td style={{ padding: 6 }}>
                        {day(inv.billing_month).slice(0, 7)}
                      </td>
                      {showUsd && (
                        <td style={{ padding: 6, textAlign: "right" }}>
                          {formatMoney(tot)}
                        </td>
                      )}
                      {showUsd && (
                        <td style={{ padding: 6, textAlign: "right" }}>
                          {formatMoney(pd)}
                        </td>
                      )}
                      {showUsd && (
                        <td style={{ padding: 6, textAlign: "right" }}>
                          {formatMoney(bal)}
                        </td>
                      )}
                      {showKhr && (
                        <td style={{ padding: 6, textAlign: "right" }}>
                          {formatKHR(bal, fxRate)}
                        </td>
                      )}
                      <td style={{ padding: 6 }}>{inv.status || "-"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <h4 style={{ margin: "12px 0 6px", color: "#12413c" }}>
              {isEn ? "Related Vouchers" : "ប័ណ្ណពាក់ព័ន្ធ"} (
              {roomVouchers.length})
            </h4>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: ".8rem",
              }}
            >
              <thead>
                <tr style={{ background: "#eaf5f2" }}>
                  <th style={{ padding: 6, textAlign: "left" }}>voucher_no</th>
                  <th style={{ padding: 6, textAlign: "left" }}>
                    {isEn ? "Date" : "កាលបរិច្ឆេទ"}
                  </th>
                  <th style={{ padding: 6, textAlign: "left" }}>
                    {isEn ? "Status" : "ស្ថានភាព"}
                  </th>
                  {showUsd && (
                    <th style={{ padding: 6, textAlign: "right" }}>
                      {isEn ? "Amount ($)" : "ទឹកប្រាក់ ($)"}
                    </th>
                  )}
                  {showKhr && (
                    <th style={{ padding: 6, textAlign: "right" }}>
                      {isEn ? "Amount (៛)" : "ទឹកប្រាក់ (៛)"}
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {roomVouchers.map((v) => {
                  const amt = getVoucherAmount(v);
                  return (
                    <tr
                      key={v.voucher_id ?? v.voucher_no}
                      style={{ borderBottom: "1px solid #d9e9e5" }}
                    >
                      <td style={{ padding: 6, fontWeight: 700 }}>
                        {v.voucher_no || `#${v.voucher_id}`}
                      </td>
                      <td style={{ padding: 6 }}>{getVoucherDate(v) || "-"}</td>
                      <td style={{ padding: 6 }}>{v.status || "issued"}</td>
                      {showUsd && (
                        <td style={{ padding: 6, textAlign: "right" }}>
                          {formatMoney(amt)}
                        </td>
                      )}
                      {showKhr && (
                        <td style={{ padding: 6, textAlign: "right" }}>
                          {formatKHR(amt, fxRate)}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {showSignatures && (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 24,
                  marginTop: 28,
                  textAlign: "center",
                  fontSize: ".82rem",
                }}
              >
                <div>
                  <div
                    style={{ borderTop: "1px solid #8fb0a9", paddingTop: 6 }}
                  >
                    {isEn ? "Prepared By" : "អ្នករៀបចំ"}
                  </div>
                </div>
                <div>
                  <div
                    style={{ borderTop: "1px solid #8fb0a9", paddingTop: 6 }}
                  >
                    {isEn ? "Tenant / Received By" : "អ្នកជួល / អ្នកទទួល"}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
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
.rxp {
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
.rxp.dark {
  --bg: #122825; --card: #15302c; --line: #25483f; --soft: #1b3a35;
  --section: #122926;
  --txt: #e3f3ef; --muted: #8fb0a9; --field: #102824;
  --teal: #5eead4; --teal-hover: #99f6e4; --teal-soft: rgba(94,234,212,.15);
  --sky: #67e8f9; --sky-soft: rgba(103,232,249,.14);
  --amber: #fcd34d; --amber-soft: rgba(252,211,77,.14);
  --coral: #fca5a5; --coral-soft: rgba(252,165,165,.14);
}
.rxp *, .rxp *::before, .rxp *::after { box-sizing: border-box; }
.rxp h2, .rxp h3, .rxp p { color: var(--txt); margin: 0; text-align: left; }

.rxp-head {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
  gap: 10px; margin-bottom: 12px;
}
.rxp-title { display: flex; align-items: center; gap: 10px; }
.rxp-title-ico {
  width: 36px; height: 36px; border-radius: 10px; flex: none;
  background: var(--teal-soft); color: var(--teal); display: grid; place-items: center;
}
.rxp-title h2 { font-size: 1.12rem; font-weight: 700; line-height: 1.3; }
.rxp-title p { margin-top: 2px; font-size: .78rem; color: var(--muted); }
.rxp-head-actions { display: flex; gap: 8px; flex-wrap: wrap; }

.rxp-tabs {
  display: inline-flex; flex-wrap: wrap; gap: 4px; margin-bottom: 12px;
  padding: 4px; background: var(--card); border: 1px solid var(--line); border-radius: 12px;
}
.rxp-tab {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 6px 11px; border: 0; border-radius: 8px; background: transparent;
  color: var(--muted); font: inherit; font-size: .78rem; font-weight: 700; cursor: pointer;
}
.rxp-tab.on { background: var(--teal); color: #fff; }
.rxp.dark .rxp-tab.on { color: #06302b; }

.rxp-stats {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px; margin-bottom: 12px;
}
.rxp-box {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding: 12px 14px; min-width: 0;
  background: var(--card); border: 1px solid var(--line); border-radius: 12px;
  box-shadow: 0 1px 3px rgba(18,65,60,.04);
}
.rxp-box-body span { display: block; font-size: .76rem; color: var(--muted); margin-bottom: 2px; }
.rxp-box-body b { display: block; font-size: 1.05rem; font-weight: 700; color: var(--txt); }
.rxp-box-body small { display: block; font-size: .72rem; font-weight: 600; color: var(--teal); margin-top: 2px; }
.rxp-box-ico { width: 38px; height: 38px; border-radius: 10px; flex: none; display: grid; place-items: center; }
.rxp-box-ico.sky { background: var(--sky-soft); color: var(--sky); }
.rxp-box-ico.teal { background: var(--teal-soft); color: var(--teal); }
.rxp-box-ico.amber { background: var(--amber-soft); color: var(--amber); }
.rxp-box-ico.coral { background: var(--coral-soft); color: var(--coral); }

.rxp-filters { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; align-items: center; }
.rxp-search { position: relative; flex: 1 1 220px; }
.rxp-search svg { position: absolute; left: 11px; top: 50%; transform: translateY(-50%); color: var(--muted); pointer-events: none; }
.rxp-date-group { display: inline-flex; align-items: center; gap: 5px; }
.rxp-select {
  height: 34px; padding: 0 10px; border-radius: 8px; border: 1px solid var(--line);
  background: var(--field); color: var(--txt); font: inherit; font-size: .8rem; font-weight: 600;
  cursor: pointer;
}
.rxp-input {
  width: 100%; height: 34px; padding: 0 12px 0 34px; border-radius: 8px; border: 1px solid var(--line);
  background: var(--field); color: var(--txt); font: inherit; font-size: .84rem;
}
.rxp-rate-input {
  width: 100px; height: 28px; padding: 0 8px; border-radius: 7px; border: 1px solid var(--line);
  background: var(--field); color: var(--txt); font: inherit; font-size: .78rem; font-weight: 700;
}
.rxp.dark .rxp-input, .rxp.dark .rxp-select, .rxp.dark .rxp-rate-input { color-scheme: dark; }

.rxp-combo { position: relative; min-width: 240px; }
.rxp-combo-trigger {
  width: 100%; height: 34px; padding: 0 10px; border-radius: 8px;
  border: 1px solid var(--line); background: var(--field); color: var(--txt);
  font: inherit; font-size: .8rem; font-weight: 600;
  display: inline-flex; align-items: center; gap: 6px; cursor: pointer;
}
.rxp-combo-ico { color: var(--muted); flex: none; }
.rxp-combo-text { flex: 1; text-align: left; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rxp-combo-clear { display: inline-flex; color: var(--muted); padding: 2px; border-radius: 4px; }
.rxp-combo-clear:hover { color: var(--txt); background: var(--soft); }

.rxp-combo-menu {
  position: absolute; top: calc(100% + 4px); left: 0; right: 0; z-index: 40;
  background: var(--card); border: 1px solid var(--line); border-radius: 10px;
  box-shadow: 0 10px 24px rgba(18,65,60,.14); overflow: hidden;
}
.rxp-combo-search {
  display: flex; align-items: center; gap: 6px; padding: 8px 10px;
  border-bottom: 1px solid var(--line); background: var(--section); color: var(--muted);
}
.rxp-combo-search input {
  width: 100%; border: 0; outline: 0; background: transparent;
  color: var(--txt); font: inherit; font-size: .8rem;
}
.rxp-combo-list { max-height: 240px; overflow-y: auto; padding: 4px; }
.rxp-combo-item {
  width: 100%; padding: 7px 10px; border: 0; border-radius: 7px;
  background: transparent; color: var(--txt); font: inherit; font-size: .8rem;
  display: flex; align-items: center; gap: 6px; text-align: left; cursor: pointer;
}
.rxp-combo-item:hover { background: var(--soft); }
.rxp-combo-item.on { background: var(--teal-soft); color: var(--teal); font-weight: 700; }
.rxp-combo-item span { color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rxp-combo-empty { padding: 14px; text-align: center; font-size: .78rem; color: var(--muted); }

.rxp-seg {
  display: inline-flex; padding: 2px; gap: 2px; border-radius: 8px;
  background: var(--card); border: 1px solid var(--line);
}
.rxp-seg button {
  padding: 5px 10px; border: 0; border-radius: 6px; background: transparent;
  color: var(--muted); font: inherit; font-size: .77rem; font-weight: 700; cursor: pointer;
}
.rxp-seg button.on { background: var(--teal); color: #fff; }
.rxp.dark .rxp-seg button.on { color: #06302b; }

.rxp-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 5px;
  height: 33px; padding: 0 12px; border-radius: 8px; border: 1px solid var(--line);
  background: var(--card); color: var(--txt); font: inherit; font-size: .79rem; font-weight: 600; cursor: pointer;
}
.rxp-btn-ico { width: 32px; padding: 0; }
.rxp-btn:hover:not(:disabled) { background: var(--soft); }
.rxp-btn.primary {
  background: var(--teal);
  border-color: var(--teal);
  color: #fff;
}
.rxp-btn.primary span { color: #fff; }
.rxp-btn.primary:hover:not(:disabled) {
  background: var(--teal-hover);
  border-color: var(--teal-hover);
  color: #fff;
}
.rxp-btn.primary:hover:not(:disabled) span { color: #fff; }
.rxp.dark .rxp-btn.primary,
.rxp.dark .rxp-btn.primary span,
.rxp.dark .rxp-btn.primary:hover:not(:disabled),
.rxp.dark .rxp-btn.primary:hover:not(:disabled) span {
  color: #06302b;
}
.rxp-spin { animation: rxp-rot 1s linear infinite; }
@keyframes rxp-rot { to { transform: rotate(360deg); } }

.rxp-card {
  background: var(--card); border: 1px solid var(--line); border-radius: 12px;
  overflow: hidden; box-shadow: 0 1px 3px rgba(18,65,60,.04); margin-bottom: 12px;
}
.rxp-card-head {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
  padding: 12px 14px; border-bottom: 1px solid var(--line); background: var(--section);
}
.rxp-card-head h3 { font-size: .92rem; font-weight: 700; }
.rxp-card-head > div > span { font-size: .76rem; color: var(--muted); }

.rxp-table-scroll { width: 100%; overflow-x: auto; }
.rxp table { width: max-content; min-width: 100%; border-collapse: separate; border-spacing: 0; font-size: .81rem; }
.rxp th {
  text-align: left; padding: 0; font-weight: 700; font-size: .75rem;
  color: var(--muted); background: var(--soft); white-space: nowrap; border-bottom: 1px solid var(--line);
}

.rxp-th-btn {
  width: auto;
  height: 100%;
  padding: 9px 12px;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: flex-start;
  gap: 4px;
  white-space: nowrap;
}
.rxp-th-btn svg {
  flex: none;
  opacity: 0.7;
}
.rxp-th-btn:hover { color: var(--txt); background: rgba(15,118,110,.06); }
.rxp-th-btn.on { color: var(--teal); }
.rxp-th-btn.on svg { opacity: 1; }
.rxp td {
  padding: 9px 12px; border-bottom: 1px solid var(--line);
  vertical-align: middle; white-space: nowrap; background: var(--card);
}
.rxp tbody tr:hover td { background: var(--soft); }
.rxp tfoot td {
  padding: 10px 12px; font-weight: 700; background: var(--section);
  border-top: 2px solid var(--line); color: var(--txt);
}
.rxp-money { font-weight: 700; color: var(--teal); }
.rxp-khr { font-weight: 600; color: var(--teal); }
.rxp-muted { color: var(--muted); }
.rxp-empty { text-align: center; color: var(--muted); padding: 26px 12px !important; }

.rxp-badge {
  display: inline-flex; align-items: center; gap: 5px; padding: 2px 9px;
  border-radius: 999px; font-size: .72rem; font-weight: 600;
}
.rxp-badge::before { content: ''; width: 5px; height: 5px; border-radius: 50%; background: currentColor; }
.rxp-badge.ok { background: var(--teal-soft); color: var(--teal); }
.rxp-badge.diff { background: var(--coral-soft); color: var(--coral); }
.rxp-badge.off { background: var(--amber-soft); color: var(--amber); }

.rxp-ledger-summary {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px; padding: 12px 14px; border-bottom: 1px solid var(--line);
}
.rxp-ledger-box {
  padding: 10px 12px; border-radius: 10px; background: var(--section); border: 1px solid var(--line);
}
.rxp-ledger-box small { display: block; font-size: .73rem; color: var(--muted); }
.rxp-ledger-box b { display: block; font-size: 1rem; margin-top: 2px; }

.rxp-foot {
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
  padding: 8px 12px; font-size: .78rem; color: var(--muted);
  background: var(--section); border-top: 1px solid var(--line);
}
.rxp-rate-box { display: inline-flex; align-items: center; gap: 8px; flex-wrap: wrap; }

@media (max-width: 1180px) { .rxp-stats, .rxp-ledger-summary { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 760px) { .rxp-stats, .rxp-ledger-summary { grid-template-columns: 1fr; } }
`;

export default function ReconciliationExecutiveReportsPage() {
  const { lang, t } = useTranslate("invoices");
  const isEn = lang === "en";
  const now = useMemo(() => new Date(), []);

  const [activeTab, setActiveTab] = useState("reconciliation");
  const [reconApiRows, setReconApiRows] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [payments, setPayments] = useState([]);
  const [depositApps, setDepositApps] = useState([]);
  const [vouchers, setVouchers] = useState([]);
  const [activePrice, setActivePrice] = useState(null);
  const [priceList, setPriceList] = useState([]);
  const [customRate, setCustomRate] = useState("");
  const [loading, setLoading] = useState(true);
  const [statementModal, setStatementModal] = useState(null);

  const [search, setSearch] = useState("");
  const [onlyMismatch, setOnlyMismatch] = useState(false);
  const [selectedRoomKey, setSelectedRoomKey] = useState("");
  const [yearFilter, setYearFilter] = useState(() =>
    String(new Date().getFullYear()),
  );
  const [monthFilter, setMonthFilter] = useState(() =>
    String(new Date().getMonth() + 1).padStart(2, "0"),
  );

  const [reconSort, setReconSort] = useState({ key: "room", dir: "asc" });
  const [rateSort, setRateSort] = useState({
    key: "effective_date",
    dir: "desc",
  });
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

  function toggleSort(setter, key) {
    setter((prev) => ({
      key,
      dir: prev.key === key && prev.dir === "asc" ? "desc" : "asc",
    }));
  }

  async function fetchReconciliationApi() {
    try {
      const res = await getReconciliationReport({
        year: yearFilter || undefined,
        month: monthFilter || undefined,
        search: search.trim() || undefined,
        onlyMismatch,
      });
      const raw = res?.data?.data ?? res?.data ?? null;
      setReconApiRows(Array.isArray(raw) ? raw : null);
    } catch {
      setReconApiRows(null);
    }
  }

  async function fetchData() {
    setLoading(true);
    try {
      const [invRes, payRes, depRes, vouRes, priceRes, listRes] =
        await Promise.allSettled([
          listInvoices(),
          listPayments(),
          listDepositApplications(),
          listVouchers(),
          getCurrentUtilityPrice(),
          listUtilityPrices(),
        ]);

      const extract = (res, fallback = []) =>
        res.status === "fulfilled"
          ? (res.value?.data?.data ?? res.value?.data ?? res.value ?? fallback)
          : fallback;

      const rawInv = extract(invRes, []);
      const rawPay = extract(payRes, []);
      const rawDep = extract(depRes, []);
      const rawVou = extract(vouRes, []);
      const rawPrice = extract(priceRes, null);
      const rawList = extract(listRes, []);

      setInvoices(Array.isArray(rawInv) ? rawInv : []);
      setPayments(Array.isArray(rawPay) ? rawPay : []);
      setDepositApps(Array.isArray(rawDep) ? rawDep : []);
      setVouchers(Array.isArray(rawVou) ? rawVou : []);
      setActivePrice(
        rawPrice && typeof rawPrice === "object" ? rawPrice : null,
      );
      setPriceList(Array.isArray(rawList) ? rawList : []);

      await fetchReconciliationApi();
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
  }, []);

  useEffect(() => {
    fetchReconciliationApi();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [yearFilter, monthFilter, search, onlyMismatch]);

  const resolvedRate = useMemo(
    () => resolveRateForPeriod(yearFilter, monthFilter, priceList, activePrice),
    [yearFilter, monthFilter, priceList, activePrice],
  );
  const activeRate = Number(customRate) > 0 ? Number(customRate) : resolvedRate;

  const availableYears = useMemo(() => {
    const set = new Set([String(now.getFullYear())]);
    invoices.forEach((inv) => {
      const d = day(inv.billing_month || inv.due_date);
      if (d.length >= 4) set.add(d.slice(0, 4));
    });
    return Array.from(set).sort((a, b) => Number(b) - Number(a));
  }, [invoices, now]);

  function stepMonth(delta) {
    const base =
      yearFilter && monthFilter
        ? `${yearFilter}-${monthFilter}`
        : new Date().toISOString().slice(0, 7);
    const [ny, nm] = shiftYearMonth(base, delta).split("-");
    setYearFilter(ny);
    setMonthFilter(nm);
  }

  const periodInvoices = useMemo(() => {
    const kw = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      const ym = day(inv.billing_month);
      if (yearFilter && ym.slice(0, 4) !== yearFilter) return false;
      if (monthFilter && ym.slice(5, 7) !== monthFilter) return false;
      if (!kw) return true;
      const tenant = String(
        inv.tenant_name_kh ?? inv.tenant_full_name ?? inv.tenant_name_en ?? "",
      ).toLowerCase();
      return (
        String(inv.invoice_no ?? "")
          .toLowerCase()
          .includes(kw) ||
        String(inv.room_number ?? "")
          .toLowerCase()
          .includes(kw) ||
        tenant.includes(kw)
      );
    });
  }, [invoices, yearFilter, monthFilter, search]);

  const paymentByInvoice = useMemo(() => {
    const map = new Map();
    const hasInvoiceKey = new Set();

    payments.forEach((p) => {
      if (isVoided(p)) return;
      const key = String(p.invoice_id ?? "");
      if (!key) return;
      hasInvoiceKey.add(key);
      map.set(key, (map.get(key) || 0) + getPaymentAmount(p));
    });

    depositApps.forEach((d) => {
      if (isVoided(d)) return;
      const key = String(d.invoice_id ?? "");
      if (!key) return;
      hasInvoiceKey.add(key);
      map.set(key, (map.get(key) || 0) + getDepositAppAmount(d));
    });

    return { map, hasInvoiceKey };
  }, [payments, depositApps]);

  const voucherByInvoice = useMemo(() => {
    const map = new Map();
    vouchers.forEach((v) => {
      if (isVoided(v)) return;
      const key = String(v.invoice_id ?? "");
      if (!key) return;
      map.set(key, (map.get(key) || 0) + getVoucherAmount(v));
    });
    return map;
  }, [vouchers]);

  const reconRows = useMemo(() => {
    let rows;

    if (Array.isArray(reconApiRows)) {
      rows = reconApiRows.map((r) => {
        const invoiceTotal = Number(r.invoice_total ?? r.total_amount ?? 0);
        const paymentPaid = Number(
          r.total_paid_and_deposit ??
            Number(r.payment_paid || 0) + Number(r.deposit_applied || 0),
        );
        const voucherAmount = Number(r.voucher_amount ?? 0);
        const diffPayment = Number(
          r.diff_payment ?? paymentPaid - invoiceTotal,
        );
        const diffVoucher = Number(
          r.diff_voucher ?? voucherAmount - paymentPaid,
        );
        const hasPaymentMismatch = Math.abs(diffPayment) > EPS;
        const hasVoucherGap = voucherAmount > 0 && Math.abs(diffVoucher) > EPS;
        const tenant =
          r.tenant_name_kh || r.tenant_full_name || r.tenant_name_en || "-";

        return {
          invoice_id: r.invoice_id,
          invoice_no: r.invoice_no || `#${r.invoice_id}`,
          room: r.room_number || (r.contract_id ? `#${r.contract_id}` : "-"),
          tenant,
          invoiceTotal,
          paymentPaid,
          voucherAmount,
          diffPayment,
          diffVoucher,
          hasPaymentMismatch,
          hasVoucherGap,
          hasMismatch: hasPaymentMismatch,
        };
      });
    } else {
      rows = periodInvoices.map((inv) => {
        const invId = String(inv.invoice_id ?? "");
        const invoiceTotal = Number(inv.total_amount || 0);
        const paymentPaid = paymentByInvoice.hasInvoiceKey.has(invId)
          ? paymentByInvoice.map.get(invId)
          : Number(inv.paid_amount || 0);
        const voucherAmount = voucherByInvoice.get(invId) || 0;

        const diffPayment = paymentPaid - invoiceTotal;
        const diffVoucher = voucherAmount - paymentPaid;
        const hasPaymentMismatch = Math.abs(diffPayment) > EPS;
        const hasVoucherGap = voucherAmount > 0 && Math.abs(diffVoucher) > EPS;

        const tenant =
          inv.tenant_name_kh ||
          inv.tenant_full_name ||
          inv.tenant_name_en ||
          "-";

        return {
          invoice_id: inv.invoice_id,
          invoice_no: inv.invoice_no || `#${inv.invoice_id}`,
          room:
            inv.room_number || (inv.contract_id ? `#${inv.contract_id}` : "-"),
          tenant,
          invoiceTotal,
          paymentPaid,
          voucherAmount,
          diffPayment,
          diffVoucher,
          hasPaymentMismatch,
          hasVoucherGap,
          hasMismatch: hasPaymentMismatch,
        };
      });
    }

    const filtered = onlyMismatch
      ? rows.filter((r) => r.hasPaymentMismatch || r.hasVoucherGap)
      : rows;
    return [...filtered].sort((a, b) =>
      compareValues(a[reconSort.key], b[reconSort.key], reconSort.dir),
    );
  }, [
    reconApiRows,
    periodInvoices,
    paymentByInvoice,
    voucherByInvoice,
    onlyMismatch,
    reconSort,
  ]);

  const reconTotals = useMemo(
    () =>
      reconRows.reduce(
        (acc, r) => {
          acc.invoiceTotal += r.invoiceTotal;
          acc.paymentPaid += r.paymentPaid;
          acc.voucherAmount += r.voucherAmount;
          acc.diffPayment += r.diffPayment;
          acc.diffVoucher += r.diffVoucher;
          if (r.hasPaymentMismatch || r.hasVoucherGap) acc.mismatchCount += 1;
          return acc;
        },
        {
          invoiceTotal: 0,
          paymentPaid: 0,
          voucherAmount: 0,
          diffPayment: 0,
          diffVoucher: 0,
          mismatchCount: 0,
        },
      ),
    [reconRows],
  );

  const roomOptions = useMemo(() => {
    const map = new Map();
    invoices.forEach((inv) => {
      const rawRoom = String(
        inv.room_number || inv.contract_id || inv.invoice_id,
      ).trim();
      if (!rawRoom) return;
      const room = rawRoom.replace(/^បន្ទប់\s*/i, "");
      if (!map.has(rawRoom)) {
        const tenant =
          inv.tenant_name_kh ||
          inv.tenant_full_name ||
          inv.tenant_name_en ||
          "";
        map.set(rawRoom, {
          key: rawRoom,
          label: tenant ? `បន្ទប់ ${room} — ${tenant}` : `បន្ទប់ ${room}`,
          room: `បន្ទប់ ${room}`,
          tenant,
        });
      }
    });
    return Array.from(map.values()).sort((a, b) =>
      a.room.localeCompare(b.room, undefined, { numeric: true }),
    );
  }, [invoices]);

  useEffect(() => {
    if (!selectedRoomKey && roomOptions.length > 0) {
      setSelectedRoomKey(roomOptions[0].key);
    }
  }, [roomOptions, selectedRoomKey]);

  const ledgerData = useMemo(() => {
    const roomInvoices = invoices.filter((inv) => {
      const room = String(
        inv.room_number || inv.contract_id || inv.invoice_id,
      ).trim();
      return selectedRoomKey ? room === selectedRoomKey : true;
    });

    const invoiceIds = new Set(roomInvoices.map((i) => String(i.invoice_id)));
    const roomVouchers = vouchers.filter((v) =>
      invoiceIds.has(String(v.invoice_id)),
    );

    const totalBilled = roomInvoices.reduce(
      (s, i) => s + Number(i.total_amount || 0),
      0,
    );
    const totalPaid = roomInvoices.reduce(
      (s, i) => s + Number(i.paid_amount || 0),
      0,
    );
    const totalBalance = Math.max(0, totalBilled - totalPaid);
    const totalVoucher = roomVouchers
      .filter((v) => !isVoided(v))
      .reduce((s, v) => s + getVoucherAmount(v), 0);

    return {
      roomInvoices,
      roomVouchers,
      totalBilled,
      totalPaid,
      totalBalance,
      totalVoucher,
    };
  }, [invoices, vouchers, selectedRoomKey]);

  const sortedPrices = useMemo(() => {
    const kw = search.trim().toLowerCase();
    const list = priceList.filter((p) => {
      if (!kw) return true;
      return (
        String(p.price_id ?? "").includes(kw) ||
        day(p.effective_date).includes(kw) ||
        String(p.notes ?? "")
          .toLowerCase()
          .includes(kw)
      );
    });
    return [...list].sort((a, b) => {
      if (rateSort.key === "effective_date") {
        return compareValues(
          day(a.effective_date),
          day(b.effective_date),
          rateSort.dir,
        );
      }
      return compareValues(
        Number(a[rateSort.key] ?? 0),
        Number(b[rateSort.key] ?? 0),
        rateSort.dir,
      );
    });
  }, [priceList, search, rateSort]);

  function handleExportCsv() {
    const period = `${yearFilter || "ALL"}-${monthFilter || "ALL"}`;
    let headers = [];
    let rows = [];

    if (activeTab === "reconciliation") {
      headers = [
        "Invoice No",
        "Room",
        "Tenant",
        "Invoice Total ($)",
        "Payment + Deposit Applied ($)",
        "Diff Payment ($)",
        "Voucher Amount ($)",
        "Diff Voucher ($)",
        "Status",
      ];
      rows = reconRows.map((r) => [
        r.invoice_no,
        r.room,
        r.tenant,
        r.invoiceTotal.toFixed(2),
        r.paymentPaid.toFixed(2),
        r.diffPayment.toFixed(2),
        r.voucherAmount.toFixed(2),
        r.diffVoucher.toFixed(2),
        r.hasPaymentMismatch
          ? "MISMATCH"
          : r.hasVoucherGap
            ? "VOUCHER_GAP"
            : "OK",
      ]);
    } else if (activeTab === "ledger") {
      headers = [
        "Invoice No",
        "Billing Month",
        "Total ($)",
        "Paid ($)",
        "Balance ($)",
        "Status",
      ];
      rows = ledgerData.roomInvoices.map((inv) => {
        const tot = Number(inv.total_amount || 0);
        const pd = Number(inv.paid_amount || 0);
        return [
          inv.invoice_no || inv.invoice_id,
          day(inv.billing_month).slice(0, 7),
          tot.toFixed(2),
          pd.toFixed(2),
          Math.max(0, tot - pd).toFixed(2),
          inv.status || "",
        ];
      });
    } else {
      headers = [
        "Price ID",
        "Effective Date",
        "Exchange Rate (KHR)",
        "Electric ($)",
        "Water ($)",
        "Trash ($)",
        "Wi-Fi ($)",
        "Active",
      ];
      rows = sortedPrices.map((p) => [
        p.price_id,
        day(p.effective_date),
        p.exchange_rate,
        p.electric_price,
        p.water_price,
        p.trash_fee,
        p.wifi_fee,
        Number(p.is_active) === 1 ? "ACTIVE" : "INACTIVE",
      ]);
    }

    const csv = [
      headers.map(csvEscape).join(","),
      ...rows.map((r) => r.map(csvEscape).join(",")),
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `executive-${activeTab}-report-${period}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const hasDateFilter = Boolean(yearFilter || monthFilter);
  const snapshotPrice = activePrice || sortedPrices[0] || null;

  return (
    <div className={`rxp ${isDark ? "dark" : ""}`}>
      <style>{css}</style>

      {/* Header */}
      <div className="rxp-head">
        <div className="rxp-title">
          <span className="rxp-title-ico">
            <Scale size={18} strokeWidth={1.9} />
          </span>
          <div>
            <h2>
              {isEn
                ? "Reconciliation & Executive Reports"
                : "របាយការណ៍ផ្ទៀងផ្ទាត់ និងសង្ខេប"}
            </h2>
            <p>
              {isEn
                ? "Invoice vs Payment (+ Deposit Applications) vs Voucher reconciliation, room ledgers, and FX/utility snapshots"
                : "ផ្ទៀងផ្ទាត់វិក្កយបត្រ-ការទូទាត់/កាត់កងប្រាក់កក់-ប័ណ្ណ បញ្ជីគណនីបន្ទប់ និងអត្រាប្ដូរប្រាក់/តម្លៃប្រើប្រាស់"}
            </p>
          </div>
        </div>

        <div className="rxp-head-actions">
          <button className="rxp-btn primary" onClick={handleExportCsv}>
            <Download size={14} />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="rxp-tabs">
        <button
          type="button"
          className={`rxp-tab ${activeTab === "reconciliation" ? "on" : ""}`}
          onClick={() => setActiveTab("reconciliation")}
        >
          <Scale size={14} />
          <span>{isEn ? "Reconciliation" : "ផ្ទៀងផ្ទាត់ (Inv/Pay/Vou)"}</span>
        </button>
        <button
          type="button"
          className={`rxp-tab ${activeTab === "ledger" ? "on" : ""}`}
          onClick={() => setActiveTab("ledger")}
        >
          <BookOpenCheck size={14} />
          <span>{isEn ? "Room / Tenant Ledger" : "បញ្ជីបន្ទប់ / អ្នកជួល"}</span>
        </button>
        <button
          type="button"
          className={`rxp-tab ${activeTab === "rates" ? "on" : ""}`}
          onClick={() => setActiveTab("rates")}
        >
          <Coins size={14} />
          <span>
            {isEn ? "FX & Utility Snapshot" : "អត្រា ៛/$ & តម្លៃប្រើប្រាស់"}
          </span>
        </button>
      </div>

      {/* Filters */}
      <div className="rxp-filters">
        <div className="rxp-search">
          <Search size={14} />
          <input
            className="rxp-input"
            type="text"
            placeholder={
              isEn
                ? "Search invoice, room, tenant, notes..."
                : "ស្វែងរកវិក្កយបត្រ បន្ទប់ អ្នកជួល..."
            }
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {activeTab === "reconciliation" && (
          <>
            <div className="rxp-seg">
              <button
                type="button"
                className={!onlyMismatch ? "on" : ""}
                onClick={() => setOnlyMismatch(false)}
              >
                {isEn ? "All" : "ទាំងអស់"}
              </button>
              <button
                type="button"
                className={onlyMismatch ? "on" : ""}
                onClick={() => setOnlyMismatch(true)}
              >
                {isEn ? "Mismatches Only" : "តែខុសគ្នា"}
              </button>
            </div>

            <div className="rxp-date-group">
              <button
                type="button"
                className="rxp-btn rxp-btn-ico"
                onClick={() => stepMonth(-1)}
              >
                <ChevronLeft size={14} />
              </button>
              <select
                className="rxp-select"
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
                className="rxp-select"
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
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
                className="rxp-btn rxp-btn-ico"
                onClick={() => stepMonth(1)}
              >
                <ChevronRight size={14} />
              </button>
              {hasDateFilter && (
                <button
                  type="button"
                  className="rxp-btn"
                  onClick={() => {
                    setMonthFilter("");
                    setYearFilter("");
                  }}
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </>
        )}

        {activeTab === "ledger" && (
          <RoomSearchSelect
            options={roomOptions}
            value={selectedRoomKey}
            onChange={setSelectedRoomKey}
            placeholder={
              isEn ? "Search room or tenant..." : "ស្វែងរកបន្ទប់ ឬអ្នកជួល..."
            }
            emptyText={isEn ? "No matching room" : "រកមិនឃើញបន្ទប់"}
          />
        )}

        <button className="rxp-btn" onClick={fetchData} disabled={loading}>
          <RefreshCw size={13} className={loading ? "rxp-spin" : ""} />
          <span>{t("refresh")}</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="rxp-stats">
        <div className="rxp-box">
          <div className="rxp-box-body">
            <span>{isEn ? "Invoice Total" : "សរុបវិក្កយបត្រ"}</span>
            <b>{loading ? "..." : formatMoney(reconTotals.invoiceTotal)}</b>
            <small>≈ {formatKHR(reconTotals.invoiceTotal, activeRate)}</small>
          </div>
          <span className="rxp-box-ico sky">
            <Scale size={18} />
          </span>
        </div>

        <div className="rxp-box">
          <div className="rxp-box-body">
            <span>{isEn ? "Payments + Deposits" : "សរុបទូទាត់ + កក់"}</span>
            <b>{loading ? "..." : formatMoney(reconTotals.paymentPaid)}</b>
            <small>≈ {formatKHR(reconTotals.paymentPaid, activeRate)}</small>
          </div>
          <span className="rxp-box-ico teal">
            <CheckCircle2 size={18} />
          </span>
        </div>

        <div className="rxp-box">
          <div className="rxp-box-body">
            <span>{isEn ? "Vouchers Total" : "សរុបប័ណ្ណ"}</span>
            <b>{loading ? "..." : formatMoney(reconTotals.voucherAmount)}</b>
            <small>≈ {formatKHR(reconTotals.voucherAmount, activeRate)}</small>
          </div>
          <span className="rxp-box-ico amber">
            <BookOpenCheck size={18} />
          </span>
        </div>

        <div className="rxp-box">
          <div className="rxp-box-body">
            <span>{isEn ? "Mismatches" : "ករណីខុសគ្នា"}</span>
            <b>{loading ? "..." : reconTotals.mismatchCount}</b>
            <small>{isEn ? "rows need review" : "ជួរត្រូវត្រួតពិនិត្យ"}</small>
          </div>
          <span className="rxp-box-ico coral">
            <AlertTriangle size={18} />
          </span>
        </div>
      </div>

      {/* TAB 1: RECONCILIATION */}
      {activeTab === "reconciliation" && (
        <div className="rxp-card">
          <div className="rxp-table-scroll">
            <table>
              <thead>
                <tr>
                  <SortableTh
                    label={isEn ? "Invoice No" : "លេខវិក្កយបត្រ"}
                    sortKey="invoice_no"
                    sortConfig={reconSort}
                    onSort={(k) => toggleSort(setReconSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Room" : "បន្ទប់"}
                    sortKey="room"
                    sortConfig={reconSort}
                    onSort={(k) => toggleSort(setReconSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Tenant" : "អ្នកជួល"}
                    sortKey="tenant"
                    sortConfig={reconSort}
                    onSort={(k) => toggleSort(setReconSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Invoice ($)" : "វិក្កយបត្រ ($)"}
                    sortKey="invoiceTotal"
                    sortConfig={reconSort}
                    onSort={(k) => toggleSort(setReconSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Pay + Dep ($)" : "ទូទាត់+កក់ ($)"}
                    sortKey="paymentPaid"
                    sortConfig={reconSort}
                    onSort={(k) => toggleSort(setReconSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Diff Pay" : "ខុសទូទាត់"}
                    sortKey="diffPayment"
                    sortConfig={reconSort}
                    onSort={(k) => toggleSort(setReconSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Vouchers ($)" : "ប័ណ្ណ ($)"}
                    sortKey="voucherAmount"
                    sortConfig={reconSort}
                    onSort={(k) => toggleSort(setReconSort, k)}
                  />
                  <SortableTh
                    label={isEn ? "Diff Vou" : "ខុសប័ណ្ណ"}
                    sortKey="diffVoucher"
                    sortConfig={reconSort}
                    onSort={(k) => toggleSort(setReconSort, k)}
                  />
                  <th>{isEn ? "Status" : "ស្ថានភាព"}</th>
                </tr>
              </thead>
              <tbody>
                {reconRows.map((r) => (
                  <tr key={r.invoice_id}>
                    <td style={{ fontWeight: 700, color: "var(--teal)" }}>
                      {r.invoice_no}
                    </td>
                    <td style={{ fontWeight: 700 }}>
                      <span style={{ display: "inline-flex", gap: 5 }}>
                        <DoorOpen size={14} style={{ color: "var(--teal)" }} />
                        {r.room}
                      </span>
                    </td>
                    <td>{r.tenant}</td>
                    <td>{formatMoney(r.invoiceTotal)}</td>
                    <td className="rxp-money">{formatMoney(r.paymentPaid)}</td>
                    <td
                      style={{
                        fontWeight: 700,
                        color: r.hasPaymentMismatch
                          ? "var(--coral)"
                          : "var(--muted)",
                      }}
                    >
                      {formatMoney(r.diffPayment)}
                    </td>
                    <td>{formatMoney(r.voucherAmount)}</td>
                    <td
                      style={{
                        fontWeight: 700,
                        color: r.hasVoucherGap
                          ? "var(--amber)"
                          : "var(--muted)",
                      }}
                    >
                      {formatMoney(r.diffVoucher)}
                    </td>
                    <td>
                      <span
                        className={`rxp-badge ${
                          r.hasPaymentMismatch
                            ? "diff"
                            : r.hasVoucherGap
                              ? "off"
                              : "ok"
                        }`}
                      >
                        {r.hasPaymentMismatch
                          ? isEn
                            ? "Mismatch"
                            : "ខុសគ្នា"
                          : r.hasVoucherGap
                            ? isEn
                              ? "Voucher Gap"
                              : "ប័ណ្ណមិនស្មើ"
                            : isEn
                              ? "Matched"
                              : "ត្រូវគ្នា"}
                      </span>
                    </td>
                  </tr>
                ))}
                {!loading && reconRows.length === 0 && (
                  <tr>
                    <td colSpan={9} className="rxp-empty">
                      {isEn
                        ? "No reconciliation records"
                        : "មិនមានទិន្នន័យសម្រាប់ផ្ទៀងផ្ទាត់"}
                    </td>
                  </tr>
                )}
              </tbody>
              {reconRows.length > 0 && (
                <tfoot>
                  <tr>
                    <td colSpan={3}>
                      {isEn
                        ? `Total (${reconRows.length} rows)`
                        : `សរុប (${reconRows.length} ជួរ)`}
                    </td>
                    <td>{formatMoney(reconTotals.invoiceTotal)}</td>
                    <td className="rxp-money">
                      {formatMoney(reconTotals.paymentPaid)}
                    </td>
                    <td style={{ color: "var(--coral)" }}>
                      {formatMoney(reconTotals.diffPayment)}
                    </td>
                    <td>{formatMoney(reconTotals.voucherAmount)}</td>
                    <td style={{ color: "var(--amber)" }}>
                      {formatMoney(reconTotals.diffVoucher)}
                    </td>
                    <td />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
          <div className="rxp-foot">
            <div className="rxp-rate-box">
              <span>
                {isEn
                  ? `Rate: $1 = ${activeRate.toLocaleString()} ៛`
                  : `អត្រាប្ដូរប្រាក់: $1 = ${activeRate.toLocaleString()} ៛`}
              </span>
              <span className="rxp-rate-override">
                <input
                  type="number"
                  min="1"
                  step="1"
                  className="rxp-rate-input"
                  placeholder={String(resolvedRate)}
                  value={customRate}
                  onChange={(e) => setCustomRate(e.target.value)}
                />
                {customRate && (
                  <button
                    type="button"
                    className="rxp-btn"
                    style={{
                      height: 28,
                      padding: "0 10px",
                      fontSize: ".74rem",
                    }}
                    onClick={() => setCustomRate("")}
                  >
                    {isEn ? "Reset" : "ដើម"}
                  </button>
                )}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ROOM / TENANT LEDGER STATEMENT */}
      {activeTab === "ledger" && (
        <div className="rxp-card">
          <div className="rxp-card-head">
            <div>
              <h3>
                {isEn
                  ? "Room / Tenant Statement"
                  : "បញ្ជីគណនីសង្ខេបតាមបន្ទប់ / អ្នកជួល"}
              </h3>
              <span>
                {roomOptions.find((o) => o.key === selectedRoomKey)?.label ||
                  ""}
              </span>
            </div>
            <button
              className="rxp-btn primary"
              onClick={() => {
                const opt = roomOptions.find((o) => o.key === selectedRoomKey);
                const telegram =
                  ledgerData.roomInvoices.find((i) => i.telegram)?.telegram ||
                  "";
                setStatementModal({
                  room: opt?.room || selectedRoomKey || "-",
                  tenant: opt?.tenant || "-",
                  telegram,
                  exchange_rate: activeRate,
                  ...ledgerData,
                });
              }}
            >
              <BookOpenCheck size={14} />
              <span>{isEn ? "Open Statement" : "បើកបញ្ជីលម្អិត"}</span>
            </button>
          </div>

          <div className="rxp-ledger-summary">
            <div className="rxp-ledger-box">
              <small>{isEn ? "Total Billed" : "វិក្កយបត្រសរុប"}</small>
              <b>{formatMoney(ledgerData.totalBilled)}</b>
            </div>
            <div className="rxp-ledger-box">
              <small>{isEn ? "Total Paid" : "បានបង់សរុប"}</small>
              <b style={{ color: "var(--teal)" }}>
                {formatMoney(ledgerData.totalPaid)}
              </b>
            </div>
            <div className="rxp-ledger-box">
              <small>{isEn ? "Balance Due" : "នៅសល់"}</small>
              <b style={{ color: "var(--coral)" }}>
                {formatMoney(ledgerData.totalBalance)}
              </b>
            </div>
            <div className="rxp-ledger-box">
              <small>{isEn ? "Issued Vouchers" : "ប័ណ្ណចេញសរុប"}</small>
              <b>{formatMoney(ledgerData.totalVoucher)}</b>
            </div>
          </div>

          <div className="rxp-table-scroll">
            <table>
              <thead>
                <tr>
                  <th>{isEn ? "Invoice No" : "លេខវិក្កយបត្រ"}</th>
                  <th>{isEn ? "Month" : "ខែ"}</th>
                  <th>{isEn ? "Total ($)" : "សរុប ($)"}</th>
                  <th>{isEn ? "Paid ($)" : "បានបង់ ($)"}</th>
                  <th>{isEn ? "Balance ($)" : "នៅសល់ ($)"}</th>
                  <th>{isEn ? "Balance (៛)" : "នៅសល់ (៛)"}</th>
                  <th>{isEn ? "Status" : "ស្ថានភាព"}</th>
                </tr>
              </thead>
              <tbody>
                {ledgerData.roomInvoices.map((inv) => {
                  const tot = Number(inv.total_amount || 0);
                  const pd = Number(inv.paid_amount || 0);
                  const bal = Math.max(0, tot - pd);
                  return (
                    <tr key={inv.invoice_id}>
                      <td style={{ fontWeight: 700, color: "var(--teal)" }}>
                        {inv.invoice_no || `#${inv.invoice_id}`}
                      </td>
                      <td>{day(inv.billing_month).slice(0, 7)}</td>
                      <td>{formatMoney(tot)}</td>
                      <td className="rxp-money">{formatMoney(pd)}</td>
                      <td
                        style={{
                          fontWeight: 700,
                          color: bal > 0 ? "var(--coral)" : "var(--teal)",
                        }}
                      >
                        {formatMoney(bal)}
                      </td>
                      <td className="rxp-khr">{formatKHR(bal, activeRate)}</td>
                      <td>{inv.status || "-"}</td>
                    </tr>
                  );
                })}
                {ledgerData.roomInvoices.length === 0 && (
                  <tr>
                    <td colSpan={7} className="rxp-empty">
                      {isEn ? "No ledger entries" : "មិនមានប្រវត្តិវិក្កយបត្រ"}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="rxp-card-head">
            <h3>
              {isEn
                ? `Related Vouchers (${ledgerData.roomVouchers.length})`
                : `ប័ណ្ណពាក់ព័ន្ធ (${ledgerData.roomVouchers.length})`}
            </h3>
          </div>
          <div className="rxp-table-scroll">
            <table>
              <thead>
                <tr>
                  <th>voucher_no</th>
                  <th>{isEn ? "Date" : "កាលបរិច្ឆេទ"}</th>
                  <th>{isEn ? "Status" : "ស្ថានភាព"}</th>
                  <th>{isEn ? "Amount ($)" : "ទឹកប្រាក់ ($)"}</th>
                  <th>{isEn ? "Amount (៛)" : "ទឹកប្រាក់ (៛)"}</th>
                </tr>
              </thead>
              <tbody>
                {ledgerData.roomVouchers.map((v) => {
                  const amt = getVoucherAmount(v);
                  const voided = isVoided(v);
                  return (
                    <tr key={v.voucher_id ?? v.voucher_no}>
                      <td style={{ fontWeight: 700 }}>
                        {v.voucher_no || `#${v.voucher_id}`}
                      </td>
                      <td>{getVoucherDate(v) || "-"}</td>
                      <td>
                        <span className={`rxp-badge ${voided ? "diff" : "ok"}`}>
                          {voided ? "void" : v.status || "issued"}
                        </span>
                      </td>
                      <td>{formatMoney(amt)}</td>
                      <td className="rxp-khr">{formatKHR(amt, activeRate)}</td>
                    </tr>
                  );
                })}
                {ledgerData.roomVouchers.length === 0 && (
                  <tr>
                    <td colSpan={5} className="rxp-empty">
                      {isEn ? "No vouchers" : "មិនមានប័ណ្ណពាក់ព័ន្ធ"}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: FX & UTILITY RATE SNAPSHOT */}
      {activeTab === "rates" && (
        <>
          <div className="rxp-stats">
            <div className="rxp-box">
              <div className="rxp-box-body">
                <span>{isEn ? "Electric Rate" : "ថ្លៃភ្លើង"}</span>
                <b>{formatMoney(snapshotPrice?.electric_price)} / kWh</b>
                <small>
                  ≈ {formatKHR(snapshotPrice?.electric_price, activeRate)} / kWh
                </small>
              </div>
              <span className="rxp-box-ico amber">
                <Zap size={18} />
              </span>
            </div>
            <div className="rxp-box">
              <div className="rxp-box-body">
                <span>{isEn ? "Water Rate" : "ថ្លៃទឹក"}</span>
                <b>{formatMoney(snapshotPrice?.water_price)} / m³</b>
                <small>
                  ≈ {formatKHR(snapshotPrice?.water_price, activeRate)} / m³
                </small>
              </div>
              <span className="rxp-box-ico sky">
                <Droplets size={18} />
              </span>
            </div>
            <div className="rxp-box">
              <div className="rxp-box-body">
                <span>{isEn ? "Trash Fee" : "ថ្លៃសំរាម"}</span>
                <b>{formatMoney(snapshotPrice?.trash_fee)}</b>
                <small>
                  ≈ {formatKHR(snapshotPrice?.trash_fee, activeRate)}
                </small>
              </div>
              <span className="rxp-box-ico coral">
                <Trash2 size={18} />
              </span>
            </div>
            <div className="rxp-box">
              <div className="rxp-box-body">
                <span>{isEn ? "Wi-Fi Fee" : "ថ្លៃ Wi-Fi"}</span>
                <b>{formatMoney(snapshotPrice?.wifi_fee)}</b>
                <small>
                  ≈ {formatKHR(snapshotPrice?.wifi_fee, activeRate)}
                </small>
              </div>
              <span className="rxp-box-ico teal">
                <Wifi size={18} />
              </span>
            </div>
          </div>

          <div className="rxp-card">
            <div className="rxp-table-scroll">
              <table>
                <thead>
                  <tr>
                    <SortableTh
                      label="ID"
                      sortKey="price_id"
                      sortConfig={rateSort}
                      onSort={(k) => toggleSort(setRateSort, k)}
                    />
                    <SortableTh
                      label={isEn ? "Effective Date" : "ថ្ងៃចាប់ផ្តើម"}
                      sortKey="effective_date"
                      sortConfig={rateSort}
                      onSort={(k) => toggleSort(setRateSort, k)}
                    />
                    <SortableTh
                      label={isEn ? "FX Rate (៛/$)" : "អត្រា (៛/$)"}
                      sortKey="exchange_rate"
                      sortConfig={rateSort}
                      onSort={(k) => toggleSort(setRateSort, k)}
                    />
                    <SortableTh
                      label={isEn ? "Electric" : "ភ្លើង"}
                      sortKey="electric_price"
                      sortConfig={rateSort}
                      onSort={(k) => toggleSort(setRateSort, k)}
                    />
                    <SortableTh
                      label={isEn ? "Water" : "ទឹក"}
                      sortKey="water_price"
                      sortConfig={rateSort}
                      onSort={(k) => toggleSort(setRateSort, k)}
                    />
                    <SortableTh
                      label={isEn ? "Trash" : "សំរាម"}
                      sortKey="trash_fee"
                      sortConfig={rateSort}
                      onSort={(k) => toggleSort(setRateSort, k)}
                    />
                    <SortableTh
                      label={isEn ? "Wi-Fi" : "Wi-Fi"}
                      sortKey="wifi_fee"
                      sortConfig={rateSort}
                      onSort={(k) => toggleSort(setRateSort, k)}
                    />
                    <th>{isEn ? "Status" : "ស្ថានភាព"}</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedPrices.map((p) => {
                    const isActive = Number(p.is_active) === 1;
                    const r = Number(p.exchange_rate) || DEFAULT_RATE;
                    return (
                      <tr key={p.price_id}>
                        <td className="rxp-muted">#{p.price_id}</td>
                        <td style={{ fontWeight: 700 }}>
                          {day(p.effective_date) || "-"}
                        </td>
                        <td className="rxp-money">
                          {r.toLocaleString("en-US")} ៛
                        </td>
                        <td>{formatMoney(p.electric_price)}</td>
                        <td>{formatMoney(p.water_price)}</td>
                        <td>{formatMoney(p.trash_fee)}</td>
                        <td>{formatMoney(p.wifi_fee)}</td>
                        <td>
                          <span
                            className={`rxp-badge ${isActive ? "ok" : "off"}`}
                          >
                            {isActive
                              ? isEn
                                ? "Active"
                                : "កំពុងប្រើ"
                              : isEn
                                ? "Inactive"
                                : "មិនសកម្ម"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  {!loading && sortedPrices.length === 0 && (
                    <tr>
                      <td colSpan={8} className="rxp-empty">
                        {isEn ? "No rate snapshots" : "មិនមានប្រវត្តិអត្រា"}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <RoomStatementModal
        statement={statementModal}
        onClose={() => setStatementModal(null)}
        isEn={isEn}
      />
    </div>
  );
}
