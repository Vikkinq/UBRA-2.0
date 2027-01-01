import { authApi } from "@/lib/api";
import { getApiErrorMessage } from "@/components/Toast";

/**
 * Ends the Laravel session (Fortify POST /logout).
 * Call from the client after the user confirms in ConfirmLogoutModal.
 */
export async function logoutSession(): Promise<void> {
  try {
    await authApi.get("/sanctum/csrf-cookie");
    await authApi.post("/logout");
  } catch (err) {
    throw new Error(getApiErrorMessage(err));
  }
}