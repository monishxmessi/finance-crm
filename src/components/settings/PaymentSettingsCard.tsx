"use client";

import { Building2, Check, ImagePlus, QrCode, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { LOGO } from "@/lib/brand";
import { useStore } from "@/lib/store";
import type { PaymentSettings } from "@/lib/types";
import { upiLink, validUpi } from "@/lib/upi";
import { QRCode } from "../QRCode";
import { Card, Field } from "../ui";

function readImage(file: File, max = 600): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      const g = c.getContext("2d")!;
      g.fillStyle = "#fff";
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      resolve(c.toDataURL("image/png"));
      URL.revokeObjectURL(img.src);
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

/** UPI ID / shop QR and bank account used by the Collect payment window. */
export function PaymentSettingsCard() {
  const { db, updateSettings } = useStore();
  const [p, setP] = useState<PaymentSettings>(db.settings?.payment ?? { payeeName: db.settings?.name });
  const [saved, setSaved] = useState(false);
  const set = (patch: Partial<PaymentSettings>) => {
    setP((x) => ({ ...x, ...patch }));
    setSaved(false);
  };

  useEffect(() => {
    if (location.hash === "#payments") document.getElementById("payments")?.scrollIntoView({ behavior: "smooth" });
  }, []);

  const upiOk = !p.upiId || validUpi(p.upiId);
  const link = validUpi(p.upiId) ? upiLink(p) : undefined;

  const save = () => {
    if (!upiOk) return;
    updateSettings({ payment: { ...p, upiId: p.upiId?.trim() || undefined } });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <Card className="p-5 sm:p-6 lg:col-span-2">
      <div id="payments" className="scroll-mt-6" />
      <h2 className="flex items-center gap-2 text-lg font-medium">
        <QrCode size={18} className="text-brand" /> Payment methods
      </h2>
      <p className="mb-4 text-sm text-muted">
        Customers can pay by Cash, UPI / QR, Bank transfer, Cheque or Card. Set your UPI ID to show a scan-to-pay QR with the exact amount when collecting.
      </p>

      <div className="grid gap-5 lg:grid-cols-[1fr_1fr_260px]">
        <div className="space-y-3">
          <h3 className="text-sm font-medium">UPI</h3>
          <Field label="UPI ID (VPA)">
            <input className="input" value={p.upiId ?? ""} onChange={(e) => set({ upiId: e.target.value })} placeholder="e.g. businessname@okaxis" autoCapitalize="none" />
          </Field>
          {!upiOk && <p className="-mt-2 text-xs text-overdue">That doesn&apos;t look like a UPI ID (name@bank)</p>}
          <Field label="Payee name (shown in the UPI app)">
            <input className="input" value={p.payeeName ?? ""} onChange={(e) => set({ payeeName: e.target.value })} />
          </Field>
          <div>
            <span className="label">Or upload your shop QR (PhonePe / GPay / Paytm business QR)</span>
            <div className="flex items-center gap-2">
              <label className="btn-ghost cursor-pointer py-2 text-xs">
                <ImagePlus size={14} /> {p.qrImage ? "Replace QR image" : "Upload QR image"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) set({ qrImage: await readImage(f) });
                  }}
                />
              </label>
              {p.qrImage && (
                <button className="btn-danger py-2 text-xs" onClick={() => set({ qrImage: undefined })}>
                  <Trash2 size={14} /> Remove
                </button>
              )}
            </div>
            <p className="mt-1 text-[11px] text-muted">A UPI ID is better: its QR fills in the amount automatically. The uploaded QR is used when no UPI ID is set.</p>
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="flex items-center gap-1.5 text-sm font-medium">
            <Building2 size={15} /> Bank account (for NEFT / IMPS)
          </h3>
          <Field label="Account holder name">
            <input className="input" value={p.accountName ?? ""} onChange={(e) => set({ accountName: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Account number">
              <input className="input" inputMode="numeric" value={p.accountNo ?? ""} onChange={(e) => set({ accountNo: e.target.value.replace(/\s/g, "") })} />
            </Field>
            <Field label="IFSC">
              <input className="input uppercase" maxLength={11} value={p.ifsc ?? ""} onChange={(e) => set({ ifsc: e.target.value.toUpperCase() })} />
            </Field>
            <Field label="Bank">
              <input className="input" value={p.bankName ?? ""} onChange={(e) => set({ bankName: e.target.value })} />
            </Field>
            <Field label="Branch">
              <input className="input" value={p.branch ?? ""} onChange={(e) => set({ branch: e.target.value })} />
            </Field>
          </div>
          <button className="btn-primary w-full" onClick={save} disabled={!upiOk}>
            {saved ? <Check size={16} /> : null} {saved ? "Saved" : "Save payment settings"}
          </button>
        </div>

        <div className="flex flex-col items-center justify-center rounded-3xl bg-shell p-4 text-center ring-1 ring-line">
          {link ? (
            <>
              <div className="anim-pop rounded-2xl bg-white p-2 ring-1 ring-gold/40">
                <QRCode value={link} size={180} logo={LOGO} />
              </div>
              <p className="mt-2 text-sm font-medium">{p.payeeName || "Scan & pay"}</p>
              <p className="text-xs text-muted">{p.upiId}</p>
              <p className="mt-1 text-[11px] text-muted">Print this and keep it at the counter. When collecting, the QR includes the exact amount.</p>
            </>
          ) : p.qrImage ? (
            <>
              <img src={p.qrImage} alt="Shop QR" className="max-h-52 rounded-2xl bg-white object-contain p-2 ring-1 ring-line" />
              <p className="mt-2 text-xs text-muted">Uploaded shop QR</p>
            </>
          ) : (
            <>
              <QrCode size={40} className="text-muted" />
              <p className="mt-2 text-sm text-muted">Your payment QR appears here after you enter a UPI ID</p>
            </>
          )}
        </div>
      </div>
    </Card>
  );
}
