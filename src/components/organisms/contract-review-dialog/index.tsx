import { Sparkles, TriangleAlert } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Alert } from "@/components/atoms/alert";
import { Badge } from "@/components/atoms/badge";
import { Box } from "@/components/atoms/box";
import { Button } from "@/components/atoms/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@/components/atoms/dialog";
import { List, ListItem } from "@/components/atoms/list";
import { Skeleton } from "@/components/atoms/skeleton";
import { Spinner } from "@/components/atoms/spinner";
import { Text } from "@/components/atoms/text";
import { CheckboxField } from "@/components/molecules/checkbox-field";
import { TextareaField } from "@/components/molecules/textarea-field";
import { MIN_AI_JUSTIFICATION } from "@/constants/contract";
import type {
  ContractAiDismissal,
  ContractAiFinding,
  ContractReview,
} from "@/types/contract";

type ContractReviewDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** null while it loads. */
  review: ContractReview | null;
  confirmLabel: string;
  busy?: boolean;
  /** The NEW justifications typed here for the AI's HIGH findings. */
  onConfirm: (dismissals: ContractAiDismissal[]) => void;
  /** Extra choices before confirming (e.g. the signing channel). */
  children?: ReactNode;
};

/**
 * The review is part of the flow, not a good intention: the rental's main
 * terms (what was agreed), the places where the contract text says something
 * else, and "Revisei os termos" — the button only unlocks after it. Born from
 * LOC-C59FGOHL (a monthly rental whose contract said "por semana"). Since
 * LOC-ELEDGQ6M ("[a preencher]", signatures twice, oil on the wrong party):
 * - a fixed-rule issue BLOCKS, no way around (the server refuses too);
 * - the review by AI lists incoherences and legal risks in what was edited;
 *   a HIGH one blocks until someone writes why it goes as it is (recorded with
 *   who and when); a LOW one is a warning.
 */
