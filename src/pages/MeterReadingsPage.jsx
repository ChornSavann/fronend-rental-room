import { useEffect, useMemo, useState } from 'react';
import Swal from 'sweetalert2';
import {
  Gauge as GaugeIcon,
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  X,
  Search,
  ArrowRight,
  Droplets,
  Zap,
  ClipboardCheck,
  ClipboardList,
} from 'lucide-react';
import {
  listMeterReadings,
  createMeterReading,
  updateMeterReading,
  deleteMeterReading,
} from '../services/meterReadingService';
import { listRooms } from '../services/roomService';
import { useTranslate } from '../utils/translate';

function safeText(val, fallback = '-') {
  if (val === null || val === undefined || val === '') return fallback;
  if (typeof val === 'object') {
    return val.room_number ?? val.name ?? val.title ?? JSON.stringify(val);
  }
  return String(val);
}

const usage = (prev, curr) => Math.max(Number(curr || 0) - Number(prev || 0), 0);

const fmt = (n) =>
  Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 });

/* ---------- Gauge (បែប dial មាន needle) ---------- */
function Gauge({ percent, color }) {
  const p = Math.max(0, Math.min(100, Number(percent) || 0)) / 100;
  const R = 27;
  const C = 2 * Math.PI * R;
  const arc = 0.75 * C; // 270°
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
    <svg className="mp-gauge" viewBox="0 0 80 80" aria-hidden="true">
      <circle cx="40" cy="40" r="37" className="mp-bezel" />
      <circle
        cx="40" cy="40" r={R} fill="none" className="mp-track" strokeWidth="5"
        strokeLinecap="round" strokeDasharray={`${arc} ${C}`} transform="rotate(135 40 40)"
      />
      <circle
        cx="40" cy="40" r={R} fill="none" stroke={color} strokeWidth="5" strokeLinecap="round"
        strokeDasharray={`${arc * p} ${C}`} transform="rotate(135 40 40)"
        style={{ transition: 'stroke-dasharray .6s ease' }}
      />
      {ticks.map((t, i) => (
        <line key={i} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} className="mp-tick" strokeWidth="1" strokeLinecap="round" />
      ))}
      <line x1="40" y1="40" x2={nx} y2={ny} stroke={color} strokeWidth="1.6" strokeLinecap="round" style={{ transition: 'all .6s ease' }} />
      <circle cx="40" cy="40" r="2.6" className="mp-hub" stroke={color} strokeWidth="1.4" />
      <text x="40" y="67" textAnchor="middle" className="mp-pct">{Math.round(p * 100)}%</text>
    </svg>
  );
}

