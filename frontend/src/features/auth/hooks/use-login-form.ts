import { ChangeEvent, FormEvent, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";

import { ApiError } from "@/api/http";
import { login, register } from "@/api/auth";
import { useSessionStore } from "@/store/session-store";

type LoginFormState = {
  mode: "login" | "register";
  name: string;
  email: string;
  password: string;
  errorMessage: string | null;
  isPending: boolean;
  onNameChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onEmailChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onPasswordChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onModeChange: (mode: "login" | "register") => void;
};

export function useLoginForm(): LoginFormState {
  const navigate = useNavigate();
  const setUser = useSessionStore((state) => state.setUser);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const authMutation = useMutation({
    mutationFn: async () => {
      if (mode === "register") {
        return register({ name, email, password });
      }
      return login({ email, password });
    },
    onSuccess: ({ user }) => {
      setUser({
        id: user.id,
        name: user.name,
        email: user.email,
        createdAt: user.created_at,
        updatedAt: user.updated_at,
        emailVerifiedAt: user.email_verified_at
      });
      navigate("/account");
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        setErrorMessage(error.message);
        return;
      }
      setErrorMessage("Unable to complete authentication right now");
    }
  });

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    authMutation.mutate();
  };

  return {
    mode,
    name,
    email,
    password,
    errorMessage,
    isPending: authMutation.isPending,
    onNameChange: (event) => setName(event.target.value),
    onEmailChange: (event) => setEmail(event.target.value),
    onPasswordChange: (event) => setPassword(event.target.value),
    onSubmit,
    onModeChange: (nextMode) => {
      setErrorMessage(null);
      setMode(nextMode);
    }
  };
}
