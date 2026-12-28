// Para o site parado do GitHub: quem apresenta os aparelhos é o servidor público e gratuito do PeerJS (0.peerjs.com).
// Por ele passam só os dados da apresentação (endereços de rede). O jogo vai direto de um aparelho ao outro; repassar mensagens ele não faz.
// Fala com ligacao.js do mesmo jeito que o porteiro nosso, para o resto não notar a diferença.
export const TEM_PONTE = false;
const sorteado = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");

class Porta {
  constructor(codigo, casa) {
    this.casa = casa; this.sala = "barros-party-sala-" + codigo; this.readyState = 0; this.vistos = new Set(); this.fios = new Map(); this.meuFio = "dc_" + sorteado();
    if (casa) queueMicrotask(() => { this.readyState = 1; this.onopen?.(); }); else this.ligar("barros-party-v-" + sorteado(), sorteado());
  }
  ligar(id, chave, vez = 0) {
    clearInterval(this.pulso);
    const ws = this.ws = new WebSocket(`wss://0.peerjs.com/peerjs?key=peerjs&id=${id}&token=${chave}&version=1.5.4`);
    this.pulso = setInterval(() => this.bater(), 5000);
    ws.onmessage = (ev) => { let m; try { m = JSON.parse(ev.data); } catch { return; } this.chegou(m); };
    ws.onclose = () => { // serviço gratuito: às vezes recusa de primeira, e na segunda vai
      if (!this.abriu && !this.fim && vez < 3) setTimeout(() => { if (!this.fim) this.ligar(id, chave, vez + 1); }, 500 * (vez + 1)); else this.caiu();
    };
  }
  bater() { if (this.ws?.readyState === 1) this.ws.send('{"type":"HEARTBEAT"}'); }
  da(m) { this.onmessage?.({ data: JSON.stringify(m) }); }
  chegou(m) {
    if (m.type === "OPEN") { this.abriu = true; this.readyState = 1; this.da({ t: this.casa ? "ok" : "ola" }); }
    else if (m.type === "ID-TAKEN") { this.fim = true; this.da({ t: "ocupada" }); }
    else if (m.type === "ERROR") this.ws.close();
    else if (m.type === "EXPIRE") { if (!this.casa) this.da({ t: "nao" }); }
    else if (["OFFER", "ANSWER", "CANDIDATE"].includes(m.type) && typeof m.src === "string" && m.payload) {
      const v = m.type === "CANDIDATE" ? { gelo: m.payload.candidate } : { sdp: m.payload.sdp, ...(this.casa && m.payload.metadata?.a ? { quem: m.payload.metadata } : {}) };
      if (!this.casa) { if (m.src === this.sala) { clearTimeout(this.semResposta); this.da(v); } return; }
      if (!this.vistos.has(m.src)) { if (m.type !== "OFFER") return; this.vistos.add(m.src); this.da({ t: "chegou", de: m.src }); }
      this.fios.set(m.src, m.payload.connectionId);
      this.da({ t: "de", de: m.src, v });
    }
  }
  send(texto) {
    if (texto === "ping") { this.bater(); return this.ws?.readyState === 1 && this.onmessage?.({ data: "pong" }); }
    const m = JSON.parse(texto);
    if (this.casa && m.t === "casa") return this.ligar(this.sala, m.chave);
    if (this.casa && m.t !== "para") return;
    const v = this.casa ? m.v : m, dst = this.casa ? m.para : this.sala;
    if (this.ws?.readyState !== 1 || !(v.sdp || v.gelo)) return;
    // No formato oficial dele, completo: mensagem fora do padrão derruba a conexão.
    const connectionId = this.casa ? this.fios.get(dst) : this.meuFio, comum = { type: "data", connectionId };
    const payload = v.gelo ? { candidate: v.gelo, ...comum } : this.casa ? { sdp: v.sdp, ...comum } : { sdp: v.sdp, ...comum, metadata: v.quem ?? {}, label: connectionId, reliable: true, serialization: "raw" };
    // Se várias visitas procuram a mesma sala ausente, ele só responde a uma: para as outras, silêncio também é "não achei".
    if (!this.casa && v.sdp) this.semResposta = setTimeout(() => this.da({ t: "nao" }), 9000); // a casa pode ser um celular ocupado desenhando o jogo
    this.ws.send(JSON.stringify({ type: v.gelo ? "CANDIDATE" : this.casa ? "ANSWER" : "OFFER", dst, payload }));
  }
  caiu() { clearTimeout(this.semResposta); if (this.readyState === 3) return; this.readyState = 3; clearInterval(this.pulso); this.onclose?.(); }
  close() { this.fim = true; clearTimeout(this.semResposta); this.ws?.close(); if (!this.ws) this.caiu(); }
}
export const abrirPorta = (codigo, casa) => new Porta(codigo, casa);
