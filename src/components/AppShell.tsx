"use client";

import clsx from "clsx";
import {
  Activity,
  Banknote,
  Bell,
  CalendarClock,
  Landmark,
  ChartColumn,
  Gem,
  HandCoins,
  Home,
  Lock,
  LogOut,
  MapPin,
  Monitor,
  Moon,
  Plus,
  Search,
  Settings,
  Sparkles,
  Sun,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { DEFAULT_THEME, applyTheme, resolveMode } from "@/lib/theme";
import { ROLE_LABEL, can, canOpen } from "@/lib/auth";
import { AmbientBackground, useInteractionEffects } from "./Effects";
import { LoginPortal } from "./LoginPortal";
import { fmtDate, diffDays } from "@/lib/dates";
import { inr } from "@/lib/finance";
import { useStore } from "@/lib/store";
import { Avatar, ConfirmHost, Empty, Modal, Skeleton } from "./ui";
import { BRAND, LOGO } from "@/lib/brand";

const NAV = [
  { href: "/", label: "Dashboard", icon: Home },
  { href: "/customers", label: "Customers", icon: Users },
  { href: "/loans", label: "Loans", icon: Banknote },
  { href: "/collections", label: "Collections", icon: HandCoins },
  { href: "/assets", label: "Assets", icon: Gem },
  { href: "/followups", label: "Follow-ups", icon: CalendarClock },
  { href: "/locations", label: "Locations", icon: MapPin },
  { href: "/accounts", label: "Accounts", icon: Landmark },
  { href: "/reports", label: "Reports", icon: ChartColumn },
  { href: "/activity", label: "Activity log", icon: Activity },
];

const isActive = (path: string, href: string) => (href === "/" ? path === "/" : path.startsWith(href));

function Logo() {
  return (
    <Link href="/" className="inline-flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white shadow-[var(--shadow-pill)] ring-1 ring-gold/40" aria-label={BRAND.name}>
      <img src={LOGO} alt={BRAND.name} className="size-full object-contain" />
    </Link>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { ready, db, me } = useStore();
  const [searchOpen, setSearchOpen] = useState(false);
  const theme = db.settings?.theme;
  useEffect(() => {
    if (!ready) return;
    applyTheme(theme);
    if ((theme?.mode ?? "light") !== "system") return;
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const h = () => applyTheme(theme);
    mq.addEventListener("change", h);
    return () => mq.removeEventListener("change", h);
  }, [ready, theme]);
  useInteractionEffects();
  const [bellOpen, setBellOpen] = useState(false);
  const role = me?.role;
  const nav = NAV.filter((n) => canOpen(role, n.href));

  if (ready && !me)
    return (
      <>
        <LoginPortal />
        <ConfirmHost />
      </>
    );

  return (
    <div className="min-h-dvh p-0 sm:p-3 lg:p-5">
      <AmbientBackground />
      <div className="mx-auto flex min-h-[calc(100dvh-2.5rem)] max-w-[1600px] gap-4 rounded-none bg-shell/90 p-3 backdrop-blur-xl sm:rounded-[36px] sm:p-4 lg:gap-5 lg:p-5">
        {/* Sidebar */}
        <aside className="no-print sticky top-5 hidden h-[calc(100dvh-5rem)] w-[76px] shrink-0 flex-col items-center rounded-[28px] bg-white/60 py-4 lg:flex">
          <Logo />
          <nav className="mt-auto flex flex-col gap-3">
            {nav.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                title={label}
                className={clsx("icon-btn anim-wiggle size-12", isActive(path, href) && "pill-active text-brand-deep")}
              >
                <Icon size={19} strokeWidth={1.8} />
              </Link>
            ))}
            <Link href="/#assistant" title="Assistant" className="icon-btn anim-wiggle size-12">
              <Sparkles size={19} strokeWidth={1.8} />
            </Link>
          </nav>
          {can(role, "settings") ? (
            <Link href="/settings" title="Settings" className={clsx("icon-btn anim-wiggle mt-auto size-12", isActive(path, "/settings") && "pill-active text-brand-deep")}>
              <Settings size={19} strokeWidth={1.8} />
            </Link>
          ) : (
            <span className="mt-auto" />
          )}
        </aside>

        <div className="flex min-w-0 flex-1 flex-col gap-4 lg:gap-5">
          <TopBar path={path} nav={nav} onSearch={() => setSearchOpen(true)} onBell={() => setBellOpen(true)} />
          <main className="min-w-0 flex-1 pb-24 lg:pb-0">
            {!ready ? (
              <LoadingState />
            ) : canOpen(role, path) ? (
              <div key={path} className="anim-page">
                {children}
              </div>
            ) : (
              <div className="card">
                <Empty icon={<Lock size={22} />} title="No access" text={`Your role (${ROLE_LABEL[role!]}) can't open this page. Ask the admin if you need it.`} />
              </div>
            )}
          </main>
        </div>
      </div>

      <MobileNav path={path} canSettings={can(role, "settings")} />
      {ready && <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />}
      {ready && <Notifications open={bellOpen} onClose={() => setBellOpen(false)} />}
      <ConfirmHost />
    </div>
  );
}

