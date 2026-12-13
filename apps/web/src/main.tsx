import { createRoot } from "react-dom/client";
import { ToastProvider } from "./shared/ToastProvider";
import { App } from "./app/App";
import "react-day-picker/style.css";
import "./styles/tokens.css";
import "./styles/layout.css";
import "./styles/navigation.css";
import "./styles/components.css";
import "./styles/search.css";
import "./styles/auth.css";
import "./styles/responsive.css";
import "./styles/dark.css";

createRoot(document.getElementById("root")!).render(
  <ToastProvider>
    <App />
  </ToastProvider>,
);
