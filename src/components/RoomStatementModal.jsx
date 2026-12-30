import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Printer, Send, FileDown, X } from "lucide-react";
import { listInvoices } from "../services/invoiceService";
import { getCurrentUtilityPrice } from "../services/utilityPriceService";
import modalCss from "./invoiceModal.Css";

const DEFAULT_USD_TO_KHR = 4000;

function formatMoney(v, signedMinus = false) {
  const num = Number(v || 0);
  const prefix = signedMinus && num > 0 ? "-" : "";
  return `${prefix}$${Math.abs(num).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatKHR(v, rate = DEFAULT_USD_TO_KHR, signedMinus = false) {
  const num = Number(v || 0);
  const prefix = signedMinus && num > 0 ? "-" : "";
  return `${prefix}${Math.round(Math.abs(num) * rate).toLocaleString("en-US")} ៛`;
}

function safeText(val, fallback = "-") {
  if (val === null || val === undefined || val === "") return fallback;
  return String(val);
}

const day = (d) => (d ? String(d).slice(0, 10) : "");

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

export default function RoomStatementModal({
  statement, // { room, tenant, telegram, exchange_rate, roomInvoices, roomVouchers, totalBilled, totalPaid, totalBalance, totalVoucher }
  onClose,
  isEn = false,
}) {
  const sheetRef = useRef(null);
  const [paperSize, setPaperSize] = useState("a4");
  const [currencyMode, setCurrencyMode] = useState("both");
  const [showSignatures, setShowSignatures] = useState(true);
  const [activePrice, setActivePrice] = useState(null);
  const [fetchedInvoices, setFetchedInvoices] = useState([]);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  useEffect(() => {
    if (!statement) return undefined;
    let alive = true;

    getCurrentUtilityPrice()
      .then((res) => {
        if (!alive) return;
        const raw = res?.data?.data ?? res?.data ?? res ?? null;
        if (raw && typeof raw === "object") setActivePrice(raw);
      })
      .catch(() => {});

    listInvoices()
      .then((res) => {
        if (!alive) return;
        const raw = res?.data?.data ?? res?.data ?? res ?? [];
        const allInv = Array.isArray(raw) ? raw : [];
        const targetRoom = String(statement.room || "").trim();
        const filtered = targetRoom
          ? allInv.filter(
              (inv) =>
                String(inv.room_number || inv.contract_id || "").trim() ===
                targetRoom,
            )
          : allInv;
        setFetchedInvoices(filtered);
      })
      .catch(() => {
        if (alive) setFetchedInvoices([]);
      });

    return () => {
      alive = false;
    };
  }, [statement]);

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
      : Number(activePrice?.exchange_rate) > 0
        ? Number(activePrice.exchange_rate)
        : DEFAULT_USD_TO_KHR;

  const showUsd = currencyMode === "both" || currencyMode === "usd";
  const showKhr = currencyMode === "both" || currencyMode === "khr";

  const propInvoices = Array.isArray(statement.roomInvoices)
    ? statement.roomInvoices
    : [];
  const roomInvoices =
    propInvoices.length > 0 ? propInvoices : fetchedInvoices;

  const roomVouchers = Array.isArray(statement.roomVouchers)
    ? statement.roomVouchers
    : [];

  const computedBilled = roomInvoices.reduce(
    (s, i) => s + Number(i.total_amount || 0),
    0,
  );
  const computedPaid = roomInvoices.reduce(
    (s, i) => s + Number(i.paid_amount || 0),
    0,
  );
  const computedBalance = Math.max(0, computedBilled - computedPaid);

  const totalBilled =
    propInvoices.length > 0
      ? Number(statement.totalBilled ?? computedBilled)
      : computedBilled;
  const totalPaid =
    propInvoices.length > 0
      ? Number(statement.totalPaid ?? computedPaid)
      : computedPaid;
  const totalBalance =
    propInvoices.length > 0
      ? Number(statement.totalBalance ?? computedBalance)
      : computedBalance;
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

  function handlePrintStatement() {
    if (!sheetRef.current) return;
    const printWin = window.open("", "_blank", "width=920,height=720");
    if (!printWin) {
      window.print();
      return;
    }

    const pageSizeRule =
      paperSize === "80mm" ? "80mm auto" : `${paperSize} portrait`;

    const htmlContent = sheetRef.current.outerHTML;

    printWin.document.open();
    printWin.document.write(`<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Statement - Room ${safeText(statement.room)}</title>
    <style>
      @page {
        size: ${pageSizeRule};
        margin: 8mm;
      }
      *, *::before, *::after {
        box-sizing: border-box;
        visibility: visible !important;
        opacity: 1 !important;
      }
      html, body {
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
        color: #12413c !important;
        font-family: 'Kantumruy Pro', system-ui, -apple-system, sans-serif;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      .inv-sheet {
        display: block !important;
        width: 100% !important;
        max-width: none !important;
        box-shadow: none !important;
        margin: 0 !important;
        padding: 12px !important;
        background: #ffffff !important;
        color: #12413c !important;
      }
      table {
        width: 100% !important;
        border-collapse: collapse !important;
      }
      th, td {
        border-bottom: 1px solid #d9e9e5 !important;
      }
    </style>
  </head>
  <body>${htmlContent}</body>
</html>`);
    printWin.document.close();

    const triggerPrint = () => {
      try {
        printWin.focus();
        printWin.print();
      } catch {
        // fallback if popup print is blocked
      }
    };

    if (printWin.document.readyState === "complete") {
      setTimeout(triggerPrint, 150);
    } else {
      printWin.onload = () => setTimeout(triggerPrint, 150);
      setTimeout(triggerPrint, 600);
    }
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
    } catch {
      handlePrintStatement();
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
              className="inv-portal-btn"
              onClick={handlePrintStatement}
            >
              <Printer size={13} />
              {isEn ? "Print" : "បោះពុម្ព"}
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
                      <td style={{ padding: 6 }}>
                        {getVoucherDate(v) || "-"}
                      </td>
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