const css = `
.mp {
  --bg: #f1f8f6; --card: #ffffff; --line: #d9e9e5; --soft: #eaf5f2;
  --txt: #12413c; --muted: #6b8a85; --field: #ffffff;
  --teal: #0f766e; --teal-hover: #0b5f58; --teal-soft: #cdebe4;
  --sky: #0e7490; --sky-soft: #d3eef5;
  --amber: #b7791f; --amber-soft: #fbefd5;
  --coral: #c8483a; --coral-soft: #fbe3df;
  --track: #d9e9e5; --bezel: #f4faf8;
  width: 100%; color: var(--txt); text-align: left;
  font-family: 'Kantumruy Pro', system-ui, sans-serif;
}
.mp.dark {
  --bg: #122825; --card: #15302c; --line: #25483f; --soft: #1b3a35;
  --txt: #e3f3ef; --muted: #8fb0a9; --field: #102824;
  --teal: #5eead4; --teal-hover: #99f6e4; --teal-soft: rgba(94,234,212,.15);
  --sky: #67e8f9; --sky-soft: rgba(103,232,249,.14);
  --amber: #fcd34d; --amber-soft: rgba(252,211,77,.14);
  --coral: #fca5a5; --coral-soft: rgba(252,165,165,.14);
  --track: #25483f; --bezel: #1b3a35;
}
.mp *, .mp *::before, .mp *::after { box-sizing: border-box; }
.mp h2, .mp h3, .mp p, .mp label { color: var(--txt); text-align: left; margin: 0; }
.mp button, .mp input, .mp select, .mp textarea { font-family: inherit; }

/* header */
.mp-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 14px; }
.mp-title { display: flex; align-items: center; gap: 11px; }
.mp-title-ico { width: 38px; height: 38px; border-radius: 11px; flex: none; background: var(--teal-soft); color: var(--teal); display: grid; place-items: center; }
.mp-head h2 { font-size: 1.2rem; font-weight: 700; line-height: 1.3; }
.mp-head p { font-size: .82rem; color: var(--muted); margin-top: 2px; }

/* buttons */
.mp-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  height: 36px; padding: 0 13px; border-radius: 9px; border: 1px solid var(--line);
  background: var(--card); color: var(--txt); font-size: .86rem; font-weight: 600;
  cursor: pointer; transition: background .15s ease, border-color .15s ease;
}
.mp-btn:hover:not(:disabled) { background: var(--soft); }
.mp-btn.primary { background: var(--teal); border-color: var(--teal); color: #fff; }
.mp.dark .mp-btn.primary { color: #06302b; }
.mp-btn.primary:hover:not(:disabled) { background: var(--teal-hover); border-color: var(--teal-hover); }
.mp-btn:disabled { opacity: .6; cursor: default; }
.mp button:focus-visible, .mp-input:focus-visible { outline: 2px solid var(--teal); outline-offset: 2px; }
.mp-spin { animation: mp-rot 1s linear infinite; }
@keyframes mp-rot { to { transform: rotate(360deg); } }

/* gauge stat cards */
.mp-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin-bottom: 10px; }
.mp-stat {
  display: flex; align-items: center; gap: 11px; padding: 10px 13px; min-width: 0;
  background: var(--card); border: 1px solid var(--line); border-radius: 12px;
}
.mp-gauge { width: 62px; height: 62px; flex: none; }
.mp-bezel { fill: var(--bezel); stroke: var(--line); stroke-width: 1; }
.mp-track { stroke: var(--track); }
.mp-tick { stroke: var(--muted); opacity: .55; }
.mp-hub { fill: var(--card); }
.mp-pct { font-size: 8.5px; font-weight: 700; fill: var(--muted); font-family: inherit; }
.mp-stat-txt { flex: 1; min-width: 0; }
.mp-stat-txt b { display: block; font-size: .9rem; font-weight: 700; color: var(--txt); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mp-stat-txt span { display: block; font-size: .76rem; color: var(--muted); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mp-stat-ico { width: 32px; height: 32px; flex: none; border-radius: 9px; display: grid; place-items: center; }

.mp-pills { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
.mp-pill { display: inline-flex; align-items: center; gap: 6px; padding: 4px 11px; border-radius: 999px; background: var(--card); border: 1px solid var(--line); font-size: .8rem; color: var(--muted); }
.mp-pill b { color: var(--txt); font-weight: 700; }

/* toolbar */
.mp-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 12px; }
.mp-bar .mp-input.month { width: auto; min-width: 155px; }
.mp-search { position: relative; margin-left: auto; }
.mp-search svg { position: absolute; left: 11px; top: 50%; transform: translateY(-50%); color: var(--muted); pointer-events: none; }
.mp-search .mp-input { padding-left: 33px; width: 225px; }

.mp-input {
  width: 100%; height: 36px; padding: 0 11px; border-radius: 9px; border: 1px solid var(--line);
  background: var(--field); color: var(--txt); font-size: .88rem; transition: border-color .15s ease;
}
.mp-input:focus { outline: 0; border-color: var(--teal); }
.mp-input::placeholder { color: var(--muted); }
.mp.dark .mp-input { color-scheme: dark; }

/* table */
.mp-card { background: var(--card); border: 1px solid var(--line); border-radius: 12px; overflow-x: auto; width: 100%; }
.mp table { width: 100%; border-collapse: collapse; font-size: .88rem; min-width: 820px; }
.mp th { text-align: left; padding: 10px 14px; font-size: .78rem; font-weight: 600; color: var(--muted); background: var(--soft); white-space: nowrap; border-bottom: 1px solid var(--line); }
.mp td { padding: 10px 14px; border-bottom: 1px solid var(--line); vertical-align: middle; }
.mp tbody tr:last-child td { border-bottom: 0; }
.mp tbody tr:hover td { background: var(--soft); }
.mp .num { text-align: right; }
.mp-id { color: var(--muted); font-size: .8rem; }
.mp-room { font-weight: 700; }
.mp-sub { display: block; font-size: .76rem; color: var(--muted); margin-top: 2px; }
.mp-range { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; color: var(--muted); }
.mp-range b { color: var(--txt); font-weight: 600; }
.mp-use { display: inline-block; padding: 2px 10px; border-radius: 999px; white-space: nowrap; font-weight: 700; font-size: .82rem; }
.mp-use.water { background: var(--sky-soft); color: var(--sky); }
.mp-use.elec { background: var(--amber-soft); color: var(--amber); }
.mp-th-ico { display: inline-flex; align-items: center; gap: 5px; }
.mp-actions { display: inline-flex; gap: 5px; }
.mp-icon-btn {
  width: 30px; height: 30px; display: grid; place-items: center; border-radius: 8px;
  border: 1px solid var(--line); background: var(--card); color: var(--muted); cursor: pointer;
  transition: background .15s ease, color .15s ease, border-color .15s ease;
}
.mp-icon-btn:hover { background: var(--soft); color: var(--teal); border-color: var(--teal); }
.mp-icon-btn.danger:hover { background: var(--coral-soft); color: var(--coral); border-color: var(--coral); }
.mp-empty { text-align: center; color: var(--muted); padding: 28px 16px !important; font-size: .86rem; }
.mp-skel div {
  height: 12px; border-radius: 6px;
  background: linear-gradient(90deg, rgba(128,128,128,.2) 25%, rgba(128,128,128,.1) 50%, rgba(128,128,128,.2) 75%);
  background-size: 200% 100%; animation: mp-sh 1.2s infinite;
}
@keyframes mp-sh { to { background-position: -200% 0; } }

/* modal */
.mp-overlay { position: fixed; inset: 0; z-index: 70; display: grid; place-items: center; padding: 16px; background: rgba(10,40,36,.45); backdrop-filter: blur(2px); overflow-y: auto; }
.mp-modal { width: 100%; max-width: 460px; max-height: calc(100vh - 32px); overflow-y: auto; background: var(--card); color: var(--txt); border: 1px solid var(--line); border-radius: 14px; box-shadow: 0 20px 50px rgba(0,0,0,.22); animation: mp-in .15s ease-out; }
@keyframes mp-in { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: none; } }
.mp-mh { display: flex; align-items: center; justify-content: space-between; padding: 14px 18px; border-bottom: 1px solid var(--line); background: var(--soft); border-radius: 14px 14px 0 0; }
.mp-mh h3 { font-size: 1.02rem; font-weight: 700; }
.mp-mb { padding: 16px 18px 4px; }
.mp-field { margin-bottom: 12px; }
.mp-field label { display: block; margin-bottom: 4px; font-size: .82rem; font-weight: 600; color: var(--muted); }
.mp-row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 12px; }
.mp-row .mp-field { margin-bottom: 0; }

.mp-group { border: 1px solid var(--line); border-radius: 12px; padding: 12px; margin-bottom: 12px; }
.mp-group-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; font-weight: 700; font-size: .9rem; }
.mp-group-head span:first-child { display: inline-flex; align-items: center; gap: 7px; }
.mp-group.water .mp-group-head { color: var(--sky); }
.mp-group.elec .mp-group-head { color: var(--amber); }
.mp-group .mp-row { margin-bottom: 0; }
.mp-mf { display: flex; justify-content: flex-end; gap: 8px; padding: 12px 18px; border-top: 1px solid var(--line); background: var(--soft); border-radius: 0 0 14px 14px; }

@media (max-width: 1180px) { .mp-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 760px) { .mp-search { margin-left: 0; flex: 1 1 100%; } .mp-search .mp-input { width: 100%; } }
@media (max-width: 640px) { .mp-stats { grid-template-columns: 1fr; } }
@media (max-width: 520px) { .mp-row { grid-template-columns: 1fr; } }
@media (prefers-reduced-motion: reduce) { .mp * { animation: none !important; transition: none !important; } }
`;

