import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AppShell } from "@/components/AppShell";
import { StoreProvider } from "@/lib/store";
import { Outlet } from "./router";
import "./demo.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <StoreProvider>
      <AppShell>
        <Outlet />
      </AppShell>
    </StoreProvider>
  </StrictMode>,
);
