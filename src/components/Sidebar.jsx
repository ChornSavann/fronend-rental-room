import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Building2,
  Users,
  Zap,
  Receipt,
  Wallet,
  FileSpreadsheet,
  UserCog,
  ChevronDown,
  Wrench,
  BellRing,
  ClipboardCheck,
  BarChart3,
  Settings,
} from "lucide-react";
import { useTranslate } from "../utils/translate";

const MENU = [
  {
    key: "dashboard",
    label: "ផ្ទាំងគ្រប់គ្រង",
    en: "Dashboard",
    path: "/dashboard",
    icon: LayoutDashboard,
  },

  {
    type: "header",
    key: "operationsHeader",
    label: "អចលនទ្រព្យ & អ្នកជួល",
    en: "Operations",
  },
  {
    key: "properties",
    label: "អគារ & បន្ទប់",
    en: "Properties & Rooms",
    icon: Building2,
    children: [
      {
        key: "buildings",
        label: "គ្រប់គ្រងអគារ",
        en: "Buildings",
        path: "/buildings",
      },
      {
        key: "roomtype",
        label: "ប្រភេទបន្ទប់",
        en: "Room Types",
        path: "/roomtype",
      },
      {
        key: "room",
        label: "បញ្ជីបន្ទប់",
        en: "Rooms",
        path: "/rooms",
      },
    ],
  },
  {
    key: "tenants",
    label: "អ្នកជួល & កិច្ចសន្យា",
    en: "Tenants & Leases",
    icon: Users,
    children: [
      {
        key: "tenants-list",
        label: "បញ្ជីអ្នកជួល",
        en: "Tenants List",
        path: "/tenants",
      },
      {
        key: "tenant-room-details",
        label: "អ្នកជួល & បន្ទប់",
        en: "Tenant & Room Details",
        path: "/tenant-room-details",
      },
      {
        key: "contracts",
        label: "កិច្ចសន្យាជួល",
        en: "Contracts",
        path: "/contracts",
      },
      {
        key: "deposits",
        label: "ប្រាក់កក់ & កាត់កង",
        en: "Deposits",
        path: "/deposits",
      },
      {
        key: "documents",
        label: "ឯកសារ & ID",
        en: "Documents & ID",
        path: "/documents",
      },
    ],
  },
  {
    key: "maintenance",
    label: "សំណើជួសជុល",
    en: "Maintenance",
    path: "/maintenance",
    icon: Wrench,
  },

  {
    type: "header",
    key: "financeHeader",
    label: "ហិរញ្ញវត្ថុ & ទឹកភ្លើង",
    en: "Finance & Utilities",
  },
  {
    key: "utilities",
    label: "ទឹកភ្លើង និងកុងទ័រ",
    en: "Utilities",
    icon: Zap,
    children: [
      {
        key: "utilityPrices",
        label: "តម្លៃទឹកភ្លើង",
        en: "Utility Prices",
        path: "/utility-prices",
      },
      {
        key: "meterReadings",
        label: "កត់ត្រាកុងទ័រ",
        en: "Meter Readings",
        path: "/utility-readings",
      },
    ],
  },
  {
    key: "billing",
    label: "ទូទាត់ប្រាក់",
    en: "Billing",
    icon: Receipt,
    children: [
      {
        key: "invoices",
        label: "វិក្កយបត្រ",
        en: "Invoices",
        path: "/invoices",
      },
      {
        key: "payments",
        label: "ការទូទាត់ប្រាក់",
        en: "Payments",
        path: "/payments",
      },
      {
        key: "vouchers",
        label: "ប័ណ្ណទូទាត់",
        en: "Vouchers",
        path: "/vouchers",
      },
    ],
  },
  {
    key: "payment-tracker",
    label: "តាមដានការបង់ប្រាក់",
    en: "Payment Tracker",
    path: "/payment-tracker",
    icon: ClipboardCheck,
  },
  {
    key: "expenses",
    label: "គ្រប់គ្រងចំណាយ",
    en: "Expenses",
    path: "/expenses",
    icon: Wallet,
  },
  {
    key: "monthly-bills",
    label: "វិក្កយបត្រប្រចាំខែ",
    en: "Monthly Bills",
    path: "/monthlybill",
    icon: FileSpreadsheet,
  },

  {
    type: "header",
    key: "report",
    label: "របាយការណ៍",
    en: "Reports",
  },
  {
    key: "reports",
    label: "របាយការណ៍",
    en: "Reports",
    icon: BarChart3,
    children: [
      {
        key: "invoices-report",
        label: "វិក្កយបត្រ",
        en: "Invoices",
        path: "/invoicesReport",
      },
      {
        key: "payments-report",
        label: "ការទូទាត់",
        en: "Payments",
        path: "/payment-report",
      },
      {
        key: "deposit-report",
        label: "របាយការណ៍ប្រាក់កក់",
        en: "Deposit Report",
        path: "/deposit-report",
      },
      {
        key: "voucher-report",
        label: "របាយការណ៍ប័ណ្ណ",
        en: "Voucher Report",
        path: "/voucher-report",
      },
      {
        key: "analytic-report",
        label: "ក្រាហ្វិកវិភាគ",
        en: "Analytics Charts",
        path: "/analytic-report",
      },
      {
        key: "reconciliation-report",
        label: "ផ្ទៀងផ្ទាត់ និងសង្ខេប",
        en: "Reconciliation & Executive",
        path: "/reconciliation-report",
      },
      {
        key: "profit-report",
        label: "ចំណេញ និងខាត (P&L)",
        en: "Profit & Loss",
        path: "/profit-report",
      },
    ],
  },

  {
    key: "setting",
    label: "ការកំណត់",
    en: "Settings",
    icon: Settings,
    children: [
      {
        key: "reminders",
        label: "ការរំលឹក Telegram",
        en: "Reminders",
        path: "/reminders",
        icon: BellRing,
      },
      {
        key: "users",
        label: "អ្នកប្រើប្រាស់",
        en: "Users",
        path: "/users",
        icon: UserCog,
        adminOnly: true,
      },
    ],
  },
];

