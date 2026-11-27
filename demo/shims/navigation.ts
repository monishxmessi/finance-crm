import { back, navigate, useHref, useRouteParams } from "../router";

export function usePathname() {
  return useHref().split("?")[0];
}

export function useSearchParams() {
  return new URLSearchParams(useHref().split("?")[1] ?? "");
}

export function useParams<T extends Record<string, string>>() {
  return useRouteParams() as T;
}

export function useRouter() {
  return { push: (h: string) => navigate(h), replace: (h: string) => navigate(h, true), back, refresh: () => {}, prefetch: () => {} };
}
