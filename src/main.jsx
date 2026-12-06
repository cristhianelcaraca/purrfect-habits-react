import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import "./install"; // fica à escuta do pedido de instalação do Android

// Regista o service worker (necessário para notificações no telemóvel e para instalar a app)
if ("serviceWorker" in navigator)
  window.addEventListener("load", () =>
    navigator.serviceWorker.register("/sw.js").catch(() => {}),
  );

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
