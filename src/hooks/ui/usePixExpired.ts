import { useEffect, useState } from "react";
import type { PixQr } from "@/types/charge";

/**
 * Whether a pix QR can't be paid anymore. The server says so (`expired`) and
 * gives the exact instant it lapses (`expiresAt`); a screen left open flips at
 * that instant (a QR can lapse with the page in front of the renter).
 */
export function usePixExpired(pix: Pick<PixQr, "expired" | "expiresAt"> | null | undefined) {
  const [lapsed, setLapsed] = useState(false);
  const expiresAt = pix?.expired ? null : (pix?.expiresAt ?? null);

  useEffect(() => {
    setLapsed(false);
    if (!expiresAt) return;
    const wait = Date.parse(expiresAt) - Date.now();
    // setTimeout caps at ~24.8 days; a QR that far away needs no timer.
    if (!(wait < 2_000_000_000)) return;
    const timer = setTimeout(() => setLapsed(true), Math.max(0, wait));
    return () => clearTimeout(timer);
  }, [expiresAt]);

  return Boolean(pix?.expired) || lapsed;
}
