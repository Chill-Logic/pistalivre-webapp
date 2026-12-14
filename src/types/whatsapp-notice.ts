/** 200 of POST …/notify: the WhatsApp message went out (value, receipts, PDF). */
export type WhatsAppNoticeResult = {
  notifiedAt: string;
  /** The number it went to. */
  phone: string;
  /** Files sent with it (receipts, statement PDF). */
  files: number;
};

/** What happened to the notice sent right after saving (it never undoes the save). */
export type WhatsAppNoticeOutcome =
  | { status: "skipped" }
  | { status: "sent"; result: WhatsAppNoticeResult }
  | { status: "failed"; message: string };
