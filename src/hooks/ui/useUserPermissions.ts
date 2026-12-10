import { useSession } from "@/hooks/auth/useSession";
import type { StaffCan } from "@/types/auth";

const NOTHING: StaffCan = {
  manageUsers: false,
  manageAi: false,
  viewAiUsage: false,
  manageIntegrations: false,
  manageNotifications: false,
  manageAsaasTemplates: false,
};

/**
 * What the signed-in staff member may do — the server's answer (`can` from
 * GET /auth/me), so the UI doesn't offer what would answer 403 and never
 * copies the role rules. Per-account: an agent edits only their own account
 * and never their own role (the API ignores it).
 */
export function useUserPermissions(targetId?: string) {
  const { user } = useSession();
  const can = (user?.kind === "user" && user.can) || NOTHING;
  const isSelf = Boolean(targetId) && user?.id === targetId;
  /** Admin-only areas (menu, Ctrl+K actions): the user management capability. */
  const isAdmin = can.manageUsers;

  return {
    can,
    isAdmin,
    isSelf,
    canCreate: can.manageUsers,
    canEdit: can.manageUsers || isSelf,
    canEditRole: can.manageUsers,
    canChangePassword: can.manageUsers || isSelf,
    canDelete: can.manageUsers || isSelf,
  };
}
