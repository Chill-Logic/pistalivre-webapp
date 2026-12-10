import { errorMessage } from "@/helpers/api-error";

/** A file that didn't go up, with why. */
export type FailedAttachment = { name: string; reason: string };

export type SavedWithAttachments<T, U> = {
  record: T;
  /** What the server returned for each file that went up (e.g. the document). */
  uploaded: U[];
  failed: FailedAttachment[];
};

/**
 * The one way to save a record and then its files: the record first (the
 * files belong to it, so they can only go after it exists), one file per
 * request, then — when the server waits for it — the "envio concluído"
 * (`submit`), so the team's notice only goes out with every file counted.
 * A file that fails never undoes the record (retrying would create it twice):
 * it is reported apart, with the reason. `submit` runs even when files failed
 * (the record stands; the server would send the notice by itself later).
 */
export async function saveWithAttachments<T, U = unknown>({
  save,
  files,
  upload,
  submit,
}: {
  save: () => Promise<T>;
  files: File[];
  upload: (record: T, file: File) => Promise<U>;
  submit?: (record: T) => Promise<unknown>;
}): Promise<SavedWithAttachments<T, U>> {
  const record = await save();
  const uploaded: U[] = [];
  const failed: FailedAttachment[] = [];
  for (const file of files) {
    try {
      uploaded.push(await upload(record, file));
    } catch (error) {
      failed.push({ name: file.name, reason: errorMessage(error) });
    }
  }
  if (submit) {
    try {
      await submit(record);
    } catch (error) {
      // The record and files are stored; the server's job sends the notice later.
      console.warn("[attachments] envio concluído falhou", error);
    }
  }
  return { record, uploaded, failed };
}

/**
 * The same warning everywhere a file didn't go up: what was saved, which
 * files failed (and why) and where to send them again.
 */
export function attachmentFailureMessage(
  saved: string,
  failed: FailedAttachment[],
  retryWhere: string,
): string {
  const list = failed.map((f) => `${f.name} (${f.reason})`).join("; ");
  const head =
    failed.length === 1
      ? "1 anexo não foi enviado"
      : `${failed.length} anexos não foram enviados`;
  return `${saved}, mas ${head}: ${list}. ${retryWhere}`;
}
