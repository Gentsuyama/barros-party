// Câmera -> pontos, tudo neste aparelho. Um pedido por vez, sempre com o quadro mais novo; GPU com volta para CPU;
// Worker com volta para a página. `fechar` desliga a câmera de verdade, mesmo no meio da abertura.
import { Movimento, canais, escuro, espelhar, medirCorpo, oQueFalta, P, sentar, Suave, temBusto, temTronco, tombaDe } from "./medidas.js?v=e68027fb61";
import { MINI, semRepetidos, Trava } from "./rastreio.js?v=e68027fb61";

export class SemCamera extends Error { constructor(motivo) { super(motivo); this.motivo = motivo; } }
const prazo = (promessa, ms, motivo) => { let r; return Promise.race([promessa, new Promise((_, erro) => { r = setTimeout(() => erro(new Error(motivo)), ms); })]).finally(() => clearTimeout(r)); };

function abrirCanal(separado) {
  let esperando = null;
  const receber = (m) => { const e = esperando; esperando = null; if (e) (m.tipo === "erro" ? e.erro(new Error(m.mensagem)) : e.ok(m)); };
  let enviar, fechar;
  if (separado) {
    const w = new Worker(new URL("./trabalhador.js?v=e68027fb61", import.meta.url));
    w.onmessage = (ev) => receber(ev.data);
    w.onerror = (ev) => { ev.preventDefault?.(); receber({ tipo: "erro", mensagem: ev.message || "o Worker parou" }); };
    enviar = (m, t) => w.postMessage(m, t);
    fechar = () => w.terminate();
  } else {
    const motor = import("./motor.js?v=e68027fb61").then((m) => m.criarMotor(receber));
    enviar = (m) => { motor.then((tratar) => tratar(m), (e) => receber({ tipo: "erro", mensagem: String(e) })); };
    fechar = () => enviar({ tipo: "fechar" });
  }
  return { separado, fechar, pedir: (m, passar = []) => new Promise((ok, erro) => { esperando = { ok, erro }; enviar(m, passar); }) };
}

// Do melhor para o mais simples. Cada tentativa tem prazo: um motor que nunca responde não prende a sala.
async function abrirMotor(detector, n, desde, vivo) {
  const jeitos = [[true, "GPU"], [true, "CPU"], [false, "CPU"]];
  for (let i = desde; i < jeitos.length; i++) {
    const [separado, preferido] = jeitos[i];
    let canal;
    try {
      canal = abrirCanal(separado);
      const r = await prazo(canal.pedir({ tipo: "iniciar", detector, n, preferido }), 45000, "o modelo demorou demais");
      if (!vivo()) { canal.fechar(); return null; }
      return { canal, jeito: i, onde: `${r.onde}${separado ? " em paralelo" : " na página"}` };
    } catch (e) {
      canal?.fechar();
      console.warn(`leitor (${preferido}${separado ? ", Worker" : ", página"}) falhou:`, e.message);
      if (!vivo()) return null;
    }
  }
  throw new SemCamera("modelo");
}

async function abrirFluxo(muitos) {
  if (!navigator.mediaDevices?.getUserMedia) throw new SemCamera("endereco");
  const modos = [{ facingMode: "user", width: { ideal: muitos ? 1280 : 640 }, height: { ideal: muitos ? 720 : 480 }, frameRate: { ideal: 30, max: 30 } }, true];
  let nome;
  for (const video of modos) {
    try { return await navigator.mediaDevices.getUserMedia({ video, audio: false }); } catch (e) {
      nome = e.name;
      if (nome === "NotAllowedError" || nome === "NotFoundError") break;
    }
  }
  throw new SemCamera({ NotAllowedError: "negada", SecurityError: "negada", NotFoundError: "sem-camera" }[nome] ?? "ocupada");
}

/** A miniatura do quadro (de onde saem as cores) e os pedaços que o pedido quer: um por dono seguido e, no fim, o da procura. */
export const recortar = (fonte, w, h, { seguir, olhar }) => Promise.all([createImageBitmap(fonte, 0, 0, w, h, { resizeWidth: MINI.w, resizeHeight: MINI.h, resizeQuality: "low" }), ...[...seguir.map((s) => s.area), ...(olhar ? [olhar] : [])].map((f) => {
  const x = Math.floor(f.x * w), y = Math.floor(f.y * h);
  return createImageBitmap(fonte, x, y, Math.max(1, Math.min(w - x, Math.round(f.l * w))), Math.max(1, Math.min(h - y, Math.round(f.a * h))));
})]);

/**
 * Abre tudo. `pedir(t, aspecto)` diz o que olhar (Turma.pedido); `aoLer({ t, aspecto, pessoas, pedido })` a cada leitura; `aoCair(motivo)` se a câmera sumir depois.
 * Devolve na hora { fechar, pronto }: `pronto` é a promessa da abertura (rejeita com SemCamera).
 */
