import { useLocation } from "react-router-dom";

type PanelCopy = {
  title: string;
  asideTitle: string;
  asideBody: string;
};

const copyByPath: Record<string, PanelCopy> = {
  "/": {
    title: "money tracker",
    asideTitle: "Main page",
    asideBody: "Black framing, white canvas, and a sharp green panel mirror the source layout."
  },
  "/login": {
    title: "money tracker",
    asideTitle: "Login page",
    asideBody: "Feature-level form state keeps the route thin and ready for a real auth API."
  },
  "/account": {
    title: "money tracker",
    asideTitle: "Account page",
    asideBody: "Shared shell and isolated feature modules keep the UI scalable as the app grows."
  }
};

export function usePanelCopy(): PanelCopy {
  const location = useLocation();
  return copyByPath[location.pathname] ?? copyByPath["/"];
}
