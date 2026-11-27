"use client";

import { ArrowLeft, MessageCircle, Printer } from "lucide-react";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { BRAND, LOGO } from "@/lib/brand";
import { useStore } from "@/lib/store";
import { whatsappLink } from "./PaymentModal";
import { IS_DEMO } from "./ui";

/** Printable document frame with the business letterhead. */
export function DocShell({ title, number, date, children, share }: { title: string; number?: string; date?: string; children: ReactNode; share?: { phone: string; text: string } }) {
  const router = useRouter();
  const { db } = useStore();
  const biz = db.settings ?? { name: BRAND.name, address: "", phone: BRAND.phones.join(" / ") };
  return (
    <div className="mx-auto max-w-3xl">
      <div className="no-print mb-4 flex flex-wrap gap-2">
        <button className="btn-ghost" onClick={() => router.back()}>
          <ArrowLeft size={16} /> Back
        </button>
        {share && (
          <a className="btn-ghost ml-auto" href={whatsappLink(share.phone, share.text)} target="_blank" rel="noreferrer">
            <MessageCircle size={16} /> WhatsApp
          </a>
        )}
        {!IS_DEMO && (
          <button className={share ? "btn-primary" : "btn-primary ml-auto"} onClick={() => window.print()}>
            <Printer size={16} /> Print / PDF
          </button>
        )}
      </div>
      <article className="keep-light anim-modal relative overflow-hidden rounded-[var(--radius-card)] bg-white p-6 text-[#16181d] shadow-[var(--shadow-soft)] sm:p-10 print:shadow-none">
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.04]" aria-hidden>
          <img src={LOGO} alt="" className="w-2/3" />
        </div>
        <header className="relative flex items-center gap-4 border-b-2 border-[#d4a62a] pb-4">
          <img src={LOGO} alt="" className="size-16 rounded-xl object-contain" />
          <div className="min-w-0 flex-1">
            <p className="text-2xl font-semibold text-[#0f1f4b]">{biz.name}</p>
            {biz.name === BRAND.name && <p className="text-sm font-medium text-[#a97c12]">{BRAND.tamil}</p>}
            <p className="text-xs text-[#6b7280]">{[biz.address, biz.phone].filter(Boolean).join(" · ")}</p>
          </div>
          <div className="text-right text-xs text-[#6b7280]">
            {number && <p className="font-semibold text-[#16181d]">{number}</p>}
            {date && <p>{date}</p>}
          </div>
        </header>
        <h1 className="relative mt-6 text-center text-xl font-semibold uppercase tracking-wide text-[#0f1f4b]">{title}</h1>
        <div className="relative mt-6 text-sm leading-relaxed">{children}</div>
      </article>
    </div>
  );
}

export function SignLine({ label, name }: { label: string; name?: string }) {
  return (
    <div className="pt-12 text-center text-xs">
      <div className="border-t border-[#9ca3af] pt-1.5 text-[#6b7280]">{label}</div>
      {name && <div className="font-medium text-[#16181d]">{name}</div>}
    </div>
  );
}
