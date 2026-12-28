// Worker clássico (não "module"): o MediaPipe carrega o próprio WASM com importScripts.
// O MediaPipe tenta mandar estatísticas de uso para fora. Aqui nada sai: só arquivos do nosso servidor (a CSP também barra).
const buscar = self.fetch.bind(self);
self.fetch = (alvo, op) => (new URL(alvo?.url ?? alvo, location.href).origin === location.origin ? buscar(alvo, op) : Promise.resolve(new Response(null, { status: 204 })));
const abrir = XMLHttpRequest.prototype.open;
XMLHttpRequest.prototype.open = function (metodo, alvo, ...resto) { if (new URL(alvo, location.href).origin !== location.origin) throw new Error("nada sai daqui"); return abrir.call(this, metodo, alvo, ...resto); };
self.WebSocket = self.EventSource = undefined;
const motor = import("../../especiais/camera/motor.js?v=76cacd76d3").then((m) => m.criarMotor((r) => postMessage(r)));
onmessage = (e) => motor.then((tratar) => tratar(e.data), (erro) => postMessage({ tipo: "erro", mensagem: String(erro?.message ?? erro) }));
