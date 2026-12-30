import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Printer,
  Send,
  FileDown,
  CheckCircle2,
  Clock,
  AlertCircle,
  X,
  Phone,
  MapPin,
  Mail,
  Globe,
} from "lucide-react";
import { getCurrentUtilityPrice } from "../services/utilityPriceService";
// import modalCss from "./invoiceModal.Css";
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

const modalCss = `
.inv-portal-overlay {
  position: fixed; inset: 0; z-index: 10000;
  display: grid; place-items: center; padding: 14px;
  background: rgba(24, 32, 38, .6); backdrop-filter: blur(2px);
  overflow-y: auto;
  font-family: 'Kantumruy Pro', system-ui, sans-serif;
}
.inv-portal-overlay *, .inv-portal-overlay *::before, .inv-portal-overlay *::after {
  box-sizing: border-box;
}

.inv-portal-modal {
  width: min(740px, calc(100vw - 24px));
  max-height: calc(100vh - 24px);
  display: flex; flex-direction: column;
  background: #eef2f4; color: #252f36;
  border: 1px solid #cbd5dc; border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 24px 60px rgba(0, 0, 0, .32);
}
.inv-portal-head {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding: 8px 12px; background: #fff; border-bottom: 1px solid #cbd5dc;
  flex-wrap: nowrap;
}
.inv-portal-head h3 {
  margin: 0; font-size: .82rem; font-weight: 700; color: #252f36;
  white-space: nowrap;
}
.inv-portal-actions {
  display: flex; align-items: center; gap: 5px;
  flex-wrap: nowrap;
  overflow-x: auto;
}
.inv-portal-select {
  height: 28px; padding: 0 6px; border-radius: 6px; border: 1px solid #cbd5dc;
  background: #fff; color: #252f36; font-size: .74rem; font-family: inherit;
  white-space: nowrap; flex: none;
}
.inv-portal-btn {
  display: inline-flex; align-items: center; gap: 4px;
  height: 28px; padding: 0 9px; border-radius: 6px;
  border: 1px solid #323c45; background: #323c45; color: #fff;
  font-size: .74rem; font-weight: 600; cursor: pointer; font-family: inherit;
  white-space: nowrap; flex: none;
}
.inv-portal-btn:hover:not(:disabled) { background: #1f272d; }
.inv-portal-btn:disabled { opacity: 0.65; cursor: not-allowed; }
.inv-portal-btn.telegram {
  background: #0088cc; border-color: #0088cc;
}
.inv-portal-btn.telegram:hover:not(:disabled) {
  background: #006da3; border-color: #006da3;
}
.inv-portal-btn.pdf {
  background: #0f766e; border-color: #0f766e;
}
.inv-portal-btn.pdf:hover:not(:disabled) {
  background: #0b5f58; border-color: #0b5f58;
}
.inv-portal-close {
  width: 28px; height: 28px; display: grid; place-items: center;
  border-radius: 6px; border: 1px solid #cbd5dc; background: #fff; color: #252f36;
  cursor: pointer; flex: none;
}
.inv-portal-body { padding: 12px; overflow-y: auto; }

.inv-sheet {
  width: 100%; background: #fff; color: #252f36;
  border: 1px solid #cbd5dc; overflow: hidden;
  -webkit-font-smoothing: antialiased;
  -webkit-print-color-adjust: exact; print-color-adjust: exact;
}
.inv-sheet.paper-a5 { max-width: 148mm; margin: 0 auto; }
.inv-sheet.paper-80mm { max-width: 80mm; margin: 0 auto; }

/* Banner */
.inv-banner { background: #323c45; color: #fff !important; }
.inv-banner-top {
  display: flex; justify-content: space-between; align-items: center; gap: 12px;
  padding: 13px 18px 10px;
}
.inv-brand { display: flex; align-items: center; gap: 10px; min-width: 0; }
.inv-logo {
  width: 34px; height: 34px; border: 2px solid #fff; border-radius: 8px;
  display: grid; place-items: center; font-weight: 900; font-size: .95rem;
  color: #fff !important; flex: none;
}
.inv-brand h1 { margin: 0; font-size: 1rem; font-weight: 800; line-height: 1.2; color: #fff !important; }
.inv-brand p { margin: 2px 0 0; font-size: .68rem; color: #e6ecf0 !important; }
.inv-banner-title {
  font-size: 1.35rem; font-weight: 700; letter-spacing: 1.2px;
  text-transform: uppercase; color: #fff !important; white-space: nowrap;
}
.inv-contact-strip {
  display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px;
  padding: 6px 18px; background: #273038; border-top: 1px solid rgba(255,255,255,.14);
  font-size: .7rem; color: #f1f5f8 !important;
}
.inv-contact-strip span { display: inline-flex; align-items: center; gap: 4px; color: #f1f5f8 !important; }

/* Content */
.inv-content { padding: 14px 18px 16px; }
.inv-meta-row { display: flex; justify-content: space-between; align-items: flex-start; gap: 14px; margin-bottom: 12px; }
.inv-to-label { font-size: .75rem; font-weight: 700; color: #3c4852; margin-bottom: 2px; }
.inv-to-name { font-size: .9rem; font-weight: 800; color: #1f272d; }
.inv-to-sub { font-size: .74rem; color: #5b6872; line-height: 1.42; margin-top: 2px; }
.inv-doc-meta { min-width: 190px; font-size: .75rem; }
.inv-doc-line { display: flex; justify-content: space-between; gap: 10px; padding: 1px 0; }
.inv-doc-line span:first-child { font-weight: 700; color: #3c4852; }
.inv-doc-line span:last-child { font-weight: 600; color: #1f272d; text-align: right; }

.inv-badge {
  display: inline-flex; align-items: center; gap: 4px; margin-top: 4px;
  padding: 2px 8px; border-radius: 999px; font-size: .68rem; font-weight: 700;
}
.inv-badge.paid { background: #cdebe4; color: #0f766e; }
.inv-badge.partial { background: #fbefd5; color: #b7791f; }
.inv-badge.unpaid { background: #fbe3df; color: #c8483a; }

/* Table */
.inv-grid-table { width: 100%; border-collapse: collapse; font-size: .76rem; border: 1px solid #323c45; }
.inv-grid-table th {
  background: #323c45; color: #fff !important; font-weight: 600; font-size: .73rem;
  padding: 5px 8px; border: 1px solid #323c45; text-align: left;
}
.inv-grid-table td { padding: 5px 8px; border: 1px solid #9aa6b0; color: #1f272d; vertical-align: middle; }
.inv-grid-table .center { text-align: center; }
.inv-grid-table .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }

/* Bottom Summary */
.inv-bottom { display: grid; grid-template-columns: 1fr 295px; gap: 14px; align-items: start; margin-top: 12px; }
.inv-notes h4 { margin: 8px 0 2px; font-size: .76rem; font-weight: 800; color: #1f272d; }
.inv-notes h4:first-child { margin-top: 0; }
.inv-notes p { margin: 1px 0; font-size: .72rem; color: #5b6872; line-height: 1.4; }

.inv-totals { border: 1px solid #323c45; border-collapse: collapse; width: 100%; font-size: .75rem; }
.inv-totals th {
  background: #323c45; color: #fff !important; font-weight: 600; font-size: .71rem;
  padding: 4px 7px; border: 1px solid #323c45; text-align: right;
}
.inv-totals th:first-child { text-align: left; }
.inv-totals td { border: 1px solid #9aa6b0; padding: 4px 7px; }
.inv-totals td.lbl { background: #323c45; color: #fff !important; font-weight: 700; width: 38%; }
.inv-totals td.val {
  background: #fff; color: #1f272d; font-weight: 700; text-align: right;
  font-variant-numeric: tabular-nums; white-space: nowrap;
}
.inv-totals td.val.minus { color: #c8483a; }
.inv-totals td.val.due { color: #c8483a; }
.inv-totals td.val.settled { color: #0f766e; }
.inv-totals tr.grand td.lbl { background: #1f272d; font-size: .78rem; }
.inv-totals tr.grand td.val { font-size: .82rem; font-weight: 800; background: #f4f7f8; }
.inv-khr-note { text-align: right; font-size: .7rem; color: #5b6872; margin-top: 4px; font-weight: 600; }

.inv-footer-row { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; margin-top: 16px; }
.inv-thanks { font-size: .75rem; font-weight: 600; color: #3c4852; }
.inv-sign-box { width: 175px; text-align: center; }
.inv-sign-line { border-top: 1px solid #323c45; padding-top: 4px; font-size: .73rem; font-weight: 600; color: #1f272d; }
.inv-sign-sub { font-size: .68rem; color: #5b6872; margin-top: 2px; }

/* Print A4 */
@page { size: A4 portrait; margin: 6mm; }
@media print {
  html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; width: 100% !important; }
  body > *:not(#invoice-modal-portal) { display: none !important; }
  .inv-portal-overlay { position: static !important; display: block !important; padding: 0 !important; background: #fff !important; }
  .inv-portal-modal { width: 100% !important; max-width: 100% !important; max-height: none !important; border: 0 !important; border-radius: 0 !important; box-shadow: none !important; background: #fff !important; }
  .inv-portal-head { display: none !important; }
  .inv-portal-body { padding: 0 !important; overflow: visible !important; }
  .inv-sheet, .inv-sheet.paper-a4 { width: 100% !important; max-width: 100% !important; min-height: 280mm; border: 1px solid #323c45 !important; }
  .inv-banner-top { padding: 18px 24px 12px !important; }
  .inv-content { padding: 20px 24px 24px !important; }
  .inv-grid-table, .inv-totals { font-size: .84rem !important; }
  .inv-grid-table th, .inv-grid-table td { padding: 7px 9px !important; }
  .inv-totals th, .inv-totals td { padding: 6px 8px !important; }
  .inv-bottom { grid-template-columns: 1fr 340px !important; }
}
`;

