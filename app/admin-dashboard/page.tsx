"use client";
// app/admin-dashboard/page.tsx  (front-end only, sample data)
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client"; // adjust to your export name/path
import s from "./admin.module.css";

const ADMIN_ID = "230912"; // simple mockup ID; swap for a real value later

// Dark is the fixed look for now. The switch in Settings is kept for mockup
// purposes only: set SHOW_THEME_SWITCH to false to remove it later.
const DEFAULT_DARK = true;
const SHOW_THEME_SWITCH = true;

type Status = "ok" | "wait";
type Farmer = { id: number; name: string; date: string; rada: string; farm: string; phone: string; email: string; parish: string; payout: string; account: string; status: Status };
type Buyer = { id: number; name: string; date: string; contact: string; phone: string; email: string; parish: string; type: string; pay: string; acct: string; status: Status };
type Sel = { kind: "farmers" | "buyers"; id: number } | null;
type Msg = { from: "me" | "ai"; text: string };

const F = (id: number, name: string, date: string, rada: string, farm: string, phone: string, email: string, parish: string, payout: string, account: string, status: Status): Farmer => ({ id, name, date, rada, farm, phone, email, parish, payout, account, status });
const B = (id: number, name: string, date: string, contact: string, phone: string, email: string, parish: string, type: string, pay: string, acct: string, status: Status): Buyer => ({ id, name, date, contact, phone, email, parish, type, pay, acct, status });

const FARMERS: Farmer[] = [
  F(1, "Marcus Reid", "12 Oct 2026", "#84920", "Reid's Organic Valley Farm", "876-555-0192", "marcus@example.com", "St. Elizabeth", "Jamaican Bank Account", "NCB · •••• 4821", "ok"),
  F(2, "Shanice Brown", "15 Oct 2026", "#85031", "Brown Family Pepper Farm", "876-555-0148", "shanice@example.com", "St. Catherine", "Lynk Wallet / JAM-DEX", "Lynk Wallet · 876-555-0148", "ok"),
  F(3, "Devon Campbell", "21 Oct 2026", "#85377", "Campbell Coffee Terraces", "876-555-0173", "devon@example.com", "St. Andrew", "Jamaican Bank Account", "Scotiabank · •••• 7730", "ok"),
  F(4, "Keisha Walker", "29 Oct 2026", "#86102", "Walker Sweet Potato Co.", "876-555-0116", "keisha@example.com", "Clarendon", "Lynk Wallet / JAM-DEX", "JAM-DEX · 876-555-0116", "ok"),
  F(5, "Leon Maitland", "24 Nov 2026", "#91207", "Maitland Yam Fields", "876-555-0164", "leon@example.com", "Manchester", "Jamaican Bank Account", "NCB · •••• 3318", "wait"),
  F(6, "Sasha Grant", "26 Nov 2026", "#91344", "Grant's Scallion Patch", "876-555-0159", "sasha@example.com", "St. Ann", "Lynk Wallet / JAM-DEX", "Lynk Wallet · 876-555-0159", "wait"),
];
const BUYERS: Buyer[] = [
  B(1, "Kingston Fresh Market", "02 Nov 2026", "Alicia Morgan", "876-555-0201", "alicia@example.com", "Kingston", "Supermarket", "LynkBiz", "LynkBiz · KFM account", "ok"),
  B(2, "Montego Bay Eats", "10 Nov 2026", "Ryan Daley", "876-555-0233", "ryan@example.com", "St. James", "Restaurant group", "Bank transfer", "NCB · •••• 5521", "ok"),
  B(3, "Island Fresh Wholesalers", "25 Nov 2026", "Paula Henry", "876-555-0244", "paula@example.com", "Kingston", "Wholesaler", "LynkBiz", "LynkBiz · IFW account", "wait"),
  B(4, "Hope Road Grocers", "27 Nov 2026", "Neisha Allen", "876-555-0266", "neisha@example.com", "Kingston", "Grocery", "Card payment", "Visa · •••• 4417", "wait"),
];

