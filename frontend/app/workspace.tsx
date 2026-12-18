"use client";
import { useState, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Database,
  FileChartColumn,
  ClipboardCheck,
  History,
  Workflow,
  Settings,
  Search,
  Bell,
  ChevronRight,
  CalendarDays,
  Menu,
  SlidersHorizontal,
  Play,
  FlaskConical,
  ChevronsUpDown,
} from "lucide-react";
import { motion } from "motion/react";
import { Button as B } from "../components/ui/button";
import { Dialog, Identity, type Context } from "../components/common";
import { Dashboard } from "../components/dashboard";
import {
  Clients,
  Sources,
  Notes,
  SettingsPage,
  Jobs,
  Records,
} from "../components/pages";
import { Review } from "../components/review";
import { useWorkspace } from "../hooks/useWorkspace";
import { latest, load, run, save, type Store } from "../services/store";
import { month, months } from "../services/data";
import { author } from "../services/report";
import type { Client, Data } from "../types";
const routes = [
  "dashboard",
  "clients",
  "data-sources",
  "reports",
  "approvals",
  "history",
  "automation",
  "settings",
];
const labels = [
  "Dashboard",
  "Clients",
  "Data Sources",
  "Monthly Reports",
  "Approval Queue",
  "Report History",
  "Automation",
  "Settings",
];
const icons = [
  LayoutDashboard,
  Users,
  Database,
  FileChartColumn,
  ClipboardCheck,
  History,
  Workflow,
  Settings,
];
export default function Page() {
  const { state, error } = useWorkspace();
  if (error)
    return (
      <section>
        {error}
        <B
          onClick={() => {
            if (confirm("Replace local demo?"))
              load(true).then(() => location.reload());
          }}
        >
          Reset demo
        </B>
      </section>
    );
  if (!state)
    return (
      <div className="animate-pulse m-10 p-10 bg-white">
        Loading ReportPilot…
      </div>
    );
  return <Workspace {...state} />;
}
function Workspace({ db, data }: { db: Store; data: Data }) {
  const path = usePathname(),
    router = useRouter(),
    [, route, id, action] = path.split("/"),
    idx = Math.max(0, routes.indexOf(route));
  const [, paint] = useState(0),
    [modal, show] = useState(""),
    [client, choose] = useState(db.clients[0]),
    [menu, toggle] = useState(false),
    [query, search] = useState(""),
    [toast, say] = useState(""),
    [selected, pick] = useState<string[]>([]),
    [mode, simulate] = useState("Normal"),
    [busy, working] = useState(false),
    lock = useRef(false),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function notify(message: string) {
    say(message);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => say(""), 3400);
  }
  function update(event?: string) {
    if (event) {
      db.events.unshift(event);
      notify(event);
    }
    try {
      save(db);
    } catch {
      alert("Storage full. Changes are in this tab only.");
    }
    paint((n) => n + 1);
  }
  function go(to: string) {
    show("");
    toggle(false);
    router.push("/" + to);
  }
  function popup(name: string, c?: Client) {
    choose(c || db.clients[0]);
    pick((c ? [c] : db.clients).map((x) => x.id));
    show(name);
    search("");
    simulate("Normal");
    toggle(false);
  }
  async function start(list: Client[], scenario = "Normal", force = false) {
    if (lock.current || !list.length) return;
    lock.current = true;
    working(true);
    go("reports");
    try {
      const n = await run(db, data, list, scenario, () => update(), force);
      notify(
        n
          ? "Finished processing " + n + " clients"
          : "Already processed. Use Regenerate for a new version.",
      );
    } finally {
      working(false);
      lock.current = false;
    }
  }
  const ctx: Context = { db, data, go, update, start, popup, busy };
  const r = db.reports.find((x) => x.id === id),
    current = latest(db, client.id),
    pending = db.clients.filter((c) => {
      const a = latest(db, c.id);
      return a && !a.approval;
    }).length;
  const matches = (s: string) => s.toLowerCase().includes(query.toLowerCase());
  return (
    <>
      <aside className={menu ? "open" : ""}>
        <div className="logo">
          <svg width="37" height="37" viewBox="0 0 40 40">
            <path fill="#467dff" d="M1 17 38 2 15 24Z" />
            <path fill="#26dcc1" d="M17 26 38 2 29 37Z" />
            <path fill="#9cbcff" d="m13 24 2 11 4-6Z" />
          </svg>
          ReportPilot
        </div>
        {icons.map((Icon, i) => (
          <div key={i}>
            {[0, 3, 6].includes(i) && (
              <label>
                {i === 0 ? "Workspace" : i === 3 ? "Reporting" : "Management"}
              </label>
            )}
            <button
              className={idx === i ? "active" : ""}
              onClick={() => go(routes[i])}
            >
              <Icon size={19} />
              {labels[i]}
              {i === 4 && pending > 0 && <em>{pending}</em>}
            </button>
          </div>
        ))}
        <div className="bottom">
          <button onClick={() => popup("Demo Controls")}>
            <SlidersHorizontal size={18} />
            Demo Controls
          </button>
          <hr />
          <button onClick={() => popup("Profile")}>
            <span className="avatar">AS</span>
            <span>
              {author}
              <small>Account Manager</small>
            </span>
            <ChevronsUpDown size={15} />
          </button>
        </div>
      </aside>
      {menu && (
        <button
          aria-label="Close menu"
          className="veil"
          onClick={() => toggle(false)}
        />
      )}
      <main>
        <header>
          <button
            aria-label="Menu"
            className="mobile"
            onClick={() => toggle(true)}
          >
            <Menu />
          </button>
          <div className="row crumb">
            <button onClick={() => go("dashboard")}>Workspace</button>
            <ChevronRight size={14} />
            <strong>{labels[idx]}</strong>
          </div>
          <span className="pill demo">
            <FlaskConical size={14} />
            Demo Mode
          </span>
          <div className="spacer" />
          <button
            className="search"
            onClick={() => popup("Search")}
            aria-label="Search"
          >
            <Search size={17} />
            <span>Search clients, reports…</span>
          </button>
          <div className="row period">
            <CalendarDays size={16} />
            <select
              aria-label="Reporting month"
              disabled={busy}
              value={db.p}
              onChange={(e) => {
                db.p = e.target.value;
                update();
                if (id) go(routes[idx]);
              }}
            >
              {months.map((x) => (
                <option value={x} key={x}>
                  {month(x)}
                </option>
              ))}
            </select>
          </div>
          <button
            className="bell"
            aria-label="Notifications"
            onClick={() => popup("Notifications")}
          >
            <Bell size={20} />
          </button>
          <button className="avatar" onClick={() => popup("Profile")}>
            AS
          </button>
        </header>
        <motion.article
          key={path + db.p}
          initial={{ opacity: 0.75 }}
          animate={{ opacity: 1 }}
        >
          {idx === 0 ? (
            <Dashboard {...ctx} />
          ) : idx === 1 ? (
            <Clients {...ctx} id={id} />
          ) : idx === 2 ? (
            <Sources {...ctx} id={id} />
          ) : idx === 3 && id ? (
            r ? (
              <Review {...ctx} r={r} action={action} />
            ) : (
              <section>This local report is unavailable.</section>
            )
          ) : idx === 3 || idx === 6 ? (
            <Jobs {...ctx} automation={idx === 6} />
          ) : idx === 7 ? (
            <SettingsPage {...ctx} />
          ) : (
            <Records {...ctx} history={idx === 5} id={id} />
          )}
          <footer>
            ReportPilot · Synthetic client data · Simulated connectors and AI
          </footer>
        </motion.article>
      </main>
      {toast && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
      {modal && (
        <Dialog title={modal} close={() => show("")}>
          {modal === "Search" && (
            <>
              <input
                placeholder="Find client or report"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              {db.clients
                .filter((c) => matches(c.name))
                .map((c) => (
                  <B key={c.id} onClick={() => go("clients/" + c.id)}>
                    <Identity c={c} />
                  </B>
                ))}
              {db.reports
                .filter((x) => matches(x.client.name + " " + month(x.p)))
                .map((x) => (
                  <B key={x.id} onClick={() => go("reports/" + x.id)}>
                    {x.client.name} · {month(x.p)} · v{x.v}
                  </B>
                ))}
            </>
          )}
          {modal === "Profile" && (
            <>
              <p>{author} · Account Manager & demo reviewer</p>
              <p>Synthetic workspace. No server authorization.</p>
              <B onClick={() => go("settings")}>Settings</B>
            </>
          )}
          {modal === "Notifications" &&
            db.events.map((e, i) => <p key={i}>{e}</p>)}
          {modal === "Actions" && (
            <>
              <Identity c={client} />
              <B onClick={() => popup("Notes", client)}>Add notes</B>
              <B onClick={() => popup("Run Monthly Job", client)}>
                Generate report
              </B>
              <B
                disabled={busy}
                onClick={() => start([client], "Normal", true)}
              >
                Retry / regenerate
              </B>
              {current && (
                <B
                  onClick={() =>
                    go(
                      "reports/" +
                        current.id +
                        (current.approval ? "/export" : ""),
                    )
                  }
                >
                  {current.approval
                    ? "Export approved report"
                    : "Review report"}
                </B>
              )}
            </>
          )}
          {modal === "Notes" && <Notes {...ctx} c={client} />}
          {modal === "Run Monthly Job" && (
            <>
              <p>{month(db.p)} · Synthetic sources · Simulated AI</p>
              <B
                onClick={() =>
                  pick(
                    selected.length === db.clients.length
                      ? []
                      : db.clients.map((c) => c.id),
                  )
                }
              >
                {selected.length === db.clients.length
                  ? "Clear selection"
                  : "Select all"}
              </B>
              {db.clients.map((c) => (
                <label className="row" key={c.id}>
                  <input
                    type="checkbox"
                    checked={selected.includes(c.id)}
                    onChange={(e) =>
                      pick(
                        e.target.checked
                          ? [...selected, c.id]
                          : selected.filter((i) => i !== c.id),
                      )
                    }
                  />
                  {c.name}
                </label>
              ))}
              <p>
                Previously completed jobs with unchanged inputs are skipped. Use
                Regenerate to create another version.
              </p>
              <B
                variant="default"
                disabled={!selected.length || busy}
                onClick={() =>
                  start(db.clients.filter((c) => selected.includes(c.id)))
                }
              >
                <Play size={16} />
                Run Monthly Job ({selected.length})
              </B>
            </>
          )}
          {modal === "Demo Controls" && (
            <>
              <p>
                All client records are synthetic. Choose one client for this
                run.
              </p>
              <select
                value={client.id}
                onChange={(e) =>
                  choose(db.clients.find((c) => c.id === e.target.value)!)
                }
              >
                {db.clients.map((c) => (
                  <option value={c.id} key={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <select value={mode} onChange={(e) => simulate(e.target.value)}>
                {[
                  "Normal",
                  "Source timeout",
                  "Missing advertising",
                  "Malformed data",
                  "Tracking outage",
                  "Missing notes",
                  "Narrative failure",
                ].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
              <B
                variant="default"
                disabled={busy}
                onClick={() => start([client], mode, true)}
              >
                Regenerate report
              </B>
              {current && (
                <B onClick={() => go("reports/" + current.id + "/edit")}>
                  Introduce Numerical Error / Restore Verified Value
                </B>
              )}
              <B onClick={() => go("automation")}>Retry failed jobs</B>
              <hr />
              <B
                disabled={busy}
                onClick={async () => {
                  if (
                    confirm(
                      "Erase reports, settings and edits and reload defaults?",
                    )
                  ) {
                    await load(true);
                    location.href = new URL("/", location.origin).href;
                  }
                }}
              >
                Reset Demo Data · Load defaults
              </B>
            </>
          )}
        </Dialog>
      )}
    </>
  );
}
