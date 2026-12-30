import { useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import toastr from "toastr";
import {
  BellRing,
  Search,
  RefreshCw,
  Send,
  Trash2,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import {
  listReminderLogs,
  deleteReminderLog,
  runRemindersNow,
} from "../services/reminderService";

const TYPE_LABELS = {
  invoice_due: { label: "វិក្កយបត្រផុតកំណត់", cls: "amber" },
  contract_expiry: { label: "កិច្ចសន្យាផុតកំណត់", cls: "coral" },
  document_expiry: { label: "ឯកសារ/ID ផុតកំណត់", cls: "muted" },
};

const css = `
@import url('https://fonts.googleapis.com/css2?family=Battambang:wght@400;700&display=swap');
.rmx {
  --bg: #f1f8f6; --card: #ffffff; --line: #d9e9e5; --soft: #eaf5f2;
  --section: #f7fbfa; --txt: #12413c; --muted: #6b8a85; --field: #ffffff;
  --teal: #0f766e; --teal-hover: #0b5f58; --teal-soft: #cdebe4;
  --amber: #b7791f; --amber-soft: #fbefd5;
  --coral: #c8483a; --coral-soft: #fbe3df;
  width: 100%; color: var(--txt); text-align: left;
  font-family: 'Khmer OS Battambang', 'Battambang', system-ui, sans-serif;
}
.rmx.dark {
  --bg: #122825; --card: #15302c; --line: #25483f; --soft: #1b3a35;
  --section: #122926; --txt: #e3f3ef; --muted: #8fb0a9; --field: #102824;
  --teal: #5eead4; --teal-hover: #99f6e4; --teal-soft: rgba(94,234,212,.15);
  --amber: #fcd34d; --amber-soft: rgba(252,211,77,.14);
  --coral: #fca5a5; --coral-soft: rgba(252,165,165,.14);
}
.rmx *, .rmx *::before, .rmx *::after { box-sizing: border-box; }
.rmx h2, .rmx p { color: var(--txt); margin: 0; }

.rmx-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 14px; }
.rmx-title { display: flex; align-items: center; gap: 11px; }
.rmx-title-ico {
  width: 40px; height: 40px; border-radius: 12px; flex: none;
  background: var(--teal-soft); color: var(--teal); display: grid; place-items: center;
}
.rmx-title h2 { font-size: 1.22rem; font-weight: 700; }
.rmx-title p { margin-top: 2px; font-size: .82rem; color: var(--muted); }

.rmx-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-bottom: 14px; }
.rmx-box {
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  padding: 14px 16px; box-shadow: 0 1px 3px rgba(18,65,60,.04);
}
.rmx-box span { display: block; font-size: .79rem; color: var(--muted); }
.rmx-box b { display: block; font-size: 1.2rem; margin-top: 4px; color: var(--txt); }

.rmx-filters { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; align-items: center; }
.rmx-search { position: relative; flex: 1 1 240px; }
.rmx-search svg { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--muted); pointer-events: none; }

.rmx-input, .rmx-select {
  height: 38px; border: 1px solid var(--line); border-radius: 10px;
  background: var(--field); color: var(--txt); padding: 0 12px; font: inherit; font-size: .86rem;
}
.rmx-input:focus, .rmx-select:focus { outline: none; border-color: var(--teal); box-shadow: 0 0 0 3px var(--teal-soft); }
.rmx-search .rmx-input { width: 100%; padding-left: 36px; }
.rmx.dark .rmx-input, .rmx.dark .rmx-select { color-scheme: dark; }

.rmx-btn {
  height: 38px; padding: 0 14px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--card); color: var(--txt); font: inherit; font-size: .85rem; font-weight: 700;
  display: inline-flex; align-items: center; gap: 6px; cursor: pointer;
}
.rmx-btn:hover:not(:disabled) { background: var(--soft); }
.rmx-btn:disabled { opacity: .6; cursor: not-allowed; }
.rmx-btn.primary { background: var(--teal); border-color: var(--teal); color: #fff; }
.rmx.dark .rmx-btn.primary { color: #06302b; }
.rmx-btn.primary:hover:not(:disabled) { background: var(--teal-hover); }
.rmx-spin { animation: rmx-rot 1s linear infinite; }
@keyframes rmx-rot { to { transform: rotate(360deg); } }

.rmx-card { background: var(--card); border: 1px solid var(--line); border-radius: 14px; overflow: hidden; }
.rmx-scroll { width: 100%; overflow-x: auto; }
.rmx table { width: 100%; border-collapse: separate; border-spacing: 0; min-width: 920px; font-size: .85rem; }
.rmx th {
  padding: 12px 13px; background: var(--soft); color: var(--muted); font-size: .78rem;
  font-weight: 700; text-align: left; border-bottom: 1px solid var(--line); white-space: nowrap;
}
.rmx td {
  padding: 10px 13px; border-bottom: 1px solid var(--line);
  vertical-align: middle; background: var(--card);
}
.rmx tbody tr:last-child td { border-bottom: 0; }
.rmx tbody tr:hover td { background: var(--soft); }
.rmx .num { text-align: right; white-space: nowrap; }
.rmx-sub { display: block; font-size: .74rem; color: var(--muted); margin-top: 2px; }
.rmx-msg { max-width: 300px; white-space: pre-line; font-size: .8rem; line-height: 1.45; }

.rmx-badge { display: inline-flex; align-items: center; gap: 4px; padding: 3px 10px; border-radius: 999px; font-size: .75rem; font-weight: 700; white-space: nowrap; }
.rmx-badge.ok { background: var(--teal-soft); color: var(--teal); }
.rmx-badge.amber { background: var(--amber-soft); color: var(--amber); }
.rmx-badge.coral { background: var(--coral-soft); color: var(--coral); }
.rmx-badge.muted { background: var(--soft); color: var(--muted); }

.rmx-icon-btn {
  width: 32px; height: 32px; border-radius: 8px; border: 1px solid var(--line);
  background: var(--card); color: var(--muted); display: inline-grid; place-items: center; cursor: pointer;
}
.rmx-icon-btn.danger:hover { border-color: var(--coral); color: var(--coral); background: var(--coral-soft); }
.rmx-foot-bar {
  display: flex; justify-content: space-between; padding: 9px 14px;
  font-size: .8rem; color: var(--muted); background: var(--section); border-top: 1px solid var(--line);
}
@media (max-width: 980px) { .rmx-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 640px) { .rmx-stats { grid-template-columns: 1fr; } }
`;

export default function RemindersPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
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

  async function loadLogs() {
    setLoading(true);
    try {
      const res = await listReminderLogs();
      const data = res?.data?.data ?? res?.data ?? [];
      setRows(Array.isArray(data) ? data : []);
    } catch (err) {
      toastr.error(
        err?.response?.data?.message || "មិនអាចទាញទិន្នន័យ Reminder បានទេ",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadLogs();
  }, []);

  const filteredRows = useMemo(() => {
    const kw = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (typeFilter && r.reminder_type !== typeFilter) return false;
      if (statusFilter && r.status !== statusFilter) return false;
      if (!kw) return true;
      return (
        String(r.tenant_name || "")
          .toLowerCase()
          .includes(kw) ||
        String(r.message || "")
          .toLowerCase()
          .includes(kw) ||
        String(r.error_message || "")
          .toLowerCase()
          .includes(kw) ||
        String(r.ref_id || "").includes(kw)
      );
    });
  }, [rows, search, typeFilter, statusFilter]);

  const stats = useMemo(() => {
    let sent = 0;
    let failed = 0;
    const today = new Date().toISOString().slice(0, 10);
    let todayCount = 0;
    rows.forEach((r) => {
      if (r.status === "sent") sent++;
      if (r.status === "failed") failed++;
      if (String(r.sent_date || "").slice(0, 10) === today) todayCount++;
    });
    return { total: rows.length, sent, failed, todayCount };
  }, [rows]);

  async function handleRunNow() {
    const confirm = await Swal.fire({
      icon: "question",
      title: "ផ្ញើការរំលឹកឥឡូវនេះ?",
      text: "ប្រព័ន្ធនឹងត្រួតពិនិត្យវិក្កយបត្រ និងឯកសារជិតផុតកំណត់ ហើយផ្ញើតាម Telegram។",
      showCancelButton: true,
      confirmButtonText: "ផ្ញើឥឡូវនេះ",
      cancelButtonText: "បោះបង់",
      confirmButtonColor: "#0f766e",
    });
    if (!confirm.isConfirmed) return;

    setRunning(true);
    try {
      const res = await runRemindersNow();
      const result = res?.data?.data || {};
      toastr.success(
        `ផ្ញើជោគជ័យ: ${result.sentCount ?? 0} | បរាជ័យ: ${result.failedCount ?? 0}`,
      );
      loadLogs();
    } catch (err) {
      toastr.error(
        err?.response?.data?.message || "មានបញ្ហាក្នុងការផ្ញើ Reminder",
      );
    } finally {
      setRunning(false);
    }
  }

  async function handleDelete(row) {
    const confirm = await Swal.fire({
      icon: "warning",
      title: "លុបកំណត់ត្រា?",
      text: `តើអ្នកពិតជាចង់លុប log #${row.log_id} មែនទេ?`,
      showCancelButton: true,
      confirmButtonText: "លុប",
      cancelButtonText: "បោះបង់",
      confirmButtonColor: "#c8483a",
      cancelButtonColor: "#0f766e",
    });
    if (!confirm.isConfirmed) return;

    try {
      await deleteReminderLog(row.log_id);
      toastr.success("លុបបានជោគជ័យ");
      loadLogs();
    } catch (err) {
      toastr.error(err?.response?.data?.message || "មិនអាចលុបបានទេ");
    }
  }

  return (
    <div className={`rmx ${isDark ? "dark" : ""}`}>
      <style>{css}</style>

      {/* Header */}
      <div className="rmx-head">
        <div className="rmx-title">
          <span className="rmx-title-ico">
            <BellRing size={20} strokeWidth={1.9} />
          </span>
          <div>
            <h2>ការរំលឹកស្វ័យប្រវត្តិ (Telegram)</h2>
            <p>តាមដានប្រវត្តិផ្ញើសាររំលឹកវិក្កយបត្រ និងឯកសារជិតផុតកំណត់</p>
          </div>
        </div>
        <button
          className="rmx-btn primary"
          onClick={handleRunNow}
          disabled={running}
        >
          <Send size={15} className={running ? "rmx-spin" : ""} />
          <span>{running ? "កំពុងផ្ញើ..." : "ផ្ញើឥឡូវនេះ"}</span>
        </button>
      </div>

      {/* Stats */}
      <div className="rmx-stats">
        <div className="rmx-box">
          <span>សរុបទាំងអស់</span>
          <b>{loading ? "..." : stats.total}</b>
        </div>
        <div className="rmx-box">
          <span>ផ្ញើថ្ងៃនេះ</span>
          <b>{loading ? "..." : stats.todayCount}</b>
        </div>
        <div className="rmx-box">
          <span>ផ្ញើជោគជ័យ</span>
          <b style={{ color: "var(--teal)" }}>{loading ? "..." : stats.sent}</b>
        </div>
        <div className="rmx-box">
          <span>ផ្ញើបរាជ័យ</span>
          <b style={{ color: "var(--coral)" }}>
            {loading ? "..." : stats.failed}
          </b>
        </div>
      </div>

      {/* Filters */}
      <div className="rmx-filters">
        <div className="rmx-search">
          <Search size={15} />
          <input
            className="rmx-input"
            placeholder="ស្វែងរកឈ្មោះអ្នកជួល ឬសារ..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="rmx-select"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
        >
          <option value="">គ្រប់ប្រភេទ</option>
          <option value="invoice_due">វិក្កយបត្រផុតកំណត់</option>
          <option value="contract_expiry">កិច្ចសន្យាផុតកំណត់</option>
          <option value="document_expiry">ឯកសារ/ID ផុតកំណត់</option>
        </select>
        <select
          className="rmx-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">គ្រប់ស្ថានភាព</option>
          <option value="sent">ជោគជ័យ</option>
          <option value="failed">បរាជ័យ</option>
        </select>
        <button className="rmx-btn" onClick={loadLogs} disabled={loading}>
          <RefreshCw size={14} className={loading ? "rmx-spin" : ""} />
          <span>ផ្ទុកឡើងវិញ</span>
        </button>
      </div>

      {/* Table */}
      <div className="rmx-card">
        <div className="rmx-scroll">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>អ្នកជួល</th>
                <th>ប្រភេទ</th>
                <th>សារ</th>
                <th>កាលបរិច្ឆេទ</th>
                <th>ស្ថានភាព</th>
                <th className="num">សកម្មភាព</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((r) => {
                const tInfo = TYPE_LABELS[r.reminder_type] || {
                  label: r.reminder_type,
                  cls: "muted",
                };
                return (
                  <tr key={r.log_id}>
                    <td style={{ color: "var(--muted)" }}>#{r.log_id}</td>
                    <td>
                      <b>{r.tenant_name || `Tenant #${r.tenant_id}`}</b>
                      <span className="rmx-sub">
                        {r.tenant_telegram ||
                          r.telegram_chat_id ||
                          r.tenant_phone ||
                          "-"}
                      </span>
                    </td>
                    <td>
                      <span className={`rmx-badge ${tInfo.cls}`}>
                        {tInfo.label}
                      </span>
                      <span className="rmx-sub">Ref #{r.ref_id}</span>
                    </td>
                    <td>
                      <div className="rmx-msg">
                        {String(r.message || "").replace(/<[^>]+>/g, "")}
                      </div>
                      {r.error_message && (
                        <span
                          className="rmx-sub"
                          style={{ color: "var(--coral)" }}
                        >
                          {r.error_message}
                        </span>
                      )}
                    </td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      {r.sent_date ? String(r.sent_date).slice(0, 10) : "-"}
                      <span className="rmx-sub">{r.channel}</span>
                    </td>
                    <td>
                      {r.status === "sent" ? (
                        <span className="rmx-badge ok">
                          <CheckCircle2 size={13} /> ជោគជ័យ
                        </span>
                      ) : (
                        <span className="rmx-badge coral">
                          <XCircle size={13} /> បរាជ័យ
                        </span>
                      )}
                    </td>
                    <td className="num">
                      <button
                        className="rmx-icon-btn danger"
                        title="លុប"
                        onClick={() => handleDelete(r)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {!loading && filteredRows.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    style={{
                      textAlign: "center",
                      padding: 30,
                      color: "var(--muted)",
                    }}
                  >
                    មិនទាន់មានប្រវត្តិផ្ញើសាររំលឹកនៅឡើយទេ
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="rmx-foot-bar">
          <span>
            {filteredRows.length} / {rows.length}
          </span>
          <span>Telegram Automated Reminders</span>
        </div>
      </div>
    </div>
  );
}
