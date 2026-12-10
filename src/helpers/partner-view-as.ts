import { ROUTES } from "@/constants/routes";
import { urlOnRealmHost } from "@/helpers/host-realm";

/**
 * Where "Ver como o parceiro" opens: the partner area (its own domain in
 * production), with the read-only token in the #fragment — a fragment never
 * reaches a server log nor the Referer.
 */
export function partnerViewAsUrl(token: string) {
  return urlOnRealmHost(
    "parceiro",
    `${ROUTES.partnerAreaViewAs}#t=${encodeURIComponent(token)}`,
  );
}

/** Reads the token from the fragment opened by `partnerViewAsUrl`. */
export function viewAsTokenFromHash(hash = window.location.hash) {
  const value = new URLSearchParams(hash.replace(/^#/, "")).get("t");
  return value || null;
}
