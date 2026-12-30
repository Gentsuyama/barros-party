// A ligação do site online. Tem a cara de um WebSocket para o resto da página não notar a diferença, mas:
//  - quem cria a sala vira a CASA: o jogo inteiro roda neste aparelho (trabalhador casa.js);
//  - quem entra é VISITA: fala direto com a casa, de aparelho para aparelho; se a rede não deixar, o porteiro repassa.
// Só textos do jogo passam por aqui. Câmera nenhuma: não existe trilha de vídeo nem de som nesta ligação.
import { criarCanal } from "./canal.js?v=f77ef1637f";
import { aviso } from "./h.js?v=f77ef1637f";
import { aparelho, navegadorPreso } from "./aparelho.js?v=f77ef1637f";
import { abrirPorta, TEM_PONTE } from "./porta.js?v=f77ef1637f";
import { codigoNovo, chaveNova } from "../motor/servidor/salas.js?v=f77ef1637f";

const GELO = { iceServers: [{ urls: "stun:stun.cloudflare.com:3478" }] };
const ESPERA_DIRETO = 4000, MAX_VISITA = 256 * 1024, MAX_CASA = 8_000_000, DIA = 24 * 3600_000;
const soPonte = new URLSearchParams(location.search).has("ponte"); // para testar o caminho de reserva
const guardada = (codigo) => { try { return JSON.parse(localStorage.getItem("bp-casa-" + codigo)); } catch { return null; } };

let casa = null, falhas = 0;
const sumidas = new Map(); // sala -> desde quando a casa não responde
/** Quem achou a sala e não conseguiu falar com este aparelho: tipo do aparelho e hora, nada mais. Só na memória desta página. */
const barrados = new Map();

// ---------- casa: este aparelho hospeda ----------
/** Uma aba só hospeda a mesma sala. Devolve a função que solta, ou null se outra aba já é a casa. */
async function trancar(codigo) {
  if (!navigator.locks) return () => {};
  for (let i = 0; i < 3; i++) {
    const solta = await new Promise((ok) => { void navigator.locks.request("bp-casa-" + codigo, { ifAvailable: true }, (l) => { if (!l) return ok(null); return new Promise((r) => ok(r)); }); });
    if (solta) return solta;
    await new Promise((r) => setTimeout(r, 300)); // a página que recarregou pode ainda estar soltando
  }
  return null;
}

