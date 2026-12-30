import { abrirLigacao } from "./ligacao.js?v=02de06fb7f";

// Conexão com a sala: religa sozinha e volta para o mesmo lugar com a chave guardada no aparelho.
export class Rede {
  constructor(gaveta, aoReceber) {
    this.gaveta = gaveta; this.aoReceber = aoReceber; this.desvio = 0; this.melhor = Infinity; this.tentativa = 0; this.fila = [];
    this.abrir();
    setInterval(() => this.relogio(), 15_000);
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && this.ws.readyState > 1) this.abrir(); });
  }
  get lugar() { try { return JSON.parse(localStorage.getItem(this.gaveta)); } catch { return null; } }
  set lugar(v) { try { v ? localStorage.setItem(this.gaveta, JSON.stringify(v)) : localStorage.removeItem(this.gaveta); } catch { /* navegação privada: sem volta automática */ } }
  agora() { return Date.now() + this.desvio; }
  acertar() { this.melhor = Infinity; for (let i = 0; i < 4; i++) setTimeout(() => this.relogio(), i * 250); }
  /** A sala mora neste aparelho (só no site online). */
  get casa() { return this.ws.casa === true; }
  relogio() { this.enviar({ t: "relogio", c: Date.now(), d: 1 }, false); }
  abrir() {
    clearTimeout(this.espera);
    const ws = this.ws = abrirLigacao(this.lugar);
    ws.onopen = () => {
      this.tentativa = 0; this.acertar();
      const l = this.lugar;
      if (l) this.enviar({ t: "voltar", codigo: l.codigo, chave: l.chave });
      this.aoReceber({ t: "ligou", voltando: !!l });
      for (const m of this.fila.splice(0)) this.enviar(m);
    };
    let visao = ""; // a última visão inteira, para montar a próxima quando vem só o que mudou
    ws.onmessage = (ev) => {
      let m = JSON.parse(ev.data);
      if (m.t === "mudou") { visao = visao.slice(0, m.i) + m.v + visao.slice(visao.length - m.f); m = JSON.parse(visao); } else if (m.t === "sala") visao = ev.data;
      if (m.t === "vivo") return void dispatchEvent(new CustomEvent("bp-vivo", { detail: m.v })); // jogo de correr: vai direto para o desenho, sem refazer a página
      if (m.t === "relogio") { // fica a medida de ida e volta mais curta: é a mais certa
        const ida = Date.now() - m.c;
        if (ida < this.melhor) { this.melhor = ida; this.desvio = m.s + ida / 2 - Date.now(); }
        return;
      }
      if (m.t === "dentro") { this.lugar = { codigo: m.codigo, chave: m.chave }; this.acertar(); }
      if (m.t === "fora" || m.t === "outro") this.lugar = null;
      this.aoReceber(m);
    };
    ws.onclose = () => {
      if (ws !== this.ws) return;
      this.aoReceber({ t: "caiu" });
      this.espera = setTimeout(() => this.abrir(), Math.min(5000, 400 * 2 ** this.tentativa++));
    };
  }
  enviar(m, guardar = true) {
    if (this.ws.readyState === 1) this.ws.send(JSON.stringify(m));
    else if (guardar && m.t !== "acao") this.fila = [m];
  }
}