// The fields shown in each table are the fields the search looks through.
const FARMER_KEYS: (keyof Farmer)[] = ["name", "date", "rada", "farm", "phone", "payout"];
const BUYER_KEYS: (keyof Buyer)[] = ["name", "date", "contact", "type", "phone", "pay"];
const matches = <T,>(row: T, keys: (keyof T)[], q: string) => {
  const t = q.trim().toLowerCase();
  return !t || keys.some((k) => String(row[k]).toLowerCase().includes(t));
};

const SUGGESTIONS = ["How many applications are pending?", "Who uses Lynk Wallet?", "How many farmers are registered?"];

export default function AdminDashboard() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const twoFactor = Boolean((session?.user as { twoFactorEnabled?: boolean } | undefined)?.twoFactorEnabled);

  // Admin-only: signed-out users go to /login, other roles go to their own dashboard.
  useEffect(() => {
    if (isPending) return;
    const r = session?.user?.role;
    if (!session) router.replace("/login");
    else if (r !== "admin") router.replace(r === "buyer" ? "/buyer-dashboard" : "/farmer-dashboard");
  }, [isPending, session, router]);

  const [dark, setDark] = useState(DEFAULT_DARK);
  const [menu, setMenu] = useState(false);
  const [chat, setChat] = useState(false);
  const [tab, setTab] = useState<"overview" | "approvals">("overview");
  const [ovSub, setOvSub] = useState<"farmers" | "buyers">("farmers");
  const [apSub, setApSub] = useState<"farmers" | "buyers">("farmers");
  const [qOv, setQOv] = useState("");
  const [qAp, setQAp] = useState("");
  const [sel, setSel] = useState<Sel>(null);
  const [farmers, setFarmers] = useState(FARMERS);
  const [buyers, setBuyers] = useState(BUYERS);
  const [msgs, setMsgs] = useState<Msg[]>([{ from: "ai", text: "Hi Admin, I'm your Agri-Connect assistant. Ask me about registrations, approvals or payout preferences." }]);
  const [draft, setDraft] = useState("");
  const msgBox = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (msgBox.current) msgBox.current.scrollTop = msgBox.current.scrollHeight;
  }, [msgs, chat]);

  const handleSignOut = async () => {
    await authClient.signOut();
    router.push("/login");
  };

  const count = (arr: { status: Status }[], st: Status) => arr.filter((x) => x.status === st).length;
  const pending = count(farmers, "wait") + count(buyers, "wait");
  const isF = apSub === "farmers";
  const ovF = ovSub === "farmers";

  const stats =
    tab === "overview"
      ? [["Registered farmers", count(farmers, "ok"), true], ["Farmers awaiting approval", count(farmers, "wait"), false], ["Buyers awaiting approval", count(buyers, "wait"), false]]
      : isF
      ? [["Registered farmers", count(farmers, "ok"), true], ["Farmers awaiting approval", count(farmers, "wait"), false]]
      : [["Registered buyers", count(buyers, "ok"), true], ["Buyers awaiting approval", count(buyers, "wait"), false]];

  // Rows for each view, filtered by that view's search box
  const regFarmers = farmers.filter((x) => x.status === "ok" && matches(x, FARMER_KEYS, qOv));
  const regBuyers = buyers.filter((x) => x.status === "ok" && matches(x, BUYER_KEYS, qOv));
  const waitFarmers = farmers.filter((x) => x.status === "wait" && matches(x, FARMER_KEYS, qAp));
  const waitBuyers = buyers.filter((x) => x.status === "wait" && matches(x, BUYER_KEYS, qAp));

  const cur = sel ? (sel.kind === "farmers" ? farmers.find((x) => x.id === sel.id) : buyers.find((x) => x.id === sel.id)) : undefined;
  const details: [string, string][] = !cur || !sel ? [] : sel.kind === "farmers"
    ? (() => { const f = cur as Farmer; return [["Full name", f.name], ["Phone", f.phone], ["Email", f.email], ["Date registered", f.date], ["Farm / business name", f.farm], ["RADA registration ID", f.rada], ["Primary farm parish", f.parish], ["Payout deposit preference", f.payout], ["Payout account", f.account]] as [string, string][]; })()
    : (() => { const b = cur as Buyer; return [["Business name", b.name], ["Contact person", b.contact], ["Phone", b.phone], ["Email", b.email], ["Date registered", b.date], ["Parish", b.parish], ["Business type", b.type], ["Preferred payment method", b.pay], ["Payment detail", b.acct]] as [string, string][]; })();

  // Front-end only: swap for a fetch/server action when you add real tables.
  const decide = (approve: boolean) => {
    if (!sel) return;
    const upd = <T extends { id: number; status: Status }>(l: T[]) => l.flatMap((x) => (x.id !== sel.id ? [x] : approve ? [{ ...x, status: "ok" as Status }] : []));
    if (sel.kind === "farmers") setFarmers(upd); else setBuyers(upd);
    setSel(null);
  };

  // Mockup AI: canned answers built from the data on this page.
  const answer = (q: string) => {
    const t = q.toLowerCase();
    const pf = count(farmers, "wait");
    const pb = count(buyers, "wait");
    if (/pend|wait|approv/.test(t)) return `You have ${pf} farmer and ${pb} buyer application${pf + pb === 1 ? "" : "s"} waiting on approval.`;
    if (/lynk|jam-?dex|wallet/.test(t)) {
      const n = farmers.filter((f) => f.status === "ok" && f.payout.startsWith("Lynk")).map((f) => f.name);
      return n.length ? `Registered farmers paid through Lynk Wallet / JAM-DEX: ${n.join(", ")}.` : "No registered farmers use Lynk Wallet / JAM-DEX yet.";
    }
    if (/farmer/.test(t)) return `There are ${count(farmers, "ok")} registered farmers.`;
    if (/buyer/.test(t)) return `There are ${count(buyers, "ok")} registered buyers.`;
    return "This is a mockup, so I can only answer a few questions for now: pending approvals, registered farmers or buyers, and Lynk Wallet payouts.";
  };
  const send = (text: string) => {
    const q = text.trim();
    if (!q) return;
    setMsgs((m) => [...m, { from: "me", text: q }]);
    setDraft("");
    setTimeout(() => setMsgs((m) => [...m, { from: "ai", text: answer(q) }]), 600);
  };

  if (isPending || session?.user?.role !== "admin") return null;

  return (
    <div className={`${s.root} ${dark ? s.dark : s.light}`}>
      <div className={`${s.blob} ${s.b1}`} /><div className={`${s.blob} ${s.b2}`} /><div className={`${s.blob} ${s.b3}`} />
      <div className={s.wrap}>
        <div className={s.headWrap}>
          <header className={`${s.header} ${s.glass}`}>
            <div className={s.brand}><div className={s.logo}>AC</div><div><strong>Agri-Connect JA</strong><div className={s.sub}>Admin Control Centre</div></div></div>
            <div className={s.seg}>
              <button className={tab === "overview" ? s.segOn : s.segBtn} onClick={() => setTab("overview")}>Overview</button>
              <button className={tab === "approvals" ? s.segOn : s.segBtn} onClick={() => setTab("approvals")}>Approvals<span className={s.badge}>{pending}</span></button>
            </div>
            <div className={s.right}>
              <div className={s.adminPill}>Admin: {ADMIN_ID}</div>
              <button className={s.cog} aria-label="Settings" aria-haspopup="true" aria-expanded={menu} onClick={() => setMenu(!menu)}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>
              </button>
            </div>
          </header>
          {menu && (
            <>
              <button className={s.scrim} aria-hidden="true" tabIndex={-1} onClick={() => setMenu(false)} />
              <div className={s.menu}>
                {SHOW_THEME_SWITCH && (
                  <>
                    <div className={s.menuLabel}>Theme</div>
                    <div className={s.themeRow}>
                      {(["light", "dark"] as const).map((t) => (
                        <button key={t} className={`${s.themeBtn} ${(dark ? "dark" : "light") === t ? s.themeOn : ""}`} aria-pressed={(dark ? "dark" : "light") === t} onClick={() => setDark(t === "dark")}>
                          {t === "light" ? "Light" : "Dark"}
                        </button>
                      ))}
                    </div>
                    <div className={s.menuDivider} />
                  </>
                )}
                <Link href="/security" className={s.menuItem} onClick={() => setMenu(false)}>
                  <span>Security</span>
                  <span className={twoFactor ? s.tfaOn : s.tfaOff}>{twoFactor ? "2FA on" : "2FA off"}</span>
                </Link>
                <button className={s.menuItem} onClick={handleSignOut}>Sign out</button>
              </div>
            </>
          )}
        </div>

        <div className={s.stats}>
          {stats.map(([label, n, green]) => (
            <div key={label as string} className={`${s.stat} ${s.glass}`}>
              <div className={s.statLabel}>{label}</div>
              <div className={s.statNum} style={{ color: green ? "var(--gr)" : "var(--yt)" }}>{n}</div>
            </div>
          ))}
        </div>

        {tab === "overview" ? (
          <section className={`${s.panel} ${s.glass}`}>
            <div className={s.toolbar}>
              <div className={s.seg}>
                <button className={ovF ? s.segOn : s.segBtn} onClick={() => { setOvSub("farmers"); setQOv(""); }}>Registered farmers</button>
                <button className={!ovF ? s.segOnY : s.segBtn} onClick={() => { setOvSub("buyers"); setQOv(""); }}>Registered buyers</button>
              </div>
              <div className={s.searchBox}>
                <input className={s.search} type="search" aria-label="Search table" placeholder={ovF ? "Search name, ID, farm, phone…" : "Search name, contact, type, phone…"} value={qOv} onChange={(e) => setQOv(e.target.value)} />
              </div>
            </div>
            <div className={s.head} style={{ color: ovF ? "var(--gr)" : "var(--yt)", marginBottom: 8 }}>{ovF ? "REGISTERED FARMERS" : "REGISTERED BUYERS"}</div>
            <div className={s.tableBox}>
              {ovF ? (
                <table className={s.table}>
                  <thead><tr><th>NAME</th><th>DATE REGISTERED</th><th>RADA ID</th><th>FARM NAME</th><th>PHONE</th><th>PAYOUT PREFERENCE</th><th>DETAILS</th></tr></thead>
                  <tbody>
                    {regFarmers.map((f) => (
                      <tr key={f.id}>
                        <td><strong>{f.name}</strong></td><td>{f.date}</td><td className={s.rada}>{f.rada}</td><td>{f.farm}</td><td>{f.phone}</td>
                        <td><span className={s.chip}>{f.payout}</span></td>
                        <td><button className={s.link} onClick={() => setSel({ kind: "farmers", id: f.id })}>View details</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <table className={s.table}>
                  <thead><tr><th>BUSINESS NAME</th><th>DATE REGISTERED</th><th>CONTACT PERSON</th><th>BUSINESS TYPE</th><th>PHONE</th><th>PAYMENT METHOD</th><th>DETAILS</th></tr></thead>
                  <tbody>
                    {regBuyers.map((b) => (
                      <tr key={b.id}>
                        <td><strong>{b.name}</strong></td><td>{b.date}</td><td>{b.contact}</td><td>{b.type}</td><td>{b.phone}</td>
                        <td><span className={s.chip}>{b.pay}</span></td>
                        <td><button className={s.link} onClick={() => setSel({ kind: "buyers", id: b.id })}>View details</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {(ovF ? regFarmers : regBuyers).length === 0 && <div className={s.empty}>No matches found.</div>}
            </div>
          </section>
        ) : (
          <>
            <div className={s.toolbar} style={{ marginBottom: 0 }}>
              <div className={s.seg}>
                <button className={isF ? s.segOn : s.segBtn} onClick={() => { setApSub("farmers"); setQAp(""); }}>Farmer applications</button>
                <button className={!isF ? s.segOnY : s.segBtn} onClick={() => { setApSub("buyers"); setQAp(""); }}>Buyer applications</button>
              </div>
              <div className={s.searchBox}>
                <input className={s.search} type="search" aria-label="Search applications" placeholder={isF ? "Search name, ID, farm, phone…" : "Search name, contact, type, phone…"} value={qAp} onChange={(e) => setQAp(e.target.value)} />
              </div>
            </div>
            <section className={`${s.panelY} ${s.glass}`}>
              <div className={s.head} style={{ color: isF ? "var(--gr)" : "var(--yt)" }}>{isF ? "FARMERS WAITING ON APPROVAL" : "BUYERS WAITING ON APPROVAL"}</div>
              {isF
                ? waitFarmers.map((w) => (
                    <button key={w.id} className={s.req} onClick={() => setSel({ kind: "farmers", id: w.id })}>
                      <span><strong style={{ display: "block" }}>{w.name}</strong><span className={s.sub} style={{ display: "block" }}>{w.farm} · {w.rada} · {w.phone}</span><span className={s.sub} style={{ display: "block" }}>{w.date} · {w.payout}</span></span>
                      <span className={s.rada}>Review</span>
                    </button>
                  ))
                : waitBuyers.map((w) => (
                    <button key={w.id} className={s.req} onClick={() => setSel({ kind: "buyers", id: w.id })}>
                      <span><strong style={{ display: "block" }}>{w.name}</strong><span className={s.sub} style={{ display: "block" }}>{w.contact} · {w.type} · {w.phone}</span><span className={s.sub} style={{ display: "block" }}>{w.date} · {w.pay}</span></span>
                      <span className={s.rada}>Review</span>
                    </button>
                  ))}
              {(isF ? waitFarmers : waitBuyers).length === 0 && <div className={s.empty}>{qAp ? "No matches found." : "Nothing waiting on approval."}</div>}
            </section>
          </>
        )}
      </div>

      {cur && sel && (
        <div className={s.overlay}>
          <div className={s.modal}>
            <div>
              <div className={s.eyebrow}>{sel.kind === "farmers" ? "FARMER" : "BUYER"} {cur.status === "ok" ? "ACCOUNT" : "APPLICATION"}</div>
              <div style={{ fontSize: 24, fontWeight: 800 }}>{cur.name}</div>
            </div>
            <div className={s.grid2}>{details.map(([l, v]) => (<div key={l} className={s.cell}><div className={s.cellLabel}>{l}</div><div className={s.cellVal}>{v}</div></div>))}</div>
            <div className={s.actions}>
              <button className={s.ghost} onClick={() => setSel(null)}>Close</button>
              {cur.status === "wait" && (<><button className={s.ghost} onClick={() => decide(false)}>Reject</button><button className={s.approveY} onClick={() => decide(true)}>Approve</button></>)}
            </div>
          </div>
        </div>
      )}

      {chat && (
        <div className={s.chat} role="dialog" aria-label="AI assistant">
          <div className={s.chatHead}>
            <div className={s.avatar}>AI</div>
            <div><div className={s.chatTitle}>Agri-Connect Assistant</div><div className={s.sub}>Ask about farmers, buyers and approvals</div></div>
            <button className={s.chatClose} aria-label="Close chat" onClick={() => setChat(false)}>×</button>
          </div>
          <div className={s.msgs} ref={msgBox}>
            {msgs.map((m, i) => (<div key={i} className={m.from === "me" ? s.bubbleMe : s.bubble}>{m.text}</div>))}
          </div>
          {msgs.length === 1 && (
            <div className={s.chips}>{SUGGESTIONS.map((t) => (<button key={t} className={s.chipBtn} onClick={() => send(t)}>{t}</button>))}</div>
          )}
          <form className={s.chatForm} onSubmit={(e) => { e.preventDefault(); send(draft); }}>
            <input className={s.chatInput} placeholder="Ask the assistant…" aria-label="Message" value={draft} onChange={(e) => setDraft(e.target.value)} />
            <button type="submit" className={s.send}>Send</button>
          </form>
        </div>
      )}
      <button className={s.fab} aria-label="Toggle chat" onClick={() => setChat(!chat)}>
        <img src="/images/chat.png"/>
      </button>
    </div>
  );
}