const css = `
@import url('https://fonts.googleapis.com/css2?family=Battambang:wght@400;700&display=swap');
.sb {
  --bg: #222b32;
  --line: rgba(255,255,255,.09);
  --txt: #cbd5de;
  --muted: #8b9aa6;
  --hover: rgba(255,255,255,.065);
  --accent: #2dd4bf;
  --accent-soft: rgba(45,212,191,.13);
  --active-bg: rgba(94,234,212,.16);
  --active-border: rgba(94,234,212,.28);
  --active-txt: #a7f3e8;
  height: 100vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--bg);
  color: var(--txt);
  text-align: left;
  font-family: 'Khmer OS Battambang', 'Battambang', system-ui, sans-serif;
  transition: width .22s cubic-bezier(.22,1,.36,1), background-color .2s ease;
  user-select: none;
}
.sb.dark {
  --bg: #141a1f;
  --accent: #26a69a;
  --accent-soft: rgba(38,166,154,.16);
  --active-bg: rgba(45,212,191,.14);
  --active-border: rgba(45,212,191,.24);
  --active-txt: #99f6e4;
  border-right: 1px solid var(--line);
}
.sb *, .sb *::before, .sb *::after { box-sizing: border-box; }
.sb button { font-family: inherit; }

.sb-brand {
  flex: none;
  height: 64px;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 16px;
  white-space: nowrap;
  border-bottom: 1px solid var(--line);
}
.sb-logo {
  flex: none;
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  border-radius: 11px;
  background: rgba(94,234,212,.16);
  border: 1px solid rgba(94,234,212,.28);
  color: var(--active-txt);
}
.sb-brand-txt { display: flex; flex-direction: column; min-width: 0; line-height: 1.35; }
.sb-brand-name { color: #fff; font-size: .95rem; font-weight: 700; overflow: hidden; text-overflow: ellipsis; }
.sb-brand-sub { color: var(--muted); font-size: .72rem; }
.sb.closed .sb-brand { justify-content: center; padding: 0; }

.sb-nav {
  flex: 1;
  overflow-x: hidden;
  overflow-y: auto;
  padding: 10px 10px 16px;
  scrollbar-width: thin;
  scrollbar-color: rgba(255,255,255,.16) transparent;
}
.sb-nav::-webkit-scrollbar { width: 5px; }
.sb-nav::-webkit-scrollbar-thumb { background: rgba(255,255,255,.14); border-radius: 999px; }

.sb-header {
  padding: 16px 12px 6px;
  color: var(--muted);
  font-size: .69rem;
  font-weight: 700;
  letter-spacing: .04em;
  text-transform: uppercase;
  white-space: nowrap;
  overflow: hidden;
}
.sb.closed .sb-header {
  height: 1px;
  margin: 10px 12px;
  padding: 0;
  font-size: 0;
  background: var(--line);
}

.sb-link {
  position: relative;
  display: flex;
  align-items: center;
  gap: 11px;
  width: 100%;
  min-height: 39px;
  margin-bottom: 2px;
  padding: 8px 11px;
  border: 1px solid transparent;
  border-radius: 10px;
  background: transparent;
  color: var(--txt);
  font-size: .855rem;
  font-weight: 400;
  text-align: left;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
  transition: background .15s ease, color .15s ease, border-color .15s ease;
}
.sb-link:hover { background: var(--hover); color: #fff; }
.sb-link:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
.sb-link.active {
  background: var(--active-bg);
  border-color: var(--active-border);
  color: var(--active-txt);
  font-weight: 700;
  box-shadow: none;
}
.sb-link.parent-on:not(.active) {
  background: var(--accent-soft);
  color: #fff;
  font-weight: 700;
}
.sb-ico {
  flex: none;
  width: 20px;
  display: grid;
  place-items: center;
  color: var(--muted);
  transition: color .15s ease;
}
.sb-link:hover .sb-ico,
.sb-link.parent-on .sb-ico,
.sb-link.active .sb-ico { color: var(--accent); }

.sb-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 1.45;
}
.sb-arrow {
  flex: none;
  color: var(--muted);
  transition: transform .22s cubic-bezier(.22,1,.36,1);
}
.sb-link.open .sb-arrow { transform: rotate(180deg); color: #fff; }
.sb.closed .sb-nav .sb-link { justify-content: center; padding: 8px 0; }

.sb-sub {
  display: grid;
  grid-template-rows: 0fr;
  visibility: hidden;
  transition: grid-template-rows .22s cubic-bezier(.22,1,.36,1), visibility .22s;
}
.sb-sub.open { grid-template-rows: 1fr; visibility: visible; }
.sb-sub > div { min-height: 0; overflow: hidden; }
.sb-sub-in {
  margin: 2px 0 6px 20px;
  padding-left: 11px;
  border-left: 1.5px solid var(--line);
}
.sb-sub .sb-link {
  min-height: 34px;
  padding: 5px 10px;
  font-size: .82rem;
}
.sb-sub .sb-link.active::before {
  content: "";
  position: absolute;
  left: -13px;
  top: 50%;
  transform: translateY(-50%);
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--accent);
}
.sb-dot {
  flex: none;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: currentColor;
  opacity: .55;
}
.sb-sub .sb-link.active .sb-dot { opacity: 1; }

.sb-fly { position: fixed; z-index: 60; padding-left: 10px; }
.sb-fly-card {
  min-width: 215px;
  padding: 7px;
  background: var(--bg);
  border: 1px solid var(--line);
  border-radius: 12px;
  box-shadow: 0 18px 40px rgba(0,0,0,.38);
  animation: sb-in .14s ease-out;
}
.sb-fly-title {
  margin-bottom: 5px;
  padding: 5px 11px 8px;
  border-bottom: 1px solid var(--line);
  color: var(--muted);
  font-size: .76rem;
  font-weight: 700;
}
@keyframes sb-in {
  from { opacity: 0; transform: translateX(-6px); }
  to { opacity: 1; transform: translateX(0); }
}

.sb-foot {
  flex: none;
  padding: 11px 16px;
  border-top: 1px solid var(--line);
  color: var(--muted);
  font-size: .72rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.sb.closed .sb-foot { padding: 11px 0; text-align: center; }

@media (prefers-reduced-motion: reduce) {
  .sb, .sb-link, .sb-sub, .sb-arrow, .sb-fly-card { transition: none; animation: none; }
}
`;

