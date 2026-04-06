import { useSessionStore } from "@/store/session-store";

export function useAccountView() {
  return useSessionStore((state) => state.user);
}