export function ContractReviewDialog({
  open,
  onOpenChange,
  title,
  review,
  confirmLabel,
  busy = false,
  onConfirm,
  children,
}: ContractReviewDialogProps) {
  const [checked, setChecked] = useState(false);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  useEffect(() => {
    if (open) {
      setChecked(false);
      setReasons({});
    }
  }, [open]);

  const issues = review?.issues ?? [];
  const ai = review?.ai;
  const findings = ai?.findings ?? [];
  const recorded = new Map(
    (ai?.dismissals ?? []).map((d) => [d.findingId, d.reason]),
  );
  const needsReason = findings.filter(
    (f) => f.severity === "high" && !recorded.has(f.id),
  );
  const missingReason = needsReason.some(
    (f) => (reasons[f.id] ?? "").trim().length < MIN_AI_JUSTIFICATION,
  );
  const blocked = issues.length > 0;

  const confirm = () =>
    onConfirm(
      needsReason.map((f) => ({
        findingId: f.id,
        reason: (reasons[f.id] ?? "").trim(),
      })),
    );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={
          findings.length > 0
            ? "max-h-[90dvh] overflow-y-auto sm:max-w-2xl"
            : "max-h-[90dvh] overflow-y-auto sm:max-w-lg"
        }
      >
        <Box className="space-y-1">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Confira se o contrato bate com o que foi combinado na locação.
          </DialogDescription>
        </Box>

        {!review ? (
          <Box className="space-y-2">
            {[0, 1, 2, 3, 4].map((index) => (
              <Skeleton key={index} shape="text" className="w-full text-sm" />
            ))}
            <Text size="xs" tone="muted">
              Conferindo o texto (a revisão por IA leva alguns segundos)…
            </Text>
          </Box>
        ) : (
          <>
            <List className="divide-y rounded-lg border">
              {review.summary.map((item) => (
                <ListItem
                  key={item.label}
                  className="flex items-baseline justify-between gap-4 px-3 py-2"
                >
                  <Text size="xs" tone="muted" className="shrink-0">
                    {item.label}
                  </Text>
                  <Text weight="medium" className="text-right">
                    {item.value}
                  </Text>
                </ListItem>
              ))}
            </List>

            {blocked ? (
              <Alert variant="error" className="space-y-2">
                <Text weight="semibold" className="flex items-center gap-2">
                  <TriangleAlert className="size-4 shrink-0" aria-hidden />
                  Corrija antes de seguir
                </Text>
                <Text size="sm">
                  O contrato não sai com estes problemas. Ajuste o texto ou o
                  cadastro (cliente, locação) e revise de novo.
                </Text>
                <List className="list-disc space-y-1 pl-5">
                  {issues.map((issue) => (
                    <ListItem key={issue.code + issue.message}>
                      {issue.message}
                    </ListItem>
                  ))}
                </List>
              </Alert>
            ) : (
              <>
                {findings.length > 0 ? (
                  <Box className="space-y-3">
                    <Text weight="semibold" className="flex items-center gap-2">
                      <Sparkles className="size-4 shrink-0" aria-hidden />
                      A revisão por IA apontou
                    </Text>
                    <Text size="xs" tone="muted">
                      Corrija no texto e revise de novo, ou escreva por que o
                      contrato segue assim (fica registrado quem justificou e
                      quando). Os marcados "Aviso" não impedem.
                    </Text>
                    {findings.map((finding) => (
                      <AiFindingItem
                        key={finding.id}
                        finding={finding}
                        recordedReason={recorded.get(finding.id) ?? null}
                        reason={reasons[finding.id] ?? ""}
                        onReason={(value) =>
                          setReasons((current) => ({
                            ...current,
                            [finding.id]: value,
                          }))
                        }
                        disabled={busy}
                      />
                    ))}
                  </Box>
                ) : (
                  <Text size="xs" tone="muted">
                    {ai?.status === "ok"
                      ? "A conferência automática e a revisão por IA não acharam problema."
                      : "A conferência automática não achou diferença entre o texto e a locação."}
                  </Text>
                )}

                {ai?.status === "failed" && (
                  <Text size="xs" tone="muted">
                    A revisão por IA não rodou desta vez
                    {ai.message ? ` (${ai.message})` : ""}; as regras fixas
                    foram conferidas.
                  </Text>
                )}

                {children}
                <CheckboxField
                  label="Revisei os termos do contrato"
                  hint="Fica registrado quem revisou e quando."
                  checked={checked}
                  onChange={setChecked}
                />
              </>
            )}
          </>
        )}

        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={busy}
          >
            {blocked || findings.length > 0 ? "Voltar e corrigir" : "Voltar"}
          </Button>
          {!blocked && (
            <Button
              onClick={confirm}
              disabled={!review || !checked || missingReason || busy}
            >
              {busy && <Spinner />}
              {confirmLabel}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AiFindingItem({
  finding,
  recordedReason,
  reason,
  onReason,
  disabled,
}: {
  finding: ContractAiFinding;
  /** A justification already recorded on the contract. */
  recordedReason: string | null;
  reason: string;
  onReason: (value: string) => void;
  disabled: boolean;
}) {
  const high = finding.severity === "high";
  const short = reason.trim().length < MIN_AI_JUSTIFICATION;
  return (
    <Box className="space-y-2 rounded-lg border p-3">
      <Box className="flex flex-wrap items-center gap-2">
        <Badge variant={high ? "error" : "warning"}>
          {high ? "Bloqueia" : "Aviso"}
        </Badge>
        <Badge variant="neutral">
          {finding.kind === "legal" ? "Jurídico" : "Coerência"}
        </Badge>
      </Box>
      <Text size="sm" weight="medium">
        {finding.problem}
      </Text>
      <Text size="xs" tone="muted" className="italic">
        “{finding.quote}”
      </Text>
      {finding.suggestion && (
        <Text size="xs">Sugestão: {finding.suggestion}</Text>
      )}
      {high &&
        (recordedReason ? (
          <Text size="xs" tone="muted">
            Justificado: {recordedReason}
          </Text>
        ) : (
          <TextareaField
            label="Por que segue assim (para não corrigir)"
            value={reason}
            onChange={(event) => onReason(event.target.value)}
            rows={2}
            disabled={disabled}
            error={
              reason && short
                ? `Escreva ao menos ${MIN_AI_JUSTIFICATION} letras.`
                : undefined
            }
          />
        ))}
    </Box>
  );
}
