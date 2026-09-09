import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { API_BASE_URL } from "./lib/api.ts";

const browserFetch = window.fetch.bind(window);
window.fetch = async (input, init = {}) => {
  const url = typeof input === "string" ? input : input instanceof Request ? input.url : input.toString();
  const response = await browserFetch(input, url.startsWith(API_BASE_URL) ? { ...init, credentials: "include" } : init);
  const isSessionCheck = url.includes("/api/auth/session");
  if (url.startsWith(API_BASE_URL) && response.status === 401 && !isSessionCheck) {
    window.dispatchEvent(new Event("aapno:session-expired"));
  }
  return response;
};

createRoot(document.getElementById("root")!).render(<App />);
