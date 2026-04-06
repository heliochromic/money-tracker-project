import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import ReactDOM from "react-dom/client";
import { RouterProvider, createBrowserRouter } from "react-router-dom";

import { AccountPage } from "@/pages/account-page";
import { HomePage } from "@/pages/home-page";
import { LoginPage } from "@/pages/login-page";
import "@/styles/aside.css";
import "@/styles/base.css";
import "@/styles/theme.css";

const queryClient = new QueryClient();
const router = createBrowserRouter([
  { path: "/", element: <HomePage /> },
  { path: "/login", element: <LoginPage /> },
  { path: "/account", element: <AccountPage /> }
]);

ReactDOM.createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={queryClient}>
    <RouterProvider router={router} />
  </QueryClientProvider>
);
