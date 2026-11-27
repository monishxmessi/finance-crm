import { createContext, useContext, useSyncExternalStore, type ComponentType } from "react";
import Dashboard from "@/app/page";
import Customers from "@/app/customers/page";
import NewCustomer from "@/app/customers/new/page";
import CustomerDetail from "@/app/customers/[id]/page";
import EditCustomer from "@/app/customers/[id]/edit/page";
import Loans from "@/app/loans/page";
import NewLoan from "@/app/loans/new/page";
import LoanDetail from "@/app/loans/[id]/page";
import Collections from "@/app/collections/page";
import Assets from "@/app/assets/page";
import Locations from "@/app/locations/page";
import Reports from "@/app/reports/page";
import Settings from "@/app/settings/page";
import Receipt from "@/app/receipt/[id]/page";
import FollowUps from "@/app/followups/page";
import Accounts from "@/app/accounts/page";
import ActivityLog from "@/app/activity/page";
import Agreement from "@/app/loans/[id]/agreement/page";
import Noc from "@/app/loans/[id]/noc/page";
import Statement from "@/app/customers/[id]/statement/page";

/** In-memory router for the single-file demo build (the host only keeps plain #names in the URL). */

const ROUTES: [string, ComponentType][] = [
  ["/", Dashboard],
  ["/customers", Customers],
  ["/customers/new", NewCustomer],
  ["/customers/:id/edit", EditCustomer],
  ["/customers/:id/statement", Statement],
  ["/customers/:id", CustomerDetail],
  ["/loans", Loans],
  ["/loans/new", NewLoan],
  ["/loans/:id/agreement", Agreement],
  ["/loans/:id/noc", Noc],
  ["/loans/:id", LoanDetail],
  ["/followups", FollowUps],
  ["/accounts", Accounts],
  ["/activity", ActivityLog],
  ["/collections", Collections],
  ["/assets", Assets],
  ["/locations", Locations],
  ["/reports", Reports],
  ["/settings", Settings],
  ["/receipt/:id", Receipt],
];

const SECTIONS = ["customers", "loans", "collections", "followups", "assets", "locations", "accounts", "reports", "activity", "settings"];

function initial(): string {
  try {
    const h = location.hash.replace(/^#/, "");
    if (SECTIONS.includes(h)) return `/${h}`;
  } catch {
    /* ignore */
  }
  return "/";
}

let stack: string[] = [initial()];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function syncHash(path: string) {
  try {
    const seg = path.split("?")[0].split("/")[1] ?? "";
    const want = SECTIONS.includes(seg) ? `#${seg}` : " ";
    if (location.hash !== want.trim()) history.replaceState(null, "", want === " " ? location.pathname + location.search : want);
  } catch {
    /* ignore */
  }
}

export function navigate(href: string, replace = false) {
  const [pathPart, anchor] = href.split("#");
  const path = pathPart || "/";
  stack = replace ? [...stack.slice(0, -1), path] : [...stack, path];
  emit();
  syncHash(path);
  if (anchor) setTimeout(() => document.getElementById(anchor)?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  else window.scrollTo({ top: 0 });
}

export function back() {
  if (stack.length > 1) {
    stack = stack.slice(0, -1);
    emit();
    syncHash(stack[stack.length - 1]);
  } else navigate("/", true);
}

export function useHref() {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => stack[stack.length - 1],
  );
}

function match(pattern: string, path: string): Record<string, string> | null {
  const a = pattern.split("/").filter(Boolean);
  const b = path.split("/").filter(Boolean);
  if (a.length !== b.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith(":")) params[a[i].slice(1)] = decodeURIComponent(b[i]);
    else if (a[i] !== b[i]) return null;
  }
  return params;
}

const ParamsCtx = createContext<Record<string, string>>({});
export const useRouteParams = () => useContext(ParamsCtx);

export function Outlet() {
  const href = useHref();
  const path = href.split("?")[0];
  for (const [pattern, Page] of ROUTES) {
    const params = match(pattern, path);
    if (params)
      return (
        <ParamsCtx.Provider value={params}>
          <Page key={href} />
        </ParamsCtx.Provider>
      );
  }
  return <p className="p-10 text-center text-muted">Page not found</p>;
}

// follow plain #section links (e.g. a shared link to #collections)
try {
  window.addEventListener("hashchange", () => {
    const h = location.hash.replace(/^#/, "");
    const cur = stack[stack.length - 1].split("?")[0];
    if (SECTIONS.includes(h) && !cur.startsWith(`/${h}`)) navigate(`/${h}`);
  });
} catch {
  /* ignore */
}
