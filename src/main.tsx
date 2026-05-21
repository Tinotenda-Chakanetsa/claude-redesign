import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import App from "./App";
import { queryClient } from "./app/queryClient";
import { applyTheme, useThemeStore } from "./store/themeStore";
import "./index.css";

// Apply the persisted theme before first paint to avoid a flash.
applyTheme(useThemeStore.getState().preference);

// Keep "system" preference in sync with OS changes.
window
  .matchMedia("(prefers-color-scheme: dark)")
  .addEventListener("change", () => {
    if (useThemeStore.getState().preference === "system") {
      applyTheme("system");
    }
  });

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
);