function getItemText(item, p, t, lang) {
  const mapped = item.key ? p?.menu?.[item.key] : undefined;
  if (mapped) return mapped;
  if (item.key && t(item.key) !== item.key) return t(item.key);
  return lang === "en" ? item.en : item.label;
}

function filterChildrenByRole(children = [], isAdmin) {
  return children.filter((c) => !c.adminOnly || isAdmin);
}

function Group({ item, isOpen, pathname, p, t, lang }) {
  const Icon = item.icon;
  const childActive = item.children.some((c) => pathname.startsWith(c.path));
  const [open, setOpen] = useState(childActive);
  const [fly, setFly] = useState(null);
  const groupRef = useRef(null);
  const btnRef = useRef(null);

  const groupLabel = getItemText(item, p, t, lang);

  useEffect(() => {
    if (childActive) setOpen(true);
  }, [childActive]);

  useEffect(() => {
    if (isOpen) setFly(null);
  }, [isOpen]);

  useEffect(() => {
    if (!fly) return undefined;
    const onDown = (e) => {
      if (groupRef.current && !groupRef.current.contains(e.target)) {
        setFly(null);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") setFly(null);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [fly]);

  const showFly = () => {
    if (isOpen || !btnRef.current) return;
    const r = btnRef.current.getBoundingClientRect();
    const estimatedHeight = item.children.length * 38 + 46;
    const top = Math.min(
      Math.max(12, window.innerHeight - estimatedHeight - 12),
      r.top,
    );
    setFly({ top, left: r.right });
  };
  const hideFly = () => setFly(null);

  return (
    <div ref={groupRef} onMouseEnter={showFly} onMouseLeave={hideFly}>
      <button
        ref={btnRef}
        type="button"
        className={`sb-link ${isOpen && open ? "open" : ""} ${childActive ? "parent-on" : ""}`}
        aria-expanded={isOpen ? open : Boolean(fly)}
        title={groupLabel}
        onClick={() =>
          isOpen ? setOpen((v) => !v) : fly ? hideFly() : showFly()
        }
      >
        <span className="sb-ico">
          <Icon size={17} strokeWidth={1.9} />
        </span>
        {isOpen && (
          <>
            <span className="sb-label">{groupLabel}</span>
            <ChevronDown size={15} className="sb-arrow" />
          </>
        )}
      </button>

      {isOpen && (
        <div className={`sb-sub ${open ? "open" : ""}`}>
          <div>
            <div className="sb-sub-in">
              {item.children.map((c) => {
                const childLabel = getItemText(c, p, t, lang);
                return (
                  <NavLink
                    key={c.path}
                    to={c.path}
                    title={childLabel}
                    className={({ isActive }) =>
                      `sb-link ${isActive ? "active" : ""}`
                    }
                  >
                    <span className="sb-dot" aria-hidden="true" />
                    <span className="sb-label">{childLabel}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {!isOpen && fly && (
        <div className="sb-fly" style={{ top: fly.top, left: fly.left }}>
          <div className="sb-fly-card">
            <div className="sb-fly-title">{groupLabel}</div>
            {item.children.map((c) => {
              const childLabel = getItemText(c, p, t, lang);
              return (
                <NavLink
                  key={c.path}
                  to={c.path}
                  onClick={hideFly}
                  className={({ isActive }) =>
                    `sb-link ${isActive ? "active" : ""}`
                  }
                >
                  <span className="sb-dot" aria-hidden="true" />
                  <span className="sb-label">{childLabel}</span>
                </NavLink>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default function Sidebar({ isOpen, userRole, isDark: controlledDark }) {
  const { pathname } = useLocation();
  const { lang, t, p } = useTranslate("sidebar");
  const [domDark, setDomDark] = useState(() =>
    document.documentElement.classList.contains("dark"),
  );

  useEffect(() => {
    if (typeof controlledDark === "boolean") return undefined;
    const observer = new MutationObserver(() => {
      setDomDark(document.documentElement.classList.contains("dark"));
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, [controlledDark]);

  const isDark = typeof controlledDark === "boolean" ? controlledDark : domDark;

  const isAdmin =
    String(userRole || "")
      .trim()
      .toLowerCase() === "admin";
  const visible = MENU.reduce((acc, item) => {
    if (item.adminOnly && !isAdmin) return acc;
    if (item.children) {
      const children = filterChildrenByRole(item.children, isAdmin);
      if (children.length === 0) return acc;
      acc.push({ ...item, children });
      return acc;
    }
    acc.push(item);
    return acc;
  }, []);

  return (
    <aside
      className={`sb ${isOpen ? "" : "closed"} ${isDark ? "dark" : ""}`}
      style={{ width: isOpen ? 256 : 72 }}
    >
      <style>{css}</style>

      <div className="sb-brand">
        <span className="sb-logo">
          <Building2 size={18} strokeWidth={2.1} />
        </span>
        {isOpen && (
          <div className="sb-brand-txt">
            <span className="sb-brand-name">{t("appName")}</span>
            <span className="sb-brand-sub">
              {lang === "en" ? "Management Portal" : "ប្រព័ន្ធគ្រប់គ្រងផ្ទះជួល"}
            </span>
          </div>
        )}
      </div>

      <nav
        className="sb-nav"
        aria-label={p?.navAria || (lang === "en" ? "Main menu" : "មីនុយមេ")}
      >
        {visible.map((item, i) => {
          if (item.type === "header") {
            const headerLabel = getItemText(item, p, t, lang);
            return (
              <div key={item.key || `h-${i}`} className="sb-header">
                {headerLabel}
              </div>
            );
          }
          if (item.children) {
            return (
              <Group
                key={item.key || item.label}
                item={item}
                isOpen={isOpen}
                pathname={pathname}
                p={p}
                t={t}
                lang={lang}
              />
            );
          }
          const Icon = item.icon;
          const itemLabel = getItemText(item, p, t, lang);
          return (
            <NavLink
              key={item.path}
              to={item.path}
              title={itemLabel}
              className={({ isActive }) =>
                `sb-link ${isActive ? "active" : ""}`
              }
            >
              <span className="sb-ico">
                <Icon size={17} strokeWidth={1.9} />
              </span>
              {isOpen && <span className="sb-label">{itemLabel}</span>}
            </NavLink>
          );
        })}
      </nav>

      <div className="sb-foot">
        {isOpen ? `© ${new Date().getFullYear()} ${t("appName")}` : "©"}
      </div>
    </aside>
  );
}