class Casa {
  constructor(codigo, chave, solta) {
    this.codigo = codigo; this.chave = chave; this.solta = solta; this.telas = new Map(); this.visitas = new Map(); this.n = 0; this.viva = true; this.tentativa = 0;
    this.fila = []; this.quedas = 0; this.ligarMotor();
  }
  /** O motor da sala traz muitos arquivos: se a internet tropeçar num deles, nasce de novo e ouve outra vez o que já tinham dito. */
  ligarMotor() {
    this.motor = new Worker(new URL("../motor/online/casa.js?v=f77ef1637f", import.meta.url), { type: "module" });
    this.motor.onerror = (e) => {
      if (!this.fila || e.message || this.quedas >= 3) return console.error("a sala deu erro:", e.message);
      this.motor.terminate(); setTimeout(() => { if (!this.viva) return; const ditos = this.fila; this.ligarMotor(); for (const m of ditos) this.motor.postMessage(m); }, [400, 1200, 2500][this.quedas++]);
    };
    this.motor.onmessage = ({ data: m }) => {
      if (m.t === "pronto") this.fila = null;
      else if (m.t === "para") this.telas.get(m.para)?.(m.v);
      else if (m.t === "copia") this.guardar(m.v);
      else if (m.t === "pulso") { if (this.porta?.readyState === 1) this.porta.send("ping"); } // vem do trabalhador: não atrasa com a aba atrás
      else if (m.t === "acabou") setTimeout(() => this.fechar(), 400); // dá tempo de o recado chegar às visitas
    };
  }
  aoMotor(m) { this.fila?.push(m); this.motor.postMessage(m); }
  guardar(sala) { try { localStorage.setItem("bp-casa-" + this.codigo, JSON.stringify({ chave: this.chave, quando: Date.now(), sala })); } catch { /* sem espaço: a festa segue, só não volta se recarregar */ } }
  abrir(copia) { this.aoMotor({ t: "abrir", codigo: this.codigo, copia }); }
  /** Liga uma tela ao jogo. Devolve por onde ela fala e como sai. */
  ligar(aoTexto, dono) {
    const de = "t" + ++this.n;
    this.telas.set(de, aoTexto);
    this.aoMotor({ t: "chegou", de, dono });
    return { falar: (v) => this.aoMotor({ t: "texto", de, v }), sair: () => { if (this.telas.delete(de)) this.aoMotor({ t: "saiu", de }); } };
  }
  /** Avisa o porteiro que a sala está aqui. "ok" ou "ocupada"; sem internet, rejeita (e quem já está ligado direto continua). */
  registrar() {
    return new Promise((ok, erro) => {
      const ws = this.porta = abrirPorta(this.codigo, true);
      let visto = Date.now();
      const pulso = setInterval(() => { if (Date.now() - visto > 90_000) ws.close(); }, 30_000);
      ws.onopen = () => ws.send(JSON.stringify({ t: "casa", chave: this.chave }));
      ws.onmessage = (ev) => {
        visto = Date.now();
        if (ev.data === "pong") return;
        const m = JSON.parse(ev.data);
        if (m.t === "ok") { this.tentativa = 0; ok("ok"); }
        else if (m.t === "ocupada") { this.viva = false; ok("ocupada"); }
        else if (m.t === "chegou") this.visitas.set(m.de, new Visita(this, m.de));
        else if (m.t === "de") this.visitas.get(m.de)?.recebeu(m.v);
        else if (m.t === "saiu") this.visitas.get(m.de)?.largou();
      };
      ws.onclose = () => {
        clearInterval(pulso);
        erro(new Error("sem porteiro"));
        if (ws !== this.porta) return;
        for (const v of this.visitas.values()) if (v.modo !== "direto") v.fechar();
        if (this.viva) setTimeout(() => { if (this.viva) this.registrar().catch(() => {}); }, Math.min(15_000, 1000 * 2 ** this.tentativa++));
      };
    });
  }
  pelaPorta(m) { if (this.porta?.readyState === 1) this.porta.send(JSON.stringify(m)); }
  encerrar() { this.aoMotor({ t: "encerrar" }); return new Promise((r) => { this.aoFechar = r; setTimeout(r, 1500); }); }
  fechar(esquecer = true) {
    if (esquecer) { this.pelaPorta({ t: "fim" }); localStorage.removeItem("bp-casa-" + this.codigo); }
    this.viva = false;
    for (const v of this.visitas.values()) v.fechar();
    this.motor.terminate(); this.porta?.close(); this.solta();
    if (casa === this) casa = null;
    this.aoFechar?.();
  }
}

