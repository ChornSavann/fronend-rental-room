import { useEffect, useMemo, useRef, useState } from "react";
import Swal from "sweetalert2";
import toastr from "toastr";
import {
  Wrench,
  Clock,
  Loader2,
  DollarSign,
  Plus,
  Pencil,
  Trash2,
  Search,
  RefreshCw,
  X,
  DoorOpen,
  CalendarDays,
  ChevronDown,
  Check,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import {
  listMaintenanceRequests,
  createMaintenanceRequest,
  updateMaintenanceRequest,
  deleteMaintenanceRequest,
} from "../services/maintenanceRequestService";
import { listRooms } from "../services/roomService";
import { listTenants } from "../services/tenantService";
import { listContracts } from "../services/contractService";
import { getCurrentUtilityPrice } from "../services/utilityPriceService";
import { useTranslate } from "../utils/translate";

const DEFAULT_RATE = 4000;

function formatMoney(v) {
  return `$${Number(v || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatKHR(v, rate = DEFAULT_RATE) {
  const safeRate = Number(rate) > 0 ? Number(rate) : DEFAULT_RATE;
  const riel = Math.round(Number(v || 0) * safeRate);
  return `${riel.toLocaleString("en-US")} ៛`;
}

const day = (d) => (d ? String(d).slice(0, 10) : "");

// រកអ្នកជួលដោយស្វ័យប្រវត្តិពេលជ្រើសរើសបន្ទប់ (អាទិភាពពី Contracts)
function findTenantIdByRoom(
  roomId,
  contractsList = [],
  roomsList = [],
  tenantsList = [],
  requestsList = [],
) {
  if (!roomId) return "";
  const rid = String(roomId);

  // 1. រកពី contracts list (អាទិភាពកិច្ចសន្យាដែលកំពុងដំណើរការ / active)
  const roomContracts = contractsList.filter(
    (c) => String(c.room_id ?? c.room?.room_id ?? c.room?.id ?? "") === rid,
  );
  if (roomContracts.length > 0) {
    const activeContract =
      roomContracts.find((c) =>
        ["active", "ongoing", "current", "renting", "occupied", "1"].includes(
          String(c.status ?? "").toLowerCase(),
        ),
      ) || roomContracts[0];
    const cTenantId =
      activeContract?.tenant_id ??
      activeContract?.tenant?.id ??
      activeContract?.tenant?.tenant_id;
    if (cTenantId) return String(cTenantId);
  }

  // 2. Fallback: ឆែកមើលក្នុង rooms list
  const roomObj = roomsList.find((r) => String(r.room_id ?? r.id) === rid);
  const directTenantId =
    roomObj?.tenant_id ??
    roomObj?.current_tenant_id ??
    roomObj?.active_tenant_id ??
    roomObj?.tenant?.id ??
    roomObj?.tenant?.tenant_id;
  if (directTenantId) return String(directTenantId);

  // 3. Fallback: ឆែកមើលក្នុង tenants list
  const matchingTenants = tenantsList.filter(
    (tn) => String(tn.room_id ?? tn.current_room_id ?? "") === rid,
  );
  if (matchingTenants.length > 0) {
    const activeTenant =
      matchingTenants.find((tn) =>
        ["active", "occupied", "renting", "current", "1"].includes(
          String(
            tn.status ?? tn.lease_status ?? tn.is_active ?? "",
          ).toLowerCase(),
        ),
      ) || matchingTenants[0];
    return String(activeTenant.id ?? activeTenant.tenant_id ?? "");
  }

  // 4. Fallback: មើលក្នុង maintenance requests ចុងក្រោយរបស់បន្ទប់នោះ
  const lastReq = requestsList.find(
    (m) => String(m.room_id) === rid && m.tenant_id,
  );
  if (lastReq?.tenant_id) return String(lastReq.tenant_id);

  return "";
}

const MONTHS = [
  { value: "01", kh: "មករា (01)", en: "Jan (01)" },
  { value: "02", kh: "កុម្ភៈ (02)", en: "Feb (02)" },
  { value: "03", kh: "មីនា (03)", en: "Mar (03)" },
  { value: "04", kh: "មេសា (04)", en: "Apr (04)" },
  { value: "05", kh: "ឧសភា (05)", en: "May (05)" },
  { value: "06", kh: "មិថុនា (06)", en: "Jun (06)" },
  { value: "07", kh: "កក្កដា (07)", en: "Jul (07)" },
  { value: "08", kh: "សីហា (08)", en: "Aug (08)" },
  { value: "09", kh: "កញ្ញា (09)", en: "Sep (09)" },
  { value: "10", kh: "តុលា (10)", en: "Oct (10)" },
  { value: "11", kh: "វិច្ឆិកា (11)", en: "Nov (11)" },
  { value: "12", kh: "ធ្នូ (12)", en: "Dec (12)" },
];

const css = `
.mtx {
  --bg: #f1f8f6; --card: #ffffff; --line: #d9e9e5; --soft: #eaf5f2;
  --section: #f7fbfa;
  --txt: #12413c; --muted: #6b8a85; --field: #ffffff;
  --teal: #0f766e; --teal-hover: #0b5f58; --teal-soft: #cdebe4;
  --sky: #0e7490; --sky-soft: #d3eef5;
  --amber: #b7791f; --amber-soft: #fbefd5;
  --coral: #c8483a; --coral-soft: #fbe3df;
  width: 100%; color: var(--txt); text-align: left;
  font-family: 'Kantumruy Pro', system-ui, sans-serif;
}
.mtx.dark {
  --bg: #122825; --card: #15302c; --line: #25483f; --soft: #1b3a35;
  --section: #122926;
  --txt: #e3f3ef; --muted: #8fb0a9; --field: #102824;
  --teal: #5eead4; --teal-hover: #99f6e4; --teal-soft: rgba(94,234,212,.15);
  --sky: #67e8f9; --sky-soft: rgba(103,232,249,.14);
  --amber: #fcd34d; --amber-soft: rgba(252,211,77,.14);
  --coral: #fca5a5; --coral-soft: rgba(252,165,165,.14);
}
.mtx *, .mtx *::before, .mtx *::after { box-sizing: border-box; }
.mtx h2, .mtx h3, .mtx p, .mtx label { color: var(--txt); margin: 0; text-align: left; }

.mtx-head {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
  gap: 10px; margin-bottom: 14px;
}
.mtx-title { display: flex; align-items: center; gap: 11px; }
.mtx-title-ico {
  width: 40px; height: 40px; border-radius: 12px; flex: none;
  background: var(--teal-soft); color: var(--teal); display: grid; place-items: center;
}
.mtx-title h2 { font-size: 1.22rem; font-weight: 700; line-height: 1.3; }
.mtx-title p { margin-top: 2px; font-size: .82rem; color: var(--muted); }

/* stat cards */
.mtx-stats {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px; margin-bottom: 14px;
}
.mtx-box {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 14px 16px; min-width: 0;
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  box-shadow: 0 1px 3px rgba(18,65,60,.04);
}
.mtx-box-body span { display: block; font-size: .8rem; color: var(--muted); margin-bottom: 3px; }
.mtx-box-body b { display: block; font-size: 1.15rem; font-weight: 700; color: var(--txt); }
.mtx-box-body small { display: block; font-size: .75rem; font-weight: 600; color: var(--teal); margin-top: 2px; }
.mtx-box-ico { width: 42px; height: 42px; border-radius: 12px; flex: none; display: grid; place-items: center; }
.mtx-box-ico.sky { background: var(--sky-soft); color: var(--sky); }
.mtx-box-ico.teal { background: var(--teal-soft); color: var(--teal); }
.mtx-box-ico.amber { background: var(--amber-soft); color: var(--amber); }
.mtx-box-ico.coral { background: var(--coral-soft); color: var(--coral); }

/* buttons */
.mtx-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  height: 38px; padding: 0 15px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--card); color: var(--txt); font: inherit; font-size: .87rem; font-weight: 600; cursor: pointer;
}
.mtx-btn:hover:not(:disabled) { background: var(--soft); }
.mtx-btn.primary { background: var(--teal); border-color: var(--teal); color: #fff; }
.mtx.dark .mtx-btn.primary { color: #06302b; }
.mtx-btn.primary:hover:not(:disabled) { background: var(--teal-hover); border-color: var(--teal-hover); }
.mtx-btn:disabled { opacity: .6; cursor: default; }
.mtx-spin { animation: mtx-rot 1s linear infinite; }
@keyframes mtx-rot { to { transform: rotate(360deg); } }

/* filters */
.mtx-filters { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; align-items: center; }
.mtx-search { position: relative; flex: 1 1 220px; }
.mtx-search svg { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--muted); pointer-events: none; }
.mtx-date-group { display: inline-flex; align-items: center; gap: 6px; }
.mtx-select {
  height: 38px; padding: 0 10px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--field); color: var(--txt); font: inherit; font-size: .84rem; font-weight: 600;
  cursor: pointer;
}
.mtx-select:focus { outline: none; border-color: var(--teal); box-shadow: 0 0 0 3px var(--teal-soft); }
.mtx-seg {
  display: inline-flex; padding: 3px; gap: 2px; border-radius: 10px;
  background: var(--card); border: 1px solid var(--line); flex-wrap: wrap;
}
.mtx-seg button {
  padding: 6px 11px; border: 0; border-radius: 7px; background: transparent;
  color: var(--muted); font: inherit; font-size: .8rem; font-weight: 600; cursor: pointer;
}
.mtx-seg button.on { background: var(--teal); color: #fff; }
.mtx.dark .mtx-seg button.on { color: #06302b; }

.mtx-input {
  width: 100%; height: 38px; padding: 0 12px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--field); color: var(--txt); font: inherit; font-size: .88rem;
}
.mtx-textarea {
  width: 100%; min-height: 76px; padding: 9px 12px; border-radius: 10px;
  border: 1px solid var(--line); background: var(--field); color: var(--txt);
  font: inherit; font-size: .86rem; resize: vertical;
}
.mtx-input:focus, .mtx-textarea:focus { outline: none; border-color: var(--teal); box-shadow: 0 0 0 3px var(--teal-soft); }
.mtx-search .mtx-input { padding-left: 36px; }
.mtx.dark .mtx-input, .mtx.dark .mtx-textarea, .mtx.dark .mtx-select { color-scheme: dark; }

/* searchable dropdown (compact) */
.ss-wrap { position: relative; width: 100%; }
.ss-trigger {
  width: 100%; height: 38px; padding: 0 12px; border-radius: 10px;
  border: 1px solid var(--line); background: var(--field); color: var(--txt);
  font: inherit; font-size: .86rem; cursor: pointer;
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  text-align: left; transition: border-color .15s, box-shadow .15s;
}
.ss-trigger:hover { border-color: var(--teal); }
.ss-trigger.open { border-color: var(--teal); box-shadow: 0 0 0 3px var(--teal-soft); }
.ss-trigger-main {
  flex: 1; min-width: 0; font-weight: 500;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.ss-trigger-ph { color: var(--muted); font-weight: 400; }
.ss-chevron { flex: none; color: var(--muted); transition: transform .15s ease; }
.ss-trigger.open .ss-chevron { transform: rotate(180deg); color: var(--teal); }

.ss-panel {
  position: absolute; top: calc(100% + 5px); left: 0; right: 0; z-index: 80;
  background: var(--card); border: 1px solid var(--line); border-radius: 10px;
  box-shadow: 0 10px 26px rgba(10, 40, 36, .16); overflow: hidden;
}
.ss-search-box {
  position: relative; padding: 6px; border-bottom: 1px solid var(--line);
  background: var(--section);
}
.ss-search-box svg {
  position: absolute; left: 15px; top: 50%; transform: translateY(-50%);
  color: var(--muted); pointer-events: none;
}
.ss-search-input {
  width: 100%; height: 32px; padding: 0 10px 0 30px; border-radius: 7px;
  border: 1px solid var(--line); background: var(--field); color: var(--txt);
  font: inherit; font-size: .82rem; outline: none;
}
.ss-search-input:focus { border-color: var(--teal); }
.ss-list { max-height: 190px; overflow-y: auto; padding: 4px; }
.ss-opt {
  width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding: 7px 10px; border: 0; border-radius: 7px; background: transparent;
  color: var(--txt); font: inherit; font-size: .84rem; cursor: pointer; text-align: left;
  transition: background .12s ease;
}
.ss-opt:hover { background: var(--soft); }
.ss-opt.selected { background: var(--teal-soft); color: var(--teal); font-weight: 600; }
.ss-opt-title {
  flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.ss-opt-right { flex: none; display: inline-flex; align-items: center; gap: 5px; }
.ss-opt-badge {
  font-size: .78rem; font-weight: 600; color: var(--teal); white-space: nowrap;
}
.ss-empty { padding: 10px; text-align: center; font-size: .8rem; color: var(--muted); }

/* table */
.mtx-card {
  background: var(--card); border: 1px solid var(--line); border-radius: 14px;
  overflow: hidden; box-shadow: 0 1px 3px rgba(18,65,60,.04);
}
.mtx-table-scroll {
  width: 100%;
  overflow-x: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--line) transparent;
}
.mtx-table-scroll::-webkit-scrollbar {
  height: 6px;
}
.mtx-table-scroll::-webkit-scrollbar-track {
  background: transparent;
}
.mtx-table-scroll::-webkit-scrollbar-thumb {
  background: var(--line);
  border-radius: 999px;
}
.mtx-table-scroll::-webkit-scrollbar-thumb:hover {
  background: var(--muted);
}
.mtx table {
  width: max-content;
  min-width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  font-size: .85rem;
}
.mtx th {
  text-align: left;
  padding: 12px 16px;
  font-weight: 700;
  font-size: .78rem;
  color: var(--muted);
  background: var(--soft);
  white-space: nowrap;
  border-bottom: 1px solid var(--line);
}
.mtx-sort-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
}
.mtx-sort-btn:hover, .mtx-sort-btn.active { color: var(--teal); }
.mtx td {
  padding: 11px 16px;
  border-bottom: 1px solid var(--line);
  vertical-align: middle;
  white-space: nowrap;
  background: var(--card);
}
.mtx tbody tr:last-child td { border-bottom: 0; }
.mtx tbody tr:hover td { background: var(--soft); }
.mtx .num { text-align: right; }

.mtx th.sticky-r, .mtx td.sticky-r {
  position: sticky; right: 0; z-index: 3;
  box-shadow: -6px 0 12px -8px rgba(18, 65, 60, .14);
}
.mtx th.sticky-r { background: var(--soft); z-index: 4; }
.mtx tbody tr:hover td.sticky-r { background: var(--soft); }

.mtx-money { font-weight: 700; color: var(--teal); }
.mtx-khr-cell { font-weight: 600; color: var(--teal); }
.mtx-sub {
  display: block; font-size: .75rem; color: var(--muted); margin-top: 2px;
  max-width: 260px; overflow: hidden; text-overflow: ellipsis;
}

.mtx-badge {
  display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px;
  border-radius: 999px; font-size: .76rem; font-weight: 600;
}
.mtx-badge::before { content: ''; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.mtx-badge.pending { background: var(--amber-soft); color: var(--amber); }
.mtx-badge.in_progress { background: var(--sky-soft); color: var(--sky); }
.mtx-badge.completed { background: var(--teal-soft); color: var(--teal); }

.mtx-actions { display: inline-flex; gap: 6px; }
.mtx-icon-btn {
  width: 32px; height: 32px; display: grid; place-items: center; border-radius: 8px;
  border: 1px solid var(--line); background: var(--card); color: var(--muted); cursor: pointer;
}
.mtx-icon-btn:hover { background: var(--teal-soft); color: var(--teal); border-color: var(--teal); }
.mtx-icon-btn.danger:hover { background: var(--coral-soft); color: var(--coral); border-color: var(--coral); }
.mtx-empty { text-align: center; color: var(--muted); padding: 32px 14px !important; }

.mtx-table-foot {
  display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  padding: 9px 14px; font-size: .8rem; color: var(--muted);
  background: var(--section); border-top: 1px solid var(--line);
}

/* modal */
.mtx-overlay {
  position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; padding: 16px;
  background: rgba(10, 40, 36, .48); backdrop-filter: blur(3px);
}
.mtx-modal {
  width: 100%; max-width: 580px; max-height: calc(100vh - 32px);
  display: flex; flex-direction: column;
  background: var(--card); border: 1px solid var(--line); border-radius: 18px; overflow: hidden;
  box-shadow: 0 24px 60px rgba(0,0,0,.24);
}
.mtx-modal-head {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 16px 22px; border-bottom: 1px solid var(--line);
}
.mtx-modal-body { padding: 18px 22px; overflow-y: auto; display: flex; flex-direction: column; gap: 12px; }
.mtx-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.mtx-field label { display: block; margin-bottom: 5px; font-size: .79rem; font-weight: 600; color: var(--muted); }
.mtx-req { color: var(--coral); margin-left: 2px; }

.mtx-foot {
  display: flex; justify-content: flex-end; gap: 10px;
  padding: 14px 22px; border-top: 1px solid var(--line);
}

@media (max-width: 1180px) { .mtx-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 640px) {
  .mtx-stats, .mtx-grid-2 { grid-template-columns: 1fr; }
}
`;

function SearchSelect({
  value,
  onChange,
  options,
  placeholder,
  searchPlaceholder,
  emptyText = "មិនមានទិន្នន័យ",
  allowEmpty = false,
  emptyLabel = "",
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const wrapRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  useEffect(() => {
    if (open && inputRef.current) inputRef.current.focus();
    else setQuery("");
  }, [open]);

  const selected = useMemo(
    () => options.find((o) => String(o.value) === String(value)) || null,
    [options, value],
  );

  const filtered = useMemo(() => {
    const kw = query.trim().toLowerCase();
    if (!kw) return options;
    return options.filter((o) =>
      `${o.title} ${o.badge || ""} ${o.keywords || ""}`
        .toLowerCase()
        .includes(kw),
    );
  }, [options, query]);

  return (
    <div className="ss-wrap" ref={wrapRef}>
      <button
        type="button"
        className={`ss-trigger ${open ? "open" : ""}`}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="ss-trigger-main">
          {selected ? (
            <>
              {selected.title}
              {selected.badge ? ` (${selected.badge})` : ""}
            </>
          ) : (
            <span className="ss-trigger-ph">{placeholder}</span>
          )}
        </span>
        <ChevronDown size={15} className="ss-chevron" />
      </button>

      {open && (
        <div className="ss-panel">
          <div className="ss-search-box">
            <Search size={13} />
            <input
              ref={inputRef}
              type="text"
              className="ss-search-input"
              placeholder={searchPlaceholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="ss-list">
            {allowEmpty && (
              <button
                type="button"
                className={`ss-opt ${!value ? "selected" : ""}`}
                onClick={() => {
                  onChange("");
                  setOpen(false);
                }}
              >
                <span className="ss-opt-title">{emptyLabel}</span>
                {!value && <Check size={14} />}
              </button>
            )}
            {filtered.map((opt) => {
              const isSelected = String(opt.value) === String(value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  className={`ss-opt ${isSelected ? "selected" : ""}`}
                  onClick={() => {
                    onChange(String(opt.value));
                    setOpen(false);
                  }}
                >
                  <span className="ss-opt-title">{opt.title}</span>
                  <span className="ss-opt-right">
                    {opt.badge && (
                      <span className="ss-opt-badge">{opt.badge}</span>
                    )}
                    {isSelected && <Check size={14} />}
                  </span>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <div className="ss-empty">{emptyText}</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const EMPTY_FORM = {
  room_id: "",
  tenant_id: "",
  issue_title: "",
  description: "",
  cost: "0",
  status: "pending",
};

export default function MaintenancePage() {
  const { lang, t, p } = useTranslate("maintenance");
  const isEn = lang === "en";

  const [requests, setRequests] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [activePrice, setActivePrice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [yearFilter, setYearFilter] = useState("");
  const [monthFilter, setMonthFilter] = useState("");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("request_id");
  const [sortDir, setSortDir] = useState("desc");
  const [isDark, setIsDark] = useState(() =>
    document.documentElement.classList.contains("dark"),
  );

  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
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
      const [mRes, rRes, tRes, cRes, priceRes] = await Promise.allSettled([
        listMaintenanceRequests(),
        listRooms(),
        listTenants(),
        listContracts(),
        getCurrentUtilityPrice(),
      ]);

      const extract = (res) =>
        res.status === "fulfilled"
          ? (res.value?.data?.data ?? res.value?.data ?? res.value ?? [])
          : [];

      const rawM = extract(mRes);
      const rawR = extract(rRes);
      const rawT = extract(tRes);
      const rawC = extract(cRes);
      const rawPrice =
        priceRes.status === "fulfilled"
          ? (priceRes.value?.data?.data ??
            priceRes.value?.data ??
            priceRes.value ??
            null)
          : null;

      setRequests(Array.isArray(rawM) ? rawM : []);
      setRooms(Array.isArray(rawR) ? rawR : []);
      setTenants(Array.isArray(rawT) ? rawT : []);
      setContracts(Array.isArray(rawC) ? rawC : []);
      setActivePrice(
        rawPrice && typeof rawPrice === "object" ? rawPrice : null,
      );
    } catch (err) {
      toastr.error(
        err?.response?.data?.message || err?.message || p.messages.loadError,
        t("error"),
      );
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

  const activeExchangeRate =
    Number(activePrice?.exchange_rate) > 0
      ? Number(activePrice.exchange_rate)
      : DEFAULT_RATE;

  const availableYears = useMemo(() => {
    const set = new Set([String(new Date().getFullYear())]);
    requests.forEach((m) => {
      const d = day(m.created_at);
      if (d.length >= 4) set.add(d.slice(0, 4));
    });
    return Array.from(set).sort((a, b) => Number(b) - Number(a));
  }, [requests]);

  function handleSort(key) {
    if (sortBy === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(key);
      setSortDir(
        key === "cost" || key === "cost_khr" || key === "created_at"
          ? "desc"
          : "asc",
      );
    }
  }

  // ពេលជ្រើសរើសបន្ទប់ -> ចាប់យកអ្នកជួល auto ពី Contracts
  function handleRoomChange(roomId) {
    const autoTenantId = findTenantIdByRoom(
      roomId,
      contracts,
      rooms,
      tenants,
      requests,
    );
    setForm((prev) => ({
      ...prev,
      room_id: roomId,
      tenant_id: autoTenantId,
    }));
  }

  const roomOptions = useMemo(
    () =>
      rooms.map((r) => {
        const rawNum = String(r.room_number || r.room_id);
        const title =
          rawNum.includes("បន្ទប់") || rawNum.toLowerCase().includes("room")
            ? rawNum
            : `${isEn ? "Room" : "បន្ទប់"} ${rawNum}`;
        return {
          value: String(r.room_id),
          title,
          badge: r.floor ? `${isEn ? "F" : "ជាន់"}${r.floor}` : "",
          keywords: `${rawNum} ${r.room_id}`,
        };
      }),
    [rooms, isEn],
  );

  const tenantOptions = useMemo(
    () =>
      tenants.map((tn) => {
        const name = tn.name_kh || tn.full_name || tn.name_en || `#${tn.id}`;
        return {
          value: String(tn.id),
          title: name,
          badge: tn.phone || "",
          keywords: `${name} ${tn.name_en || ""} ${tn.phone || ""} ${tn.id}`,
        };
      }),
    [tenants],
  );

  const filteredRequests = useMemo(() => {
    const kw = search.trim().toLowerCase();
    const list = requests.filter((m) => {
      if (statusFilter && String(m.status || "") !== statusFilter) return false;

      const d = day(m.created_at);
      if (yearFilter && d.slice(0, 4) !== yearFilter) return false;
      if (monthFilter && d.slice(5, 7) !== monthFilter) return false;

      if (!kw) return true;
      return (
        String(m.issue_title ?? "")
          .toLowerCase()
          .includes(kw) ||
        String(m.description ?? "")
          .toLowerCase()
          .includes(kw) ||
        String(m.room_number ?? "")
          .toLowerCase()
          .includes(kw) ||
        String(m.tenant_name_kh ?? m.tenant_full_name ?? m.tenant_name_en ?? "")
          .toLowerCase()
          .includes(kw)
      );
    });

    const getSortVal = (m) => {
      switch (sortBy) {
        case "request_id":
          return Number(m.request_id || 0);
        case "room":
          return String(m.room_number || m.room_id || "");
        case "tenant_name":
          return String(
            m.tenant_name_kh || m.tenant_full_name || m.tenant_name_en || "",
          );
        case "issue_title":
          return String(m.issue_title || "");
        case "cost":
        case "cost_khr":
          return Number(m.cost || 0);
        case "status":
          return String(m.status || "");
        case "created_at":
          return day(m.created_at);
        default:
          return Number(m.request_id || 0);
      }
    };

    return [...list].sort((a, b) => {
      const av = getSortVal(a);
      const bv = getSortVal(b);
      let cmp = 0;
      if (typeof av === "number" && typeof bv === "number") {
        cmp = av - bv;
      } else {
        cmp = String(av).localeCompare(String(bv), undefined, {
          numeric: true,
          sensitivity: "base",
        });
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [
    requests,
    statusFilter,
    yearFilter,
    monthFilter,
    search,
    sortBy,
    sortDir,
  ]);

  const stats = useMemo(() => {
    const total = filteredRequests.length;
    const pending = filteredRequests.filter(
      (m) => m.status === "pending",
    ).length;
    const inProgress = filteredRequests.filter(
      (m) => m.status === "in_progress",
    ).length;
    const totalCost = filteredRequests.reduce(
      (s, m) => s + Number(m.cost || 0),
      0,
    );
    return { total, pending, inProgress, totalCost };
  }, [filteredRequests]);

  function openCreateModal() {
    setEditingItem(null);
    const defaultRoomId = rooms[0] ? String(rooms[0].room_id) : "";
    const autoTenantId = findTenantIdByRoom(
      defaultRoomId,
      contracts,
      rooms,
      tenants,
      requests,
    );
    setForm({
      ...EMPTY_FORM,
      room_id: defaultRoomId,
      tenant_id: autoTenantId,
    });
    setShowModal(true);
  }

  function openEditModal(item) {
    setEditingItem(item);
    const roomIdStr = String(item.room_id ?? "");
    const tenantIdStr = item.tenant_id
      ? String(item.tenant_id)
      : findTenantIdByRoom(roomIdStr, contracts, rooms, tenants, requests);
    setForm({
      room_id: roomIdStr,
      tenant_id: tenantIdStr,
      issue_title: item.issue_title || "",
      description: item.description || "",
      cost: String(item.cost ?? 0),
      status: item.status || "pending",
    });
    setShowModal(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!form.room_id || !form.issue_title.trim()) {
      toastr.warning(p.messages.requiredError, t("missingFields"));
      return;
    }

    setSubmitting(true);
    const payload = {
      room_id: Number(form.room_id),
      tenant_id: form.tenant_id ? Number(form.tenant_id) : null,
      issue_title: form.issue_title.trim(),
      description: form.description.trim() || null,
      cost: Number(form.cost || 0),
      status: form.status,
    };

    try {
      if (editingItem) {
        await updateMaintenanceRequest(editingItem.request_id, payload);
        toastr.success(p.messages.updated);
      } else {
        await createMaintenanceRequest(payload);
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
    const confirm = await Swal.fire({
      icon: "warning",
      title: t("confirmDelete"),
      text: p.messages.deleteConfirm.replace("{name}", item.issue_title),
      showCancelButton: true,
      confirmButtonText: t("delete"),
      cancelButtonText: t("cancel"),
      confirmButtonColor: "#c8483a",
      cancelButtonColor: "#0f766e",
    });
    if (!confirm.isConfirmed) return;

    try {
      await deleteMaintenanceRequest(item.request_id);
      toastr.success(p.messages.deleted);
      fetchData();
    } catch (err) {
      toastr.error(
        err?.response?.data?.message || err?.message || p.messages.deleteError,
        t("error"),
      );
    }
  }

  const statCards = [
    {
      key: "total",
      label: p.stats.totalRequests,
      val: String(stats.total),
      sub: isEn ? "requests" : "សំណើ",
      tone: "sky",
      icon: Wrench,
    },
    {
      key: "pending",
      label: p.stats.pending,
      val: String(stats.pending),
      sub: isEn ? "waiting" : "រង់ចាំ",
      tone: "amber",
      icon: Clock,
    },
    {
      key: "progress",
      label: p.stats.inProgress,
      val: String(stats.inProgress),
      sub: isEn ? "working" : "កំពុងធ្វើ",
      tone: "sky",
      icon: Loader2,
    },
    {
      key: "cost",
      label: p.stats.totalCost,
      val: formatMoney(stats.totalCost),
      sub: `≈ ${formatKHR(stats.totalCost, activeExchangeRate)}`,
      tone: "teal",
      icon: DollarSign,
    },
  ];

  const renderSortIcon = (key) => {
    if (sortBy !== key)
      return <ArrowUpDown size={13} style={{ opacity: 0.55 }} />;
    return sortDir === "asc" ? <ArrowUp size={13} /> : <ArrowDown size={13} />;
  };

  const columns = [
    { key: "request_id", label: "#", minWidth: 80 },
    { key: "room", label: p.fields.room, minWidth: 115 },
    {
      key: "tenant_name",
      label: isEn ? "Tenant Name" : "ឈ្មោះអ្នកជួល",
      minWidth: 155,
    },
    { key: "issue_title", label: p.fields.issueTitle, minWidth: 220 },
    { key: "cost", label: `${p.fields.cost} ($)`, minWidth: 125 },
    {
      key: "cost_khr",
      label: isEn ? "KHR (៛)" : "លុយខ្មែរ (៛)",
      minWidth: 135,
    },
    { key: "status", label: p.fields.status, minWidth: 130 },
    { key: "created_at", label: p.fields.createdAt, minWidth: 145 },
  ];

  const hasDateFilter = Boolean(yearFilter || monthFilter);

  return (
    <div className={`mtx ${isDark ? "dark" : ""}`}>
      <style>{css}</style>

      {/* Header */}
      <div className="mtx-head">
        <div className="mtx-title">
          <span className="mtx-title-ico">
            <Wrench size={20} strokeWidth={1.9} />
          </span>
          <div>
            <h2>{p.title}</h2>
            <p>{p.subtitle}</p>
          </div>
        </div>
        <button className="mtx-btn primary" onClick={openCreateModal}>
          <Plus size={16} strokeWidth={2.3} />
          <span>{p.addBtn}</span>
        </button>
      </div>

      {/* Stat Cards */}
      <div className="mtx-stats">
        {statCards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.key} className="mtx-box">
              <div className="mtx-box-body">
                <span>{c.label}</span>
                <b>{loading ? "..." : c.val}</b>
                {!loading && <small>{c.sub}</small>}
              </div>
              <span className={`mtx-box-ico ${c.tone}`}>
                <Icon size={19} />
              </span>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="mtx-filters">
        <div className="mtx-search">
          <Search size={15} />
          <input
            className="mtx-input"
            type="text"
            placeholder={p.searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="mtx-date-group">
          <select
            className="mtx-select"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            aria-label={isEn ? "Filter by month" : "ជ្រើសរើសខែ"}
          >
            <option value="">{isEn ? "All Months" : "គ្រប់ខែ"}</option>
            {MONTHS.map((m) => (
              <option key={m.value} value={m.value}>
                {isEn ? m.en : m.kh}
              </option>
            ))}
          </select>

          <select
            className="mtx-select"
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            aria-label={isEn ? "Filter by year" : "ជ្រើសរើសឆ្នាំ"}
          >
            <option value="">{isEn ? "All Years" : "គ្រប់ឆ្នាំ"}</option>
            {availableYears.map((y) => (
              <option key={y} value={y}>
                {isEn ? y : `ឆ្នាំ ${y}`}
              </option>
            ))}
          </select>

          {hasDateFilter && (
            <button
              type="button"
              className="mtx-btn"
              onClick={() => {
                setMonthFilter("");
                setYearFilter("");
              }}
              title={isEn ? "Clear month/year filter" : "សម្អាតខែ/ឆ្នាំ"}
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="mtx-seg">
          {[
            { val: "", label: p.statusLabel.all },
            { val: "pending", label: p.statusLabel.pending },
            { val: "in_progress", label: p.statusLabel.in_progress },
            { val: "completed", label: p.statusLabel.completed },
          ].map((opt) => (
            <button
              key={opt.val}
              type="button"
              className={statusFilter === opt.val ? "on" : ""}
              onClick={() => setStatusFilter(opt.val)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <button className="mtx-btn" onClick={fetchData} disabled={loading}>
          <RefreshCw size={14} className={loading ? "mtx-spin" : ""} />
          <span>{t("refresh")}</span>
        </button>
      </div>

      {/* Table */}
      <div className="mtx-card">
        <div className="mtx-table-scroll">
          <table>
            <thead>
              <tr>
                {columns.map((col) => {
                  const isActive = sortBy === col.key;
                  return (
                    <th
                      key={col.key}
                      style={{ minWidth: col.minWidth }}
                      aria-sort={
                        isActive
                          ? sortDir === "asc"
                            ? "ascending"
                            : "descending"
                          : "none"
                      }
                    >
                      <button
                        type="button"
                        className={`mtx-sort-btn ${isActive ? "active" : ""}`}
                        onClick={() => handleSort(col.key)}
                      >
                        <span>{col.label}</span>
                        {renderSortIcon(col.key)}
                      </button>
                    </th>
                  );
                })}
                <th className="num sticky-r" style={{ minWidth: 108 }}>
                  {t("actions")}
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredRequests.map((m) => {
                const tenantName =
                  m.tenant_name_kh ||
                  m.tenant_full_name ||
                  m.tenant_name_en ||
                  "-";
                const st = m.status || "pending";

                return (
                  <tr key={m.request_id}>
                    <td style={{ fontWeight: 700, color: "var(--muted)" }}>
                      #{m.request_id}
                    </td>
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
                        {m.room_number || `#${m.room_id}`}
                      </span>
                    </td>
                    <td style={{ fontWeight: 600 }}>{tenantName}</td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{m.issue_title}</div>
                      {m.description && (
                        <span className="mtx-sub">{m.description}</span>
                      )}
                    </td>
                    <td className="mtx-money">{formatMoney(m.cost)}</td>
                    <td className="mtx-khr-cell">
                      {formatKHR(m.cost, activeExchangeRate)}
                    </td>
                    <td>
                      <span className={`mtx-badge ${st}`}>
                        {p.statusLabel[st] || st}
                      </span>
                    </td>
                    <td>
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          fontWeight: 600,
                        }}
                      >
                        <CalendarDays
                          size={14}
                          style={{ color: "var(--muted)" }}
                        />
                        {day(m.created_at)}
                      </span>
                    </td>
                    <td className="num sticky-r">
                      <div className="mtx-actions">
                        <button
                          className="mtx-icon-btn"
                          title={t("edit")}
                          onClick={() => openEditModal(m)}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          className="mtx-icon-btn danger"
                          title={t("delete")}
                          onClick={() => handleDelete(m)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!loading && filteredRequests.length === 0 && (
                <tr>
                  <td colSpan={9} className="mtx-empty">
                    {p.empty}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="mtx-table-foot">
          <span>
            {isEn
              ? `Showing ${filteredRequests.length} of ${requests.length} requests • Rate: $1 = ${activeExchangeRate.toLocaleString()} ៛`
              : `កំពុងបង្ហាញ ${filteredRequests.length} / ${requests.length} សំណើ • អត្រា: $1 = ${activeExchangeRate.toLocaleString()} ៛`}
          </span>
          <span>{p.scrollHint}</span>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div
          className="mtx-overlay"
          onMouseDown={(e) =>
            e.target === e.currentTarget && setShowModal(false)
          }
        >
          <div className="mtx-modal" role="dialog" aria-modal="true">
            <div className="mtx-modal-head">
              <div>
                <h3>{editingItem ? p.editTitle : p.addTitle}</h3>
                <p
                  style={{
                    fontSize: ".79rem",
                    color: "var(--muted)",
                    marginTop: 2,
                  }}
                >
                  {p.modalDesc}
                </p>
              </div>
              <button
                type="button"
                className="mtx-icon-btn"
                onClick={() => setShowModal(false)}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="mtx-modal-body">
                <div className="mtx-grid-2">
                  <div className="mtx-field">
                    <label>
                      {p.fields.room}
                      <span className="mtx-req">*</span>
                    </label>
                    <SearchSelect
                      value={form.room_id}
                      onChange={handleRoomChange}
                      options={roomOptions}
                      placeholder={p.placeholders.selectRoom}
                      searchPlaceholder={
                        isEn ? "Search room..." : "ស្វែងរកបន្ទប់..."
                      }
                    />
                  </div>
                  <div className="mtx-field">
                    <label>{p.fields.tenant}</label>
                    <SearchSelect
                      value={form.tenant_id}
                      onChange={(val) => setForm({ ...form, tenant_id: val })}
                      options={tenantOptions}
                      placeholder={p.placeholders.noTenant}
                      searchPlaceholder={
                        isEn ? "Search tenant..." : "ស្វែងរកអ្នកជួល..."
                      }
                      allowEmpty
                      emptyLabel={p.placeholders.noTenant}
                    />
                  </div>
                </div>

                <div className="mtx-field">
                  <label>
                    {p.fields.issueTitle}
                    <span className="mtx-req">*</span>
                  </label>
                  <input
                    className="mtx-input"
                    type="text"
                    required
                    placeholder={p.placeholders.issueTitle}
                    value={form.issue_title}
                    onChange={(e) =>
                      setForm({ ...form, issue_title: e.target.value })
                    }
                  />
                </div>

                <div className="mtx-field">
                  <label>{p.fields.description}</label>
                  <textarea
                    className="mtx-textarea"
                    placeholder={p.placeholders.description}
                    value={form.description}
                    onChange={(e) =>
                      setForm({ ...form, description: e.target.value })
                    }
                  />
                </div>

                <div className="mtx-grid-2">
                  <div className="mtx-field">
                    <label>{p.fields.cost}</label>
                    <input
                      className="mtx-input"
                      type="number"
                      step="0.01"
                      min="0"
                      value={form.cost}
                      onChange={(e) =>
                        setForm({ ...form, cost: e.target.value })
                      }
                    />
                  </div>
                  <div className="mtx-field">
                    <label>{p.fields.status}</label>
                    <select
                      className="mtx-input"
                      value={form.status}
                      onChange={(e) =>
                        setForm({ ...form, status: e.target.value })
                      }
                    >
                      <option value="pending">{p.statusLabel.pending}</option>
                      <option value="in_progress">
                        {p.statusLabel.in_progress}
                      </option>
                      <option value="completed">
                        {p.statusLabel.completed}
                      </option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="mtx-foot">
                <button
                  type="button"
                  className="mtx-btn"
                  onClick={() => setShowModal(false)}
                >
                  {t("cancel")}
                </button>
                <button
                  type="submit"
                  className="mtx-btn primary"
                  disabled={submitting}
                >
                  {submitting
                    ? t("saving")
                    : editingItem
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
