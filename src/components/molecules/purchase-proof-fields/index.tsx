import { Col, Row } from "@/components/atoms/grid";
import { Text } from "@/components/atoms/text";
import { FilePicker } from "@/components/molecules/file-picker";
import type { PurchaseProof, PurchaseProofErrors } from "@/types/portal";

const ACCEPT = "image/*,application/pdf";

/**
 * What proves something the renter paid: the invoice or receipt and the
 * payment proof. Required on the refund, optional on the oil change.
 */
export function PurchaseProofFields({
  value,
  onChange,
  errors,
  disabled,
  receiptOnRecord = false,
  optional = false,
}: {
  value: PurchaseProof;
  onChange: (value: PurchaseProof) => void;
  errors: PurchaseProofErrors;
  disabled?: boolean;
  /** Refund of a maintenance he registered: its receipt already counts. */
  receiptOnRecord?: boolean;
  optional?: boolean;
}) {
  return (
    <Row className="gap-y-4">
      {!receiptOnRecord && (
        <Col md={6} className="space-y-1">
          <FilePicker
            label="Nota fiscal ou recibo"
            accept={ACCEPT}
            files={value.receipts}
            onChange={(receipts) => onChange({ ...value, receipts })}
            disabled={disabled}
          />
          <Text size="xs" tone={errors.receipt ? "destructive" : "muted"}>
            {errors.receipt ?? (optional ? "Opcional: foto ou PDF." : "Obrigatório: foto ou PDF.")}
          </Text>
        </Col>
      )}
      <Col md={receiptOnRecord ? 12 : 6} className="space-y-1">
        <FilePicker
          label="Comprovante de pagamento"
          accept={ACCEPT}
          files={value.paymentProofs}
          onChange={(paymentProofs) => onChange({ ...value, paymentProofs })}
          disabled={disabled}
        />
        <Text size="xs" tone={errors.paymentProof ? "destructive" : "muted"}>
          {errors.paymentProof ??
            (optional ? "Opcional: do pix ou do cartão, por exemplo." : "Obrigatório: do pix ou do cartão, por exemplo.")}
        </Text>
      </Col>
    </Row>
  );
}