/** Uma pessoa de fora, vista pela casa. */
class Visita {
  constructor(dona, de) { this.casa = dona; this.de = de; this.modo = null; this.quem = null; this.passos = Promise.resolve(); setTimeout(() => { if (!this.modo) this.fechar(); }, 40_000); }
  recebeu(v) {
    if (v.quem && typeof v.quem.a === "string") this.quem = { a: v.quem.a.slice(0, 40), nome: String(v.quem.nome ?? "Um aparelho").slice(0, 40) };
    if (v.sdp) this.passos = this.passos.then(() => this.responder(v.sdp)).catch((e) => console.warn("sem ligação direta:", e.message));
    else if (v.gelo) this.passos = this.passos.then(() => this.pc?.addIceCandidate(v.gelo)).catch(() => {});
    else if (v.ponte) { this.largarDireto(); this.sentar("ponte", (t) => this.casa.pelaPorta({ t: "para", para: this.de, v: { j: t } })); }
    else if (v.p) this.casa.pelaPorta({ t: "para", para: this.de, v: { o: 1 } });
    else if (typeof v.j === "string" && this.modo === "ponte") this.lugar.falar(v.j);
  }
  async responder(sdp) {
    const pc = this.pc = new RTCPeerConnection(GELO);
    pc.onicecandidate = (e) => { if (e.candidate) this.casa.pelaPorta({ t: "para", para: this.de, v: { gelo: e.candidate.toJSON() } }); };
    pc.onconnectionstatechange = () => { if (pc.connectionState === "failed" && this.pc === pc && this.modo !== "ponte") this.fechar(); };
    pc.ondatachannel = ({ channel }) => {
      const canal = this.canal = criarCanal(channel, {
        max: MAX_VISITA, prazo: 20_000,
        aoAbrir: () => { if (this.pc === pc) this.sentar("direto", canal.enviar); },
        aoTexto: (t) => { if (this.modo === "direto") this.lugar.falar(t); },
        aoFechar: () => { if (this.pc === pc) this.fechar(); },
      });
      // Em alguns navegadores o canal já chega aberto, e aí o aviso de abertura não vem.
      if (channel.readyState === "open") queueMicrotask(() => { if (!this.modo) channel.onopen(); });
    };
    await pc.setRemoteDescription(sdp);
    await pc.setLocalDescription();
    this.casa.pelaPorta({ t: "para", para: this.de, v: { sdp: pc.localDescription.toJSON() } });
  }
  sentar(modo, enviar) { if (this.modo === modo) return; if (this.quem) barrados.delete(this.quem.a); this.lugar?.sair(); this.modo = modo; this.lugar = this.casa.ligar(enviar, false); }
  largarDireto() { const { pc, canal } = this; this.pc = this.canal = null; canal?.fechar(); pc?.close(); }
  /** Saiu da porta: quem já fala direto não precisa mais dela; quem está no meio do caminho ganha um tempo. */
  largou() { if (this.modo === "ponte") this.fechar(); else if (!this.modo) setTimeout(() => { if (!this.modo) this.fechar(); }, 10_000); }
  /** Chegou até aqui e o caminho não abriu: o anfitrião fica sabendo, uma vez por aparelho. */
  barrar() {
    const q = this.quem; if (this.modo || !q || !this.casa.viva) return; const novo = !barrados.has(q.a); this.quem = null;
    barrados.set(q.a, { nome: q.nome, hora: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) }); if (barrados.size > 12) barrados.delete(barrados.keys().next().value);
    if (novo) aviso(`📵 ${q.nome} achou a sala, mas não conseguiu entrar. Peça para usar o mesmo Wi-Fi deste aparelho, sem dados móveis nem VPN.`);
  }
  fechar() { this.barrar(); if (this.casa.visitas.get(this.de) === this) this.casa.visitas.delete(this.de); this.largarDireto(); this.lugar?.sair(); if (this.modo !== "direto") this.casa.pelaPorta({ t: "tirar", para: this.de }); }
}

async function novaCasa() {
  for (let i = 0; i < 6; i++) {
    const codigo = codigoNovo(), solta = await trancar(codigo);
    if (!solta) continue;
    const c = new Casa(codigo, chaveNova(), solta);
    try { if (await c.registrar() === "ok") { c.abrir(); return c; } } catch (e) { c.fechar(); throw e; }
    c.fechar(false);
  }
  throw new Error("sem código livre");
}
/** Esta sala morava aqui e a página recarregou: a festa continua de onde parou. */
async function reabrir(codigo) {
  const g = guardada(codigo);
  if (!g) return null;
  const solta = await trancar(codigo);
  if (!solta) return null;
  const c = new Casa(codigo, g.chave, solta);
  let r = "ok";
  try { r = await c.registrar(); } catch { /* sem internet agora: continua tentando sozinho */ }
  if (r !== "ok") { c.fechar(); return null; }
  c.abrir(g.sala);
  return c;
}
addEventListener("beforeunload", (e) => { if (casa?.visitas.size) e.preventDefault(); });
for (const k of Object.keys(localStorage)) if (k.startsWith("bp-casa-") && !(Date.now() - guardada(k.slice(8))?.quando < DIA)) localStorage.removeItem(k);

