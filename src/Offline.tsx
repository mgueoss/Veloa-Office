import { useEffect, useState } from "react";
import { CheckCircle2, HardDrive } from "lucide-react";
export default function Offline() {
  const [ready, set] = useState(false),
    [update, offer] = useState<ServiceWorker>(),
    [failed, fail] = useState(false);
  useEffect(() => {
    const sw = navigator.serviceWorker;
    if (!sw || !import.meta.env.PROD) return;
    let live = true;
    const error = () => fail(true);
    async function check() {
      const reg = await sw.getRegistration();
      if (!live || !reg) return;
      offer(reg.waiting ?? undefined);
      if (sw.controller && reg.active) set(true);
    }
    const timer = setInterval(() => {
      if (!document.hidden) void check().catch(error);
    }, 30000);
    sw.ready.then(check).catch(error);
    sw.addEventListener("controllerchange", check);
    window.addEventListener("swfailure", error);
    return () => {
      live = false;
      clearInterval(timer);
      sw.removeEventListener("controllerchange", check);
      window.removeEventListener("swfailure", error);
    };
  }, []);
  return update ? (
    <button
      onClick={() => {
        navigator.serviceWorker.addEventListener(
          "controllerchange",
          () => location.reload(),
          { once: true },
        );
        update.postMessage({ type: "SKIP_WAITING" });
      }}
    >
      Atualizar agora
    </button>
  ) : (
    <span
      className="offline"
      title={ready ? "Disponível offline" : "Armazenamento local"}
    >
      {ready ? <CheckCircle2 color="var(--green)" /> : <HardDrive />}
      <span>
        {failed
          ? "Falha no cache"
          : ready
            ? "Disponível offline"
            : "Neste dispositivo"}
      </span>
    </span>
  );
}
