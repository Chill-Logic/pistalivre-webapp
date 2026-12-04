import { useNavigate, useParams } from "react-router-dom";
import { Box } from "@/components/atoms/box";
import { BackLink } from "@/components/molecules/back-link";
import { PageHeader } from "@/components/molecules/page-header";
import { CustomerForm } from "@/components/organisms/customer-form";
import { routeTo } from "@/constants/routes";

/**
 * A new person to be an additional driver: the customer form (with the
 * document reader, so the CNH comes from the photo) and, once saved, back to
 * the rental with "Incluir condutor" open on them.
 */
export function AdditionalDriverNewPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const backTo = routeTo.rental(id);

  return (
    <Box className="space-y-4">
      <BackLink to={backTo} label="Locação" />
      <PageHeader title="Novo condutor adicional" />
      <CustomerForm
        cancelTo={backTo}
        onSaved={(customer) => {
          const params = new URLSearchParams({
            condutor: customer.id,
            nome: customer.name,
          });
          navigate(`${backTo}?${params.toString()}`, { replace: true });
        }}
      />
    </Box>
  );
}
