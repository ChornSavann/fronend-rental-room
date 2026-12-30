const css = `
@import url('https://fonts.googleapis.com/css2?family=Kantumruy+Pro:wght@400;500;600;700&family=Moul&display=swap');
.rs { display: flex; flex-direction: column; padding: 34px 38px 28px; color: #16213e; background: #fff; font: 13px/1.7 'Kantumruy Pro', system-ui, sans-serif; }
.rs p, .rs h1, .rs h2 { margin: 0; color: inherit; }
.rs-head { display: flex; justify-content: space-between; gap: 16px; padding-bottom: 12px; border-bottom: 3px double #16213e; }
.rs h2 { font: 400 17px/2 'Moul', serif; }
.rs-no { text-align: right; white-space: nowrap; }
.rs-no b { color: #b3261e; font-size: 15px; }
.rs h1 { margin: 14px 0; text-align: center; font: 400 25px/1.9 'Moul', serif; }
.rs h1 small { display: block; font: 700 12px/1.4 'Kantumruy Pro', sans-serif; letter-spacing: 5px; }
.rs-info { display: grid; grid-template-columns: 1fr 1fr; column-gap: 30px; margin-bottom: 16px; }
.rs-field { display: flex; align-items: flex-end; gap: 8px; }
.rs-field b { flex: 1; border-bottom: 1px dotted #7b849c; padding-left: 4px; }
.rs table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
.rs th, .rs td { border: 1px solid #16213e; padding: 5px 8px; }
.rs th { background: #e8ebf3; font-weight: 700; text-align: center; }
.rs .c { text-align: center; }
.rs .n { text-align: right; white-space: nowrap; }
.rs .sum td { font-weight: 600; }
.rs .sum-total td, .rs .sum-rem td { font-weight: 700; font-size: 14px; background: #e8ebf3; }
.rs td small { display: block; }
.rs-rate { text-align: right; font-size: 11px; }
.rs-pay { position: relative; margin-top: 12px; min-height: 70px; }
.rs-stamp { position: absolute; right: 30px; top: 6px; padding: 2px 22px; border: 3px double; border-radius: 8px; transform: rotate(-9deg); font: 400 18px/2 'Moul', serif; color: #b3261e; opacity: .8; }
.rs-stamp.paid { color: #13744f; }
.rs-foot { display: flex; justify-content: space-between; margin-top: 22px; text-align: center; }
.rs-foot div { width: 40%; }
.rs-foot span { display: block; margin-top: 62px; border-top: 1px dotted #16213e; }
.paper-a5 .rs { padding: 20px; font-size: 11px; }
.paper-80mm .rs { padding: 8px; font-size: 10px; }
.paper-80mm .rs-head { flex-direction: column; gap: 4px; }
.paper-80mm .rs-no { text-align: left; }
.paper-80mm .rs h1 { font-size: 17px; margin: 6px 0; }
.paper-80mm .rs-info { grid-template-columns: 1fr; }
.paper-80mm .rs th, .paper-80mm .rs td { padding: 3px; }
.paper-80mm .rs-stamp { position: static; display: inline-block; font-size: 13px; }
@media print { .paper-a4 .rs { min-height: 278mm; } .paper-a4 .rs-foot { margin-top: auto; } }
`;

const show = (v) => (v === null || v === undefined || v === "" ? "-" : v);

