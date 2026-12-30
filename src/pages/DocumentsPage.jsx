import { useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import toastr from "toastr";
import {
  FileText,
  Search,
  RefreshCw,
  Plus,
  Trash2,
  Pencil,
  ExternalLink,
  X,
  Upload,
  DoorOpen,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import {
  listDocuments,
  createDocument,
  updateDocument,
  deleteDocument,
} from "../services/documentService";
import { listTenants } from "../services/tenantService";
import { listContracts } from "../services/contractService";
import { resolveFileUrl } from "../api/axiosClient";
import { useTranslate } from "../utils/translate";

const EMPTY_FORM = {
  tenant_id: "",
  contract_id: "",
  doc_type: "id_card",
  doc_number: "",
  title: "",
  expiry_date: "",
  notes: "",
  file: null,
};

function getExpiryMeta(expiryDate, td) {
  if (!expiryDate)
    return { key: "none", label: td.status.noExpiry, cls: "muted" };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const exp = new Date(expiryDate);
  exp.setHours(0, 0, 0, 0);
  const diffDays = Math.ceil((exp - today) / (1000 * 60 * 60 * 24));
  if (diffDays < 0)
    return { key: "expired", label: td.status.expired, cls: "coral" };
  if (diffDays <= 30)
    return {
      key: "expiring",
      label: `${td.status.expiring} (${diffDays}d)`,
      cls: "amber",
    };
  return { key: "valid", label: td.status.valid, cls: "ok" };
}

const css = `
@import url('https://fonts.googleapis.com/css2?family=Battambang:wght@400;700&display=swap');
.dcx {
  --bg: #f1f8f6; --card: #ffffff; --line: #d9e9e5; --soft: #eaf5f2;
  --section: #f7fbfa; --txt: #12413c; --muted: #6b8a85; --field: #ffffff;
  --teal: #0f766e; --teal-hover: #0b5f58; --teal-soft: #cdebe4;
  --amber: #b7791f; --amber-soft: #fbefd5;
  --coral: #c8483a; --coral-soft: #fbe3df;
  width: 100%; color: var(--txt); text-align: left;
  font-family: 'Khmer OS Battambang', 'Battambang', system-ui, sans-serif;
}
.dcx.dark {
  --bg: #122825; --card: #15302c; --line: #25483f; --soft: #1b3a35;
  --section: #122926; --txt: #e3f3ef; --muted: #8fb0a9; --field: #102824;
  --teal: #5eead4; --teal-hover: #99f6e4; --teal-soft: rgba(94,234,212,.15);
  --amber: #fcd34d; --amber-soft: rgba(252,211,77,.14);
  --coral: #fca5a5; --coral-soft: rgba(252,165,165,.14);
}
.dcx *, .dcx *::before, .dcx *::after { box-sizing: border-box; }
.dcx h2, .dcx h3, .dcx p, .dcx label { color: var(--txt); margin: 0; }

.dcx-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 14px; }
.dcx-title { display: flex; align-items: center; gap: 11px; }
.dcx-title-ico {
  width: 40px; height: 40px; border-radius: 12px; flex: none;
  background: var(--teal-soft); color: var(--teal); display: grid; place-items: center;
}
.dcx-title h2 { font-size: 1.22rem; font-weight: 700; }
.dcx-title p { margin-top: 2px; font-size: .82rem; color: var(--muted); }

.dcx-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-bottom: 14px; }
.dcx-box {
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  padding: 14px 16px; box-shadow: 0 1px 3px rgba(18,65,60,.04);
}
.dcx-box span { display: block; font-size: .79rem; color: var(--muted); }
.dcx-box b { display: block; font-size: 1.2rem; margin-top: 4px; color: var(--txt); }

.dcx-filters { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; align-items: center; }
.dcx-search { position: relative; flex: 1 1 240px; }
.dcx-search svg { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--muted); pointer-events: none; }

.dcx-input, .dcx-select {
  height: 38px; border: 1px solid var(--line); border-radius: 10px;
  background: var(--field); color: var(--txt); padding: 0 12px; font: inherit; font-size: .86rem;
}
.dcx-input:focus, .dcx-select:focus { outline: none; border-color: var(--teal); box-shadow: 0 0 0 3px var(--teal-soft); }
.dcx-search .dcx-input { width: 100%; padding-left: 36px; }
.dcx.dark .dcx-input, .dcx.dark .dcx-select { color-scheme: dark; }

.dcx-btn {
  height: 38px; padding: 0 14px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--card); color: var(--txt); font: inherit; font-size: .85rem; font-weight: 700;
  display: inline-flex; align-items: center; gap: 6px; cursor: pointer;
}
.dcx-btn:hover:not(:disabled) { background: var(--soft); }
.dcx-btn.primary { background: var(--teal); border-color: var(--teal); color: #fff; }
.dcx.dark .dcx-btn.primary { color: #06302b; }
.dcx-btn.primary:hover:not(:disabled) { background: var(--teal-hover); }
.dcx-spin { animation: dcx-rot 1s linear infinite; }
@keyframes dcx-rot { to { transform: rotate(360deg); } }

.dcx-card { background: var(--card); border: 1px solid var(--line); border-radius: 14px; overflow: hidden; }
.dcx-scroll { width: 100%; overflow-x: auto; }
.dcx table { width: 100%; border-collapse: separate; border-spacing: 0; min-width: 920px; font-size: .85rem; }
.dcx th {
  padding: 12px 13px; background: var(--soft); color: var(--muted); font-size: .78rem;
  font-weight: 700; text-align: left; border-bottom: 1px solid var(--line); white-space: nowrap;
}
.dcx th.sortable { cursor: pointer; user-select: none; }
.dcx th.sortable:hover, .dcx th.sortable.sorted { color: var(--teal); background: var(--teal-soft); }
.dcx-th-in { display: inline-flex; align-items: center; gap: 4px; }
.dcx td {
  padding: 10px 13px; border-bottom: 1px solid var(--line);
  vertical-align: middle; white-space: nowrap; background: var(--card);
}
.dcx tbody tr:last-child td { border-bottom: 0; }
.dcx tbody tr:hover td { background: var(--soft); }
.dcx .num { text-align: right; }
.dcx-sub { display: block; font-size: .74rem; color: var(--muted); margin-top: 1px; }

.dcx-badge { display: inline-flex; align-items: center; padding: 3px 10px; border-radius: 999px; font-size: .76rem; font-weight: 700; }
.dcx-badge.ok { background: var(--teal-soft); color: var(--teal); }
.dcx-badge.amber { background: var(--amber-soft); color: var(--amber); }
.dcx-badge.coral { background: var(--coral-soft); color: var(--coral); }
.dcx-badge.muted { background: var(--soft); color: var(--muted); }

.dcx-actions { display: inline-flex; gap: 6px; }
.dcx-icon-btn {
  width: 32px; height: 32px; border-radius: 8px; border: 1px solid var(--line);
  background: var(--card); color: var(--muted); display: inline-grid; place-items: center; cursor: pointer;
  text-decoration: none;
}
.dcx-icon-btn:hover { border-color: var(--teal); color: var(--teal); background: var(--teal-soft); }
.dcx-icon-btn.danger:hover { border-color: var(--coral); color: var(--coral); background: var(--coral-soft); }
.dcx-foot-bar {
  display: flex; justify-content: space-between; padding: 9px 14px;
  font-size: .8rem; color: var(--muted); background: var(--section); border-top: 1px solid var(--line);
}

.dcx-overlay {
  position: fixed; inset: 0; z-index: 60; background: rgba(10, 40, 36, .48);
  backdrop-filter: blur(3px); display: grid; place-items: center; padding: 16px;
}
.dcx-modal {
  width: 100%; max-width: 560px; max-height: calc(100vh - 32px); overflow-y: auto;
  background: var(--card); border: 1px solid var(--line); border-radius: 16px; padding: 18px 20px;
}
.dcx-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.dcx-field label { display: block; margin-bottom: 5px; font-size: .8rem; font-weight: 700; color: var(--muted); }
.dcx-field .dcx-input, .dcx-field .dcx-select { width: 100%; }
.dcx-file-box {
  display: flex; align-items: center; gap: 10px; padding: 10px 12px;
  border: 1px dashed var(--teal); border-radius: 10px; background: var(--section);
  font-size: .84rem; color: var(--muted); cursor: pointer;
}
@media (max-width: 980px) { .dcx-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 640px) { .dcx-stats, .dcx-grid-2 { grid-template-columns: 1fr; } }
`;

export default function DocumentsPage() {
  const { lang, p: td } = useTranslate("documents");
  const isEn = lang === "en";

  const [rows, setRows] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [expiryFilter, setExpiryFilter] = useState("");
  const [sort, setSort] = useState({ key: "room", dir: "asc" });
  const [isDark, setIsDark] = useState(() =>
    document.documentElement.classList.contains("dark"),
  );

  const [showModal, setShowModal] = useState(false);
  const [editingRow, setEditingRow] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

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

  async function loadAll() {
    setLoading(true);
    try {
      const [docRes, tenRes, conRes] = await Promise.allSettled([
        listDocuments(),
        listTenants(),
        listContracts(),
      ]);
      const docs =
        docRes.status === "fulfilled"
          ? (docRes.value?.data?.data ?? docRes.value?.data ?? [])
          : [];
      const tens =
        tenRes.status === "fulfilled"
          ? (tenRes.value?.data?.data ?? tenRes.value?.data ?? [])
          : [];
      const cons =
        conRes.status === "fulfilled"
          ? (conRes.value?.data?.data ?? conRes.value?.data ?? [])
          : [];
      setRows(Array.isArray(docs) ? docs : []);
      setTenants(Array.isArray(tens) ? tens : []);
      setContracts(Array.isArray(cons) ? cons : []);
    } catch (err) {
      toastr.error(err?.response?.data?.message || td.messages.loadError);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  const tenantMap = useMemo(() => {
    const map = new Map();
    tenants.forEach((t) => {
      const id = Number(t.tenant_id ?? t.id);
      if (!Number.isNaN(id)) map.set(id, t);
    });
    return map;
  }, [tenants]);

  const contractMap = useMemo(() => {
    const map = new Map();
    contracts.forEach((c) => {
      const id = Number(c.contract_id ?? c.id);
      if (!Number.isNaN(id)) map.set(id, c);
    });
    return map;
  }, [contracts]);

  function getTenantName(tenantId) {
    const t = tenantMap.get(Number(tenantId));
    if (!t) return "-";
    return t.full_name || t.name_kh || t.name_en || "-";
  }

  function getRoomNumber(contractId) {
    const c = contractMap.get(Number(contractId));
    return c?.room_number || "-";
  }

  function toggleSort(key) {
    setSort((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === "asc" ? "desc" : "asc" }
        : { key, dir: "asc" },
    );
  }

  function renderSortIcon(key) {
    if (sort.key !== key) return <ArrowUpDown size={13} style={{ opacity: 0.55 }} />;
    return sort.dir === "asc" ? <ArrowUp size={13} /> : <ArrowDown size={13} />;
  }

  const filteredRows = useMemo(() => {
    const kw = search.trim().toLowerCase();
    const list = rows.filter((r) => {
      if (typeFilter && r.doc_type !== typeFilter) return false;
      const meta = getExpiryMeta(r.expiry_date, td);
      if (expiryFilter === "expiring" && meta.key !== "expiring") return false;
      if (expiryFilter === "expired" && meta.key !== "expired") return false;
      if (!kw) return true;
      const tenantName = getTenantName(r.tenant_id).toLowerCase();
      const roomNo = getRoomNumber(r.contract_id).toLowerCase();
      return (
        String(r.doc_number || "")
          .toLowerCase()
          .includes(kw) ||
        String(r.title || "")
          .toLowerCase()
          .includes(kw) ||
        String(r.file_name || "")
          .toLowerCase()
          .includes(kw) ||
        tenantName.includes(kw) ||
        roomNo.includes(kw)
      );
    });

    const mult = sort.dir === "asc" ? 1 : -1;
    const getSortVal = (r) => {
      switch (sort.key) {
        case "room":
          return getRoomNumber(r.contract_id);
        case "tenant":
          return getTenantName(r.tenant_id);
        case "doc_type":
          return td.types[r.doc_type] || r.doc_type || "";
        case "doc_number":
          return String(r.doc_number || "");
        case "title":
          return String(r.title || r.file_name || "");
        case "expiry_date":
          return r.expiry_date ? String(r.expiry_date).slice(0, 10) : "9999-12-31";
        case "status":
          return getExpiryMeta(r.expiry_date, td).label;
        default:
          return String(r.document_id || "");
      }
    };

    return [...list].sort(
      (a, b) =>
        String(getSortVal(a)).localeCompare(String(getSortVal(b)), undefined, {
          numeric: true,
          sensitivity: "base",
        }) * mult,
    );
  }, [rows, search, typeFilter, expiryFilter, sort, tenantMap, contractMap, td]);

  const stats = useMemo(() => {
    let idPassport = 0;
    let expiringSoon = 0;
    let expired = 0;
    rows.forEach((r) => {
      if (r.doc_type === "id_card" || r.doc_type === "passport") idPassport++;
      const m = getExpiryMeta(r.expiry_date, td);
      if (m.key === "expiring") expiringSoon++;
      if (m.key === "expired") expired++;
    });
    return { total: rows.length, idPassport, expiringSoon, expired };
  }, [rows, td]);

  function openCreate() {
    setEditingRow(null);
    setForm(EMPTY_FORM);
    setShowModal(true);
  }

  function openEdit(row) {
    setEditingRow(row);
    setForm({
      tenant_id: String(row.tenant_id || ""),
      contract_id: row.contract_id ? String(row.contract_id) : "",
      doc_type: row.doc_type || "id_card",
      doc_number: row.doc_number || "",
      title: row.title || "",
      expiry_date: row.expiry_date ? String(row.expiry_date).slice(0, 10) : "",
      notes: row.notes || "",
      file: null,
    });
    setShowModal(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.tenant_id || (!editingRow && !form.file)) {
      toastr.warning(td.messages.requiredError);
      return;
    }

    const fd = new FormData();
    fd.append("tenant_id", form.tenant_id);
    if (form.contract_id) fd.append("contract_id", form.contract_id);
    fd.append("doc_type", form.doc_type);
    fd.append("doc_number", form.doc_number.trim());
    fd.append("title", form.title.trim());
    fd.append("expiry_date", form.expiry_date || "");
    fd.append("notes", form.notes.trim());
    if (form.file) fd.append("file", form.file);

    setSaving(true);
    try {
      if (editingRow) {
        await updateDocument(editingRow.document_id, fd);
        toastr.success(td.messages.updated);
      } else {
        await createDocument(fd);
        toastr.success(td.messages.created);
      }
      setShowModal(false);
      setForm(EMPTY_FORM);
      loadAll();
    } catch (err) {
      toastr.error(err?.response?.data?.message || td.messages.saveError);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(row) {
    const confirm = await Swal.fire({
      icon: "warning",
      title: td.messages.deleteTitle,
      text: td.messages.deleteConfirm.replace(
        "{id}",
        row.title || row.file_name || getTenantName(row.tenant_id),
      ),
      showCancelButton: true,
      confirmButtonText: td.messages.confirmBtn,
      cancelButtonText: td.actions.cancel,
      confirmButtonColor: "#c8483a",
      cancelButtonColor: "#0f766e",
    });
    if (!confirm.isConfirmed) return;

    try {
      await deleteDocument(row.document_id);
      toastr.success(td.messages.deleted);
      loadAll();
    } catch (err) {
      toastr.error(err?.response?.data?.message || td.messages.deleteError);
    }
  }

  const columns = [
    ["room", isEn ? "Room" : "បន្ទប់"],
    ["tenant", td.table.tenant],
    ["doc_type", td.table.type],
    ["doc_number", td.table.docNumber],
    ["title", td.table.title],
    ["expiry_date", td.table.expiryDate],
    ["status", td.table.status],
  ];

  return (
    <div className={`dcx ${isDark ? "dark" : ""}`}>
      <style>{css}</style>

      {/* Header */}
      <div className="dcx-head">
        <div className="dcx-title">
          <span className="dcx-title-ico">
            <FileText size={20} strokeWidth={1.9} />
          </span>
          <div>
            <h2>{td.title}</h2>
            <p>{td.subtitle}</p>
          </div>
        </div>
        <button className="dcx-btn primary" onClick={openCreate}>
          <Plus size={16} />
          <span>{td.addBtn}</span>
        </button>
      </div>

      {/* Stats */}
      <div className="dcx-stats">
        <div className="dcx-box">
          <span>{td.stats.total}</span>
          <b>{loading ? "..." : stats.total}</b>
        </div>
        <div className="dcx-box">
          <span>{td.stats.idPassport}</span>
          <b>{loading ? "..." : stats.idPassport}</b>
        </div>
        <div className="dcx-box">
          <span>{td.stats.expiringSoon}</span>
          <b style={{ color: "var(--amber)" }}>
            {loading ? "..." : stats.expiringSoon}
          </b>
        </div>
        <div className="dcx-box">
          <span>{td.stats.expired}</span>
          <b style={{ color: "var(--coral)" }}>
            {loading ? "..." : stats.expired}
          </b>
        </div>
      </div>

      {/* Filters */}
      <div className="dcx-filters">
        <div className="dcx-search">
          <Search size={15} />
          <input
            className="dcx-input"
            placeholder={td.searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="dcx-select"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
        >
          <option value="">{td.allTypes}</option>
          <option value="id_card">{td.types.id_card}</option>
          <option value="passport">{td.types.passport}</option>
          <option value="contract_pdf">{td.types.contract_pdf}</option>
          <option value="other">{td.types.other}</option>
        </select>
        <select
          className="dcx-select"
          value={expiryFilter}
          onChange={(e) => setExpiryFilter(e.target.value)}
        >
          <option value="">{td.allExpiry}</option>
          <option value="expiring">{td.expiring30}</option>
          <option value="expired">{td.expiredOnly}</option>
        </select>
        <button className="dcx-btn" onClick={loadAll} disabled={loading}>
          <RefreshCw size={14} className={loading ? "dcx-spin" : ""} />
          <span>{td.actions.refresh}</span>
        </button>
      </div>

      {/* Table */}
      <div className="dcx-card">
        <div className="dcx-scroll">
          <table>
            <thead>
              <tr>
                {columns.map(([key, label]) => (
                  <th
                    key={key}
                    className={`sortable ${sort.key === key ? "sorted" : ""}`}
                    onClick={() => toggleSort(key)}
                  >
                    <span className="dcx-th-in">
                      {label} {renderSortIcon(key)}
                    </span>
                  </th>
                ))}
                <th className="num">{td.table.actions}</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((r) => {
                const expMeta = getExpiryMeta(r.expiry_date, td);
                return (
                  <tr key={r.document_id}>
                    <td>
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          fontWeight: 700,
                        }}
                      >
                        <DoorOpen size={14} style={{ color: "var(--teal)" }} />
                        {getRoomNumber(r.contract_id)}
                      </span>
                    </td>
                    <td>
                      <b>{getTenantName(r.tenant_id)}</b>
                    </td>
                    <td>{td.types[r.doc_type] || r.doc_type}</td>
                    <td>{r.doc_number || "-"}</td>
                    <td>
                      <span>{r.title || r.file_name || "-"}</span>
                      {r.file_name && r.title && (
                        <span className="dcx-sub">{r.file_name}</span>
                      )}
                    </td>
                    <td>
                      {r.expiry_date ? String(r.expiry_date).slice(0, 10) : "-"}
                    </td>
                    <td>
                      <span className={`dcx-badge ${expMeta.cls}`}>
                        {expMeta.label}
                      </span>
                    </td>
                    <td className="num">
                      <div className="dcx-actions">
                        <a
                          className="dcx-icon-btn"
                          href={resolveFileUrl(r.file_url)}
                          target="_blank"
                          rel="noreferrer"
                          title={td.actions.view}
                        >
                          <ExternalLink size={14} />
                        </a>
                        <button
                          className="dcx-icon-btn"
                          title={td.actions.edit}
                          onClick={() => openEdit(r)}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          className="dcx-icon-btn danger"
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
                    colSpan={8}
                    style={{
                      textAlign: "center",
                      padding: 30,
                      color: "var(--muted)",
                    }}
                  >
                    {td.empty}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="dcx-foot-bar">
          <span>
            {filteredRows.length} / {rows.length}
          </span>
          <span>{td.scrollHint}</span>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div
          className="dcx-overlay"
          onMouseDown={(e) =>
            e.target === e.currentTarget && setShowModal(false)
          }
        >
          <form className="dcx-modal" onSubmit={handleSubmit}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 14,
              }}
            >
              <h3>{editingRow ? td.editTitle : td.addTitle}</h3>
              <button
                type="button"
                className="dcx-icon-btn"
                onClick={() => setShowModal(false)}
              >
                <X size={15} />
              </button>
            </div>

            <div className="dcx-grid-2">
              <div className="dcx-field">
                <label>{td.fields.tenant} *</label>
                <select
                  className="dcx-select"
                  required
                  value={form.tenant_id}
                  onChange={(e) =>
                    setForm({ ...form, tenant_id: e.target.value })
                  }
                >
                  <option value="">{td.placeholders.selectTenant}</option>
                  {tenants.map((t) => {
                    const id = String(t.tenant_id ?? t.id);
                    const name =
                      t.full_name || t.name_kh || t.name_en || `#${id}`;
                    return (
                      <option key={id} value={id}>
                        {name}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="dcx-field">
                <label>{td.fields.contract}</label>
                <select
                  className="dcx-select"
                  value={form.contract_id}
                  onChange={(e) =>
                    setForm({ ...form, contract_id: e.target.value })
                  }
                >
                  <option value="">{td.placeholders.noContract}</option>
                  {contracts.map((c) => {
                    const id = String(c.contract_id ?? c.id);
                    const label = [
                      c.room_number || null,
                      c.tenant_name || c.full_name || null,
                    ]
                      .filter(Boolean)
                      .join(" - ");
                    return (
                      <option key={id} value={id}>
                        {label || id}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="dcx-field">
                <label>{td.fields.docType}</label>
                <select
                  className="dcx-select"
                  value={form.doc_type}
                  onChange={(e) =>
                    setForm({ ...form, doc_type: e.target.value })
                  }
                >
                  <option value="id_card">{td.types.id_card}</option>
                  <option value="passport">{td.types.passport}</option>
                  <option value="contract_pdf">{td.types.contract_pdf}</option>
                  <option value="other">{td.types.other}</option>
                </select>
              </div>

              <div className="dcx-field">
                <label>{td.fields.docNumber}</label>
                <input
                  className="dcx-input"
                  placeholder={td.placeholders.docNumber}
                  value={form.doc_number}
                  onChange={(e) =>
                    setForm({ ...form, doc_number: e.target.value })
                  }
                />
              </div>

              <div className="dcx-field">
                <label>{td.fields.title}</label>
                <input
                  className="dcx-input"
                  placeholder={td.placeholders.title}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </div>

              <div className="dcx-field">
                <label>{td.fields.expiryDate}</label>
                <input
                  className="dcx-input"
                  type="date"
                  value={form.expiry_date}
                  onChange={(e) =>
                    setForm({ ...form, expiry_date: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="dcx-field" style={{ marginTop: 12 }}>
              <label>
                {td.fields.file} {!editingRow ? "*" : ""}
              </label>
              <label className="dcx-file-box">
                <Upload size={16} />
                <span>
                  {form.file
                    ? form.file.name
                    : editingRow?.file_name || "JPG, PNG, PDF (max 10MB)"}
                </span>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  style={{ display: "none" }}
                  onChange={(e) =>
                    setForm({ ...form, file: e.target.files?.[0] || null })
                  }
                />
              </label>
            </div>

            <div className="dcx-field" style={{ marginTop: 12 }}>
              <label>{td.fields.notes}</label>
              <textarea
                className="dcx-input"
                style={{ height: 68, paddingTop: 8 }}
                placeholder={td.placeholders.notes}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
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
                className="dcx-btn"
                onClick={() => setShowModal(false)}
              >
                {td.actions.cancel}
              </button>
              <button
                type="submit"
                className="dcx-btn primary"
                disabled={saving}
              >
                {saving
                  ? td.actions.saving
                  : editingRow
                    ? td.updateBtn
                    : td.saveBtn}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}