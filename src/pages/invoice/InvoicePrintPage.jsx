import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toastr from "toastr";
import {
  ArrowLeft,
  Printer,
  CheckCircle2,
  Clock,
  AlertCircle,
  X,
  Phone,
  MapPin,
  Mail,
  Globe,
} from "lucide-react";
import { getDetailByInvoice } from "../../services/tenantRoomDetailService";
import { useTranslate } from "../../utils/translate";

const USD_TO_KHR = 4000;

function formatMoney(v) {
  return `$${Number(v || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatKHR(v) {
  return `${Math.round(Number(v || 0) * USD_TO_KHR).toLocaleString("en-US")} ៛`;
}

function safeText(val, fallback = "-") {
  if (val === null || val === undefined || val === "") return fallback;
  return String(val);
}

const css = `
.inv-wrap {
  max-width: 900px;
  margin: 0 auto;
  padding: 16px;
  font-family: 'Kantumruy Pro', system-ui, sans-serif;
  color: #252f36;
}
.inv-wrap *, .inv-wrap *::before, .inv-wrap *::after { box-sizing: border-box; }

.inv-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 14px;
}
.inv-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 34px;
  padding: 0 13px;
  border-radius: 8px;
  border: 1px solid #cbd5dc;
  background: #fff;
  color: #252f36;
  font-size: .84rem;
  font-weight: 600;
  cursor: pointer;
  font-family: inherit;
}
.inv-btn:hover:not(:disabled) { background: #eef2f4; }
.inv-btn:disabled { opacity: .5; cursor: not-allowed; }
.inv-btn.primary {
  background: #323c45;
  border-color: #323c45;
  color: #fff;
}
.inv-btn.primary:hover:not(:disabled) { background: #1f272d; }

.inv-paper {
  width: 100%;
  background: #fff;
  border: 1px solid #cbd5dc;
  overflow: hidden;
  -webkit-font-smoothing: antialiased;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
.inv-paper.paper-a5 { max-width: 148mm; margin: 0 auto; }
.inv-paper.paper-80mm { max-width: 80mm; margin: 0 auto; }
.inv-center { padding: 40px 16px; text-align: center; color: #5b6872; }

.inv-banner { background: #323c45; color: #ffffff !important; }
.inv-banner-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 14px;
  padding: 18px 24px 12px;
}
.inv-brand { display: flex; align-items: center; gap: 11px; min-width: 0; }
.inv-logo {
  width: 38px;
  height: 38px;
  border: 2px solid #ffffff;
  border-radius: 8px;
  display: grid;
  place-items: center;
  font-weight: 900;
  font-size: 1.05rem;
  color: #ffffff !important;
  flex: none;
}
.inv-brand h1 { margin: 0; font-size: 1.15rem; font-weight: 800; line-height: 1.2; color: #ffffff !important; }
.inv-brand p { margin: 2px 0 0; font-size: .72rem; color: #e6ecf0 !important; }
.inv-banner-title {
  font-size: 1.65rem;
  font-weight: 700;
  letter-spacing: 1.6px;
  text-transform: uppercase;
  color: #ffffff !important;
  white-space: nowrap;
}

.inv-contact-strip {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 24px;
  background: #273038;
  border-top: 1px solid rgba(255,255,255,.14);
  font-size: .74rem;
  color: #f1f5f8 !important;
}
.inv-contact-strip span { display: inline-flex; align-items: center; gap: 5px; color: #f1f5f8 !important; }

.inv-body { padding: 20px 24px 24px; }
.inv-meta-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 18px;
  margin-bottom: 16px;
}
.inv-to-label { font-size: .8rem; font-weight: 700; color: #3c4852; margin-bottom: 3px; }
.inv-to-name { font-size: .98rem; font-weight: 800; color: #1f272d; }
.inv-to-sub { font-size: .8rem; color: #5b6872; line-height: 1.48; margin-top: 2px; }

.inv-doc-meta { min-width: 210px; font-size: .82rem; }
.inv-doc-line { display: flex; justify-content: space-between; gap: 12px; padding: 2px 0; }
.inv-doc-line span:first-child { font-weight: 700; color: #3c4852; }
.inv-doc-line span:last-child { font-weight: 600; color: #1f272d; text-align: right; }

.inv-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-top: 5px;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: .72rem;
  font-weight: 700;
}
.inv-badge.paid { background: #cdebe4; color: #0f766e; }
.inv-badge.partial { background: #fbefd5; color: #b7791f; }
.inv-badge.unpaid { background: #fbe3df; color: #c8483a; }

.inv-table {
  width: 100%;
  border-collapse: collapse;
  font-size: .82rem;
  border: 1px solid #323c45;
}
.inv-table th {
  background: #323c45;
  color: #ffffff !important;
  font-weight: 600;
  font-size: .78rem;
  padding: 7px 9px;
  border: 1px solid #323c45;
  text-align: left;
}
.inv-table td {
  padding: 7px 9px;
  border: 1px solid #9aa6b0;
  color: #1f272d;
  vertical-align: middle;
}
.inv-table .center { text-align: center; }
.inv-table .num { text-align: right; }

.inv-bottom {
  display: grid;
  grid-template-columns: 1fr 248px;
  gap: 20px;
  align-items: start;
  margin-top: 14px;
}
.inv-notes h4 { margin: 10px 0 3px; font-size: .82rem; font-weight: 800; color: #1f272d; }
.inv-notes h4:first-child { margin-top: 0; }
.inv-notes p { margin: 2px 0; font-size: .78rem; color: #5b6872; line-height: 1.45; }

.inv-totals { border: 1px solid #323c45; border-collapse: collapse; width: 100%; font-size: .82rem; }
.inv-totals td { border: 1px solid #9aa6b0; padding: 6px 9px; }
.inv-totals td.lbl { background: #323c45; color: #ffffff !important; font-weight: 700; width: 48%; }
.inv-totals td.val { background: #fff; color: #1f272d; font-weight: 700; text-align: right; }
.inv-totals tr.grand td.lbl { background: #1f272d; font-size: .88rem; }
.inv-totals tr.grand td.val { font-size: .92rem; font-weight: 800; }
.inv-khr-note { text-align: right; font-size: .75rem; color: #5b6872; margin-top: 5px; }

.inv-footer-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 20px;
  margin-top: 22px;
}
.inv-thanks { font-size: .82rem; font-weight: 600; color: #3c4852; }
.inv-sign-box { width: 205px; text-align: center; }
.inv-sign-line { border-top: 1px solid #323c45; padding-top: 5px; font-size: .8rem; font-weight: 600; color: #1f272d; }
.inv-sign-sub { font-size: .73rem; color: #5b6872; margin-top: 2px; }

/* Print Preview Modal */
.inv-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 10000;
  display: grid;
  place-items: center;
  padding: 14px;
  background: rgba(24, 32, 38, .6);
  overflow-y: auto;
}
.inv-modal {
  width: min(760px, calc(100vw - 28px));
  max-height: calc(100vh - 28px);
  display: flex;
  flex-direction: column;
  background: #eef2f4;
  border: 1px solid #cbd5dc;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 24px 60px rgba(0, 0, 0, .32);
}
.inv-modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 11px 16px;
  background: #fff;
  border-bottom: 1px solid #cbd5dc;
}
.inv-modal-head h3 { margin: 0; font-size: .95rem; font-weight: 700; }
.inv-modal-body {
  padding: 14px;
  overflow-y: auto;
  display: grid;
  gap: 12px;
}
.inv-modal-opts {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;
  padding: 10px 12px;
  background: #fff;
  border: 1px solid #cbd5dc;
  border-radius: 8px;
  font-size: .82rem;
}
.inv-modal-opts label { display: inline-flex; align-items: center; gap: 6px; font-weight: 600; }
.inv-select {
  height: 30px;
  padding: 0 8px;
  border-radius: 6px;
  border: 1px solid #cbd5dc;
  background: #fff;
  font-family: inherit;
}
.inv-modal-foot {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 10px 16px;
  background: #fff;
  border-top: 1px solid #cbd5dc;
}

@page { size: A4 portrait; margin: 6mm; }
@media print {
  html, body {
    margin: 0 !important;
    padding: 0 !important;
    background: #fff !important;
    width: 100% !important;
  }
  .inv-toolbar,
  .inv-modal-head,
  .inv-modal-opts,
  .inv-modal-foot { display: none !important; }
  .inv-wrap { max-width: 100% !important; padding: 0 !important; margin: 0 !important; }
  .inv-modal-backdrop {
    position: static !important;
    display: block !important;
    padding: 0 !important;
    background: #fff !important;
  }
  .inv-modal {
    width: 100% !important;
    max-width: 100% !important;
    max-height: none !important;
    border: 0 !important;
    border-radius: 0 !important;
    box-shadow: none !important;
    background: #fff !important;
  }
  .inv-modal-body { padding: 0 !important; overflow: visible !important; }
  .inv-paper,
  .inv-paper.paper-a4 {
    width: 100% !important;
    max-width: 100% !important;
    min-height: 280mm;
    border: 1px solid #323c45 !important;
  }
}
`;

export default function InvoicePrintPage() {
  const { invoiceId } = useParams();
  const navigate = useNavigate();
  const { lang } = useTranslate();
  const isEn = lang === "en";

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [paperSize, setPaperSize] = useState("a4"); // a4 | a5 | 80mm
  const [showSignatures, setShowSignatures] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await getDetailByInvoice(invoiceId);
        setData(res?.data ?? res ?? null);
      } catch (err) {
        toastr.error(
          err.message ||
            (isEn
              ? "Failed to load invoice"
              : "មិនអាចទាញព័ត៌មានវិក្កយបត្របានទេ"),
        );
      } finally {
        setLoading(false);
      }
    }
    if (invoiceId) load();
  }, [invoiceId, isEn]);

  useEffect(() => {
    if (!showPrintModal) return;
    const onKey = (e) => {
      if (e.key === "Escape") setShowPrintModal(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showPrintModal]);

  const statusKey = String(data?.payment_status || "unpaid").toLowerCase();
  const totalAmount = Number(data?.total_amount || 0);
  const paidAmount = Number(data?.paid_amount || 0);
  const remaining = Math.max(0, totalAmount - paidAmount);

  const items = data
    ? [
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
        {
          no: 5,
          desc: "WiFi",
          reading: "-",
          amount: Number(data.wifi_fee || 0),
        },
        {
          no: 6,
          desc: isEn ? "Other Fee" : "ថ្លៃផ្សេងៗ",
          reading: "-",
          amount: Number(data.other_fee || 0),
        },
      ]
    : [];

  const subTotal = items.reduce((s, it) => s + it.amount, 0);

  const renderPaper = (extraClass = "") => (
    <div className={`inv-paper paper-${paperSize} ${extraClass}`}>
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
            <Phone size={13} /> {safeText(data.landlord_phone, "012 345 678")}
          </span>
          <span>
            <MapPin size={13} />{" "}
            {safeText(data.landlord_address, "Phnom Penh, Cambodia")}
          </span>
          <span>
            <Mail size={13} />{" "}
            {safeText(data.landlord_email, "billing@rental.local")}
          </span>
          <span>
            <Globe size={13} />{" "}
            {safeText(data.telegram, "@rental_support")}
          </span>
        </div>
      </div>

      <div className="inv-body">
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
              {isEn ? "Room" : "បន្ទប់"}: <b>{safeText(data.room_number)}</b> ·{" "}
              {isEn ? "Floor" : "ជាន់"}: <b>{safeText(data.floor)}</b>
              <br />
              {isEn ? "Phone" : "ទូរសព្ទ"}: {safeText(data.phone)} · Telegram:{" "}
              {safeText(data.telegram)}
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
                  <CheckCircle2 size={12} />
                ) : statusKey === "partial" ? (
                  <Clock size={12} />
                ) : (
                  <AlertCircle size={12} />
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

        <table className="inv-table">
          <thead>
            <tr>
              <th className="center" style={{ width: 54 }}>
                {isEn ? "No" : "ល.រ"}
              </th>
              <th>{isEn ? "Item Description" : "បរិយាយ"}</th>
              <th className="num" style={{ width: 210 }}>
                {isEn ? "Meter / Usage" : "ចាស់ → ថ្មី (ប្រើប្រាស់)"}
              </th>
              <th className="num" style={{ width: 120 }}>
                {isEn ? "Total" : "ទឹកប្រាក់ ($)"}
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((it) => (
              <tr key={it.no}>
                <td className="center">{it.no}</td>
                <td>{it.desc}</td>
                <td className="num">{it.reading}</td>
                <td className="num">{formatMoney(it.amount)}</td>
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
              <tbody>
                <tr>
                  <td className="lbl">{isEn ? "Sub Total" : "សរុបរង"}</td>
                  <td className="val">{formatMoney(subTotal)}</td>
                </tr>
                <tr>
                  <td className="lbl">{isEn ? "Discount" : "បញ្ចុះតម្លៃ"}</td>
                  <td className="val">-{formatMoney(data.discount)}</td>
                </tr>
                <tr className="grand">
                  <td className="lbl">{isEn ? "TOTAL" : "សរុបត្រូវបង់"}</td>
                  <td className="val">{formatMoney(totalAmount)}</td>
                </tr>
                <tr>
                  <td className="lbl">{isEn ? "Paid" : "បានបង់"}</td>
                  <td className="val">{formatMoney(paidAmount)}</td>
                </tr>
                <tr>
                  <td className="lbl">{isEn ? "Balance" : "នៅខ្វះ"}</td>
                  <td className="val">{formatMoney(remaining)}</td>
                </tr>
              </tbody>
            </table>
            <div className="inv-khr-note">
              ≈ {formatKHR(totalAmount)} ($1 = 4,000 ៛)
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
  );

  return (
    <div className="inv-wrap">
      <style>{css}</style>

      <div className="inv-toolbar">
        <button type="button" className="inv-btn" onClick={() => navigate(-1)}>
          <ArrowLeft size={15} />
          {isEn ? "Back" : "ត្រឡប់ក្រោយ"}
        </button>

        <button
          type="button"
          className="inv-btn primary"
          onClick={() => setShowPrintModal(true)}
          disabled={!data}
        >
          <Printer size={15} />
          {isEn ? "Print / Save PDF" : "បោះពុម្ព / រក្សាទុក PDF"}
        </button>
      </div>

      {loading ? (
        <div className="inv-paper inv-center">
          {isEn ? "Loading invoice..." : "កំពុងទាញព័ត៌មានវិក្កយបត្រ..."}
        </div>
      ) : !data ? (
        <div className="inv-paper inv-center">
          {isEn ? "Invoice not found." : "រកមិនឃើញវិក្កយបត្រនេះទេ។"}
        </div>
      ) : (
        <>
          {!showPrintModal && renderPaper()}

          {showPrintModal && (
            <div
              className="inv-modal-backdrop"
              onClick={() => setShowPrintModal(false)}
            >
              <div className="inv-modal" onClick={(e) => e.stopPropagation()}>
                <div className="inv-modal-head">
                  <h3>
                    {isEn
                      ? "Print Preview Confirmation"
                      : "បញ្ជាក់មុនបោះពុម្ពវិក្កយបត្រ"}
                  </h3>
                  <button
                    type="button"
                    className="inv-btn"
                    onClick={() => setShowPrintModal(false)}
                    aria-label="Close"
                  >
                    <X size={15} />
                  </button>
                </div>

                <div className="inv-modal-body">
                  <div className="inv-modal-opts">
                    <label>
                      {isEn ? "Paper Size:" : "ទំហំក្រដាស:"}
                      <select
                        className="inv-select"
                        value={paperSize}
                        onChange={(e) => setPaperSize(e.target.value)}
                      >
                        <option value="a4">A4</option>
                        <option value="a5">A5</option>
                        <option value="80mm">Thermal 80mm</option>
                      </select>
                    </label>

                    <label>
                      <input
                        type="checkbox"
                        checked={showSignatures}
                        onChange={(e) => setShowSignatures(e.target.checked)}
                      />
                      {isEn ? "Show Signatures" : "បង្ហាញហត្ថលេខា"}
                    </label>
                  </div>

                  {renderPaper()}
                </div>

                <div className="inv-modal-foot">
                  <button
                    type="button"
                    className="inv-btn"
                    onClick={() => setShowPrintModal(false)}
                  >
                    {isEn ? "Cancel" : "បោះបង់"}
                  </button>
                  <button
                    type="button"
                    className="inv-btn primary"
                    onClick={() => window.print()}
                  >
                    <Printer size={15} />
                    {isEn ? "Confirm Print" : "បញ្ជាក់បោះពុម្ព"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}