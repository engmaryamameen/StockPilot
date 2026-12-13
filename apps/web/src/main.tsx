import { createRoot } from "react-dom/client";
import { ToastProvider } from "./shared/ToastProvider";
import { App } from "./app/App";
import "./styles/tokens.css";
import "./styles/layout.css";
import "./styles/navigation.css";
import "./styles/components.css";
import "./styles/overview.css";
import "./styles/search.css";
import "./styles/auth.css";
import "./styles/responsive.css";
import "./styles/dark.css";
import "./styles/profile.css";
import "./styles/team.css";
import "./styles/inventory-forms.css";

createRoot(document.getElementById("root")!).render(
  <ToastProvider>
    <App />
  </ToastProvider>,
);
