"use client";

import { Database, Download, RotateCcw, Save, Trash2, Upload } from "lucide-react";
import { useState } from "react";
import { Card, Field, PageHeader, confirmDialog } from "@/components/ui";
import { saveFile } from "@/lib/save";
import { useStore } from "@/lib/store";
import type { BusinessSettings, DB } from "@/lib/types";
import { PaymentSettingsCard } from "@/components/settings/PaymentSettingsCard";
import { ThemeCard } from "@/components/settings/ThemeCard";
import { UsersCard } from "@/components/settings/UsersCard";

export default function SettingsPage() {
  const { db, importDB, resetDemo, clearAll, today, updateSettings } = useStore();
  const [biz, setBiz] = useState<BusinessSettings>(db.settings ?? { name: "", address: "", phone: "" });
  const [msg, setMsg] = useState("");

  const flash = (m: string) => {
    setMsg(m);
    setTimeout(() => setMsg(""), 2500);
  };

  const backup = () => {
    saveFile(`finance-crm-backup-${today}.json`, new Blob([JSON.stringify(db, null, 2)], { type: "application/json" }));
  };

  const restore = async (file: File) => {
    try {
      const data = JSON.parse(await file.text()) as DB;
      if (!Array.isArray(data.customers) || !Array.isArray(data.loans) || !Array.isArray(data.payments) || !data.seq) throw new Error();
      if (!(await confirmDialog(`Replace all current data with this backup (${data.customers.length} customers, ${data.loans.length} loans)?`, { ok: "Restore" }))) return;
      importDB(data);
      setBiz(data.settings ?? { name: "", address: "", phone: "" });
      flash("Backup restored");
    } catch {
      flash("That file is not a valid backup");
    }
  };

  return (
    <>
      <PageHeader title="Settings" subtitle="Theme & dark mode, users, payment methods, business profile and backup" />
      <div className="grid gap-4 lg:grid-cols-2 lg:gap-5">
        <ThemeCard />
        <UsersCard />
        <PaymentSettingsCard />
        <Card className="p-5 sm:p-6">
          <h2 className="mb-4 text-lg font-medium">Business profile</h2>
          <p className="mb-4 text-sm text-muted">Printed on receipts and WhatsApp messages.</p>
          <div className="space-y-3">
            <Field label="Business name">
              <input className="input" value={biz.name} onChange={(e) => setBiz({ ...biz, name: e.target.value })} />
            </Field>
            <Field label="Address">
              <textarea className="input min-h-20" value={biz.address} onChange={(e) => setBiz({ ...biz, address: e.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Phone">
                <input className="input" value={biz.phone} onChange={(e) => setBiz({ ...biz, phone: e.target.value })} />
              </Field>
              <Field label="GSTIN (optional)">
                <input className="input uppercase" value={biz.gstin ?? ""} onChange={(e) => setBiz({ ...biz, gstin: e.target.value.toUpperCase() })} />
              </Field>
            </div>
            <button
              className="btn-primary"
              onClick={() => {
                updateSettings({ name: biz.name, address: biz.address, phone: biz.phone, gstin: biz.gstin });
                flash("Saved");
              }}
            >
              <Save size={16} /> Save profile
            </button>
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <h2 className="mb-1 text-lg font-medium">Data & backup</h2>
          <p className="mb-4 text-sm text-muted">
            Data is saved in this browser on this device. Download a backup regularly. (A cloud database with staff logins comes in a later phase.)
          </p>
          <div className="mb-4 grid grid-cols-3 gap-2 text-center text-sm">
            {[
              ["Customers", db.customers.length],
              ["Loans", db.loans.length],
              ["Payments", db.payments.length],
            ].map(([k, v]) => (
              <div key={k} className="rounded-2xl bg-shell py-3">
                <p className="text-xs text-muted">{k}</p>
                <p className="text-lg font-semibold">{v}</p>
              </div>
            ))}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <button className="btn-primary" onClick={backup}>
              <Download size={16} /> Download backup
            </button>
            <label className="btn-ghost cursor-pointer">
              <Upload size={16} /> Restore backup
              <input type="file" accept="application/json" className="hidden" onChange={(e) => e.target.files?.[0] && restore(e.target.files[0])} />
            </label>
            <button className="btn-ghost" onClick={async () => (await confirmDialog("Replace all data with fresh demo data?", { ok: "Load demo" })) && (resetDemo(), flash("Demo data loaded"))}>
              <RotateCcw size={16} /> Load demo data
            </button>
            <button
              className="btn-danger"
              onClick={async () => (await confirmDialog("Delete ALL customers, loans and payments? Download a backup first!", { ok: "Delete all" })) && (clearAll(), flash("All data cleared — start fresh"))}
            >
              <Trash2 size={16} /> Clear all (start real data)
            </button>
          </div>
          {msg && (
            <p className="mt-4 flex items-center gap-2 rounded-2xl bg-paid/10 px-4 py-2.5 text-sm text-[#0f9a5a]">
              <Database size={15} /> {msg}
            </p>
          )}
        </Card>
      </div>
    </>
  );
}
