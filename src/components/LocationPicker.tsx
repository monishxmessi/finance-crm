"use client";

import { ExternalLink, LocateFixed, MapPin, Navigation, Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { currentPosition, directionsLink, embedSrc, fmtCoords, hasCoords, mapsLink, parseLocation } from "@/lib/maps";
import type { Location } from "@/lib/types";

export function LocationPicker({ value, onChange, address }: { value?: Location; onChange: (l?: Location) => void; address?: string }) {
  const [text, setText] = useState(value?.url ?? fmtCoords(value));
  const [msg, setMsg] = useState<{ tone: "ok" | "warn" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // keep the text box in sync when value is replaced from outside (e.g. GPS)
    if (!value) return;
    setText((t) => (parseLocation(t)?.lat === value.lat && parseLocation(t)?.lng === value.lng ? t : value.url ?? fmtCoords(value)));
  }, [value]);

  const apply = (raw: string) => {
    setText(raw);
    if (!raw.trim()) {
      onChange(undefined);
      setMsg(null);
      return;
    }
    const loc = parseLocation(raw);
    if (!loc) {
      setMsg({ tone: "err", text: "Paste a Google Maps link or coordinates like 13.0418, 80.2341" });
      return;
    }
    onChange(loc);
    setMsg(
      hasCoords(loc)
        ? { tone: "ok", text: `Pin saved: ${fmtCoords(loc)}` }
        : { tone: "warn", text: "Short link saved. It opens in Google Maps, but the map preview needs a full link or coordinates." },
    );
  };

  const gps = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const loc = await currentPosition();
      onChange(loc);
      setText(fmtCoords(loc));
      setMsg({ tone: "ok", text: `Current location saved: ${fmtCoords(loc)}` });
    } catch (e) {
      setMsg({ tone: "err", text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const open = mapsLink(value);
  const embed = embedSrc(value);
  const searchUrl = address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}` : "https://www.google.com/maps";

  return (
    <div className="space-y-3">
      <div className="relative">
        <MapPin size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
        <input
          className="input pl-10 pr-10"
          placeholder="Paste Google Maps link or lat, lng"
          value={text}
          onChange={(e) => apply(e.target.value)}
          onPaste={(e) => {
            e.preventDefault();
            apply(e.clipboardData.getData("text"));
          }}
        />
        {text && (
          <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink" onClick={() => apply("")} aria-label="Clear location">
            <X size={16} />
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-ghost py-2 text-xs" onClick={gps} disabled={busy}>
          <LocateFixed size={14} /> {busy ? "Locating…" : "Use my current location"}
        </button>
        <a className="btn-ghost py-2 text-xs" href={searchUrl} target="_blank" rel="noreferrer">
          <Search size={14} /> Find on Google Maps
        </a>
        {open && (
          <a className="btn-ghost py-2 text-xs" href={open} target="_blank" rel="noreferrer">
            <ExternalLink size={14} /> Open
          </a>
        )}
        {hasCoords(value) && (
          <a className="btn-ghost py-2 text-xs" href={directionsLink(value)} target="_blank" rel="noreferrer">
            <Navigation size={14} /> Directions
          </a>
        )}
      </div>
      {msg && <p className={`text-xs ${msg.tone === "ok" ? "text-[#0f9a5a]" : msg.tone === "warn" ? "text-amber-700" : "text-overdue"}`}>{msg.text}</p>}
      {!msg && !value && (
        <p className="text-xs text-muted">
          Tip: at the customer&apos;s place tap <b>Use my current location</b>. Or open Google Maps, drop a pin, tap <b>Share → Copy link</b> and paste it here.
        </p>
      )}
      {embed && (
        <iframe title="Location preview" src={embed} className="h-52 w-full rounded-2xl border-0 ring-1 ring-line" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
      )}
    </div>
  );
}
