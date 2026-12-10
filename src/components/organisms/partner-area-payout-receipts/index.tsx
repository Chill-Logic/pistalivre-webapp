import { Box } from "@/components/atoms/box";
import { AttachmentChip } from "@/components/molecules/attachment-chip";
import { usePartnerAreaReceipt } from "@/hooks/api/parceiro/area/usePartnerAreaStatement";
import type { DocumentFile } from "@/types/document";

/** The receipts of a month (payouts and the expenses the company paid), as the partner opens them. */
export function PartnerAreaPayoutReceipts({
  contractId,
  receipts,
  expenseReceipts = [],
}: {
  contractId: string;
  receipts: { paymentId: string; documents: DocumentFile[] }[];
  expenseReceipts?: { expenseId: string; documents: DocumentFile[] }[];
}) {
  const open = usePartnerAreaReceipt(contractId);
  const files = [
    ...receipts.flatMap((r) =>
      r.documents.map((document) => ({ owner: { paymentId: r.paymentId }, document })),
    ),
    ...expenseReceipts.flatMap((r) =>
      r.documents.map((document) => ({ owner: { expenseId: r.expenseId }, document })),
    ),
  ];
  if (files.length === 0) return null;
  return (
    <Box className="flex flex-wrap gap-2">
      {files.map(({ owner, document }) => {
        const busy = open.isPending && open.variables?.documentId === document.id;
        const run = () => open.mutate({ ...owner, documentId: document.id });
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
