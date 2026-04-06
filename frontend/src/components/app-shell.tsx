import { NavLink } from "react-router-dom";
import { PropsWithChildren, ReactNode } from "react";

import { useSessionStore } from "@/store/session-store";

type AppShellProps = PropsWithChildren<{
  title: string;
  aside: ReactNode;
  variant?: "default" | "dashboard";
}>;

export function AppShell({ title, aside, children, variant = "default" }: AppShellProps) {
  const user = useSessionStore((state) => state.user);
  const links = [
    { to: "/", label: "Main" },
    ...(user
      ? [
          { to: "/account", label: "Your Account" }
        ]
      : [
          { to: "/login", label: "Login" }
        ])
  ];

  return (
    <div className={variant === "dashboard" ? "app-frame dashboard-frame" : "app-frame"}>
      <header className="topbar">
        <div>
          <h1>{title}</h1>
        </div>
        <nav className="tabs" aria-label="Primary">
          {links.map((link) => (
            <NavLink
              key={link.to}
              className={({ isActive }) => (isActive ? "tab active" : "tab")}
              to={link.to}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className={variant === "dashboard" ? "shell-grid dashboard-grid" : "shell-grid"}>
        <section className={variant === "dashboard" ? "canvas dashboard-canvas" : "canvas"}>{children}</section>
        <aside className={variant === "dashboard" ? "accent-panel dashboard-aside" : "accent-panel"}>{aside}</aside>
      </main>
    </div>
  );
}
