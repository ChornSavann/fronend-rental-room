const css = `
@import url('https://fonts.googleapis.com/css2?family=Kantumruy+Pro:wght@400;500;600;700&display=swap');
.sb {
  --bg: #273038; --line: rgba(255,255,255,.1); --txt: #c5ced6; --muted: #8f9da9;
  --hover: rgba(255,255,255,.07); --accent: #5eead4; --on: #0d302c;
  height: 100vh; display: flex; flex-direction: column; overflow: hidden;
  background: var(--bg); color: var(--txt); text-align: left;
  font-family: 'Kantumruy Pro', system-ui, sans-serif;
  transition: width .22s ease, background-color .2s ease;
}
.sb.dark { --bg: #151b20; border-right: 1px solid var(--line); }
.sb *, .sb *::before, .sb *::after { box-sizing: border-box; }
.sb button { font-family: inherit; }

.sb-brand { flex: none; height: 72px; display: flex; align-items: center; gap: 12px; padding: 0 18px; white-space: nowrap; border-bottom: 1px solid var(--line); }
.sb-logo { flex: none; width: 38px; height: 38px; display: grid; place-items: center; border-radius: 10px; background: var(--accent); color: var(--on); }
.sb-brand-txt { display: flex; flex-direction: column; min-width: 0; line-height: 1.4; }
.sb-brand-name { color: #fff; font-size: .98rem; font-weight: 700; overflow: hidden; text-overflow: ellipsis; }
.sb-brand-sub { color: var(--muted); font-size: .72rem; }
.sb.closed .sb-brand { justify-content: center; padding: 0; }

.sb-nav { flex: 1; overflow-x: hidden; overflow-y: auto; padding: 10px 12px 16px; scrollbar-width: thin; scrollbar-color: var(--line) transparent; }
.sb-header { padding: 18px 10px 6px; color: var(--muted); font-size: .72rem; font-weight: 600; white-space: nowrap; overflow: hidden; }
.sb.closed .sb-header { height: 1px; margin: 10px 8px; padding: 0; font-size: 0; background: var(--line); }

.sb-link {
  display: flex; align-items: center; gap: 11px; width: 100%; min-height: 40px;
  margin-bottom: 3px; padding: 8px 11px; border: 0; border-radius: 9px; background: transparent;
  color: var(--txt); font-size: .86rem; font-weight: 500; text-align: left; text-decoration: none;
  white-space: nowrap; cursor: pointer; transition: background .15s ease, color .15s ease;
}
.sb-link:hover { background: var(--hover); color: #fff; }
.sb-link:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
.sb-link.active { background: var(--accent); color: var(--on); font-weight: 700; }
.sb-link.parent-on { background: var(--hover); color: #fff; font-weight: 600; }
.sb-ico { flex: none; width: 20px; display: grid; place-items: center; color: var(--muted); }
.sb-link:hover .sb-ico, .sb-link.parent-on .sb-ico { color: var(--accent); }
.sb-link.active .sb-ico { color: var(--on); }
.sb-label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; line-height: 1.5; }
.sb-arrow { flex: none; color: var(--muted); transition: transform .22s ease; }
.sb-link.open .sb-arrow { transform: rotate(180deg); }
.sb.closed .sb-nav .sb-link { justify-content: center; padding: 8px 0; }

.sb-sub { display: grid; grid-template-rows: 0fr; visibility: hidden; transition: grid-template-rows .22s ease, visibility .22s; }
.sb-sub.open { grid-template-rows: 1fr; visibility: visible; }
.sb-sub > div { min-height: 0; overflow: hidden; }
.sb-sub-in { margin: 0 0 6px 21px; padding-left: 12px; border-left: 1px solid var(--line); }
.sb-sub .sb-link { min-height: 34px; padding: 5px 11px; font-size: .82rem; }
.sb-dot { display: none; }

.sb-fly { position: fixed; z-index: 60; padding-left: 10px; }
.sb-fly-card { min-width: 210px; padding: 7px; background: var(--bg); border: 1px solid var(--line); border-radius: 12px; box-shadow: 0 16px 36px rgba(0,0,0,.35); animation: sb-in .14s ease-out; }
.sb-fly-title { margin-bottom: 5px; padding: 5px 11px 8px; border-bottom: 1px solid var(--line); color: var(--muted); font-size: .76rem; font-weight: 600; }
@keyframes sb-in { from { opacity: 0; transform: translateX(-6px); } }

.sb-foot { flex: none; padding: 12px 18px; border-top: 1px solid var(--line); color: var(--muted); font-size: .72rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sb.closed .sb-foot { padding: 12px 0; text-align: center; }

@media (prefers-reduced-motion: reduce) {
  .sb, .sb-link, .sb-sub, .sb-arrow, .sb-fly-card { transition: none; animation: none; }
}
`;

export default css;