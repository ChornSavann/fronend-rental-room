import { useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import toastr from "toastr";
import {
  Layers,
  Plus,
  Pencil,
  Trash2,
  Search,
  RefreshCw,
  X,
  DollarSign,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import {
  listRoomTypes,
  createRoomType,
  updateRoomType,
  deleteRoomType,
} from "../services/roomTypeService";
import { useTranslate } from "../utils/translate";

function formatMoney(v) {
  return `$${Number(v || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function safeText(val, fallback = "-") {
  if (val === null || val === undefined || val === "") return fallback;
  return String(val);
}

const css = `
.rtp {
  --bg: #f1f8f6; --card: #ffffff; --line: #d9e9e5; --soft: #eaf5f2;
  --txt: #12413c; --muted: #6b8a85; --field: #ffffff;
  --teal: #0f766e; --teal-hover: #0b5f58; --teal-soft: #cdebe4;
  --sky: #0e7490; --sky-soft: #d3eef5;
  --amber: #b7791f; --amber-soft: #fbefd5;
  --coral: #c8483a; --coral-soft: #fbe3df;
  width: 100%; color: var(--txt); text-align: left;
  font-family: 'Kantumruy Pro', system-ui, sans-serif;
}
.rtp.dark {
  --bg: #122825; --card: #15302c; --line: #25483f; --soft: #1b3a35;
  --txt: #e3f3ef; --muted: #8fb0a9; --field: #102824;
  --teal: #5eead4; --teal-hover: #99f6e4; --teal-soft: rgba(94,234,212,.15);
  --sky: #67e8f9; --sky-soft: rgba(103,232,249,.14);
  --amber: #fcd34d; --amber-soft: rgba(252,211,77,.14);
  --coral: #fca5a5; --coral-soft: rgba(252,165,165,.14);
}
.rtp *, .rtp *::before, .rtp *::after { box-sizing: border-box; }
.rtp h2, .rtp h3, .rtp p, .rtp label { color: var(--txt); margin: 0; text-align: left; }

/* header */
.rtp-head {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
  gap: 10px; margin-bottom: 14px;
}
.rtp-title { display: flex; align-items: center; gap: 11px; }
.rtp-title-ico {
  width: 38px; height: 38px; border-radius: 11px; flex: none;
  background: var(--teal-soft); color: var(--teal); display: grid; place-items: center;
}
.rtp-title h2 { font-size: 1.2rem; font-weight: 700; line-height: 1.3; }
.rtp-title p { margin-top: 2px; font-size: .82rem; color: var(--muted); }

/* stats */
.rtp-stats {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px; margin-bottom: 14px;
}
.rtp-box {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 14px 16px; min-width: 0;
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  box-shadow: 0 1px 2px rgba(18,65,60,.04);
  transition: border-color .15s ease;
}
.rtp-box:hover { border-color: var(--teal); }
.rtp-box-body { min-width: 0; }
.rtp-box-body span {
  display: block; font-size: .8rem; color: var(--muted); font-weight: 500;
  margin-bottom: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.rtp-box-body b {
  display: block; font-size: 1.2rem; line-height: 1.2; font-weight: 700; color: var(--txt);
}
.rtp-box-ico {
  width: 40px; height: 40px; border-radius: 11px; flex: none;
  display: grid; place-items: center;
}
.rtp-box-ico.teal { background: var(--teal-soft); color: var(--teal); }
.rtp-box-ico.sky { background: var(--sky-soft); color: var(--sky); }
.rtp-box-ico.amber { background: var(--amber-soft); color: var(--amber); }

/* buttons */
.rtp-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  height: 36px; padding: 0 13px; border-radius: 9px; border: 1px solid var(--line);
  background: var(--card); color: var(--txt); font: inherit; font-size: .86rem; font-weight: 600;
  cursor: pointer; transition: background .15s ease, border-color .15s ease;
}
.rtp-btn:hover:not(:disabled) { background: var(--soft); }
.rtp-btn.primary { background: var(--teal); border-color: var(--teal); color: #fff; }
.rtp.dark .rtp-btn.primary { color: #06302b; }
.rtp-btn.primary:hover:not(:disabled) { background: var(--teal-hover); border-color: var(--teal-hover); }
.rtp-btn:disabled { opacity: .6; cursor: default; }
.rtp-btn:focus-visible, .rtp-icon-btn:focus-visible, .rtp-input:focus-visible {
  outline: 2px solid var(--teal); outline-offset: 2px;
}
.rtp-spin { animation: rtp-rot 1s linear infinite; }
@keyframes rtp-rot { to { transform: rotate(360deg); } }

/* filters */
.rtp-filters { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
.rtp-search { position: relative; flex: 1 1 240px; }
.rtp-search svg { position: absolute; left: 11px; top: 50%; transform: translateY(-50%); color: var(--muted); pointer-events: none; }
.rtp-input {
  width: 100%; height: 36px; padding: 0 11px; border-radius: 9px; border: 1px solid var(--line);
  background: var(--field); color: var(--txt); font: inherit; font-size: .88rem;
}
textarea.rtp-input { height: auto; min-height: 82px; padding: 9px 11px; resize: vertical; }
.rtp-search .rtp-input { padding-left: 34px; }
.rtp-input::placeholder { color: var(--muted); }
.rtp.dark .rtp-input { color-scheme: dark; }

/* table */
.rtp-card {
  background: var(--card); border: 1px solid var(--line); border-radius: 12px;
  overflow-x: auto; width: 100%;
}
.rtp table { width: 100%; border-collapse: collapse; font-size: .88rem; min-width: 600px; }
.rtp th {
  text-align: left; padding: 11px 14px; font-weight: 600; font-size: .78rem;
  color: var(--muted); background: var(--soft); white-space: nowrap;
  border-bottom: 1px solid var(--line);
}
.rtp td { padding: 11px 14px; border-bottom: 1px solid var(--line); vertical-align: middle; }
.rtp tbody tr:last-child td { border-bottom: 0; }
.rtp tbody tr:hover td { background: var(--soft); }
.rtp .num { text-align: right; }
.rtp-id { color: var(--muted); font-size: .8rem; }
.rtp-name { font-weight: 700; }
.rtp-desc {
  max-width: 320px; color: var(--muted); font-size: .84rem;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.rtp-price {
  display: inline-block; padding: 3px 10px; border-radius: 999px;
  background: var(--teal-soft); color: var(--teal); font-weight: 700; font-size: .82rem;
}
.rtp-actions { display: inline-flex; gap: 5px; }
.rtp-icon-btn {
  width: 30px; height: 30px; display: grid; place-items: center; border-radius: 8px;
  border: 1px solid var(--line); background: var(--card); color: var(--muted); cursor: pointer;
  transition: background .15s ease, color .15s ease, border-color .15s ease;
}
.rtp-icon-btn:hover { background: var(--soft); color: var(--teal); border-color: var(--teal); }
.rtp-icon-btn.danger:hover { background: var(--coral-soft); color: var(--coral); border-color: var(--coral); }
.rtp-empty { text-align: center; color: var(--muted); padding: 28px 14px !important; font-size: .86rem; }

/* modal */
.rtp-overlay {
  position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; padding: 16px;
  background: rgba(10, 40, 36, .45); backdrop-filter: blur(2px);
}
.rtp-modal {
  width: 100%; max-width: 440px; max-height: calc(100vh - 32px); overflow-y: auto;
  background: var(--card); color: var(--txt); border: 1px solid var(--line);
  border-radius: 14px; padding: 18px 20px; box-shadow: 0 18px 40px rgba(0,0,0,.22);
}
.rtp-modal-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
.rtp-modal-head h3 { font-size: 1.05rem; font-weight: 700; }
.rtp-field { margin-bottom: 12px; }
.rtp-field label { display: block; margin-bottom: 4px; font-size: .82rem; font-weight: 600; color: var(--muted); }
.rtp-foot { display: flex; justify-content: flex-end; gap: 8px; margin-top: 6px; padding-top: 12px; border-top: 1px solid var(--line); }

@media (max-width: 1100px) { .rtp-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 560px) { .rtp-stats { grid-template-columns: 1fr; } }
@media (prefers-reduced-motion: reduce) { .rtp-spin { animation: none; } .rtp-btn, .rtp-icon-btn { transition: none; } }
`;

export default function RoomTypePage() {
  const { t, p } = useTranslate("roomTypes");

  const [roomTypes, setRoomTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [isDark, setIsDark] = useState(() =>
    document.documentElement.classList.contains("dark"),
  );

  const [showModal, setShowModal] = useState(false);
  const [editingType, setEditingType] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    type_name: "",
    base_price: "",
    description: "",
  });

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

  async function fetchData() {
    setLoading(true);
    try {
      const res = await listRoomTypes();
      const list = res?.data ?? res ?? [];
      setRoomTypes(Array.isArray(list) ? list : []);
    } catch (err) {
      toastr.error(err?.message || p.messages.loadError, t("error"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!showModal) return undefined;
    const onKey = (e) => e.key === "Escape" && setShowModal(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showModal]);

  function openCreateModal() {
    setEditingType(null);
    setForm({
      type_name: "",
      base_price: "",
      description: "",
    });
    setShowModal(true);
  }

  function openEditModal(item) {
    setEditingType(item);
    setForm({
      type_name: safeText(item.type_name, ""),
      base_price: item.base_price ?? "",
      description: safeText(item.description, ""),
    });
    setShowModal(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!form.type_name.trim()) {
      toastr.warning(p.messages.nameRequired, p.messages.missingNameTitle);
      return;
    }

    setSubmitting(true);
    const payload = {
      type_name: form.type_name.trim(),
      base_price: Number(form.base_price || 0),
      description: form.description.trim() || null,
    };

    try {
      if (editingType) {
        await updateRoomType(editingType.room_type_id, payload);
        toastr.success(p.messages.updated);
      } else {
        await createRoomType(payload);
        toastr.success(p.messages.created);
      }

      setShowModal(false);
      fetchData();
    } catch (err) {
      toastr.error(
        err?.response?.data?.message || err?.message || p.messages.saveError,
        t("error"),
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(item) {
    const label = safeText(item.type_name, `#${item.room_type_id}`);
    const confirm = await Swal.fire({
      icon: "warning",
      title: t("confirmDelete"),
      text: t("messages.deleteConfirm", { name: label }),
      showCancelButton: true,
      confirmButtonText: t("delete"),
      cancelButtonText: t("cancel"),
      confirmButtonColor: "#c8483a",
      cancelButtonColor: "#0f766e",
    });

    if (!confirm.isConfirmed) return;

    try {
      await deleteRoomType(item.room_type_id);
      toastr.success(p.messages.deleted);
      fetchData();
    } catch (err) {
      toastr.error(
        err?.response?.data?.message || err?.message || p.messages.deleteError,
        t("error"),
      );
    }
  }

  const filteredList = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) return roomTypes;
    return roomTypes.filter(
      (rt) =>
        String(rt.type_name || "")
          .toLowerCase()
          .includes(keyword) ||
        String(rt.description || "")
          .toLowerCase()
          .includes(keyword),
    );
  }, [roomTypes, search]);

  const stats = useMemo(() => {
    const prices = roomTypes.map((rt) => Number(rt.base_price || 0));
    const total = roomTypes.length;
    const avg = total ? prices.reduce((a, b) => a + b, 0) / total : 0;
    const max = total ? Math.max(...prices) : 0;
    const min = total ? Math.min(...prices) : 0;
    return { total, avg, max, min };
  }, [roomTypes]);

  return (
    <div className={`rtp ${isDark ? "dark" : ""}`}>
      <style>{css}</style>

      {/* Header */}
      <div className="rtp-head">
        <div className="rtp-title">
          <span className="rtp-title-ico">
            <Layers size={19} strokeWidth={1.9} />
          </span>
          <div>
            <h2>{p.title}</h2>
            <p>{p.subtitle}</p>
          </div>
        </div>

        <button className="rtp-btn primary" onClick={openCreateModal}>
          <Plus size={15} strokeWidth={2.2} />
          <span>{p.addBtn}</span>
        </button>
      </div>

      {/* Summary Stats */}
      <div className="rtp-stats">
        <div className="rtp-box">
          <div className="rtp-box-body">
            <span>{p.stats.total}</span>
            <b>{loading ? "..." : stats.total}</b>
          </div>
          <span className="rtp-box-ico teal">
            <Layers size={18} />
          </span>
        </div>

        <div className="rtp-box">
          <div className="rtp-box-body">
            <span>{p.stats.avg}</span>
            <b>{loading ? "..." : formatMoney(stats.avg)}</b>
          </div>
          <span className="rtp-box-ico sky">
            <DollarSign size={18} />
          </span>
        </div>

        <div className="rtp-box">
          <div className="rtp-box-body">
            <span>{p.stats.max}</span>
            <b>{loading ? "..." : formatMoney(stats.max)}</b>
          </div>
          <span className="rtp-box-ico amber">
            <TrendingUp size={18} />
          </span>
        </div>

        <div className="rtp-box">
          <div className="rtp-box-body">
            <span>{p.stats.min}</span>
            <b>{loading ? "..." : formatMoney(stats.min)}</b>
          </div>
          <span className="rtp-box-ico teal">
            <TrendingDown size={18} />
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="rtp-filters">
        <div className="rtp-search">
          <Search size={15} />
          <input
            className="rtp-input"
            type="text"
            placeholder={p.searchPlaceholder}
            aria-label={t("search")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <button className="rtp-btn" onClick={fetchData} disabled={loading}>
          <RefreshCw size={14} className={loading ? "rtp-spin" : ""} />
          <span>{t("refresh")}</span>
        </button>
      </div>

      {/* Table */}
      <div className="rtp-card">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>{p.fields.typeName}</th>
              <th className="num">{p.fields.basePrice}</th>
              <th>{p.fields.description}</th>
              <th className="num">{t("actions")}</th>
            </tr>
          </thead>
          <tbody>
            {filteredList.map((item, idx) => (
              <tr key={safeText(item.room_type_id, idx)}>
                <td className="rtp-id">
                  #{safeText(item.room_type_id, idx + 1)}
                </td>
                <td className="rtp-name">{safeText(item.type_name)}</td>
                <td className="num">
                  <span className="rtp-price">
                    {formatMoney(item.base_price)}
                  </span>
                </td>
                <td className="rtp-desc" title={safeText(item.description, "")}>
                  {safeText(item.description)}
                </td>
                <td className="num">
                  <div className="rtp-actions">
                    <button
                      className="rtp-icon-btn"
                      onClick={() => openEditModal(item)}
                      title={t("edit")}
                      aria-label={t("edit")}
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      className="rtp-icon-btn danger"
                      onClick={() => handleDelete(item)}
                      title={t("delete")}
                      aria-label={t("delete")}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}

            {!loading && filteredList.length === 0 && (
              <tr>
                <td colSpan={5} className="rtp-empty">
                  {p.empty}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Modal */}
      {showModal && (
        <div
          className="rtp-overlay"
          onMouseDown={(e) =>
            e.target === e.currentTarget && setShowModal(false)
          }
        >
          <div
            className="rtp-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="rtp-modal-title"
          >
            <div className="rtp-modal-head">
              <h3 id="rtp-modal-title">
                {editingType ? p.editTitle : p.addTitle}
              </h3>
              <button
                type="button"
                className="rtp-icon-btn"
                onClick={() => setShowModal(false)}
                aria-label={t("close")}
              >
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="rtp-field">
                <label>{p.fields.typeName} *</label>
                <input
                  className="rtp-input"
                  type="text"
                  required
                  autoFocus
                  value={form.type_name}
                  onChange={(e) =>
                    setForm({ ...form, type_name: e.target.value })
                  }
                  placeholder={p.placeholders.typeName}
                />
              </div>

              <div className="rtp-field">
                <label>{p.fields.basePriceMonth} *</label>
                <input
                  className="rtp-input"
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={form.base_price}
                  onChange={(e) =>
                    setForm({ ...form, base_price: e.target.value })
                  }
                  placeholder="0.00"
                />
              </div>

              <div className="rtp-field">
                <label>{p.fields.description}</label>
                <textarea
                  className="rtp-input"
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder={p.placeholders.description}
                />
              </div>

              <div className="rtp-foot">
                <button
                  type="button"
                  className="rtp-btn"
                  onClick={() => setShowModal(false)}
                >
                  {t("cancel")}
                </button>
                <button
                  type="submit"
                  className="rtp-btn primary"
                  disabled={submitting}
                >
                  {submitting ? t("saving") : t("save")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
