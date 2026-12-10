import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { PageSkeleton } from "@/components/templates/page-skeleton";
import { ROUTES } from "@/constants/routes";
import { authToken } from "@/helpers/auth-token";
import { viewAsTokenFromHash } from "@/helpers/partner-view-as";

/**
 * Landing of the admin's "Ver como o parceiro": takes the read-only token
 * from the #fragment (this tab only) and opens the partner's home.
 */
export function PartnerViewAsPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  useEffect(() => {
    const token = viewAsTokenFromHash();
    if (token) {
      queryClient.clear();
      authToken.startViewAs(token);
    }
    navigate(ROUTES.partnerArea, { replace: true });
  }, [navigate, queryClient]);
  return <PageSkeleton />;
}