// ---------- visita: a sala está em outro aparelho ----------
/** Resolve com a ligação pronta. Rejeita com "nao" (não existe), "espera" (a casa está fora do ar) ou "rede". */
function visitar(codigo, aoTexto, aoCair) {
  return new Promise((ok, erro) => {
    const ws = abrirPorta(codigo, false), manda = (v) => { if (ws.readyState === 1) ws.send(JSON.stringify(v)); };
    let pc = null, canal = null, modo = null, acabou = false, passos = Promise.resolve(), pulso = 0, visto = 0, passo = 0;
    let achou = false; const desiste = setTimeout(() => fechar(achou ? "direto" : "rede"), 18_000);
    const fechar = (porque = "rede") => {
      if (acabou) return;
      acabou = true;
      clearTimeout(desiste); clearTimeout(prazo); clearInterval(pulso);
      canal?.fechar(); pc?.close(); ws.close();
      if (modo) aoCair(); else erro(new Error(porque));
    };
    const pronta = (qual, enviar) => { modo = qual; clearTimeout(desiste); clearTimeout(prazo); ok({ codigo, modo, enviar, fechar: () => { aoCair = () => {}; fechar(); } }); };
    const ponte = () => {
      if (modo || acabou) return;
      falhas++;
      if (!TEM_PONTE) return fechar("direto");
      const c = canal, p = pc; canal = pc = null; c?.fechar(); p?.close();
      manda({ ponte: 1 });
      visto = passo = Date.now();
      pulso = setInterval(() => {
        const agora = Date.now();
        if (agora - passo > 20_000) visto = agora;
        passo = agora;
        if (agora - visto > 30_000) fechar(); else manda({ p: 1 });
      }, 10_000);
      pronta("ponte", (t) => manda({ j: t }));
    };
    let prazo = 0;
    const direto = async () => {
      const meu = pc = new RTCPeerConnection(GELO);
      meu.onicecandidate = (e) => { if (e.candidate) manda({ gelo: e.candidate.toJSON() }); };
      const c = canal = criarCanal(meu.createDataChannel("jogo"), {
        max: MAX_CASA, ping: 4000, prazo: 12_000,
        aoAbrir: () => { if (canal !== c || modo) return; falhas = 0; pronta("direto", c.enviar); setTimeout(() => ws.close(), 1500); },
        aoTexto: (t) => { if (canal === c) aoTexto(t); },
        aoFechar: () => { if (canal === c) { if (modo) fechar(); else ponte(); } },
      });
      await meu.setLocalDescription();
      manda({ sdp: meu.localDescription.toJSON(), quem: aparelho });
    };
    ws.onmessage = (ev) => {
      visto = Date.now();
      const m = JSON.parse(ev.data);
      if (m.t === "nao" || m.t === "espera" || m.t === "cheia") return fechar(m.t);
      if (m.sdp) achou = true;
      if (m.t === "ola") {
        if ((TEM_PONTE && (soPonte || falhas >= 2)) || !globalThis.RTCPeerConnection) return ponte();
        prazo = setTimeout(ponte, TEM_PONTE ? ESPERA_DIRETO : 12_000);
        direto().catch(ponte);
      } else if (m.sdp) passos = passos.then(() => pc?.setRemoteDescription(m.sdp)).catch(ponte);
      else if (m.gelo) passos = passos.then(() => pc?.addIceCandidate(m.gelo)).catch(() => {});
      else if (typeof m.j === "string" && modo === "ponte") aoTexto(m.j);
    };
    ws.onclose = () => { if (modo !== "direto") fechar(); };
  });
}

