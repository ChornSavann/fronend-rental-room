import { useEffect, useMemo, useState } from 'react';
import Swal from 'sweetalert2';
import {
  Building2,
  Plus,
  Pencil,
  Trash2,
  Search,
  RefreshCw,
  X,
  MapPin,
  Droplets,
  Zap,
} from 'lucide-react';
import {
  listBuildings,
  createBuilding,
  updateBuilding,
  deleteBuilding,
} from '../services/buildingService';
import { useTranslate } from '../utils/translate';

function safeText(val, fallback = '-') {
  if (val === null || val === undefined || val === '') return fallback;
  if (typeof val === 'object') {
    return val.name ?? val.title ?? val.label ?? JSON.stringify(val);
  }
  return String(val);
}

function formatRate(val) {
  const num = Number(val);
  if (Number.isNaN(num)) return '-';
  return `${num.toLocaleString()} ៛`;
}

function formatDate(val) {
  if (!val) return '-';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleDateString('en-GB');
}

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
    <svg className="bp-gauge" viewBox="0 0 80 80" aria-hidden="true">
      <circle cx="40" cy="40" r="37" className="bp-bezel" />
      <circle
        cx="40" cy="40" r={R} fill="none" className="bp-track" strokeWidth="5"
        strokeLinecap="round" strokeDasharray={`${arc} ${C}`} transform="rotate(135 40 40)"
      />
      <circle
        cx="40" cy="40" r={R} fill="none" stroke={color} strokeWidth="5" strokeLinecap="round"
        strokeDasharray={`${arc * p} ${C}`} transform="rotate(135 40 40)"
        style={{ transition: 'stroke-dasharray .6s ease' }}
      />
      {ticks.map((t, i) => (
        <line key={i} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} className="bp-tick" strokeWidth="1" strokeLinecap="round" />
      ))}
      <line x1="40" y1="40" x2={nx} y2={ny} stroke={color} strokeWidth="1.6" strokeLinecap="round" style={{ transition: 'all .6s ease' }} />
      <circle cx="40" cy="40" r="2.6" className="bp-hub" stroke={color} strokeWidth="1.4" />
      <text x="40" y="67" textAnchor="middle" className="bp-pct">{Math.round(p * 100)}%</text>
    </svg>
  );
}

