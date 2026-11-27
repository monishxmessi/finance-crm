"use client";

import qrcode from "qrcode-generator";
import { useMemo } from "react";

/** Crisp SVG QR code (no network). With `logo`, uses high error correction and puts the logo in the centre. */
export function QRCode({ value, size = 220, logo, className }: { value: string; size?: number; logo?: string; className?: string }) {
  const { path, n } = useMemo(() => {
    const qr = qrcode(0, logo ? "H" : "M");
    qr.addData(value, "Byte");
    qr.make();
    const count = qr.getModuleCount();
    let d = "";
    for (let r = 0; r < count; r++) for (let c = 0; c < count; c++) if (qr.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
    return { path: d, n: count };
  }, [value, logo]);

  const q = 2; // quiet zone in modules
  const box = n + q * 2;
  const logoSize = Math.round(n * 0.22);
  const lp = q + (n - logoSize) / 2;

  return (
    <svg viewBox={`0 0 ${box} ${box}`} width={size} height={size} className={className} shapeRendering="crispEdges" role="img" aria-label="Payment QR code">
      <rect width={box} height={box} fill="#fff" />
      <path d={path} transform={`translate(${q} ${q})`} fill="#0b1020" />
      {logo && (
        <>
          <rect x={lp - 0.6} y={lp - 0.6} width={logoSize + 1.2} height={logoSize + 1.2} rx={1.2} fill="#fff" />
          <image href={logo} x={lp} y={lp} width={logoSize} height={logoSize} preserveAspectRatio="xMidYMid meet" />
        </>
      )}
    </svg>
  );
}