// ---------- a cara de WebSocket ----------
const RECADO = { nao: "Não achei essa sala. Confira as 4 letras" + (TEM_PONTE ? "." : " e se o aparelho que criou está com a tela acesa."), espera: "O aparelho que criou essa sala está fora do ar. Peça para acenderem a tela dele.", cheia: "A sala está cheia.", rede: "Não consegui ligar. Confira a internet.", direto: "Achei a sala, mas este aparelho não conseguiu falar com o que criou. Desligue os dados móveis e a VPN e entre no mesmo Wi-Fi dele.", preso: "Este navegador não deixa entrar. Abra o link no Chrome ou no Safari." };
class Ligacao {
  constructor(lugar) { this.readyState = 0; this.elo = null; this.vez = 0; void this.comecar(lugar); }
  get casa() { return !!casa && this.elo?.modo === "casa"; }
  async comecar(lugar) {
    await null; // deixa quem chamou pendurar os avisos
    if (lugar) {
      try {
        casa ??= await reabrir(lugar.codigo);
        this.elo = casa?.codigo === lugar.codigo ? this.daqui() : await this.visita(lugar.codigo);
      } catch (e) {
        // Sem porteiro nosso, "não existe" e "a casa apagou a tela" são iguais: quem estava jogando espera; quem abriu agora desiste logo.
        const desde = sumidas.get(lugar.codigo) ?? Date.now() - 600_000 + 5000;
        sumidas.set(lugar.codigo, desde);
        if (e.message !== "nao" || (!TEM_PONTE && Date.now() - desde < 600_000)) return this.cair();
      } // sala que não existe mais: abre assim mesmo e responde "fora"
    }
    if (this.readyState > 1) return void this.elo?.fechar();
    if (this.elo) document.documentElement.dataset.ligacao = this.elo.modo;
    this.readyState = 1; this.onopen?.();
  }
  cair() { if (this.readyState > 1) return; this.readyState = 3; this.elo = null; this.onclose?.(); }
  chegou(texto) {
    this.onmessage?.({ data: texto });
    if (/^\{"t":"(fora|outro)"/.test(texto)) { const e = this.elo; this.elo = null; e?.fechar(); }
  }
  recusar(v) { this.onmessage?.({ data: JSON.stringify({ t: "recusa", v }) }); }
  daqui() { const l = casa.ligar((t) => this.chegou(t), true); return { codigo: casa.codigo, modo: "casa", enviar: l.falar, fechar: l.sair }; }
  /** `insiste`: quem tocou em entrar ganha uma segunda tentativa sozinho, porque a primeira às vezes falha por azar da rede. */
  async visita(codigo, insiste = false) {
    if (!TEM_PONTE && navegadorPreso()) throw new Error("preso");
    const vai = () => visitar(codigo, (t) => this.chegou(t), () => { sumidas.set(codigo, Date.now()); this.cair(); });
    const e = await vai().catch((x) => { if (!insiste || TEM_PONTE || !["direto", "rede"].includes(x.message)) throw x; aviso("Quase lá. Tentando de novo..."); return vai(); }); sumidas.delete(codigo); return e; }
  send(texto) {
    const m = JSON.parse(texto);
    if (m.t === "criar") return void this.ligar(async () => { casa?.fechar(); casa = await novaCasa(); return this.daqui(); }, texto);
    if (m.t === "entrar" || m.t === "palco") {
      const codigo = String(m.codigo ?? "").trim().toUpperCase();
      if (this.elo?.codigo === codigo) return this.elo.enviar(texto);
      if (!/^[A-Z]{4}$/.test(codigo)) return queueMicrotask(() => this.recusar(RECADO.nao));
      return void this.ligar(() => (casa?.codigo === codigo ? this.daqui() : this.visita(codigo, true)), texto);
    }
    if (this.elo) this.elo.enviar(texto);
    else if (m.t === "voltar") queueMicrotask(() => this.chegou('{"t":"fora"}'));
  }
  async ligar(como, texto) {
    const vez = ++this.vez, devagar = setTimeout(() => aviso("Procurando a sala..."), 700);
    this.elo?.fechar(); this.elo = null;
    try {
      const elo = await como();
      if (vez !== this.vez) return elo.fechar(); // tocou de novo enquanto procurava
      this.elo = elo; document.documentElement.dataset.ligacao = elo.modo;
      elo.enviar(texto);
    } catch (e) { if (vez === this.vez) this.recusar(RECADO[e.message] ?? RECADO.rede); } finally { clearTimeout(devagar); }
  }
  /** Para o menu do anfitrião. */
  barrados() { return [...barrados.values()]; }
  async encerrar() { await casa?.encerrar(); }
}
export const abrirLigacao = (lugar) => new Ligacao(lugar);
