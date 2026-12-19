import { useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  createHashRouter,
  RouterProvider,
  useParams,
  Link,
} from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db, defaults } from "./store";
import Home from "./Home";
import "./style.css";
import { Docs } from "./registry";
function App() {
  const { id, section, folder } = useParams();
  const prefs = useLiveQuery(() => db.settings.get("prefs"), []) ?? defaults;
  useEffect(() => {
    document.documentElement.dataset.theme = prefs.theme;
  }, [prefs.theme]);
  return id ? (
    <Docs key={id} id={id} />
  ) : (
    <Home section={section ?? "home"} folder={folder} prefs={prefs} />
  );
}
const errorElement = (
  <main>
    <h1>Não foi possível abrir esta página</h1>
    <p>
      Confira o endereço, o espaço livre e a permissão de armazenamento local.
    </p>
    <Link to="/home">Início</Link>{" "}
    <button onClick={() => location.reload()}>Tentar novamente</button>
  </main>
);
const router = createHashRouter(
  ["/docs/:id", "/:section?/:folder?"].map((path) => ({
    path,
    element: <App />,
    errorElement,
  })),
);
createRoot(document.getElementById("root")!).render(
  <RouterProvider router={router} />,
);
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  navigator.serviceWorker
    .register("./sw.js")
    .catch(() => window.dispatchEvent(new Event("swfailure")));
}
