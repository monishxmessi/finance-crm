import type { Role, User } from "./types";

/**
 * Device-local login for the browser-only version. Passwords are stored salted and hashed,
 * but anyone with access to the device's browser data could bypass it. Real server-side
 * authentication comes with the cloud database phase.
 */

export const ROLE_LABEL: Record<Role, string> = { admin: "Admin", manager: "Manager", agent: "Field Agent" };
export const ROLE_HINT: Record<Role, string> = {
  admin: "Everything, including settings, users and deletes",
  manager: "Customers, loans, collections, assets, reports. No settings or deletes",
  agent: "Collections, customers and locations. Records payments",
};

export type Permission =
  | "settings"
  | "reports"
  | "delete"
  | "createLoan"
  | "approveLoan"
  | "editCustomer"
  | "assets"
  | "loans"
  | "manageUsers";

const MATRIX: Record<Role, Permission[]> = {
  admin: ["settings", "reports", "delete", "createLoan", "approveLoan", "editCustomer", "assets", "loans", "manageUsers"],
  manager: ["reports", "createLoan", "approveLoan", "editCustomer", "assets", "loans"],
  agent: ["editCustomer", "loans"],
};

export const can = (role: Role | undefined, p: Permission) => !!role && MATRIX[role].includes(p);

/** Which top-level sections each role can open. */
export function canOpen(role: Role | undefined, path: string) {
  if (!role) return false;
  if (path.startsWith("/settings")) return can(role, "settings");
  if (path.startsWith("/reports") || path.startsWith("/accounts")) return can(role, "reports");
  if (path.startsWith("/activity")) return can(role, "manageUsers");
  if (path.startsWith("/assets")) return can(role, "assets");
  if (path.startsWith("/loans/new")) return can(role, "createLoan");
  if (path.endsWith("/edit")) return can(role, "editCustomer");
  return true;
}

export function randomSalt() {
  const a = new Uint8Array(12);
  (globalThis.crypto ?? ({} as Crypto)).getRandomValues?.(a);
  return Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("") || Math.random().toString(36).slice(2);
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  if (globalThis.crypto?.subtle) {
    const buf = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
  }
  // fallback (non-secure contexts): FNV-1a, still never stores the plain password
  let h = 0x811c9dc5;
  for (const b of data) h = Math.imul(h ^ b, 0x01000193) >>> 0;
  return `fnv-${h.toString(16)}`;
}

export async function verify(user: User, password: string) {
  return (await hashPassword(password, user.salt)) === user.passHash;
}

/** Demo accounts created on first run. Change these passwords in Settings → Users. */
export const DEMO_ACCOUNTS: { name: string; username: string; password: string; role: Role }[] = [
  { name: "Owner (Admin)", username: "admin", password: "admin123", role: "admin" },
  { name: "Branch Manager", username: "manager", password: "manager123", role: "manager" },
  { name: "Vijay (Field Agent)", username: "vijay", password: "agent123", role: "agent" },
];

export async function demoUsers(): Promise<User[]> {
  return Promise.all(
    DEMO_ACCOUNTS.map(async (a, i) => {
      const salt = randomSalt();
      return {
        id: `u${i + 1}`,
        name: a.name,
        username: a.username,
        role: a.role,
        salt,
        passHash: await hashPassword(a.password, salt),
        active: true,
        createdAt: new Date().toISOString().slice(0, 10),
      };
    }),
  );
}
