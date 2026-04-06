import type { ChangeEvent, FormEvent } from "react";

type LoginPanelProps = {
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

export function LoginPanel({
  mode,
  name,
  email,
  password,
  errorMessage,
  isPending,
  onNameChange,
  onEmailChange,
  onPasswordChange,
  onSubmit,
  onModeChange
}: LoginPanelProps) {
  return (
    <form className="surface-card form-panel" onSubmit={onSubmit}>
      <p className="section-label">Access</p>
      <h2 className="surface-title">
        {mode === "login" ? "Sign in to your workspace" : "Create your account"}
      </h2>
      <p className="surface-copy">
        {mode === "login"
          ? "Use your existing account to continue into the dashboard."
          : "Create an account and start a session immediately after registration."}
      </p>
      {mode === "register" ? (
        <label className="field">
          <span>Name</span>
          <input onChange={onNameChange} type="text" value={name} />
        </label>
      ) : null}
      <label className="field">
        <span>Email</span>
        <input onChange={onEmailChange} type="email" value={email} />
      </label>
      <label className="field">
        <span>Password</span>
        <input onChange={onPasswordChange} type="password" value={password} />
      </label>
      {errorMessage ? <p className="surface-copy">{errorMessage}</p> : null}
      <button className="primary-button" type="submit">
        {isPending ? "Working..." : mode === "login" ? "Enter dashboard" : "Create account"}
      </button>
      <button
        className="secondary-button"
        onClick={() => onModeChange(mode === "login" ? "register" : "login")}
        type="button"
      >
        {mode === "login" ? "Create account" : "Sign in"}
      </button>
    </form>
  );
}