export default function InvoiceModal({ data, onClose, isEn = false }) {
  const sheetRef = useRef(null);
  const [paperSize, setPaperSize] = useState("a4");
  const [currencyMode, setCurrencyMode] = useState("both"); // both | khr | usd
  const [showSignatures, setShowSignatures] = useState(true);
  const [activePrice, setActivePrice] = useState(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  // ទាញអត្រាប្តូរប្រាក់បច្ចុប្បន្នពី Utility Price API
  useEffect(() => {
    if (!data) return undefined;
    let alive = true;
    getCurrentUtilityPrice()
      .then((res) => {
        if (!alive) return;
        const raw = res?.data?.data ?? res?.data ?? res ?? null;
        if (raw && typeof raw === "object") setActivePrice(raw);
      })
      .catch(() => {
        // Fallback ទៅ data.exchange_rate ឬ 4000
      });
    return () => {
      alive = false;
    };
  }, [data]);

  useEffect(() => {
    if (!data) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [data, onClose]);

  if (!data) return null;

  const fxRate =
    Number(data.exchange_rate) > 0
      ? Number(data.exchange_rate)
      : Number(data.fx_rate_snapshot) > 0
        ? Number(data.fx_rate_snapshot)
        : Number(activePrice?.exchange_rate) > 0
          ? Number(activePrice.exchange_rate)
          : DEFAULT_USD_TO_KHR;

  const showUsd = currencyMode === "both" || currencyMode === "usd";
  const showKhr = currencyMode === "both" || currencyMode === "khr";

  const statusKey = String(data.payment_status || "unpaid").toLowerCase();
  const totalAmount = Number(data.total_amount || 0);
  const paidAmount = Number(data.paid_amount || 0);
  const remaining = Math.max(0, totalAmount - paidAmount);

  function handleSendTelegram() {
    if (!data) return;

    const billingMonth = data.billing_month
      ? String(data.billing_month).slice(0, 7)
      : "-";
    const otherFee = Number(data.other_fee || 0);
    const discount = Number(data.discount || 0);

    const lines = [
      `🧾 វិក្កយបត្រប្រចាំខែ`,
      `━━━━━━━━━━━━━━━━`,
      `លេខវិក្កយបត្រ: ${safeText(data.invoice_no)}`,
      `បន្ទប់: ${safeText(data.room_number)}`,
      `អ្នកជួល: ${safeText(data.name_kh)}`,
      `សម្រាប់ខែ: ${billingMonth}`,
      `━━━━━━━━━━━━━━━━`,
      `ថ្លៃបន្ទប់: ${formatMoney(data.room_fee)}`,
      `ថ្លៃភ្លើង: ${formatMoney(data.electric_fee)} (${safeText(data.electric_used, "0")} kWh)`,
      `ថ្លៃទឹក: ${formatMoney(data.water_fee)} (${safeText(data.water_used, "0")} m³)`,
      `ថ្លៃសំរាម: ${formatMoney(data.trash_fee)}`,
      `WiFi: ${formatMoney(data.wifi_fee)}`,
    ];

    if (otherFee > 0) lines.push(`ថ្លៃផ្សេងៗ: ${formatMoney(otherFee)}`);
    if (discount > 0) lines.push(`បញ្ចុះតម្លៃ: -${formatMoney(discount)}`);

    lines.push(
      `━━━━━━━━━━━━━━━━`,
      `💰 សរុបត្រូវបង់: ${formatMoney(totalAmount)} (${formatKHR(totalAmount, fxRate)})`,
      `✅ បានបង់: ${formatMoney(paidAmount)}`,
      `❗ នៅខ្វះ: ${formatMoney(remaining)}`,
      `អត្រាប្តូរប្រាក់: $1 = ${fxRate.toLocaleString("en-US")} ៛`,
    );

    const encodedText = encodeURIComponent(lines.join("\n"));
    const rawTelegram = String(data.telegram || "").trim();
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
      // បើបានដំឡើង html2pdf.js (npm i html2pdf.js) វានឹងទាញយក file .pdf ដោយផ្ទាល់
      const mod = await import("html2pdf.js");
      const html2pdf = mod?.default || mod;
      const fileName = `${safeText(data.invoice_no, "invoice")}.pdf`;
      await html2pdf()
        .set({
          margin: 6,
          filename: fileName,
          image: { type: "jpeg", quality: 0.98 },
          html2canvas: { scale: 2, useCORS: true },
          jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
        })
        .from(sheetRef.current)
        .save();
    } catch {
      // Fallback បើមិនទាន់បានដំឡើង html2pdf.js ឱ្យប្រើ Print / Save as PDF
      window.print();
    } finally {
      setDownloadingPdf(false);
    }
  }

  const items = [
    {
      no: 1,
      desc: isEn ? "Room Rent Fee" : "ថ្លៃជួលបន្ទប់",
      reading: "-",
      amount: Number(data.room_fee || 0),
    },
    {
      no: 2,
      desc: isEn ? "Electricity Fee" : "ថ្លៃភ្លើង",
      reading: `${safeText(data.electric_old, "0")} → ${safeText(data.electric_new, "0")} (${safeText(data.electric_used, "0")} kWh)`,
      amount: Number(data.electric_fee || 0),
    },
    {
      no: 3,
      desc: isEn ? "Water Fee" : "ថ្លៃទឹក",
      reading: `${safeText(data.water_old, "0")} → ${safeText(data.water_new, "0")} (${safeText(data.water_used, "0")} m³)`,
      amount: Number(data.water_fee || 0),
    },
    {
      no: 4,
      desc: isEn ? "Trash Fee" : "ថ្លៃសំរាម",
      reading: "-",
      amount: Number(data.trash_fee || 0),
    },
    { no: 5, desc: "WiFi", reading: "-", amount: Number(data.wifi_fee || 0) },
    {
      no: 6,
      desc: isEn ? "Other Fee" : "ថ្លៃផ្សេងៗ",
      reading: "-",
      amount: Number(data.other_fee || 0),
    },
  ];
  const subTotal = items.reduce((s, it) => s + it.amount, 0);

  const summaryRows = [
    {
      key: "sub",
      lbl: isEn ? "Sub Total" : "សរុបរង",
      val: subTotal,
      minus: false,
      grand: false,
      cls: "",
    },
    {
      key: "disc",
      lbl: isEn ? "Discount" : "បញ្ចុះតម្លៃ",
      val: data.discount,
      minus: true,
      grand: false,
      cls: Number(data.discount || 0) > 0 ? "minus" : "",
    },
    {
      key: "total",
      lbl: isEn ? "TOTAL" : "សរុបត្រូវបង់",
      val: totalAmount,
      minus: false,
      grand: true,
      cls: "",
    },
    {
      key: "paid",
      lbl: isEn ? "Paid" : "បានបង់",
      val: paidAmount,
      minus: false,
      grand: false,
      cls: paidAmount > 0 ? "settled" : "",
    },
    {
      key: "rem",
      lbl: isEn ? "Balance" : "នៅខ្វះ",
      val: remaining,
      minus: false,
      grand: false,
      cls: remaining > 0 ? "due" : "settled",
    },
  ];

  return createPortal(
    <div
      id="invoice-modal-portal"
      className="inv-portal-overlay"
      onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}
    >
      <style>{modalCss}</style>
      <div className="inv-portal-modal" role="dialog" aria-modal="true">
        <div className="inv-portal-head">
          <h3>
            {isEn ? "Invoice" : "វិក្កយបត្រ"} — {safeText(data.invoice_no)}
          </h3>
          <div className="inv-portal-actions">
            <select
              className="inv-portal-select"
              value={currencyMode}
              onChange={(e) => setCurrencyMode(e.target.value)}
            >
              <option value="both">{isEn ? "USD + KHR" : "$ + ៛"}</option>
              <option value="khr">{isEn ? "KHR (៛) Only" : "តែរៀល (៛)"}</option>
              <option value="usd">{isEn ? "USD ($) Only" : "តែដុល្លារ ($)"}</option>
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
              {isEn ? "Telegram" : "Telegram"}
            </button>
            <button
              type="button"
              className="inv-portal-btn"
              onClick={() => window.print()}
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
          <div ref={sheetRef} className={`inv-sheet paper-${paperSize}`}>
            <div className="inv-banner">
              <div className="inv-banner-top">
                <div className="inv-brand">
                  <div className="inv-logo">R</div>
                  <div>
                    <h1>
                      {isEn ? "RENTAL MANAGEMENT" : "ប្រព័ន្ធគ្រប់គ្រងផ្ទះជួល"}
                    </h1>
                    <p>
                      {isEn
                        ? "Monthly Rental & Utility Invoice"
                        : "វិក្កយបត្រថ្លៃឈ្នួល និងទឹកភ្លើងប្រចាំខែ"}
                    </p>
                  </div>
                </div>
                <div className="inv-banner-title">
                  {isEn ? "INVOICE" : "វិក្កយបត្រ"}
                </div>
              </div>
              <div className="inv-contact-strip">
                <span>
                  <Phone size={11} />{" "}
                  {safeText(data.landlord_phone, "012 345 678")}
                </span>
                <span>
                  <MapPin size={11} />{" "}
                  {safeText(data.landlord_address, "Phnom Penh, Cambodia")}
                </span>
                <span>
                  <Mail size={11} />{" "}
                  {safeText(data.landlord_email, "billing@rental.local")}
                </span>
                <span>
                  <Globe size={11} />{" "}
                  {safeText(data.telegram, "@rental_support")}
                </span>
              </div>
            </div>

            <div className="inv-content">
              <div className="inv-meta-row">
                <div>
                  <div className="inv-to-label">
                    {isEn ? "Invoice to:" : "ផ្ញើជូនអ្នកជួល:"}
                  </div>
                  <div className="inv-to-name">
                    {safeText(data.name_kh)}{" "}
                    {data.name_en ? `(${data.name_en})` : ""}
                  </div>
                  <div className="inv-to-sub">
                    {isEn ? "Room" : "បន្ទប់"}:{" "}
                    <b>{safeText(data.room_number)}</b> ·{" "}
                    {isEn ? "Floor" : "ជាន់"}: <b>{safeText(data.floor)}</b>
                    <br />
                    {isEn ? "Phone" : "ទូរសព្ទ"}: {safeText(data.phone)} ·
                    Telegram: {safeText(data.telegram)}
                  </div>
                </div>

                <div className="inv-doc-meta">
                  <div className="inv-doc-line">
                    <span>{isEn ? "Invoice #" : "លេខវិក្កយបត្រ"}</span>
                    <span>{safeText(data.invoice_no)}</span>
                  </div>
                  <div className="inv-doc-line">
                    <span>{isEn ? "Billing Month" : "សម្រាប់ខែ"}</span>
                    <span>
                      {data.billing_month
                        ? String(data.billing_month).slice(0, 7)
                        : "-"}
                    </span>
                  </div>
                  <div className="inv-doc-line">
                    <span>{isEn ? "Start Date" : "ថ្ងៃចូលនៅ"}</span>
                    <span>
                      {data.start_date
                        ? String(data.start_date).slice(0, 10)
                        : "-"}
                    </span>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <span className={`inv-badge ${statusKey}`}>
                      {statusKey === "paid" ? (
                        <CheckCircle2 size={11} />
                      ) : statusKey === "partial" ? (
                        <Clock size={11} />
                      ) : (
                        <AlertCircle size={11} />
                      )}
                      {statusKey === "paid"
                        ? isEn
                          ? "PAID"
                          : "បង់រួច"
                        : statusKey === "partial"
                          ? isEn
                            ? "PARTIAL"
                            : "បង់ខ្លះ"
                          : isEn
                            ? "UNPAID"
                            : "មិនទាន់បង់"}
                    </span>
                  </div>
                </div>
              </div>

              <table className="inv-grid-table">
                <thead>
                  <tr>
                    <th className="center" style={{ width: 42 }}>
                      {isEn ? "No" : "ល.រ"}
                    </th>
                    <th>{isEn ? "Item Description" : "បរិយាយ"}</th>
                    <th className="num" style={{ width: 165 }}>
                      {isEn ? "Meter / Usage" : "ចាស់ → ថ្មី (ប្រើប្រាស់)"}
                    </th>
                    {showUsd && (
                      <th className="num" style={{ width: 92 }}>
                        {isEn ? "USD ($)" : "ដុល្លារ ($)"}
                      </th>
                    )}
                    {showKhr && (
                      <th className="num" style={{ width: 105 }}>
                        {isEn ? "KHR (៛)" : "លុយខ្មែរ (៛)"}
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {items.map((it) => (
                    <tr key={it.no}>
                      <td className="center">{it.no}</td>
                      <td>{it.desc}</td>
                      <td className="num">{it.reading}</td>
                      {showUsd && (
                        <td className="num">{formatMoney(it.amount)}</td>
                      )}
                      {showKhr && (
                        <td className="num">{formatKHR(it.amount, fxRate)}</td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="inv-bottom">
                <div className="inv-notes">
                  <h4>{isEn ? "Payment Info:" : "ព័ត៌មានបង់ប្រាក់:"}</h4>
                  <p>
                    {isEn ? "Account #:" : "លេខគណនី:"}{" "}
                    {safeText(data.bank_account, "000 123 456")}
                  </p>
                  <p>
                    {isEn ? "Bank:" : "ធនាគារ:"}{" "}
                    {safeText(data.bank_name, "ABA / ACLEDA")}
                  </p>
                  <h4>{isEn ? "Term & Condition" : "លក្ខខណ្ឌ"}</h4>
                  <p>
                    {isEn
                      ? "Please settle monthly rent and utility charges on time."
                      : "សូមទូទាត់ថ្លៃឈ្នួល និងទឹកភ្លើងប្រចាំខែឱ្យបានទាន់ពេលវេលា។"}
                  </p>
                </div>

                <div>
                  <table className="inv-totals">
                    <thead>
                      <tr>
                        <th>{isEn ? "Summary" : "សង្ខេប"}</th>
                        {showUsd && <th>USD ($)</th>}
                        {showKhr && <th>KHR (៛)</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {summaryRows.map((r) => (
                        <tr key={r.key} className={r.grand ? "grand" : ""}>
                          <td className="lbl">{r.lbl}</td>
                          {showUsd && (
                            <td className={`val ${r.cls}`}>
                              {formatMoney(r.val, r.minus)}
                            </td>
                          )}
                          {showKhr && (
                            <td className={`val ${r.cls}`}>
                              {formatKHR(r.val, fxRate, r.minus)}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="inv-khr-note">
                    {isEn
                      ? `Exchange Rate: $1 = ${fxRate.toLocaleString("en-US")} ៛`
                      : `អត្រាប្តូរប្រាក់: $1 = ${fxRate.toLocaleString("en-US")} ៛`}
                  </div>
                </div>
              </div>

              <div className="inv-footer-row">
                <div className="inv-thanks">
                  {isEn
                    ? "Thanks for your business."
                    : "សូមអរគុណសម្រាប់ការជួលបន្ទប់។"}
                </div>
                {showSignatures && (
                  <div className="inv-sign-box">
                    <div className="inv-sign-line">
                      {isEn ? "Authorised Sign" : "ហត្ថលេខាអ្នកទទួល"}
                    </div>
                    <div className="inv-sign-sub">{safeText(data.name_kh)}</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}