export default function InvoiceSheet({
  data, isEn, paperSize, items, summaryRows, showUsd, showKhr,
  fxRate, statusKey, showSignatures, formatMoney, formatKHR,
}) {
  const t = (en, kh) => (isEn ? en : kh);
  const narrow = paperSize === "80mm";
  const room = String(show(data.room_number)).replace(/^បន្ទប់\s*/, "");
  const contacts = [data.landlord_phone, data.landlord_address, data.landlord_email].filter(Boolean);
  const money = (value, minus) => (
    <>
      {showUsd && <td className="n">{formatMoney(value, minus)}</td>}
      {showKhr && <td className="n">{formatKHR(value, fxRate, minus)}</td>}
    </>
  );
  const fields = [
    [t("Tenant", "អ្នកជួល"), `${show(data.name_kh)}${data.name_en ? ` (${data.name_en})` : ""}`],
    [t("Month", "សម្រាប់ខែ"), String(show(data.billing_month)).slice(0, 7)],
    [t("Room", "បន្ទប់លេខ"), `${room} (${t("floor", "ជាន់ទី")} ${show(data.floor)})`],
    [t("Move-in date", "ថ្ងៃចូលនៅ"), String(show(data.start_date)).slice(0, 10)],
    [t("Phone", "ទូរសព្ទ"), show(data.phone)],
    ["Telegram", show(data.telegram)],
  ];

  return (
    <div className="rs">
      <style>{css}</style>
      <div className="rs-head">
        <div>
          <h2>{t("Rental Management", "ប្រព័ន្ធគ្រប់គ្រងផ្ទះជួល")}</h2>
          {contacts.map((c) => <p key={c}>{c}</p>)}
        </div>
        <div className="rs-no">
          <p>{t("No.", "លេខ")} <b>{show(data.invoice_no)}</b></p>
        </div>
      </div>

      <h1>
        {t("INVOICE", "វិក្កយបត្រ")}
        {!isEn && <small>INVOICE</small>}
      </h1>

      <div className="rs-info">
        {fields.map(([label, value]) => (
          <p key={label} className="rs-field">
            <span>{label}៖</span>
            <b>{value}</b>
          </p>
        ))}
      </div>

      <table>
        <thead>
          <tr>
            {!narrow && <th>{t("No", "ល.រ")}</th>}
            <th>{t("Description", "បរិយាយ")}</th>
            {!narrow && <th>{t("Meter / Usage", "ចាស់ → ថ្មី (ប្រើប្រាស់)")}</th>}
            {showUsd && <th>{t("USD ($)", "ដុល្លារ ($)")}</th>}
            {showKhr && <th>{t("KHR (៛)", "រៀល (៛)")}</th>}
          </tr>
        </thead>
        <tbody>
          {items.map((it) => (
            <tr key={it.no}>
              {!narrow && <td className="c">{it.no}</td>}
              <td>
                {it.desc}
                {narrow && it.reading !== "-" && <small>{it.reading}</small>}
              </td>
              {!narrow && <td className="c">{it.reading}</td>}
              {money(it.amount)}
            </tr>
          ))}
          {summaryRows.map((r) => (
            <tr key={r.key} className={`sum sum-${r.key}`}>
              <td className="n" colSpan={narrow ? 1 : 3}>{r.lbl}</td>
              {money(r.val, r.minus)}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="rs-rate">
        {t("Exchange rate", "អត្រាប្តូរប្រាក់")}៖ $1 = {fxRate.toLocaleString("en-US")} ៛
      </p>

      <div className="rs-pay">
        {(data.bank_name || data.bank_account) && (
          <p>
            <b>{t("Pay to", "បង់ប្រាក់តាម")}៖</b> {show(data.bank_name)} {show(data.bank_account)}
          </p>
        )}
        <p>{t("Please pay on time. Thank you.", "សូមបង់ប្រាក់ឱ្យបានទាន់ពេលវេលា។ សូមអរគុណ!")}</p>
        <span className={`rs-stamp ${statusKey}`}>
          {statusKey === "paid"
            ? t("PAID", "បានបង់រួច")
            : statusKey === "partial"
              ? t("PARTIAL", "បង់ខ្លះ")
              : t("UNPAID", "មិនទាន់បង់")}
        </span>
      </div>

      {showSignatures && (
        <div className="rs-foot">
          <div>{t("Tenant", "អ្នកបង់ប្រាក់")}<span>{show(data.name_kh)}</span></div>
          <div>{t("Received by", "អ្នកទទួលប្រាក់")}<span>{t("Date", "ថ្ងៃទី")} ....../....../......</span></div>
        </div>
      )}
    </div>
  );
}