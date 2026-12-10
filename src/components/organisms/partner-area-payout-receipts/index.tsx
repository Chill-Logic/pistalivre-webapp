import { Box } from "@/components/atoms/box";
import { AttachmentChip } from "@/components/molecules/attachment-chip";
import { usePartnerAreaReceipt } from "@/hooks/api/parceiro/area/usePartnerAreaStatement";
import type { DocumentFile } from "@/types/document";

/** The payout receipts of a month, as the partner opens them. */
export function PartnerAreaPayoutReceipts({
  contractId,
  receipts,
}: {
  contractId: string;
  receipts: { paymentId: string; documents: DocumentFile[] }[];
}) {
  const open = usePartnerAreaReceipt(contractId);
  const files = receipts.flatMap((r) =>
    r.documents.map((document) => ({ paymentId: r.paymentId, document })),
  );
  if (files.length === 0) return null;
  return (
    <Box className="flex flex-wrap gap-2">
      {files.map(({ paymentId, document }) => {
        const busy = open.isPending && open.variables?.documentId === document.id;
        const run = () => open.mutate({ paymentId, documentId: document.id });
        return (
          <AttachmentChip
            key={document.id}
            attachment={document}
            onView={run}
            onDownload={run}
            isViewing={busy}
            isDownloading={busy}
          />
        );
      })}
    </Box>
  );
}