export default function MeterReadingsPage() {
  const { lang } = useTranslate();
  const isEn = lang === 'en';

  const [readings, setReadings] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [monthFilter, setMonthFilter] = useState('');
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editingReading, setEditingReading] = useState(null);
  const [isDark, setIsDark] = useState(() =>
    document.documentElement.classList.contains('dark')
  );

  const [form, setForm] = useState({
    room_id: '',
    billing_month: new Date().toISOString().slice(0, 7),
    prev_water: '0',
    curr_water: '0',
    prev_electric: '0',
    curr_electric: '0',
    notes: '',
  });

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains('dark'));
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => observer.disconnect();
  }, []);

  async function fetchData() {
    setLoading(true);
    try {
      const [mrRes, roomRes] = await Promise.allSettled([listMeterReadings(), listRooms()]);

      const mrList = mrRes.status === 'fulfilled' ? mrRes.value?.data ?? mrRes.value ?? [] : [];
      const roomList = roomRes.status === 'fulfilled' ? roomRes.value?.data ?? roomRes.value ?? [] : [];

      setReadings(Array.isArray(mrList) ? mrList : []);
      setRooms(Array.isArray(roomList) ? roomList : []);
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: isEn ? 'Error' : 'បរាជ័យ',
        text: err.message || (isEn ? 'Failed to load meter readings' : 'មិនអាចទាញទិន្នន័យកុងទ័របានទេ'),
      });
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
    const onKey = (e) => e.key === 'Escape' && setShowModal(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showModal]);

  function openCreateModal() {
    setEditingReading(null);
    setForm({
      room_id: rooms[0]?.id ? String(rooms[0].id) : '',
      billing_month: monthFilter || new Date().toISOString().slice(0, 7),
      prev_water: '0',
      curr_water: '0',
      prev_electric: '0',
      curr_electric: '0',
      notes: '',
    });
    setShowModal(true);
  }

  function openEditModal(m) {
    setEditingReading(m);
    setForm({
      room_id: m.room_id ? String(m.room_id) : '',
      billing_month: m.billing_month ? String(m.billing_month).slice(0, 7) : '',
      prev_water: String(m.prev_water ?? '0'),
      curr_water: String(m.curr_water ?? '0'),
      prev_electric: String(m.prev_electric ?? '0'),
      curr_electric: String(m.curr_electric ?? '0'),
      notes: safeText(m.notes, ''),
    });
    setShowModal(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSubmitting(true);

    const wPrev = Number(form.prev_water || 0);
    const wCurr = Number(form.curr_water || 0);
    const ePrev = Number(form.prev_electric || 0);
    const eCurr = Number(form.curr_electric || 0);

    try {
      const payload = {
        room_id: Number(form.room_id),
        billing_month: form.billing_month,
        prev_water: wPrev,
        curr_water: wCurr,
        water_usage: Math.max(wCurr - wPrev, 0),
        prev_electric: ePrev,
        curr_electric: eCurr,
        electric_usage: Math.max(eCurr - ePrev, 0),
        notes: form.notes.trim() || null,
      };

      if (editingReading) {
        await updateMeterReading(editingReading.id, payload);
      } else {
        await createMeterReading(payload);
      }

      await Swal.fire({
        icon: 'success',
        title: editingReading
          ? (isEn ? 'Meter reading updated' : 'កែសម្រួលកុងទ័រជោគជ័យ')
          : (isEn ? 'Meter reading recorded' : 'កត់ត្រាកុងទ័រជោគជ័យ'),
        timer: 1000,
        showConfirmButton: false,
      });

      setShowModal(false);
      fetchData();
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: isEn ? 'Error' : 'បរាជ័យ',
        text: err.message || (isEn ? 'Failed to save meter reading' : 'មានបញ្ហាក្នុងការកត់ត្រាកុងទ័រ'),
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id) {
    const confirm = await Swal.fire({
      icon: 'warning',
      title: isEn ? 'Confirm Delete' : 'បញ្ជាក់ការលុប',
      text: isEn
        ? `Are you sure you want to delete meter reading #${safeText(id)}?`
        : `តើអ្នកប្រាកដថាចង់លុបកំណត់ត្រាកុងទ័រ #${safeText(id)} ឬទេ?`,
      showCancelButton: true,
      confirmButtonText: isEn ? 'Delete' : 'លុប',
      cancelButtonText: isEn ? 'Cancel' : 'បោះបង់',
      confirmButtonColor: '#c8483a',
      cancelButtonColor: '#0f766e',
    });

    if (!confirm.isConfirmed) return;

    try {
      await deleteMeterReading(id);
      await Swal.fire({
        icon: 'success',
        title: isEn ? 'Meter reading deleted' : 'លុបជោគជ័យ',
        timer: 1000,
        showConfirmButton: false,
      });
      fetchData();
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: isEn ? 'Error' : 'បរាជ័យ',
        text: err.message || (isEn ? 'Failed to delete meter reading' : 'មិនអាចលុបកំណត់ត្រាកុងទ័របានទេ'),
      });
    }
  }

  const roomMap = new Map(rooms.map((r) => [Number(r.id), safeText(r.room_number, '-')]));

  const readingUsage = (m) => ({
    water: Number(m.water_usage ?? usage(m.prev_water, m.curr_water)),
    elec: Number(m.electric_usage ?? usage(m.prev_electric, m.curr_electric)),
  });

  const targetMonth = monthFilter || new Date().toISOString().slice(0, 7);

  const stats = useMemo(() => {
    const byMonth = new Map();
    readings.forEach((m) => {
      const key = String(m.billing_month || '').slice(0, 7);
      if (!key) return;
      const u = readingUsage(m);
      const cur = byMonth.get(key) ?? { water: 0, elec: 0, rooms: new Set() };
      cur.water += u.water;
      cur.elec += u.elec;
      cur.rooms.add(String(m.room_id));
      byMonth.set(key, cur);
    });

    const now = byMonth.get(targetMonth) ?? { water: 0, elec: 0, rooms: new Set() };
    let peakWater = 0;
    let peakElec = 0;
    byMonth.forEach((v) => {
      peakWater = Math.max(peakWater, v.water);
      peakElec = Math.max(peakElec, v.elec);
    });

    const totalRooms = rooms.length;
    const recorded = Math.min(now.rooms.size, totalRooms || now.rooms.size);
    const covPct = totalRooms ? (recorded / totalRooms) * 100 : 0;

    return {
      totalRooms,
      recorded,
      missing: Math.max(totalRooms - recorded, 0),
      covPct,
      missPct: totalRooms ? 100 - covPct : 0,
      water: now.water,
      elec: now.elec,
      waterPct: peakWater ? (now.water / peakWater) * 100 : 0,
      elecPct: peakElec ? (now.elec / peakElec) * 100 : 0,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readings, rooms, targetMonth]);

  const cards = [
    {
      key: 'done',
      title: isEn ? 'Recorded Rooms' : 'បន្ទប់បានកត់ត្រា',
      sub: isEn
        ? `${stats.recorded} / ${stats.totalRooms} rooms · ${targetMonth}`
        : `${stats.recorded} / ${stats.totalRooms} បន្ទប់ · ${targetMonth}`,
      pct: stats.covPct,
      color: isDark ? '#5eead4' : '#0f766e',
      icon: ClipboardCheck,
    },
    {
      key: 'miss',
      title: isEn ? 'Unrecorded Rooms' : 'មិនទាន់កត់ត្រា',
      sub: isEn
        ? `${stats.missing} rooms · ${targetMonth}`
        : `${stats.missing} បន្ទប់ · ${targetMonth}`,
      pct: stats.missPct,
      color: isDark ? '#fca5a5' : '#c8483a',
      icon: ClipboardList,
    },
    {
      key: 'water',
      title: isEn ? 'Total Water Usage' : 'ប្រើទឹកសរុប',
      sub: isEn
        ? `${fmt(stats.water)} m³ · vs peak month`
        : `${fmt(stats.water)} m³ · ធៀបខែខ្ពស់បំផុត`,
      pct: stats.waterPct,
      color: isDark ? '#67e8f9' : '#0e7490',
      icon: Droplets,
    },
    {
      key: 'elec',
      title: isEn ? 'Total Electric Usage' : 'ប្រើភ្លើងសរុប',
      sub: isEn
        ? `${fmt(stats.elec)} kWh · vs peak month`
        : `${fmt(stats.elec)} kWh · ធៀបខែខ្ពស់បំផុត`,
      pct: stats.elecPct,
      color: isDark ? '#fcd34d' : '#b7791f',
      icon: Zap,
    },
  ];

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return readings.filter((m) => {
      if (monthFilter && String(m.billing_month || '').slice(0, 7) !== monthFilter) return false;
      if (!q) return true;
      return [
        m.room_number ?? roomMap.get(Number(m.room_id)),
        m.building_name,
        m.notes,
        m.id,
      ]
        .map((v) => safeText(v, '').toLowerCase())
        .some((t) => t.includes(q));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readings, rooms, monthFilter, search]);

  return (
    <div className={`mp ${isDark ? 'dark' : ''}`}>
      <style>{css}</style>

      {/* Header */}
      <div className="mp-head">
        <div className="mp-title">
          <span className="mp-title-ico"><GaugeIcon size={19} strokeWidth={1.9} /></span>
          <div>
            <h2>{isEn ? 'Meter Readings' : 'កត់ត្រាកុងទ័រទឹក និងភ្លើង'}</h2>
            <p>
              {isEn
                ? 'Enter monthly previous and current meter readings for billing'
                : 'បញ្ចូលលេខកុងទ័រចាស់-ថ្មីប្រចាំខែសម្រាប់គណនាវិក្កយបត្រ'}
            </p>
          </div>
        </div>

        <button className="mp-btn primary" onClick={openCreateModal}>
          <Plus size={15} strokeWidth={2.2} />
          {isEn ? 'New Meter Reading' : 'កត់ត្រាកុងទ័រថ្មី'}
        </button>
      </div>

      {/* Gauge stat cards */}
      <div className="mp-stats">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.key} className="mp-stat">
              <Gauge percent={loading ? 0 : c.pct} color={c.color} />
              <div className="mp-stat-txt">
                <b>{c.title}</b>
                <span title={c.sub}>{loading ? '...' : c.sub}</span>
              </div>
              <span className="mp-stat-ico" style={{ background: `${c.color}1f`, color: c.color }}>
                <Icon size={16} />
              </span>
            </div>
          );
        })}
      </div>

      <div className="mp-pills">
        <span className="mp-pill">
          <b>{visible.length}</b> {isEn ? 'readings' : 'កំណត់ត្រា'}
        </span>
        <span className="mp-pill">
          {isEn ? 'Month' : 'ខែ'} <b>{monthFilter || (isEn ? 'All' : 'ទាំងអស់')}</b>
        </span>
      </div>

      {/* Toolbar */}
      <div className="mp-bar">
        <input
          className="mp-input month"
          type="month"
          aria-label={isEn ? 'Filter by month' : 'ត្រងតាមខែ'}
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value)}
        />

        {monthFilter && (
          <button className="mp-btn" onClick={() => setMonthFilter('')}>
            {isEn ? 'All Months' : 'បង្ហាញគ្រប់ខែ'}
          </button>
        )}

        <button
          className="mp-btn"
          onClick={fetchData}
          disabled={loading}
          title={isEn ? 'Refresh' : 'Refresh'}
          aria-label={isEn ? 'Refresh' : 'Refresh'}
          style={{ width: 34, padding: 0 }}
        >
          <RefreshCw size={14} className={loading ? 'mp-spin' : ''} />
        </button>

        <div className="mp-search">
          <Search size={14} />
          <input
            className="mp-input"
            type="text"
            placeholder={isEn ? 'Search room, building...' : 'ស្វែងរកបន្ទប់ អគារ...'}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Table */}
      <div className="mp-card">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>{isEn ? 'Room / Building' : 'បន្ទប់ / អគារ'}</th>
              <th>{isEn ? 'Month' : 'ខែ'}</th>
              <th>{isEn ? 'Water (Prev → Curr)' : 'ទឹក (ចាស់ → ថ្មី)'}</th>
              <th>
                <span className="mp-th-ico">
                  <Droplets size={13} /> {isEn ? 'Water (m³)' : 'ប្រើទឹក (m³)'}
                </span>
              </th>
              <th>{isEn ? 'Electric (Prev → Curr)' : 'ភ្លើង (ចាស់ → ថ្មី)'}</th>
              <th>
                <span className="mp-th-ico">
                  <Zap size={13} /> {isEn ? 'Electric (kWh)' : 'ប្រើភ្លើង (kWh)'}
                </span>
              </th>
              <th className="num">{isEn ? 'Actions' : 'សកម្មភាព'}</th>
            </tr>
          </thead>
          <tbody>
            {loading &&
              visible.length === 0 &&
              [1, 2, 3].map((i) => (
                <tr key={i} className="mp-skel">
                  {[36, 110, 60, 90, 50, 90, 50, 60].map((w, j) => (
                    <td key={j}><div style={{ width: w }} /></td>
                  ))}
                </tr>
              ))}

            {visible.map((m, idx) => {
              const u = readingUsage(m);
              return (
                <tr key={safeText(m.id, idx)}>
                  <td className="mp-id">#{safeText(m.id, idx + 1)}</td>
                  <td>
                    <span className="mp-room">
                      {safeText(m.room_number ?? roomMap.get(Number(m.room_id)), `Room #${safeText(m.room_id)}`)}
                    </span>
                    {m.building_name && <span className="mp-sub">{safeText(m.building_name)}</span>}
                    {m.notes && <span className="mp-sub">{safeText(m.notes)}</span>}
                  </td>
                  <td>{safeText(m.billing_month)}</td>
                  <td>
                    <span className="mp-range">
                      {safeText(m.prev_water, '0')}
                      <ArrowRight size={13} />
                      <b>{safeText(m.curr_water, '0')}</b>
                    </span>
                  </td>
                  <td><span className="mp-use water">{u.water}</span></td>
                  <td>
                    <span className="mp-range">
                      {safeText(m.prev_electric, '0')}
                      <ArrowRight size={13} />
                      <b>{safeText(m.curr_electric, '0')}</b>
                    </span>
                  </td>
                  <td><span className="mp-use elec">{u.elec}</span></td>
                  <td className="num">
                    <div className="mp-actions">
                      <button
                        className="mp-icon-btn"
                        onClick={() => openEditModal(m)}
                        title={isEn ? 'Edit' : 'កែសម្រួល'}
                        aria-label={isEn ? 'Edit' : 'កែសម្រួល'}
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        className="mp-icon-btn danger"
                        onClick={() => handleDelete(m.id)}
                        title={isEn ? 'Delete' : 'លុប'}
                        aria-label={isEn ? 'Delete' : 'លុប'}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}

            {!loading && visible.length === 0 && (
              <tr>
                <td colSpan={8} className="mp-empty">
                  {isEn ? 'No meter readings found' : 'មិនមានទិន្នន័យកុងទ័រទេ'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Modal */}
      {showModal && (
        <div className="mp-overlay" onMouseDown={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <div className="mp-modal" role="dialog" aria-modal="true" aria-labelledby="mp-modal-title">
            <div className="mp-mh">
              <h3 id="mp-modal-title">
                {editingReading
                  ? (isEn ? 'Edit Meter Reading' : 'កែសម្រួលកុងទ័រ')
                  : (isEn ? 'New Meter Reading' : 'កត់ត្រាកុងទ័រថ្មី')}
              </h3>
              <button type="button" className="mp-icon-btn" onClick={() => setShowModal(false)} aria-label={isEn ? 'Close' : 'បិទ'}>
                <X size={14} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="mp-mb">
                <div className="mp-row">
                  <div className="mp-field">
                    <label>{isEn ? 'Room *' : 'បន្ទប់ *'}</label>
                    <select
                      className="mp-input"
                      required
                      autoFocus
                      value={form.room_id}
                      onChange={(e) => setForm({ ...form, room_id: e.target.value })}
                    >
                      <option value="">{isEn ? '-- Select --' : '-- ជ្រើសរើស --'}</option>
                      {rooms.map((r) => (
                        <option key={r.id} value={r.id}>{safeText(r.room_number)}</option>
                      ))}
                    </select>
                  </div>

                  <div className="mp-field">
                    <label>{isEn ? 'Month *' : 'ខែ *'}</label>
                    <input
                      className="mp-input"
                      type="month"
                      required
                      value={form.billing_month}
                      onChange={(e) => setForm({ ...form, billing_month: e.target.value })}
                    />
                  </div>
                </div>

                <div className="mp-group water">
                  <div className="mp-group-head">
                    <span><Droplets size={15} /> {isEn ? 'Water' : 'ទឹក'}</span>
                    <span className="mp-use water">{usage(form.prev_water, form.curr_water)} m³</span>
                  </div>
                  <div className="mp-row">
                    <div className="mp-field">
                      <label>{isEn ? 'Previous Reading' : 'កុងទ័រចាស់'}</label>
                      <input className="mp-input" type="number" step="0.01" value={form.prev_water} onChange={(e) => setForm({ ...form, prev_water: e.target.value })} />
                    </div>
                    <div className="mp-field">
                      <label>{isEn ? 'Current Reading *' : 'កុងទ័រថ្មី *'}</label>
                      <input className="mp-input" type="number" step="0.01" required value={form.curr_water} onChange={(e) => setForm({ ...form, curr_water: e.target.value })} />
                    </div>
                  </div>
                </div>

                <div className="mp-group elec">
                  <div className="mp-group-head">
                    <span><Zap size={15} /> {isEn ? 'Electric' : 'ភ្លើង'}</span>
                    <span className="mp-use elec">{usage(form.prev_electric, form.curr_electric)} kWh</span>
                  </div>
                  <div className="mp-row">
                    <div className="mp-field">
                      <label>{isEn ? 'Previous Reading' : 'កុងទ័រចាស់'}</label>
                      <input className="mp-input" type="number" step="0.01" value={form.prev_electric} onChange={(e) => setForm({ ...form, prev_electric: e.target.value })} />
                    </div>
                    <div className="mp-field">
                      <label>{isEn ? 'Current Reading *' : 'កុងទ័រថ្មី *'}</label>
                      <input className="mp-input" type="number" step="0.01" required value={form.curr_electric} onChange={(e) => setForm({ ...form, curr_electric: e.target.value })} />
                    </div>
                  </div>
                </div>

                <div className="mp-field">
                  <label>{isEn ? 'Notes' : 'កំណត់សម្គាល់'}</label>
                  <input
                    className="mp-input"
                    type="text"
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    placeholder={isEn ? 'e.g. November water & electric reading' : 'ឧទាហរណ៍: កត់ទឹក និងភ្លើងខែវិច្ឆិកា'}
                  />
                </div>
              </div>

              <div className="mp-mf">
                <button type="button" className="mp-btn" onClick={() => setShowModal(false)}>
                  {isEn ? 'Cancel' : 'បោះបង់'}
                </button>
                <button type="submit" className="mp-btn primary" disabled={submitting}>
                  {submitting
                    ? (isEn ? 'Saving...' : 'កំពុងរក្សា...')
                    : (isEn ? 'Save' : 'រក្សាទុក')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}