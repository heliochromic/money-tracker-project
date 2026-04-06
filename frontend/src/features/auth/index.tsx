import { LoginPanel } from "@/features/auth/components/login-panel";
import { useLoginForm } from "@/features/auth/hooks/use-login-form";

export function LoginFeature() {
  const form = useLoginForm();
  return <LoginPanel {...form} />;
}
