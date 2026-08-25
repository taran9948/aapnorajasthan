import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { API_BASE_URL } from "./lib/api.ts";

const browserFetch = window.fetch.bind(window);
window.fetch = (input, init = {}) => {
  const url = typeof input === "string" ? input : input instanceof Request ? input.url : input.toString();
  return browserFetch(input, url.startsWith(API_BASE_URL) ? { ...init, credentials: "include" } : init);
};

createRoot(document.getElementById("root")!).render(<App />);
