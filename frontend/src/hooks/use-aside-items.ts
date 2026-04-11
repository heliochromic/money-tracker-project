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
      id: "account-support",
      type: "card",
      title: "There is no better investment than in the Ukrainian army.",
      body: "🫙 https://savelife.in.ua/",
      href: "https://savelife.in.ua/"
    }
  ]
};

export function useAsideItems(): AsideItem[] {
  const location = useLocation();
  return itemsByPath[location.pathname] ?? itemsByPath["/"];
}
