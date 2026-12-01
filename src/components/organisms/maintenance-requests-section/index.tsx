import { ChevronDown } from "lucide-react";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Alert } from "@/components/atoms/alert";
import { Box } from "@/components/atoms/box";
import { Button } from "@/components/atoms/button";
import { Col, Row } from "@/components/atoms/grid";
import { Text } from "@/components/atoms/text";
import { MaintenanceRequestItem } from "@/components/molecules/maintenance-request-item";
import { MaintenanceRequestActions } from "@/components/organisms/maintenance-request-actions";
import type { MaintenanceRequest } from "@/types/maintenance-request";
import { formatRelativeTime } from "@/utils/format";
import { pluralize } from "@/utils/text";

type MaintenanceRequestsSectionProps = {
  requests: MaintenanceRequest[];
  /** Lists across vehicles show the plate. */
  showVehicle?: boolean;
};

/**
 * The requests inside a maintenances card: the open ones first, with the
 * notice the team asked for ("Cliente pediu manutenção…"); the closed ones
 * behind a toggle. `?pedido=<id>` (from the notice/search) rings that one,
 * opens the history if needed and scrolls to it.
 */
export function MaintenanceRequestsSection({ requests, showVehicle = false }: MaintenanceRequestsSectionProps) {
  const [params] = useSearchParams();
  const pointed = params.get("pedido") ?? "";
  const open = requests.filter((r) => r.status === "OPEN");
  const closed = requests.filter((r) => r.status !== "OPEN");
  const [showClosed, setShowClosed] = useState(() => closed.some((r) => r.id === pointed));

  useEffect(() => {
    if (!pointed || !requests.some((r) => r.id === pointed)) return;
    if (closed.some((r) => r.id === pointed)) setShowClosed(true);
    const timer = window.setTimeout(
      () => document.getElementById(`pedido-${pointed}`)?.scrollIntoView({ behavior: "smooth", block: "center" }),
      150,
    );
    return () => window.clearTimeout(timer);
    // Only when the target or the list arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pointed, requests.length]);

  if (requests.length === 0) return null;
  const latest = open[0];

  return (
    <Box className="space-y-3">
      {latest && (
        <Alert variant="warning">
          {latest.origin === "CUSTOMER" ? "Cliente pediu manutenção" : "Pedido de manutenção"}:{" "}
          “{latest.description.length > 90 ? `${latest.description.slice(0, 89)}…` : latest.description}”
          {" · "}
          {formatRelativeTime(latest.createdAt)}
          {open.length > 1 && ` (e mais ${pluralize(open.length - 1, "pedido", "pedidos")} em aberto)`}
        </Alert>
      )}
      {open.length > 0 && (
        <RequestGrid requests={open} pointed={pointed} showVehicle={showVehicle} />
      )}
      {closed.length > 0 && (
        <Box className="space-y-3">
          <Button
            variant="ghost"
            size="sm"
            aria-expanded={showClosed}
            onClick={() => setShowClosed((value) => !value)}
          >
            <ChevronDown className={showClosed ? "rotate-180 transition-transform" : "transition-transform"} />
            {showClosed ? "Esconder" : "Ver"} {pluralize(closed.length, "pedido resolvido ou dispensado", "pedidos resolvidos ou dispensados")}
          </Button>
          {showClosed && <RequestGrid requests={closed} pointed={pointed} showVehicle={showVehicle} />}
        </Box>
      )}
      {open.length === 0 && closed.length > 0 && !showClosed && (
        <Text size="xs" tone="muted">
          Nenhum pedido em aberto.
        </Text>
      )}
    </Box>
  );
}

function RequestGrid({
  requests,
  pointed,
  showVehicle,
}: {
  requests: MaintenanceRequest[];
  pointed: string;
  showVehicle: boolean;
}) {
  return (
    <Row as="ul" className="gap-y-4">
      {requests.map((request) => (
        <Col as="li" key={request.id}>
          <MaintenanceRequestItem
            request={request}
            showVehicle={showVehicle}
            highlighted={request.id === pointed}
            actions={<MaintenanceRequestActions request={request} />}
          />
        </Col>
      ))}
    </Row>
  );
}