const css = `
.bp {
  --bg: #f1f8f6; --card: #ffffff; --line: #d9e9e5; --soft: #eaf5f2;
  --txt: #12413c; --muted: #6b8a85; --field: #ffffff;
  --teal: #0f766e; --teal-hover: #0b5f58; --teal-soft: #cdebe4;
  --sky: #0e7490; --sky-soft: #d3eef5;
  --amber: #b7791f; --amber-soft: #fbefd5;
  --coral: #c8483a; --coral-soft: #fbe3df;
  --track: #e2ece9; --bezel: #f5faf8;
  width: 100%; color: var(--txt); text-align: left;
  font-family: 'Kantumruy Pro', system-ui, sans-serif;
}
.bp.dark {
  --bg: #122825; --card: #15302c; --line: #25483f; --soft: #1b3a35;
  --txt: #e3f3ef; --muted: #8fb0a9; --field: #102824;
  --teal: #5eead4; --teal-hover: #99f6e4; --teal-soft: rgba(94,234,212,.15);
  --sky: #67e8f9; --sky-soft: rgba(103,232,249,.14);
  --amber: #fcd34d; --amber-soft: rgba(252,211,77,.14);
  --coral: #fca5a5; --coral-soft: rgba(252,165,165,.14);
  --track: #25483f; --bezel: #102824;
}
.bp *, .bp *::before, .bp *::after { box-sizing: border-box; }
.bp h2, .bp h3, .bp p, .bp label { color: var(--txt); margin: 0; text-align: left; }

/* header */
.bp-head {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
  gap: 10px; margin-bottom: 14px;
}
.bp-title { display: flex; align-items: center; gap: 11px; }
.bp-title-ico {
  width: 38px; height: 38px; border-radius: 11px; flex: none;
  background: var(--teal-soft); color: var(--teal); display: grid; place-items: center;
}
.bp-title h2 { font-size: 1.2rem; font-weight: 700; line-height: 1.3; }
.bp-title p { margin-top: 2px; font-size: .82rem; color: var(--muted); }

/* gauge stats */
.bp-stats {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px; margin-bottom: 14px;
}
.bp-box {
  display: flex; align-items: center; gap: 12px; padding: 12px 14px; min-width: 0;
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  box-shadow: 0 1px 2px rgba(18,65,60,.04);
  transition: border-color .15s ease;
}
.bp-box:hover { border-color: var(--teal); }
.bp-gauge { width: 70px; height: 70px; flex: none; }
.bp-bezel { fill: var(--bezel); stroke: var(--line); stroke-width: 1; }
.bp-track { stroke: var(--track); }
.bp-tick { stroke: var(--muted); opacity: .45; }
.bp-hub { fill: var(--card); }
.bp-pct { font-size: 8.5px; font-weight: 700; fill: var(--muted); font-family: inherit; }

.bp-box-body { flex: 1; min-width: 0; }
.bp-box b {
  display: block; font-size: .98rem; line-height: 1.3; font-weight: 700;
  color: var(--txt); margin-bottom: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.bp-box span {
  display: block; font-size: .82rem; color: var(--muted); font-weight: 500;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.bp-box-ico {
  width: 38px; height: 38px; border-radius: 11px; flex: none;
  display: grid; place-items: center;
}
.bp-box-ico.teal { background: var(--teal-soft); color: var(--teal); }
.bp-box-ico.sky { background: var(--sky-soft); color: var(--sky); }
.bp-box-ico.amber { background: var(--amber-soft); color: var(--amber); }
.bp-box-ico.coral { background: var(--coral-soft); color: var(--coral); }

/* buttons */
.bp-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  height: 36px; padding: 0 13px; border-radius: 9px; border: 1px solid var(--line);
  background: var(--card); color: var(--txt); font: inherit; font-size: .86rem; font-weight: 600;
  cursor: pointer; transition: background .15s ease, border-color .15s ease;
}
.bp-btn:hover:not(:disabled) { background: var(--soft); }
.bp-btn.primary { background: var(--teal); border-color: var(--teal); color: #fff; }
.bp.dark .bp-btn.primary { color: #06302b; }
.bp-btn.primary:hover:not(:disabled) { background: var(--teal-hover); border-color: var(--teal-hover); }
.bp-btn:disabled { opacity: .6; cursor: default; }
.bp-btn:focus-visible, .bp-icon-btn:focus-visible, .bp-input:focus-visible {
  outline: 2px solid var(--teal); outline-offset: 2px;
}
.bp-spin { animation: bp-rot 1s linear infinite; }
@keyframes bp-rot { to { transform: rotate(360deg); } }

/* search */
.bp-filters { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
.bp-search { position: relative; flex: 1 1 240px; }
.bp-search svg { position: absolute; left: 11px; top: 50%; transform: translateY(-50%); color: var(--muted); pointer-events: none; }
.bp-input {
  width: 100%; height: 36px; padding: 0 11px; border-radius: 9px; border: 1px solid var(--line);
  background: var(--field); color: var(--txt); font: inherit; font-size: .88rem;
}
.bp-search .bp-input { padding-left: 34px; }
.bp-input::placeholder { color: var(--muted); }
.bp textarea.bp-input { height: auto; padding: 8px 11px; }

/* table */
.bp-card {
  background: var(--card); border: 1px solid var(--line); border-radius: 12px;
  overflow-x: auto; width: 100%;
}
.bp table { width: 100%; border-collapse: collapse; font-size: .88rem; min-width: 680px; }
.bp th {
  text-align: left; padding: 10px 14px; font-weight: 600; font-size: .78rem;
  color: var(--muted); background: var(--soft); white-space: nowrap;
  border-bottom: 1px solid var(--line);
}
.bp td { padding: 10px 14px; border-bottom: 1px solid var(--line); vertical-align: middle; }
.bp tbody tr:last-child td { border-bottom: 0; }
.bp tbody tr:hover td { background: var(--soft); }
.bp .num { text-align: right; }
.bp-id { color: var(--muted); font-size: .8rem; }
.bp-name { font-weight: 700; }
.bp-clip { max-width: 240px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--muted); }
.bp-rate {
  display: inline-block; padding: 2px 9px; border-radius: 7px;
  background: var(--teal-soft); color: var(--teal); font-weight: 600; font-size: .8rem;
}
.bp-actions { display: inline-flex; gap: 5px; }
.bp-icon-btn {
  width: 30px; height: 30px; display: grid; place-items: center; border-radius: 8px;
  border: 1px solid var(--line); background: var(--card); color: var(--muted); cursor: pointer;
  transition: background .15s ease, color .15s ease, border-color .15s ease;
}
.bp-icon-btn:hover { background: var(--soft); color: var(--teal); border-color: var(--teal); }
.bp-icon-btn.danger:hover { background: var(--coral-soft); color: var(--coral); border-color: var(--coral); }
.bp-empty { text-align: center; color: var(--muted); padding: 26px 14px !important; font-size: .86rem; }

/* modal */
.bp-overlay {
  position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; padding: 16px;
  background: rgba(10, 40, 36, .45); backdrop-filter: blur(2px);
}
.bp-modal {
  width: 100%; max-width: 450px; max-height: calc(100vh - 32px); overflow-y: auto;
  background: var(--card); color: var(--txt); border: 1px solid var(--line);
  border-radius: 14px; padding: 18px 20px; box-shadow: 0 18px 40px rgba(0,0,0,.22);
}
.bp-modal-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
.bp-modal-head h3 { font-size: 1.05rem; font-weight: 700; }
.bp-field { margin-bottom: 12px; }
.bp-field label { display: block; margin-bottom: 4px; font-size: .82rem; font-weight: 600; color: var(--muted); }
.bp-row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.bp-foot { display: flex; justify-content: flex-end; gap: 8px; margin-top: 6px; padding-top: 12px; border-top: 1px solid var(--line); }

@media (max-width: 1180px) { .bp-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 640px) { .bp-stats { grid-template-columns: 1fr; } }
@media (max-width: 520px) { .bp-row { grid-template-columns: 1fr; } }
@media (prefers-reduced-motion: reduce) { .bp-spin { animation: none; } .bp-btn, .bp-icon-btn { transition: none; } }
`;