function TopBar({ path, nav, onSearch, onBell }: { path: string; nav: typeof NAV; onSearch: () => void; onBell: () => void }) {
  const { db, ready, summaries } = useStore();
  const recent = db.customers.slice(0, 3);
  const alerts = ready ? Object.values(summaries).filter((s) => s.health === "overdue").length : 0;

  return (
    <header className="no-print card flex items-center gap-2 rounded-[28px] bg-white/70 p-2.5 sm:gap-3 sm:p-3">
      <div className="lg:hidden">
        <Logo />
      </div>
      <nav className="hidden items-center gap-2 xl:flex">
        {nav.slice(0, 4).map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className={clsx("pill", isActive(path, href) && "pill-active")}>
            <Icon size={16} strokeWidth={1.8} />
            {label}
          </Link>
        ))}
      </nav>
      <button onClick={onSearch} className="pill flex-1 justify-start text-muted xl:size-11 xl:flex-none xl:justify-center xl:p-0" aria-label="Search">
        <Search size={17} />
        <span className="xl:hidden">Search customers, loans…</span>
      </button>

      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        <Link href="/customers" className="hidden items-center md:flex" title="Customers">
          {recent.map((c, i) => (
            <Avatar key={c.id} name={c.name} photo={c.photo} size={44} className={clsx(i > 0 && "-ml-3")} />
          ))}
          {db.customers.length > 3 && (
            <span className="-ml-3 inline-flex size-11 items-center justify-center rounded-full bg-white text-xs font-medium text-muted ring-2 ring-white shadow-[var(--shadow-pill)]">
              {db.customers.length - 3}+
            </span>
          )}
        </Link>
        <Link href="/customers/new" className="pill hidden sm:inline-flex">
          <Plus size={16} /> Add Customer
        </Link>
        <Link href="/customers/new" className="icon-btn sm:hidden" aria-label="Add customer">
          <Plus size={18} />
        </Link>
        <ModeToggle />
        <ProfileMenu />
        <button onClick={onBell} className="icon-btn relative" aria-label="Notifications">
          <Bell size={18} strokeWidth={1.8} />
          {alerts > 0 && (
            <>
              <span className="anim-ping absolute right-2.5 top-2.5 size-2 rounded-full bg-overdue" />
              <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-overdue ring-2 ring-white" />
            </>
          )}
        </button>
      </div>
    </header>
  );
}