export function abrirLeitor({ detector, n, video, pedir, aoAbrir = () => {}, aoLer, aoCair = () => {}, aoLuz = () => {} }) {
  let vivo = true, fluxo = null, motor = null, ocupado = false, falhas = 0, quadroMarcado = 0, luz = 0;
  const comRVFC = "requestVideoFrameCallback" in HTMLVideoElement.prototype;
  const fechar = () => {
    if (!vivo) return;
    vivo = false;
    if (comRVFC) video.cancelVideoFrameCallback(quadroMarcado); else cancelAnimationFrame(quadroMarcado);
    clearInterval(luz);
    fluxo?.getTracks().forEach((t) => { t.onended = null; t.stop(); });
    video.srcObject = null;
    motor?.canal.fechar();
  };
  const cair = (motivo) => { if (vivo) { fechar(); aoCair(motivo); } };

  async function ler() {
    const t = performance.now(), aspecto = video.videoWidth / video.videoHeight;
    const w = video.videoWidth, h = video.videoHeight, pedido = pedir(t, aspecto);
    const quadros = await recortar(video, w, h, pedido);
    if (!vivo) return quadros.forEach((q) => q.close());
    try {
      const r = await prazo(motor.canal.pedir({ tipo: "ler", quadros, pedido }, motor.canal.separado ? quadros : []), 10000, "a leitura parou");
      falhas = 0;
      if (vivo) aoLer({ t, aspecto, pessoas: r.pessoas, pedido });
    } catch (e) {
      if (!vivo) return;
      console.warn("leitura falhou:", e.message);
      if (++falhas < 3 && e.message !== "a leitura parou") return;
      // Motor quebrado: abre o próximo jeito, mais simples.
      motor.canal.fechar(); falhas = 0;
      const novo = await abrirMotor(detector, n, motor.jeito + 1, () => vivo);
      if (novo) motor = novo;
    }
  }
  let ultimo = -1;
  const agendar = () => { quadroMarcado = comRVFC ? video.requestVideoFrameCallback(laco) : requestAnimationFrame(laco); };
  function laco() {
    if (!vivo) return;
    agendar();
    if (ocupado || video.readyState < 2 || (!comRVFC && video.currentTime === ultimo)) return;
    ultimo = video.currentTime;
    ocupado = true;
    const comeco = performance.now();
    // Na página (sem Worker) a leitura trava a tela: descansa o mesmo tanto que leu, para o jogo respirar.
    ler().catch((e) => cair(e.motivo ?? "modelo")).finally(() => setTimeout(() => { ocupado = false; }, motor?.canal.separado ? 0 : performance.now() - comeco));
  }

  const pronto = (async () => {
    try {
      fluxo = await abrirFluxo(n > 1);
      if (!vivo) { fluxo.getTracks().forEach((t) => t.stop()); return null; } // desmontou enquanto a pessoa decidia
      fluxo.getTracks().forEach((t) => { t.onended = () => cair("sumiu"); });
      video.srcObject = fluxo;
      await video.play();
      aoAbrir();
      motor = await abrirMotor(detector, n, new URLSearchParams(location.search).has("cpu") ? 1 : 0, () => vivo);
      if (!motor) return null;
      const mini = Object.assign(document.createElement("canvas"), { width: 32, height: 18 }), c = mini.getContext("2d", { willReadFrequently: true });
      luz = setInterval(() => { if (video.readyState >= 2) { c.drawImage(video, 0, 0, 32, 18); aoLuz(escuro(c.getImageData(0, 0, 32, 18).data)); } }, 1500);
      agendar();
      return motor.onde;
    } catch (e) {
      if (!vivo) return null;
      fechar();
      throw e instanceof SemCamera ? e : new SemCamera("ocupada");
    }
  })();
  return { fechar, pronto };
}

/** Só movimento: a mesma câmera, sem modelo nenhum para carregar. `aoLer({ t, aspecto, mov })`. */
export function abrirMovimento({ video, aoAbrir = () => {}, aoLer, aoCair = () => {}, aoLuz = () => {} }) {
  let vivo = true, fluxo = null, relogio = 0, antes = -1, volta = 0;
  const fechar = () => { vivo = false; clearInterval(relogio); fluxo?.getTracks().forEach((t) => { t.onended = null; t.stop(); }); video.srcObject = null; };
  const pronto = (async () => {
    try {
      fluxo = await abrirFluxo(true);
      if (!vivo) { fluxo.getTracks().forEach((t) => t.stop()); return null; }
      fluxo.getTracks().forEach((t) => { t.onended = () => { if (vivo) { fechar(); aoCair("sumiu"); } }; });
      video.srcObject = fluxo;
      await video.play();
      aoAbrir();
      const mov = new Movimento(), c = Object.assign(document.createElement("canvas"), { width: mov.w, height: mov.h }).getContext("2d", { willReadFrequently: true });
      c.imageSmoothingQuality = "high";
      relogio = setInterval(() => {
        if (video.readyState < 2 || video.currentTime === antes || document.hidden) return;
        antes = video.currentTime;
        c.drawImage(video, 0, 0, mov.w, mov.h);
        const p = c.getImageData(0, 0, mov.w, mov.h).data;
        if (volta++ % 25 === 0) aoLuz(escuro(p));
        aoLer({ t: performance.now(), aspecto: video.videoWidth / video.videoHeight, mov: mov.por(performance.now(), p) });
      }, 60);
      return "só movimento";
    } catch (e) {
      if (!vivo) return null;
      fechar();
      throw e instanceof SemCamera ? e : new SemCamera("ocupada");
    }
  })();
  return { fechar, pronto };
}