export default function BuildingsPage() {
  const { lang } = useTranslate();
  const isEn = lang === 'en';

  const [buildings, setBuildings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isDark, setIsDark] = useState(() =>
    document.documentElement.classList.contains('dark')
  );

  const [showModal, setShowModal] = useState(false);
  const [editingBuilding, setEditingBuilding] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: '',
    address: '',
    water_rate: '',
    electric_rate: '',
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

  async function fetchBuildings() {
    setLoading(true);
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();

      const res = await listBuildings(params);
      const list = res?.data ?? res ?? [];
      setBuildings(Array.isArray(list) ? list : []);
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: isEn ? 'Error' : 'បរាជ័យ',
        text: err.message || (isEn ? 'Failed to load buildings' : 'មិនអាចទាញបញ្ជីអគារបានទេ'),
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchBuildings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!showModal) return undefined;
    const onKey = (e) => e.key === 'Escape' && setShowModal(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showModal]);

  function openCreateModal() {
    setEditingBuilding(null);
    setForm({
      name: '',
      address: '',
      water_rate: '1500',
      electric_rate: '1000',
    });
    setShowModal(true);
  }

  function openEditModal(building) {
    setEditingBuilding(building);
    setForm({
      name: safeText(building.name, ''),
      address: safeText(building.address, ''),
      water_rate: building.water_rate ?? '',
      electric_rate: building.electric_rate ?? '',
    });
    setShowModal(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSubmitting(true);

    const payload = {
      name: form.name.trim(),
      address: form.address.trim() || '',
      water_rate: form.water_rate !== '' ? Number(form.water_rate) : 0,
      electric_rate: form.electric_rate !== '' ? Number(form.electric_rate) : 0,
    };

    try {
      if (editingBuilding) {
        await updateBuilding(editingBuilding.id, payload);
        await Swal.fire({
          icon: 'success',
          title: isEn ? 'Building updated' : 'កែសម្រួលអគារជោគជ័យ',
          timer: 1000,
          showConfirmButton: false,
        });
      } else {
        await createBuilding(payload);
        await Swal.fire({
          icon: 'success',
          title: isEn ? 'Building created' : 'បន្ថែមអគារជោគជ័យ',
          timer: 1000,
          showConfirmButton: false,
        });
      }

      setShowModal(false);
      fetchBuildings();
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: isEn ? 'Error' : 'បរាជ័យ',
        text: err.message || (isEn ? 'Failed to save building' : 'មានបញ្ហាក្នុងការរក្សាទុកអគារ'),
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(building) {
    const buildingName = safeText(building.name, isEn ? 'this building' : 'អគារនេះ');
    const confirm = await Swal.fire({
      icon: 'warning',
      title: isEn ? 'Confirm Delete' : 'បញ្ជាក់ការលុប',
      text: isEn
        ? `Are you sure you want to delete "${buildingName}"?`
        : `តើអ្នកប្រាកដថាចង់លុបអគារ "${buildingName}" ឬទេ?`,
      showCancelButton: true,
      confirmButtonText: isEn ? 'Delete' : 'លុប',
      cancelButtonText: isEn ? 'Cancel' : 'បោះបង់',
      confirmButtonColor: '#c8483a',
      cancelButtonColor: '#0f766e',
    });

    if (!confirm.isConfirmed) return;

    try {
      await deleteBuilding(building.id);
      await Swal.fire({
        icon: 'success',
        title: isEn ? 'Building deleted' : 'លុបអគារជោគជ័យ',
        timer: 1000,
        showConfirmButton: false,
      });
      fetchBuildings();
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: isEn ? 'Error' : 'បរាជ័យ',
        text: err.message || (isEn ? 'Failed to delete building' : 'មិនអាចលុបអគារបានទេ'),
      });
    }
  }

  const stats = useMemo(() => {
    const total = buildings.length;
    const withAddress = buildings.filter((b) => String(b.address || '').trim() !== '').length;
    const avgWater = total
      ? Math.round(buildings.reduce((s, b) => s + Number(b.water_rate || 0), 0) / total)
      : 0;
    const avgElectric = total
      ? Math.round(buildings.reduce((s, b) => s + Number(b.electric_rate || 0), 0) / total)
      : 0;

    return {
      total,
      withAddress,
      avgWater,
      avgElectric,
      totalPct: total ? 100 : 0,
      addressPct: total ? (withAddress / total) * 100 : 0,
      waterPct: total ? Math.min(100, (avgWater / 3000) * 100) : 0,
      electricPct: total ? Math.min(100, (avgElectric / 1500) * 100) : 0,
    };
  }, [buildings]);

  const gaugeCards = [
    {
      key: 'total',
      title: isEn ? 'Total Buildings' : 'អគារសរុប',
      sub: `${stats.total} ${isEn ? 'buildings' : 'អគារ'}`,
      pct: stats.totalPct,
      color: isDark ? '#5eead4' : '#0f766e',
      tone: 'teal',
      icon: Building2,
    },
    {
      key: 'address',
      title: isEn ? 'With Address' : 'មានអាសយដ្ឋាន',
      sub: `${stats.withAddress} / ${stats.total}`,
      pct: stats.addressPct,
      color: isDark ? '#67e8f9' : '#0e7490',
      tone: 'sky',
      icon: MapPin,
    },
    {
      key: 'water',
      title: isEn ? 'Avg. Water Rate' : 'តម្លៃទឹកមធ្យម',
      sub: `${stats.avgWater.toLocaleString()} ៛ / m³`,
      pct: stats.waterPct,
      color: isDark ? '#fcd34d' : '#b7791f',
      tone: 'amber',
      icon: Droplets,
    },
    {
      key: 'electric',
      title: isEn ? 'Avg. Electric Rate' : 'តម្លៃភ្លើងមធ្យម',
      sub: `${stats.avgElectric.toLocaleString()} ៛ / kWh`,
      pct: stats.electricPct,
      color: isDark ? '#fca5a5' : '#c8483a',
      tone: 'coral',
      icon: Zap,
    },
  ];

  return (
    <div className={`bp ${isDark ? 'dark' : ''}`}>
      <style>{css}</style>

      {/* Header */}
      <div className="bp-head">
        <div className="bp-title">
          <span className="bp-title-ico"><Building2 size={19} strokeWidth={1.9} /></span>
          <div>
            <h2>{isEn ? 'Buildings' : 'គ្រប់គ្រងអគារ'}</h2>
            <p>
              {isEn
                ? 'Create, edit, and manage water & electric rates per building'
                : 'បង្កើត កែសម្រួល និងកំណត់តម្លៃទឹក-ភ្លើងតាមអគារ'}
            </p>
          </div>
        </div>

        <button className="bp-btn primary" onClick={openCreateModal}>
          <Plus size={15} strokeWidth={2.2} />
          <span>{isEn ? 'Add Building' : 'បន្ថែមអគារ'}</span>
        </button>
      </div>

      {/* Gauge Stats */}
      <div className="bp-stats">
        {gaugeCards.map((g) => {
          const Icon = g.icon;
          return (
            <div key={g.key} className="bp-box">
              <Gauge percent={loading ? 0 : g.pct} color={g.color} />
              <div className="bp-box-body">
                <b>{g.title}</b>
                <span title={g.sub}>{loading ? '...' : g.sub}</span>
              </div>
              <span className={`bp-box-ico ${g.tone}`}><Icon size={17} /></span>
            </div>
          );
        })}
      </div>

      {/* Search */}
      <div className="bp-filters">
        <div className="bp-search">
          <Search size={15} />
          <input
            className="bp-input"
            type="text"
            placeholder={isEn ? 'Search building name or address...' : 'ស្វែងរកឈ្មោះ ឬអាសយដ្ឋានអគារ...'}
            aria-label={isEn ? 'Search buildings' : 'ស្វែងរកអគារ'}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchBuildings()}
          />
        </div>

        <button className="bp-btn" onClick={fetchBuildings} disabled={loading}>
          <RefreshCw size={14} className={loading ? 'bp-spin' : ''} />
          <span>{isEn ? 'Search' : 'ស្វែងរក'}</span>
        </button>
      </div>

      {/* Table */}
      <div className="bp-card">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>{isEn ? 'Building Name' : 'ឈ្មោះអគារ'}</th>
              <th>{isEn ? 'Address' : 'អាសយដ្ឋាន'}</th>
              <th className="num">{isEn ? 'Water (1m³)' : 'តម្លៃទឹក (1m³)'}</th>
              <th className="num">{isEn ? 'Electric (1kWh)' : 'តម្លៃភ្លើង (1kWh)'}</th>
              <th>{isEn ? 'Created' : 'ថ្ងៃបង្កើត'}</th>
              <th className="num">{isEn ? 'Actions' : 'សកម្មភាព'}</th>
            </tr>
          </thead>
          <tbody>
            {buildings.map((b, idx) => (
              <tr key={safeText(b.id, idx)}>
                <td className="bp-id">#{safeText(b.id, idx + 1)}</td>
                <td className="bp-name">{safeText(b.name)}</td>
                <td>
                  <div className="bp-clip" title={safeText(b.address)}>{safeText(b.address)}</div>
                </td>
                <td className="num">
                  <span className="bp-rate">{formatRate(b.water_rate)}</span>
                </td>
                <td className="num">
                  <span className="bp-rate">{formatRate(b.electric_rate)}</span>
                </td>
                <td className="bp-id">{formatDate(b.created_at)}</td>
                <td className="num">
                  <div className="bp-actions">
                    <button
                      className="bp-icon-btn"
                      onClick={() => openEditModal(b)}
                      title={isEn ? 'Edit' : 'កែសម្រួល'}
                      aria-label={isEn ? 'Edit' : 'កែសម្រួល'}
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      className="bp-icon-btn danger"
                      onClick={() => handleDelete(b)}
                      title={isEn ? 'Delete' : 'លុប'}
                      aria-label={isEn ? 'Delete' : 'លុប'}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!loading && buildings.length === 0 && (
              <tr>
                <td colSpan={7} className="bp-empty">
                  {isEn ? 'No buildings found' : 'មិនមានទិន្នន័យអគារទេ'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Modal */}
      {showModal && (
        <div className="bp-overlay" onMouseDown={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <div className="bp-modal" role="dialog" aria-modal="true" aria-labelledby="bp-modal-title">
            <div className="bp-modal-head">
              <h3 id="bp-modal-title">
                {editingBuilding
                  ? (isEn ? 'Edit Building' : 'កែសម្រួលអគារ')
                  : (isEn ? 'Add Building' : 'បន្ថែមអគារថ្មី')}
              </h3>
              <button
                type="button"
                className="bp-icon-btn"
                onClick={() => setShowModal(false)}
                aria-label={isEn ? 'Close' : 'បិទ'}
              >
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="bp-field">
                <label>{isEn ? 'Building Name *' : 'ឈ្មោះអគារ *'}</label>
                <input
                  className="bp-input"
                  type="text"
                  required
                  autoFocus
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>

              <div className="bp-field">
                <label>{isEn ? 'Address' : 'អាសយដ្ឋាន'}</label>
                <input
                  className="bp-input"
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </div>

              <div className="bp-row bp-field">
                <div>
                  <label>{isEn ? 'Water Rate (KHR/m³)' : 'តម្លៃទឹក (រៀល/m³)'}</label>
                  <input
                    className="bp-input"
                    type="number"
                    min="0"
                    step="any"
                    value={form.water_rate}
                    onChange={(e) => setForm({ ...form, water_rate: e.target.value })}
                  />
                </div>
                <div>
                  <label>{isEn ? 'Electric Rate (KHR/kWh)' : 'តម្លៃភ្លើង (រៀល/kWh)'}</label>
                  <input
                    className="bp-input"
                    type="number"
                    min="0"
                    step="any"
                    value={form.electric_rate}
                    onChange={(e) => setForm({ ...form, electric_rate: e.target.value })}
                  />
                </div>
              </div>

              <div className="bp-foot">
                <button type="button" className="bp-btn" onClick={() => setShowModal(false)}>
                  {isEn ? 'Cancel' : 'បោះបង់'}
                </button>
                <button type="submit" className="bp-btn primary" disabled={submitting}>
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