function MobileNav({ path, canSettings }: { path: string; canSettings: boolean }) {
  const items = [NAV[0], NAV[1], NAV[3], NAV[2], canSettings ? { href: "/settings", label: "Settings", icon: Settings } : { href: "/locations", label: "Map", icon: MapPin }];
  return (
    <nav className="no-print glass fixed inset-x-3 bottom-3 z-40 flex justify-around rounded-full p-1.5 shadow-[var(--shadow-soft)] ring-1 ring-line lg:hidden">
      {items.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className={clsx("flex flex-1 flex-col items-center gap-0.5 rounded-full py-1.5 text-[10px] font-medium", isActive(path, href) ? "bg-white text-brand-deep shadow-[var(--shadow-pill)]" : "text-muted")}
        >
          <Icon size={18} strokeWidth={1.8} />
          {label}
        </Link>
      ))}
    </nav>
  );
}

function SearchModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { db, customer } = useStore();
  const router = useRouter();
  const [q, setQ] = useState("");
  const term = q.trim().toLowerCase();

  const results = useMemo(() => {
    if (!term) return [];
    const cs = db.customers
      .filter((c) => [c.name, c.phone, c.code, c.area, c.city, c.aadhaar ?? ""].some((v) => v.toLowerCase().includes(term)))
      .slice(0, 6)
      .map((c) => ({ href: `/customers/${c.id}`, title: c.name, sub: `${c.code} · ${c.phone} · ${c.area}, ${c.city}` }));
    const ls = db.loans
      .filter((l) => [l.code, customer(l.customerId)?.name ?? "", l.asset?.details["Reg. No"] ?? ""].some((v) => v.toLowerCase().includes(term)))
      .slice(0, 6)
      .map((l) => ({ href: `/loans/${l.id}`, title: `${l.code} · ${customer(l.customerId)?.name ?? ""}`, sub: `${l.type} loan · ${inr(l.principal)}` }));
    return [...cs, ...ls];
  }, [term, db, customer]);

  const go = (href: string) => {
    onClose();
    setQ("");
    router.push(href);
  };

  return (
    <Modal open={open} onClose={onClose} title="Search">
      <input autoFocus className="input" placeholder="Name, phone, customer ID, loan no, vehicle no…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="mt-3 space-y-1">
        {results.map((r) => (
          <button key={r.href} onClick={() => go(r.href)} className="block w-full rounded-2xl px-3 py-2.5 text-left hover:bg-shell">
            <p className="text-sm font-medium">{r.title}</p>
            <p className="text-xs text-muted">{r.sub}</p>
          </button>
        ))}
        {term && results.length === 0 && <p className="px-3 py-6 text-center text-sm text-muted">No matches</p>}
      </div>
    </Modal>
  );
}

function Notifications({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { db, summaries, customer, today } = useStore();
  const items: { href: string; title: string; sub: string; tone: string }[] = [];

  for (const l of db.loans) {
    const s = summaries[l.id];
    const c = customer(l.customerId);
    if (s.health === "overdue")
      items.push({ href: `/loans/${l.id}`, title: `${c?.name} — ${inr(s.overdueAmount)} overdue`, sub: `${l.code} · ${s.maxDaysOverdue} days late`, tone: "bg-overdue" });
    if (s.nextDue?.dueDate === today && s.health !== "overdue")
      items.push({ href: `/loans/${l.id}`, title: `${c?.name} — EMI due today`, sub: `${l.code} · ${inr(s.nextDue.amount - s.nextDue.paid)}`, tone: "bg-due" });
    const exp = l.asset?.details["Insurance expiry"];
    if (exp && diffDays(exp, today) <= 30 && diffDays(exp, today) >= 0)
      items.push({ href: `/loans/${l.id}`, title: `Insurance expiring — ${l.asset?.details["Reg. No"]}`, sub: `${c?.name} · ${fmtDate(exp)}`, tone: "bg-amber-400" });
    for (const f of db.followUps ?? [])
      if (f.loanId === l.id && f.type === "promise" && f.status === "open" && f.promiseDate)
        items.push(
          f.promiseDate === today
            ? { href: "/followups", title: `${c?.name} promised ${f.promiseAmount ? inr(f.promiseAmount) : "payment"} today`, sub: l.code, tone: "bg-gold" }
            : f.promiseDate < today
              ? { href: "/followups", title: `Broken promise — ${c?.name}`, sub: `${l.code} · promised ${fmtDate(f.promiseDate)}`, tone: "bg-overdue" }
              : { href: "", title: "", sub: "", tone: "" },
        );
    if (l.status === "pending") items.push({ href: `/loans/${l.id}`, title: `Loan awaiting approval`, sub: `${c?.name} · ${inr(l.principal)}`, tone: "bg-partial" });
  }
  for (const c of db.customers.filter((c) => c.kycStatus === "pending"))
    items.push({ href: `/customers/${c.id}`, title: `KYC pending — ${c.name}`, sub: c.code, tone: "bg-amber-400" });

  const shown = items.filter((n) => n.title);
  return (
    <Modal open={open} onClose={onClose} title="Notifications">
      {shown.length === 0 && <p className="py-6 text-center text-sm text-muted">You&apos;re all caught up</p>}
      <div className="space-y-1">
        {shown.map((n, i) => (
          <Link key={i} href={n.href} onClick={onClose} className="flex items-start gap-3 rounded-2xl px-3 py-2.5 hover:bg-shell">
            <span className={clsx("mt-1.5 size-2 shrink-0 rounded-full", n.tone)} />
            <span>
              <span className="block text-sm font-medium">{n.title}</span>
              <span className="block text-xs text-muted">{n.sub}</span>
            </span>
          </Link>
        ))}
      </div>
    </Modal>
  );
}

function LoadingState() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-24" />
      <Skeleton className="h-96" />
      <div className="grid gap-4 md:grid-cols-3">
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
    </div>
  );
}

