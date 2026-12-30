import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Printer, Send, FileDown, X } from "lucide-react";
import { getCurrentUtilityPrice } from "../services/utilityPriceService";
import modalCss from "./invoiceModal.Css";
import InvoiceSheet from "./InvoiceSheet";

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
    { key: "sub", lbl: isEn ? "Sub Total" : "សរុបរង", val: subTotal },
    {
      key: "disc",
      lbl: isEn ? "Discount" : "បញ្ចុះតម្លៃ",
      val: data.discount,
      minus: true,
    },
    { key: "total", lbl: isEn ? "TOTAL" : "សរុបត្រូវបង់", val: totalAmount },
    { key: "paid", lbl: isEn ? "Paid" : "បានបង់", val: paidAmount },
    { key: "rem", lbl: isEn ? "Balance" : "នៅខ្វះ", val: remaining },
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
            <InvoiceSheet
              {...{
                data,
                isEn,
                paperSize,
                items,
                summaryRows,
                showUsd,
                showKhr,
                fxRate,
                statusKey,
                showSignatures,
                formatMoney,
                formatKHR,
              }}
            />
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
