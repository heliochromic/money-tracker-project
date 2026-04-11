import { useLocation } from "react-router-dom";
import { PropsWithChildren, ReactNode } from "react";

type AppShellProps = PropsWithChildren<{
  title: string;
  aside: ReactNode;
  variant?: "default" | "dashboard";
}>;

export function AppShell({ title, aside, children, variant = "default" }: AppShellProps) {
  const location = useLocation();
  const links = [
    ...(location.pathname === "/login"
      ? [{ to: "/login", label: "Login" }]
      : [
          { to: "/", label: "Main" },
          { to: "/account", label: "Your Account" }
        ])
  ];

  return (
    <div className={variant === "dashboard" ? "app-frame dashboard-frame" : "app-frame"} key={location.pathname}>
      <header className="topbar">
        <div>
          <h1>{title}</h1>
        </div>
        <nav className="tabs" aria-label="Primary">
          {links.map((link) => (
            <a
              key={link.to}
              className={location.pathname === link.to ? "tab active" : "tab"}
              href={link.to}
            >
              {link.label}
            </a>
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