function ModeToggle() {
  const { db, updateSettings } = useStore();
  const theme = db.settings?.theme ?? DEFAULT_THEME;
  const dark = resolveMode(theme) === "dark";
  return (
    <button
      className="icon-btn"
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Light mode" : "Dark mode"}
      onClick={() => updateSettings({ theme: { ...theme, mode: dark ? "light" : "dark" } })}
    >
      <span key={dark ? "d" : "l"} className="anim-pop inline-flex">
        {dark ? <Sun size={18} /> : <Moon size={18} />}
      </span>
    </button>
  );
}

function ProfileMenu() {
  const { me, logout, db, updateSettings } = useStore();
  const [open, setOpen] = useState(false);
  const theme = db.settings?.theme ?? DEFAULT_THEME;
  if (!me) return null;
  const modes = [
    { v: "light", icon: Sun, label: "Light" },
    { v: "dark", icon: Moon, label: "Dark" },
    { v: "system", icon: Monitor, label: "Auto" },
  ] as const;
  return (
    <div className="relative">
      <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-2 rounded-full" aria-label="Account menu" aria-expanded={open}>
        <Avatar name={me.name} size={44} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="card anim-modal absolute right-0 z-40 mt-2 w-64 p-3">
            <div className="flex items-center gap-3 px-1 pb-3">
              <Avatar name={me.name} size={42} />
              <div className="min-w-0">
                <p className="truncate font-medium">{me.name}</p>
                <p className="text-xs text-muted">
                  {ROLE_LABEL[me.role]} · @{me.username}
                </p>
              </div>
            </div>
            <p className="px-1 pb-1.5 text-[11px] font-medium text-muted">Appearance</p>
            <div className="grid grid-cols-3 gap-1 rounded-2xl bg-shell p-1">
              {modes.map(({ v, icon: I, label }) => (
                <button
                  key={v}
                  onClick={() => updateSettings({ theme: { ...theme, mode: v } })}
                  className={clsx("flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px]", (theme.mode ?? "light") === v ? "bg-white text-brand shadow-[var(--shadow-pill)]" : "text-muted")}
                >
                  <I size={15} /> {label}
                </button>
              ))}
            </div>
            <button
              onClick={() => {
                setOpen(false);
                logout();
              }}
              className="btn-danger mt-3 w-full py-2"
            >
              <LogOut size={15} /> Log out
            </button>
          </div>
        </>
      )}
    </div>
  );
}