/** De leitura solta para gente em cada marca: a Trava diz quem é quem, e aqui a leitura do dono fica firme. */
export class Turma {
  /** `sentados[m]`: quem está na marca m joga sentado. */
  constructor(marcas, detector, sentados = []) {
    this.sentados = sentados;
    this.quase = Array(marcas).fill(null); // vistos pela metade: { t, falta, pontos }, para dizer à pessoa o que fazer
    this.detector = detector; this.marcas = marcas;
    this.trava = new Trava(marcas, { detector, sentados });
    this.suaves = Array.from({ length: marcas }, () => new Suave());
    this.faces = Array(marcas).fill(null);
  }
  pedido(t, aspecto) { return this.trava.pedido(t, aspecto); }
  comecar() { this.trava.comecar(); }
  /** Quem está na marca mas ainda não foi escolhido. */
  esperando(m, t) { return !this.trava.donos[m] && this.trava.vistos[m].some((v) => t - v.t < 1500); }
  /** Devolve, por marca, null ou { x (0 a 1), pontos, corpo: {x,y,t} } (corpo) ou { x, canais, corpo } (rosto). */
  por({ t, aspecto, pessoas, pedido }) {
    const daMarca = (x) => Math.min(this.marcas - 1, Math.max(0, Math.floor((x / aspecto) * this.marcas)));
    let gente = pessoas.map((p) => {
      const de = p.m ?? -1;
      if (this.detector === "corpo") {
        const pontos = espelhar(p.pontos, aspecto), m = de >= 0 ? de : daMarca((pontos[P.ombroE].x + pontos[P.ombroD].x) / 2);
        const sentado = !!this.sentados[m], bom = sentado ? temBusto(pontos) : temTronco(pontos), inteiros = sentado ? sentar(pontos) : pontos, corpo = medirCorpo(inteiros);
        if (!bom) this.quase[m] = { t, falta: oQueFalta(pontos, { sentado, largura: aspecto / this.marcas }) ?? "ombros", pontos };
        const alto = Math.min(...[P.punhoE, P.punhoD].map((k) => (pontos[k].v >= 0.5 ? pontos[k].y : Infinity)));
        return { m: de, pontos: inteiros, corpo, cor: p.cor, bom, mao: alto < pontos[P.nariz].y - 0.2 * corpo.t };
      }
      const pontos = Object.fromEntries(Object.entries(p.pontos).map(([k, q]) => [k, { x: (1 - q.x) * aspecto, y: q.y }]));
      const corpo = { x: pontos[1].x, y: pontos[1].y, t: Math.hypot(pontos[10].x - pontos[152].x, pontos[10].y - pontos[152].y) };
      const c = canais(p.formas, tombaDe(pontos));
      return { m: de, corpo, cor: p.cor, canais: c, bom: Object.keys(p.formas).length > 0, mao: this.trava.jogando && c.boca > 0.5 }; // sem mãos à vista, o sinal é abrir a boca
    });
    // A leitura firme do seguidor vale mais que a solta, da procura: vem antes, e a repetida sai.
    gente.sort((a, b) => (a.m < 0) - (b.m < 0));
    gente = semRepetidos(gente).map((i) => gente[i]);
    return this.trava.por(t, gente, aspecto, pedido?.seguir.map((s) => s.m)).map((i, m) => {
      if (i < 0) return null;
      const g = gente[i], x = g.corpo.x / aspecto;
      if (this.detector === "corpo") return { x, corpo: g.corpo, pontos: this.suaves[m].por(t, g.pontos, g.corpo.t) };
      const f = this.faces[m], k = f ? 1 - Math.exp((f.t - t) / 50) : 1; // pelo tempo, não por leitura: aparelho lento não fica atrasado
      const c = f && t - f.t < 500 ? Object.fromEntries(Object.entries(g.canais).map(([n, v]) => [n, f.c[n] + k * (v - f.c[n])])) : g.canais;
      this.faces[m] = { t, c };
      return { x, corpo: g.corpo, canais: c };
    });
  }
}
