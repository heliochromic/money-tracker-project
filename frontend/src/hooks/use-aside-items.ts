import { useLocation } from "react-router-dom";

import type { AsideItem } from "@/components/aside";

const itemsByPath: Record<string, AsideItem[]> = {
  "/": [
    {
      id: "overview",
      type: "card",
      label: "Panel",
      title: "Main page",
      body: "The main view keeps the dashboard clean while the aside stays configurable."
    },
    {
      id: "period",
      type: "dropdown",
      title: "Reporting period",
      value: "This month",
      options: ["Today", "This week", "This month"]
    },
    {
      id: "chat",
      type: "chat",
      title: "Team pulse",
      messages: [
        { id: "a", author: "Mia", text: "Cash flow synced across workspaces." },
        { id: "b", author: "Jon", text: "The API health card is now live." }
      ]
    }
  ],
  "/login": [
    {
      id: "login-card",
      type: "card",
      label: "Panel",
      title: "Login page",
      body: "A left-hand visual and a focused form make the entry point feel more deliberate."
    },
    {
      id: "login-dropdown",
      type: "dropdown",
      title: "Workspace type",
      value: "Founder",
      options: ["Founder", "Team", "Finance ops"]
    }
  ],
  "/account": [
    {
      id: "account-card",
      type: "card",
      label: "Panel",
      title: "Account page",
      body: "Client-owned session data stays separate from page composition and UI primitives."
    },
    {
      id: "account-chat",
      type: "chat",
      title: "Recent activity",
      messages: [
        { id: "c", author: "System", text: "Profile details were loaded from the session store." },
        { id: "d", author: "Admin", text: "Plan access is ready for gated features." }
      ]
    }
  ]
};

export function useAsideItems(): AsideItem[] {
  const location = useLocation();
  return itemsByPath[location.pathname] ?? itemsByPath["/"];
}
