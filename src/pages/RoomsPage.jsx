import { useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import toastr from "toastr";
import {
  DoorOpen,
  Plus,
  Pencil,
  Trash2,
  Search,
  RefreshCw,
  X,
  CheckCircle2,
  UserCheck,
  Wrench,
  FileText,
  Layers,
} from "lucide-react";
import {
  listRooms,
  createRoom,
  updateRoom,
  deleteRoom,
} from "../services/roomService";
import { listRoomTypes } from "../services/roomTypeService";
import { useTranslate } from "../utils/translate";

function formatMoney(v) {
  return `$${Number(v || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function safeText(val, fallback = "-") {
  if (val === null || val === undefined || val === "") return fallback;
  if (typeof val === "object") {
    return (
      val.type_name ??
      val.name ??
      val.room_number ??
      val.title ??
      JSON.stringify(val)
    );
  }
  return String(val);
}

const STATUS_CLS = {
  available: "ok",
  occupied: "busy",
  maintenance: "warn",
};

const FILTER_VALUES = ["", "available", "occupied", "maintenance"];

/* ---------- Gauge (បែប dial មាន needle) ---------- */
function Gauge({ percent, color }) {
  const p = Math.max(0, Math.min(100, Number(percent) || 0)) / 100;
  const R = 27;
  const C = 2 * Math.PI * R;
  const arc = 0.75 * C;
  const angle = ((135 + 270 * p) * Math.PI) / 180;
  const nx = 40 + 17 * Math.cos(angle);
  const ny = 40 + 17 * Math.sin(angle);

  const ticks = Array.from({ length: 11 }, (_, i) => {
    const a = ((135 + i * 27) * Math.PI) / 180;
    return {
      x1: 40 + 19.5 * Math.cos(a),
      y1: 40 + 19.5 * Math.sin(a),
      x2: 40 + 22.5 * Math.cos(a),
      y2: 40 + 22.5 * Math.sin(a),
    };
  });

  return (
    <svg className="rp-gauge" viewBox="0 0 80 80" aria-hidden="true">
      <circle cx="40" cy="40" r="37" className="rp-bezel" />
      <circle
        cx="40"
        cy="40"
        r={R}
        fill="none"
        className="rp-track"
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray={`${arc} ${C}`}
        transform="rotate(135 40 40)"
      />
      <circle
        cx="40"
        cy="40"
        r={R}
        fill="none"
        stroke={color}
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray={`${arc * p} ${C}`}
        transform="rotate(135 40 40)"
        style={{ transition: "stroke-dasharray .6s ease" }}
      />
      {ticks.map((t, i) => (
        <line
          key={i}
          x1={t.x1}
          y1={t.y1}
          x2={t.x2}
          y2={t.y2}
          className="rp-tick"
          strokeWidth="1"
          strokeLinecap="round"
        />
      ))}
      <line
        x1="40"
        y1="40"
        x2={nx}
        y2={ny}
        stroke={color}
        strokeWidth="1.6"
        strokeLinecap="round"
        style={{ transition: "all .6s ease" }}
      />
      <circle
        cx="40"
        cy="40"
        r="2.6"
        className="rp-hub"
        stroke={color}
        strokeWidth="1.4"
      />
      <text x="40" y="67" textAnchor="middle" className="rp-pct">
        {Math.round(p * 100)}%
      </text>
    </svg>
  );
}

const css = `
.rp {
  --bg: #f1f8f6; --card: #ffffff; --line: #d9e9e5; --soft: #eaf5f2;
  --section: #f7fbfa;
  --txt: #12413c; --muted: #6b8a85; --field: #ffffff;
  --teal: #0f766e; --teal-hover: #0b5f58; --teal-soft: #cdebe4;
  --sky: #0e7490; --sky-soft: #d3eef5;
  --amber: #b7791f; --amber-soft: #fbefd5;
  --coral: #c8483a; --coral-soft: #fbe3df;
  --track: #e2ece9; --bezel: #f5faf8;
  width: 100%; color: var(--txt); text-align: left;
  font-family: 'Kantumruy Pro', system-ui, sans-serif;
}
.rp.dark {
  --bg: #122825; --card: #15302c; --line: #25483f; --soft: #1b3a35;
  --section: #122926;
  --txt: #e3f3ef; --muted: #8fb0a9; --field: #102824;
  --teal: #5eead4; --teal-hover: #99f6e4; --teal-soft: rgba(94,234,212,.15);
  --sky: #67e8f9; --sky-soft: rgba(103,232,249,.14);
  --amber: #fcd34d; --amber-soft: rgba(252,211,77,.14);
  --coral: #fca5a5; --coral-soft: rgba(252,165,165,.14);
  --track: #25483f; --bezel: #102824;
}
.rp *, .rp *::before, .rp *::after { box-sizing: border-box; }
.rp h2, .rp h3, .rp p, .rp label { color: var(--txt); margin: 0; text-align: left; }

/* header */
.rp-head {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
  gap: 10px; margin-bottom: 14px;
}
.rp-title { display: flex; align-items: center; gap: 11px; }
.rp-title-ico {
  width: 40px; height: 40px; border-radius: 12px; flex: none;
  background: var(--teal-soft); color: var(--teal); display: grid; place-items: center;
}
.rp-title h2 { font-size: 1.22rem; font-weight: 700; line-height: 1.3; }
.rp-title p { margin-top: 2px; font-size: .82rem; color: var(--muted); }

/* gauge stats */
.rp-stats {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px; margin-bottom: 14px;
}
.rp-box {
  display: flex; align-items: center; gap: 12px; padding: 12px 14px; min-width: 0;
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  box-shadow: 0 1px 3px rgba(18,65,60,.04);
  transition: border-color .15s ease, transform .15s ease;
}
.rp-box:hover { border-color: var(--teal); transform: translateY(-1px); }
.rp-gauge { width: 68px; height: 68px; flex: none; }
.rp-bezel { fill: var(--bezel); stroke: var(--line); stroke-width: 1; }
.rp-track { stroke: var(--track); }
.rp-tick { stroke: var(--muted); opacity: .45; }
.rp-hub { fill: var(--card); }
.rp-pct { font-size: 8.5px; font-weight: 700; fill: var(--muted); font-family: inherit; }

.rp-box-body { flex: 1; min-width: 0; }
.rp-box b {
  display: block; font-size: .96rem; line-height: 1.3; font-weight: 700;
  color: var(--txt); margin-bottom: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.rp-box span {
  display: block; font-size: .82rem; color: var(--muted); font-weight: 500;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.rp-box-ico {
  width: 38px; height: 38px; border-radius: 11px; flex: none;
  display: grid; place-items: center;
}
.rp-box-ico.teal { background: var(--teal-soft); color: var(--teal); }
.rp-box-ico.sky { background: var(--sky-soft); color: var(--sky); }
.rp-box-ico.amber { background: var(--amber-soft); color: var(--amber); }

/* buttons */
.rp-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  height: 38px; padding: 0 15px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--card); color: var(--txt); font: inherit; font-size: .87rem; font-weight: 600;
  cursor: pointer; transition: background .15s ease, border-color .15s ease;
}
.rp-btn:hover:not(:disabled) { background: var(--soft); }
.rp-btn.primary { background: var(--teal); border-color: var(--teal); color: #fff; }
.rp.dark .rp-btn.primary { color: #06302b; }
.rp-btn.primary:hover:not(:disabled) { background: var(--teal-hover); border-color: var(--teal-hover); }
.rp-btn:disabled { opacity: .6; cursor: default; }
.rp-btn:focus-visible, .rp-icon-btn:focus-visible, .rp-input:focus-visible, .rp-seg button:focus-visible {
  outline: 2px solid var(--teal); outline-offset: 2px;
}
.rp-spin { animation: rp-rot 1s linear infinite; }
@keyframes rp-rot { to { transform: rotate(360deg); } }

/* filters */
.rp-filters { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; align-items: center; }
.rp-search { position: relative; flex: 1 1 240px; }
.rp-search svg { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--muted); pointer-events: none; }
.rp-seg {
  display: inline-flex; padding: 3px; gap: 2px; border-radius: 10px;
  background: var(--card); border: 1px solid var(--line);
}
.rp-seg button {
  padding: 6px 12px; border: 0; border-radius: 7px; background: transparent;
  color: var(--muted); font: inherit; font-size: .81rem; font-weight: 600; cursor: pointer;
  white-space: nowrap; transition: background .15s ease, color .15s ease;
}
.rp-seg button:hover { color: var(--txt); }
.rp-seg button.on { background: var(--teal); color: #fff; }
.rp.dark .rp-seg button.on { color: #06302b; }

.rp-input {
  width: 100%; height: 38px; padding: 0 12px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--field); color: var(--txt); font: inherit; font-size: .88rem;
  transition: border-color .15s ease, box-shadow .15s ease;
}
.rp-input:focus {
  outline: none;
  border-color: var(--teal);
  box-shadow: 0 0 0 3px var(--teal-soft);
}
.rp-search .rp-input { padding-left: 36px; }
.rp-filters select.rp-input { width: auto; min-width: 165px; }
.rp-input::placeholder { color: var(--muted); opacity: .75; }
.rp textarea.rp-input { height: auto; min-height: 76px; padding: 9px 12px; resize: vertical; line-height: 1.5; }
.rp.dark .rp-input { color-scheme: dark; }

/* table */
.rp-card {
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  overflow: hidden; box-shadow: 0 1px 3px rgba(18,65,60,.04);
}
.rp-table-scroll {
  width: 100%; overflow-x: auto;
  scrollbar-width: thin; scrollbar-color: var(--line) transparent;
}
.rp table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: .86rem; min-width: 820px; }
.rp th {
  text-align: left; padding: 12px 14px; font-weight: 700; font-size: .78rem;
  color: var(--muted); background: var(--soft); white-space: nowrap;
  border-bottom: 1px solid var(--line);
  position: sticky; top: 0; z-index: 2;
}
.rp td {
  padding: 11px 14px; border-bottom: 1px solid var(--line);
  vertical-align: middle; white-space: nowrap; background: var(--card);
  transition: background .12s ease;
}
.rp tbody tr:last-child td { border-bottom: 0; }
.rp tbody tr:hover td { background: var(--soft); }
.rp .num { text-align: right; }

/* sticky right action column */
.rp th.sticky-r,
.rp td.sticky-r {
  position: sticky; right: 0; z-index: 3;
  box-shadow: -6px 0 12px -8px rgba(18, 65, 60, .14);
}
.rp th.sticky-r { background: var(--soft); z-index: 4; }
.rp tbody tr:hover td.sticky-r { background: var(--soft); }

.rp-id { color: var(--muted); font-size: .8rem; font-weight: 600; }
.rp-room-pill {
  display: inline-flex; align-items: center; gap: 5px;
  padding: 3px 10px; border-radius: 7px; font-weight: 700; font-size: .83rem;
  background: var(--section); border: 1px solid var(--line); color: var(--txt);
}
.rp-type-pill {
  display: inline-flex; align-items: center; gap: 5px;
  padding: 2px 9px; border-radius: 7px; font-size: .8rem; font-weight: 600;
  background: var(--sky-soft); color: var(--sky);
}
.rp-muted { color: var(--muted); }
.rp-money { font-weight: 700; color: var(--teal); }
.rp-clip { max-width: 240px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.rp-badge {
  display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px;
  border-radius: 999px; font-size: .77rem; font-weight: 600; white-space: nowrap;
}
.rp-badge::before { content: ''; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.rp-badge.ok { background: var(--teal-soft); color: var(--teal); }
.rp-badge.busy { background: var(--sky-soft); color: var(--sky); }
.rp-badge.warn { background: var(--amber-soft); color: var(--amber); }

.rp-actions { display: inline-flex; gap: 6px; }
.rp-icon-btn {
  width: 32px; height: 32px; display: grid; place-items: center; border-radius: 8px;
  border: 1px solid var(--line); background: var(--card); color: var(--muted); cursor: pointer;
  transition: background .15s ease, color .15s ease, border-color .15s ease;
}
.rp-icon-btn:hover { background: var(--teal-soft); color: var(--teal); border-color: var(--teal); }
.rp-icon-btn.danger:hover { background: var(--coral-soft); color: var(--coral); border-color: var(--coral); }
.rp-empty { text-align: center; color: var(--muted); padding: 32px 14px !important; font-size: .88rem; }

.rp-table-foot {
  display: flex; align-items: center; justify-content: space-between;
  padding: 9px 14px; font-size: .8rem; color: var(--muted);
  background: var(--section); border-top: 1px solid var(--line);
}

/* modal */
.rp-overlay {
  position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; padding: 16px;
  background: rgba(10, 40, 36, .48); backdrop-filter: blur(3px);
  animation: rp-fade .18s ease;
}
@keyframes rp-fade { from { opacity: 0; } to { opacity: 1; } }

.rp-modal {
  width: 100%; max-width: 600px; max-height: calc(100vh - 32px);
  display: flex; flex-direction: column;
  background: var(--card); color: var(--txt); border: 1px solid var(--line);
  border-radius: 18px; overflow: hidden;
  box-shadow: 0 24px 60px rgba(0, 0, 0, .24);
  animation: rp-pop .2s cubic-bezier(.22, 1, .36, 1);
}
@keyframes rp-pop { from { opacity: 0; transform: translateY(10px) scale(.98); } to { opacity: 1; transform: none; } }

.rp-modal-head {
  flex: none; display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 16px 22px; background: var(--card); border-bottom: 1px solid var(--line);
}
.rp-modal-title-wrap { display: flex; align-items: center; gap: 11px; }
.rp-modal-ico {
  width: 38px; height: 38px; border-radius: 11px; flex: none;
  background: var(--teal-soft); color: var(--teal); display: grid; place-items: center;
}
.rp-modal-head h3 { font-size: 1.08rem; font-weight: 700; line-height: 1.3; }
.rp-modal-head p { font-size: .79rem; color: var(--muted); margin-top: 1px; }

.rp-modal-form { display: flex; flex-direction: column; min-height: 0; flex: 1; }
.rp-modal-body {
  flex: 1; overflow-y: auto; padding: 18px 22px;
  display: flex; flex-direction: column; gap: 16px;
  scrollbar-width: thin; scrollbar-color: var(--line) transparent;
}

.rp-section {
  background: var(--section); border: 1px solid var(--line);
  border-radius: 13px; padding: 14px 16px;
}
.rp-section-title {
  display: flex; align-items: center; gap: 7px;
  font-size: .84rem; font-weight: 700; color: var(--teal);
  margin-bottom: 12px;
}

.rp-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.rp-span-2 { grid-column: 1 / -1; }

.rp-field label {
  display: block; margin-bottom: 5px; font-size: .8rem; font-weight: 600; color: var(--muted);
}
.rp-req { color: var(--coral); margin-left: 2px; }

.rp-foot {
  flex: none; display: flex; align-items: center; justify-content: flex-end; gap: 10px;
  padding: 14px 22px; background: var(--card); border-top: 1px solid var(--line);
}

@media (max-width: 1180px) { .rp-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 640px) { .rp-stats { grid-template-columns: 1fr; } }
@media (max-width: 560px) {
  .rp-grid-2 { grid-template-columns: 1fr; }
  .rp-filters select.rp-input { flex: 1 1 140px; }
  .rp-modal-body { padding: 14px 16px; }
  .rp-modal-head, .rp-foot { padding: 12px 16px; }
}
@media (prefers-reduced-motion: reduce) {
  .rp-spin, .rp-overlay, .rp-modal { animation: none; }
  .rp-btn, .rp-icon-btn, .rp-seg button, .rp-box { transition: none; }
}
`;

const EMPTY_FORM = {
  room_type_id: "",
  room_number: "",
  floor: "1",
  monthly_price: "",
  status: "available",
  notes: "",
};

export default function RoomsPage() {
  const { lang, t, p } = useTranslate("rooms");
  const isEn = lang === "en";

  const [rooms, setRooms] = useState([]);
  const [roomTypes, setRoomTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [roomTypeFilter, setRoomTypeFilter] = useState("");
  const [isDark, setIsDark] = useState(() =>
    document.documentElement.classList.contains("dark"),
  );

  const [showModal, setShowModal] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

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
      const [roomRes, typeRes] = await Promise.allSettled([
        listRooms(),
        listRoomTypes(),
      ]);

      const roomList =
        roomRes.status === "fulfilled"
          ? (roomRes.value?.data ?? roomRes.value ?? [])
          : [];
      const typeList =
        typeRes.status === "fulfilled"
          ? (typeRes.value?.data ?? typeRes.value ?? [])
          : [];

      setRooms(Array.isArray(roomList) ? roomList : []);
      setRoomTypes(Array.isArray(typeList) ? typeList : []);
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
    setEditingRoom(null);
    const defaultType = roomTypes[0];
    setForm({
      room_type_id: defaultType?.room_type_id
        ? String(defaultType.room_type_id)
        : "",
      room_number: "",
      floor: "1",
      monthly_price: defaultType?.base_price ?? "",
      status: "available",
      notes: "",
    });
    setShowModal(true);
  }

  function openEditModal(room) {
    setEditingRoom(room);
    setForm({
      room_type_id: room.room_type_id ? String(room.room_type_id) : "",
      room_number: safeText(room.room_number, ""),
      floor: safeText(room.floor, ""),
      monthly_price: room.monthly_price ?? "",
      status: safeText(room.status, "available"),
      notes: safeText(room.notes, ""),
    });
    setShowModal(true);
  }

  function handleRoomTypeChange(newTypeId) {
    const selected = roomTypes.find(
      (rt) => String(rt.room_type_id) === String(newTypeId),
    );
    setForm((prev) => ({
      ...prev,
      room_type_id: newTypeId,
      monthly_price:
        !editingRoom && selected && selected.base_price !== undefined
          ? selected.base_price
          : prev.monthly_price,
    }));
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!form.room_number.trim() || form.monthly_price === "") {
      toastr.warning(p.messages.requiredError, t("missingFields"));
      return;
    }

    setSubmitting(true);

    const payload = {
      room_type_id: form.room_type_id ? Number(form.room_type_id) : null,
      room_number: form.room_number.trim(),
      floor: form.floor.trim() || null,
      monthly_price: Number(form.monthly_price || 0),
      status: form.status || "available",
      notes: form.notes.trim() || null,
    };

    try {
      if (editingRoom) {
        await updateRoom(editingRoom.room_id, payload);
        toastr.success(p.messages.updated);
      } else {
        await createRoom(payload);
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

  async function handleDelete(room) {
    const roomLabel = safeText(room.room_number, `#${room.room_id}`);
    const confirm = await Swal.fire({
      icon: "warning",
      title: t("confirmDelete"),
      text: t("messages.deleteConfirm", { name: roomLabel }),
      showCancelButton: true,
      confirmButtonText: t("delete"),
      cancelButtonText: t("cancel"),
      confirmButtonColor: "#c8483a",
      cancelButtonColor: "#0f766e",
    });

    if (!confirm.isConfirmed) return;

    try {
      await deleteRoom(room.room_id);
      toastr.success(p.messages.deleted);
      fetchData();
    } catch (err) {
      toastr.error(
        err?.response?.data?.message || err?.message || p.messages.deleteError,
        t("error"),
      );
    }
  }

  const roomTypeNameMap = useMemo(
    () =>
      new Map(
        roomTypes.map((rt) => [
          Number(rt.room_type_id),
          safeText(rt.type_name, "-"),
        ]),
      ),
    [roomTypes],
  );

  const filteredRooms = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return rooms.filter((r) => {
      if (
        statusFilter &&
        String(r.status || "").toLowerCase() !== statusFilter
      ) {
        return false;
      }
      if (
        roomTypeFilter &&
        String(r.room_type_id ?? "") !== String(roomTypeFilter)
      ) {
        return false;
      }
      if (!keyword) return true;
      const typeName =
        r.type_name ?? roomTypeNameMap.get(Number(r.room_type_id)) ?? "";
      return (
        String(r.room_number || "")
          .toLowerCase()
          .includes(keyword) ||
        String(typeName).toLowerCase().includes(keyword) ||
        String(r.floor || "")
          .toLowerCase()
          .includes(keyword) ||
        String(r.notes || "")
          .toLowerCase()
          .includes(keyword)
      );
    });
  }, [rooms, search, statusFilter, roomTypeFilter, roomTypeNameMap]);

  const stats = useMemo(() => {
    const total = rooms.length;
    const count = (s) =>
      rooms.filter((r) => String(r.status || "").toLowerCase() === s).length;
    const available = count("available");
    const occupied = count("occupied");
    const maintenance = count("maintenance");
    const pct = (n) => (total ? (n / total) * 100 : 0);

    return {
      total,
      available,
      occupied,
      maintenance,
      totalPct: total ? 100 : 0,
      availablePct: pct(available),
      occupiedPct: pct(occupied),
      maintenancePct: pct(maintenance),
    };
  }, [rooms]);

  const gaugeCards = [
    {
      key: "total",
      title: p.stats.total,
      sub: `${stats.total} ${p.stats.unit}`,
      pct: stats.totalPct,
      color: isDark ? "#5eead4" : "#0f766e",
      tone: "teal",
      icon: DoorOpen,
    },
    {
      key: "available",
      title: p.stats.available,
      sub: `${stats.available} / ${stats.total}`,
      pct: stats.availablePct,
      color: isDark ? "#5eead4" : "#0f766e",
      tone: "teal",
      icon: CheckCircle2,
    },
    {
      key: "occupied",
      title: p.stats.occupied,
      sub: `${stats.occupied} / ${stats.total}`,
      pct: stats.occupiedPct,
      color: isDark ? "#67e8f9" : "#0e7490",
      tone: "sky",
      icon: UserCheck,
    },
    {
      key: "maintenance",
      title: p.stats.maintenance,
      sub: `${stats.maintenance} / ${stats.total}`,
      pct: stats.maintenancePct,
      color: isDark ? "#fcd34d" : "#b7791f",
      tone: "amber",
      icon: Wrench,
    },
  ];

  return (
    <div className={`rp ${isDark ? "dark" : ""}`}>
      <style>{css}</style>

      {/* Header */}
      <div className="rp-head">
        <div className="rp-title">
          <span className="rp-title-ico">
            <DoorOpen size={20} strokeWidth={1.9} />
          </span>
          <div>
            <h2>{p.title}</h2>
            <p>{p.subtitle}</p>
          </div>
        </div>

        <button className="rp-btn primary" onClick={openCreateModal}>
          <Plus size={16} strokeWidth={2.3} />
          <span>{p.addBtn}</span>
        </button>
      </div>

      {/* Gauge Stats */}
      <div className="rp-stats">
        {gaugeCards.map((g) => {
          const Icon = g.icon;
          return (
            <div key={g.key} className="rp-box">
              <Gauge percent={loading ? 0 : g.pct} color={g.color} />
              <div className="rp-box-body">
                <b>{g.title}</b>
                <span title={g.sub}>{loading ? "..." : g.sub}</span>
              </div>
              <span className={`rp-box-ico ${g.tone}`}>
                <Icon size={17} />
              </span>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="rp-filters">
        <div className="rp-search">
          <Search size={15} />
          <input
            className="rp-input"
            type="text"
            placeholder={p.searchPlaceholder}
            aria-label={t("search")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="rp-seg" role="group" aria-label={t("status")}>
          {FILTER_VALUES.map((val) => {
            const label = val === "" ? p.statusLabel.all : p.statusLabel[val];
            return (
              <button
                key={val}
                type="button"
                className={statusFilter === val ? "on" : ""}
                aria-pressed={statusFilter === val}
                onClick={() => setStatusFilter(val)}
              >
                {label}
              </button>
            );
          })}
        </div>

        <select
          className="rp-input"
          aria-label={p.fields.roomType}
          value={roomTypeFilter}
          onChange={(e) => setRoomTypeFilter(e.target.value)}
        >
          <option value="">{p.allRoomTypes}</option>
          {roomTypes.map((rt) => (
            <option key={rt.room_type_id} value={rt.room_type_id}>
              {safeText(rt.type_name)}
            </option>
          ))}
        </select>

        <button className="rp-btn" onClick={fetchData} disabled={loading}>
          <RefreshCw size={14} className={loading ? "rp-spin" : ""} />
          <span>{t("refresh")}</span>
        </button>
      </div>

      {/* Table */}
      <div className="rp-card">
        <div className="rp-table-scroll">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>{p.fields.roomNumber}</th>
                <th>{p.fields.roomType}</th>
                <th>{p.fields.floor}</th>
                <th className="num">{p.fields.monthlyPrice}</th>
                <th>{t("status")}</th>
                <th>{p.fields.notes}</th>
                <th className="num sticky-r">{t("actions")}</th>
              </tr>
            </thead>
            <tbody>
              {filteredRooms.map((r, idx) => {
                const raw = safeText(r.status, "available");
                const key = raw.toLowerCase();
                const cls = STATUS_CLS[key] ?? "warn";
                const statusText = p.statusLabel[key] ?? raw;
                const typeLabel = safeText(
                  r.type_name ?? roomTypeNameMap.get(Number(r.room_type_id)),
                  "-",
                );

                return (
                  <tr key={safeText(r.room_id, idx)}>
                    <td className="rp-id">#{safeText(r.room_id, idx + 1)}</td>
                    <td>
                      <span className="rp-room-pill">
                        <DoorOpen size={13} />
                        {safeText(r.room_number)}
                      </span>
                    </td>
                    <td>
                      {typeLabel !== "-" ? (
                        <span className="rp-type-pill">{typeLabel}</span>
                      ) : (
                        <span className="rp-muted">-</span>
                      )}
                    </td>
                    <td className="rp-muted">
                      {r.floor ? `${p.floorPrefix} ${safeText(r.floor)}` : "-"}
                    </td>
                    <td className="num rp-money">
                      {formatMoney(r.monthly_price)}
                    </td>
                    <td>
                      <span className={`rp-badge ${cls}`}>{statusText}</span>
                    </td>
                    <td>
                      <div
                        className="rp-clip rp-muted"
                        title={safeText(r.notes, "")}
                      >
                        {safeText(r.notes)}
                      </div>
                    </td>
                    <td className="num sticky-r">
                      <div className="rp-actions">
                        <button
                          className="rp-icon-btn"
                          onClick={() => openEditModal(r)}
                          title={t("edit")}
                          aria-label={t("edit")}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          className="rp-icon-btn danger"
                          onClick={() => handleDelete(r)}
                          title={t("delete")}
                          aria-label={t("delete")}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!loading && filteredRooms.length === 0 && (
                <tr>
                  <td colSpan={8} className="rp-empty">
                    {p.empty}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="rp-table-foot">
          <span>
            {isEn
              ? `Showing ${filteredRooms.length} of ${rooms.length} ${p.stats.unit}`
              : `កំពុងបង្ហាញ ${filteredRooms.length} / ${rooms.length} ${p.stats.unit}`}
          </span>
          <span>{p.scrollHint}</span>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {showModal && (
        <div
          className="rp-overlay"
          onMouseDown={(e) =>
            e.target === e.currentTarget && setShowModal(false)
          }
        >
          <div
            className="rp-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="rp-modal-title"
          >
            {/* Sticky Header */}
            <div className="rp-modal-head">
              <div className="rp-modal-title-wrap">
                <span className="rp-modal-ico">
                  <DoorOpen size={18} />
                </span>
                <div>
                  <h3 id="rp-modal-title">
                    {editingRoom ? p.editTitle : p.addTitle}
                  </h3>
                  <p>{p.modalDesc}</p>
                </div>
              </div>
              <button
                type="button"
                className="rp-icon-btn"
                onClick={() => setShowModal(false)}
                aria-label={t("close")}
              >
                <X size={16} />
              </button>
            </div>

            <form className="rp-modal-form" onSubmit={handleSave}>
              {/* Scrollable Body */}
              <div className="rp-modal-body">
                {/* Section 1: Room Info */}
                <div className="rp-section">
                  <div className="rp-section-title">
                    <Layers size={15} />
                    <span>{p.sections.info}</span>
                  </div>

                  <div className="rp-grid-2">
                    <div className="rp-field rp-span-2">
                      <label>{p.fields.roomType}</label>
                      <select
                        className="rp-input"
                        value={form.room_type_id}
                        onChange={(e) => handleRoomTypeChange(e.target.value)}
                      >
                        <option value="">{p.selectRoomType}</option>
                        {roomTypes.map((rt) => (
                          <option key={rt.room_type_id} value={rt.room_type_id}>
                            {safeText(rt.type_name)} (
                            {formatMoney(rt.base_price)})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="rp-field">
                      <label>
                        {p.fields.roomNumber}
                        <span className="rp-req">*</span>
                      </label>
                      <input
                        className="rp-input"
                        type="text"
                        required
                        autoFocus
                        value={form.room_number}
                        onChange={(e) =>
                          setForm({ ...form, room_number: e.target.value })
                        }
                        placeholder={p.placeholders.roomNumber}
                      />
                    </div>

                    <div className="rp-field">
                      <label>{p.fields.floor}</label>
                      <input
                        className="rp-input"
                        type="text"
                        value={form.floor}
                        onChange={(e) =>
                          setForm({ ...form, floor: e.target.value })
                        }
                        placeholder={p.placeholders.floor}
                      />
                    </div>
                  </div>
                </div>

                {/* Section 2: Pricing, Status & Notes */}
                <div className="rp-section">
                  <div className="rp-section-title">
                    <FileText size={15} />
                    <span>{p.sections.priceNotes}</span>
                  </div>

                  <div className="rp-grid-2">
                    <div className="rp-field">
                      <label>
                        {p.fields.monthlyPriceDollar}
                        <span className="rp-req">*</span>
                      </label>
                      <input
                        className="rp-input"
                        type="number"
                        min="0"
                        step="0.01"
                        required
                        value={form.monthly_price}
                        onChange={(e) =>
                          setForm({ ...form, monthly_price: e.target.value })
                        }
                        placeholder="0.00"
                      />
                    </div>

                    <div className="rp-field">
                      <label>{t("status")}</label>
                      <select
                        className="rp-input"
                        value={form.status}
                        onChange={(e) =>
                          setForm({ ...form, status: e.target.value })
                        }
                      >
                        <option value="available">
                          {p.statusLabel.available}
                        </option>
                        <option value="occupied">
                          {p.statusLabel.occupied}
                        </option>
                        <option value="maintenance">
                          {p.statusLabel.maintenance}
                        </option>
                      </select>
                    </div>

                    <div className="rp-field rp-span-2">
                      <label>{p.fields.notes}</label>
                      <textarea
                        className="rp-input"
                        rows={2}
                        value={form.notes}
                        onChange={(e) =>
                          setForm({ ...form, notes: e.target.value })
                        }
                        placeholder={p.placeholders.notes}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Sticky Footer */}
              <div className="rp-foot">
                <button
                  type="button"
                  className="rp-btn"
                  onClick={() => setShowModal(false)}
                >
                  {t("cancel")}
                </button>
                <button
                  type="submit"
                  className="rp-btn primary"
                  disabled={submitting}
                >
                  {submitting
                    ? t("saving")
                    : editingRoom
                      ? p.updateBtn
                      : p.saveBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
