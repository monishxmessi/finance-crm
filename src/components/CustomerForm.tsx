"use client";

import { Camera, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useStore } from "@/lib/store";
import type { Customer, Guarantor } from "@/lib/types";
import { LocationPicker } from "./LocationPicker";
import { Avatar, Card, Field } from "./ui";

type Draft = Omit<Customer, "id" | "code" | "createdAt">;

const blank: Draft = { name: "", phone: "", address: "", area: "", city: "", kycStatus: "pending", risk: "low" };

/** Resize a picked image to a small JPEG so it fits comfortably in storage. */
function resizeImage(file: File, max = 320): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", 0.82));
      URL.revokeObjectURL(img.src);
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

function Section({ title, children, aside }: { title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-medium">{title}</h2>
        {aside}
      </div>
      {children}
    </Card>
  );
}

export function CustomerForm({ initial }: { initial?: Customer }) {
  const { addCustomer, updateCustomer } = useStore();
  const router = useRouter();
  const [d, setD] = useState<Draft>(initial ?? blank);
  const [withG, setWithG] = useState(!!initial?.guarantor);
  const [err, setErr] = useState("");

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));
  const g: Guarantor = d.guarantor ?? { name: "", phone: "", relation: "", address: "" };
  const setG = <K extends keyof Guarantor>(k: K, v: Guarantor[K]) => setD((p) => ({ ...p, guarantor: { ...g, [k]: v } }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!d.name.trim()) return setErr("Name is required");
    if (!/^\d{10}$/.test(d.phone.replace(/\D/g, "").slice(-10))) return setErr("Enter a valid 10-digit phone number");
    if (!d.area.trim() || !d.city.trim()) return setErr("Area and city are required");
    const data: Draft = { ...d, guarantor: withG && g.name ? g : undefined };
    if (initial) {
      updateCustomer(initial.id, data);
      router.push(`/customers/${initial.id}`);
    } else {
      const c = addCustomer(data);
      router.push(`/customers/${c.id}`);
    }
  };

  const fullAddress = [d.address, d.area, d.city, d.pincode].filter(Boolean).join(", ");

  return (
    <form onSubmit={submit} className="grid gap-4 lg:grid-cols-[1fr_380px] lg:gap-5">
      <div className="space-y-4 lg:space-y-5">
        <Section title="Personal details">
          <div className="mb-5 flex items-center gap-4">
            <Avatar name={d.name || "New"} photo={d.photo} size={76} />
            <div className="flex gap-2">
              <label className="btn-ghost cursor-pointer py-2 text-xs">
                <Camera size={14} /> {d.photo ? "Change photo" : "Add photo"}
                <input
                  type="file"
                  accept="image/*"
                  capture="user"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) set("photo", await resizeImage(f));
                  }}
                />
              </label>
              {d.photo && (
                <button type="button" className="btn-danger py-2 text-xs" onClick={() => set("photo", undefined)}>
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Full name *">
              <input className="input" value={d.name} onChange={(e) => set("name", e.target.value)} />
            </Field>
            <Field label="Occupation">
              <input className="input" value={d.occupation ?? ""} onChange={(e) => set("occupation", e.target.value)} />
            </Field>
            <Field label="Phone *">
              <input className="input" inputMode="tel" value={d.phone} onChange={(e) => set("phone", e.target.value)} />
            </Field>
            <Field label="Alternate phone">
              <input className="input" inputMode="tel" value={d.altPhone ?? ""} onChange={(e) => set("altPhone", e.target.value)} />
            </Field>
            <Field label="Email">
              <input className="input" type="email" value={d.email ?? ""} onChange={(e) => set("email", e.target.value)} />
            </Field>
            <Field label="Date of birth">
              <input className="input" type="date" value={d.dob ?? ""} onChange={(e) => set("dob", e.target.value)} />
            </Field>
            <Field label="Gender">
              <select className="input" value={d.gender ?? ""} onChange={(e) => set("gender", (e.target.value || undefined) as Draft["gender"])}>
                <option value="">—</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </Field>
            <Field label="Monthly income (₹)">
              <input className="input" inputMode="numeric" value={d.monthlyIncome ?? ""} onChange={(e) => set("monthlyIncome", Number(e.target.value.replace(/\D/g, "")) || undefined)} />
            </Field>
          </div>
        </Section>

        <Section title="Address">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Door no / street" className="sm:col-span-2">
              <input className="input" value={d.address} onChange={(e) => set("address", e.target.value)} />
            </Field>
            <Field label="Area *">
              <input className="input" value={d.area} onChange={(e) => set("area", e.target.value)} />
            </Field>
            <Field label="City *">
              <input className="input" value={d.city} onChange={(e) => set("city", e.target.value)} />
            </Field>
            <Field label="Pincode">
              <input className="input" inputMode="numeric" maxLength={6} value={d.pincode ?? ""} onChange={(e) => set("pincode", e.target.value.replace(/\D/g, ""))} />
            </Field>
          </div>
        </Section>

        <Section
          title="Guarantor"
          aside={
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={withG} onChange={(e) => setWithG(e.target.checked)} className="size-4 accent-[var(--color-brand)]" />
              Has guarantor
            </label>
          }
        >
          {withG ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Name">
                <input className="input" value={g.name} onChange={(e) => setG("name", e.target.value)} />
              </Field>
              <Field label="Phone">
                <input className="input" value={g.phone} onChange={(e) => setG("phone", e.target.value)} />
              </Field>
              <Field label="Relation">
                <input className="input" value={g.relation} onChange={(e) => setG("relation", e.target.value)} placeholder="Brother, friend…" />
              </Field>
              <Field label="Address">
                <input className="input" value={g.address} onChange={(e) => setG("address", e.target.value)} />
              </Field>
              <div className="sm:col-span-2">
                <span className="label">Guarantor location</span>
                <LocationPicker value={g.location} onChange={(l) => setG("location", l)} address={g.address} />
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted">No guarantor added.</p>
          )}
        </Section>
      </div>

      <div className="space-y-4 lg:space-y-5">
        <Section title="📍 Google Maps location">
          <LocationPicker value={d.location} onChange={(l) => set("location", l)} address={fullAddress} />
        </Section>

        <Section title="KYC & risk">
          <div className="grid gap-3">
            <Field label="Aadhaar no">
              <input className="input" value={d.aadhaar ?? ""} onChange={(e) => set("aadhaar", e.target.value)} placeholder="XXXX XXXX XXXX" />
            </Field>
            <Field label="PAN">
              <input className="input uppercase" value={d.pan ?? ""} onChange={(e) => set("pan", e.target.value.toUpperCase())} maxLength={10} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="KYC status">
                <select className="input" value={d.kycStatus} onChange={(e) => set("kycStatus", e.target.value as Draft["kycStatus"])}>
                  <option value="pending">Pending</option>
                  <option value="verified">Verified</option>
                  <option value="rejected">Rejected</option>
                </select>
              </Field>
              <Field label="Risk">
                <select className="input" value={d.risk} onChange={(e) => set("risk", e.target.value as Draft["risk"])}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </Field>
            </div>
            <Field label="Notes">
              <textarea className="input min-h-24" value={d.notes ?? ""} onChange={(e) => set("notes", e.target.value)} />
            </Field>
          </div>
        </Section>

        {err && <p className="rounded-2xl bg-overdue/10 px-4 py-3 text-sm text-overdue">{err}</p>}
        <div className="flex gap-2">
          <button type="button" className="btn-ghost flex-1 py-3" onClick={() => router.back()}>
            Cancel
          </button>
          <button type="submit" className="btn-primary flex-1 py-3">
            {initial ? "Save changes" : "Create customer"}
          </button>
        </div>
      </div>
    </form>
  );
}
