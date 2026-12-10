export const STORAGE_KEYS = {
  authToken: "pl:auth-token",
  /** sessionStorage (this tab only): the admin's "Ver como o parceiro" token. */
  viewAsToken: "pl:view-as-token",
  theme: "pl:theme",
  /** Until when (ms) the "Ative as notificações" invite stays hidden on this device. */
  pushInviteSnooze: "pl:push_invite_snooze",
  /** JSON: { collapsed, groups: { "Operação": true, … } } (helpers/ui-state). */
  sidebarState: "pl:sidebar_state",
  /** JSON: { "rental-contracts": false, … } — the cards that open and close. */
  sectionsState: "pl:sections_state",
  /** JSON: the last searches of the Ctrl+K, per user (`pl:recent_searches:<userId>`). */
  recentSearches: "pl:recent_searches",
  /** JSON: an assistant conversation, per user and place (`pl:ai_chat:<userId>:<scope>`) — survives F5. */
  aiChat: "pl:ai_chat",
  /** "1": the floating assistant was open (reopens after F5), per tab (sessionStorage). */
  aiChatOpen: "pl:ai_chat_open",
  /** When (ms) this tab last reloaded over a missing code chunk (sessionStorage): reload once, never loop. */
  chunkReloadAt: "pl:chunk_reload_at",
} as const;
