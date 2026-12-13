import { createRoot } from "react-dom/client";
import { App } from "./app/App";
import "./styles/base.css";
import "./styles/shell.css";
import "./styles/components.css";
import "./styles/auth.css";
import "./styles/responsive.css";

createRoot(document.getElementById("root")!).render(<App />);
