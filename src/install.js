// Instalação da app no ecrã inicial (Android / Chrome).
// O browser avisa com o evento "beforeinstallprompt"; guardamo-lo para usar quando a pessoa tocar no botão.
let deferred = null;
const subs = new Set();
const notifyAll = () => subs.forEach((f) => f());

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferred = e;
  notifyAll();
});
window.addEventListener("appinstalled", () => {
  deferred = null;
  notifyAll();
});

export const canInstall = () => !!deferred;
export const onInstallChange = (f) => {
  subs.add(f);
  return () => subs.delete(f);
}; // devolve a função para "desligar"

export async function promptInstall() {
  if (!deferred) return;
  deferred.prompt(); // mostra a janela de instalação do Android
  await deferred.userChoice;
  deferred = null;
  notifyAll();
}
