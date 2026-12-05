/// <reference lib="webworker" />
import { cleanupOutdatedCaches, precacheAndRoute } from "workbox-precaching";

declare let self: ServiceWorkerGlobalScope & { __WB_MANIFEST: Array<unknown> };

// Solo se precargan los archivos estáticos de la app. Las peticiones a Supabase
// no se interceptan: siempre van a la red (no hay modo sin conexión en el MVP).
precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();

// `registerType: "prompt"`: la versión nueva espera hasta que el usuario pulse "Actualizar ahora".
self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") void self.skipWaiting();
});
