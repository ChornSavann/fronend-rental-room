const modalCss = `
@import url('https://fonts.googleapis.com/css2?family=Kantumruy+Pro:wght@400;500;600;700&display=swap');
.inv-portal-overlay { position: fixed; inset: 0; z-index: 10000; display: grid; place-items: center; padding: 12px; overflow-y: auto; background: rgba(21,27,32,.65); backdrop-filter: blur(3px); font-family: 'Kantumruy Pro', system-ui, sans-serif; }
.inv-portal-overlay *, .inv-portal-overlay *::before, .inv-portal-overlay *::after { box-sizing: border-box; }
.inv-portal-modal { width: min(760px, calc(100vw - 24px)); max-height: calc(100vh - 24px); display: flex; flex-direction: column; overflow: hidden; background: #e8edf0; color: #273038; border-radius: 16px; box-shadow: 0 24px 60px rgba(0,0,0,.35); }
.inv-portal-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; padding: 10px 14px; background: #fff; border-bottom: 1px solid #dbe2e7; }
.inv-portal-head h3 { margin: 0; font-size: .86rem; font-weight: 700; color: #273038; }
.inv-portal-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.inv-portal-select, .inv-portal-btn, .inv-portal-close { height: 32px; border-radius: 8px; border: 1px solid #cbd5dc; background: #fff; color: #273038; font-family: inherit; font-size: .76rem; cursor: pointer; }
.inv-portal-select { padding: 0 6px; }
.inv-portal-btn { display: inline-flex; align-items: center; gap: 5px; padding: 0 11px; font-weight: 600; background: #273038; border-color: #273038; color: #fff; }
.inv-portal-btn.pdf { background: #0f766e; border-color: #0f766e; }
.inv-portal-btn.telegram { background: #0077b5; border-color: #0077b5; }
.inv-portal-btn:hover:not(:disabled) { filter: brightness(1.15); }
.inv-portal-btn:disabled { opacity: .6; cursor: not-allowed; }
.inv-portal-close { width: 32px; display: grid; place-items: center; }
.inv-portal-body { padding: 14px; overflow-y: auto; }

.inv-sheet { width: 100%; overflow: hidden; background: #fff; color: #273038; line-height: 1.55; border-radius: 4px; font-variant-numeric: tabular-nums; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.inv-sheet.paper-a5 { max-width: 148mm; margin: 0 auto; }
.inv-sheet.paper-80mm { max-width: 80mm; margin: 0 auto; }

.inv-banner { background: #273038; color: #fff; border-bottom: 4px solid #2dd4bf; }
.inv-banner-top { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 20px 24px 14px; }
.inv-brand { display: flex; align-items: center; gap: 12px; min-width: 0; }
.inv-logo { flex: none; width: 42px; height: 42px; display: grid; place-items: center; border-radius: 10px; background: #5eead4; color: #0d302c; font-size: 1.2rem; font-weight: 700; }
.inv-brand h1 { margin: 0; font-size: 1.05rem; font-weight: 700; line-height: 1.4; color: #fff; }
.inv-brand p { margin: 0; font-size: .7rem; color: #b8c4ce; }
.inv-banner-title { font-size: 1.7rem; font-weight: 700; text-transform: uppercase; white-space: nowrap; color: #fff; }
.inv-contact-strip { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px 14px; padding: 8px 24px 10px; border-top: 1px solid rgba(255,255,255,.12); font-size: .7rem; color: #d5dde4; }
.inv-contact-strip span { display: inline-flex; align-items: center; gap: 5px; }
.inv-contact-strip svg { color: #5eead4; }

.inv-content { padding: 20px 24px 24px; }
.inv-meta-row { display: flex; justify-content: space-between; align-items: stretch; gap: 14px; margin-bottom: 18px; }
.inv-to-label { font-size: .72rem; color: #64727d; }
.inv-to-name { font-size: 1.1rem; font-weight: 700; }
.inv-to-sub { margin-top: 2px; font-size: .76rem; color: #55636e; }
.inv-doc-meta { min-width: 210px; padding: 10px 14px; border-radius: 10px; background: #f3f6f8; font-size: .76rem; }
.inv-doc-line { display: flex; justify-content: space-between; gap: 12px; padding: 1px 0; }
.inv-doc-line span:first-child { color: #64727d; }
.inv-doc-line span:last-child { font-weight: 700; text-align: right; }
.inv-badge { display: inline-flex; align-items: center; gap: 5px; margin-top: 6px; padding: 2px 11px; border-radius: 99px; font-size: .72rem; font-weight: 700; }
.inv-badge.paid { background: #cdebe4; color: #0b5f58; }
.inv-badge.partial { background: #fbefd5; color: #865a10; }
.inv-badge.unpaid { background: #fbe3df; color: #a93a2e; }

.inv-grid-table, .inv-totals { width: 100%; border-collapse: collapse; font-size: .77rem; }
.inv-grid-table th { padding: 8px; background: #273038; color: #fff; font-weight: 600; text-align: left; }
.inv-grid-table td { padding: 8px; border-bottom: 1px solid #e1e7eb; vertical-align: middle; }
.inv-grid-table tbody tr:nth-child(even) td { background: #f7f9fa; }
.inv-grid-table .center { text-align: center; }
.inv-grid-table .num { text-align: right; white-space: nowrap; }

.inv-bottom { display: grid; grid-template-columns: 1fr 310px; gap: 18px; align-items: start; margin-top: 16px; }
.inv-notes h4 { margin: 10px 0 2px; font-size: .77rem; font-weight: 700; }
.inv-notes h4:first-child { margin-top: 0; }
.inv-notes p { margin: 1px 0; font-size: .73rem; color: #55636e; }
.inv-totals th { padding: 4px 8px; border-bottom: 2px solid #273038; font-weight: 600; text-align: right; }
.inv-totals th:first-child { text-align: left; }
.inv-totals td { padding: 5px 8px; border-bottom: 1px solid #e1e7eb; }
.inv-totals td.lbl { color: #55636e; }
.inv-totals td.val { font-weight: 700; text-align: right; white-space: nowrap; }
.inv-totals td.val.minus, .inv-totals td.val.due { color: #b83f31; }
.inv-totals td.val.settled { color: #0f766e; }
.inv-totals tr.grand td { background: #273038; color: #fff; font-size: .82rem; }
.inv-totals tbody tr:last-child td { background: #f3f6f8; border-bottom: 2px solid #273038; font-size: .84rem; font-weight: 700; }
.inv-khr-note { margin-top: 5px; text-align: right; font-size: .7rem; color: #64727d; }

.inv-footer-row { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; margin-top: 44px; }
.inv-thanks { font-size: .78rem; font-weight: 600; color: #0f766e; }
.inv-sign-box { width: 180px; text-align: center; }
.inv-sign-line { padding-top: 5px; border-top: 1px solid #273038; font-size: .74rem; font-weight: 600; }
.inv-sign-sub { font-size: .69rem; color: #64727d; }

/* light, compact look */
.inv-banner { background: #fff; color: #1f2933; border-top: 6px solid #0f766e; border-bottom: 0; }
.inv-banner-top { padding: 14px 24px 8px; }
.inv-logo { width: 38px; height: 38px; background: #0f766e; color: #fff; }
.inv-brand h1, .inv-banner-title { color: #1f2933; }
.inv-banner-title { font-size: 1.45rem; color: #0f766e; }
.inv-brand p { color: #64727d; }
.inv-contact-strip { justify-content: flex-start; margin: 0 24px; padding: 0 0 10px; border-top: 0; border-bottom: 1px solid #dbe2e7; color: #55636e; }
.inv-contact-strip svg { color: #0f766e; }
.inv-content { padding: 14px 24px 18px; }
.inv-meta-row { margin-bottom: 12px; }
.inv-doc-meta { padding: 6px 12px; background: #f4f7f7; }
.inv-grid-table th { padding: 6px 8px; background: #e6f2f0; color: #0b4f49; }
.inv-grid-table td { padding: 4px 8px; }
.inv-grid-table tbody tr:nth-child(even) td { background: #fff; }
.inv-bottom { margin-top: 10px; }
.inv-totals th { border-bottom: 1px solid #0f766e; }
.inv-totals td { padding: 3px 8px; }
.inv-totals tr.grand td { background: #e6f2f0; color: #0b4f49; }
.inv-totals tbody tr:last-child td { background: #fff; border-bottom: 2px solid #0f766e; }
.inv-footer-row { margin-top: 34px; }

.paper-80mm .inv-banner-top, .paper-80mm .inv-meta-row, .paper-80mm .inv-footer-row { flex-direction: column; align-items: stretch; }
.paper-80mm .inv-banner-top, .paper-80mm .inv-contact-strip, .paper-80mm .inv-content { padding-left: 10px; padding-right: 10px; }
.paper-80mm .inv-banner-title { font-size: 1.2rem; }
.paper-80mm .inv-contact-strip { margin: 0 10px; padding-left: 0; padding-right: 0; }
.paper-80mm .inv-bottom { grid-template-columns: 1fr; }
.paper-80mm .inv-grid-table, .paper-80mm .inv-totals { font-size: .62rem; }
.paper-80mm .inv-grid-table th, .paper-80mm .inv-grid-table td, .paper-80mm .inv-totals td { padding: 4px 2px; }
.paper-80mm .inv-grid-table tr > :first-child { display: none; }
.paper-80mm .inv-grid-table td:nth-child(3) { white-space: normal; }
.paper-80mm .inv-sign-box { width: 100%; margin-top: 24px; }
.rxp-btn:hover:not(:disabled) { background: var(--soft); }
@page { size: A4 portrait; margin: 6mm; }
@media print {
  html, body { margin: 0 !important; padding: 0 !important; width: 100% !important; background: #fff !important; }
  body > *:not(#invoice-modal-portal) { display: none !important; }
  .inv-portal-overlay { position: static !important; display: block !important; padding: 0 !important; background: #fff !important; }
  .inv-portal-modal { width: 100% !important; max-width: 100% !important; max-height: none !important; overflow: visible !important; border-radius: 0 !important; box-shadow: none !important; background: #fff !important; }
  .inv-portal-head { display: none !important; }
  .inv-portal-body { padding: 0 !important; overflow: visible !important; }
  .inv-sheet.paper-a4 { min-height: 280mm; }
  .inv-grid-table tr, .inv-totals, .inv-footer-row { break-inside: avoid; }
}
`;

export default modalCss;