// Câmera -> pontos, tudo neste aparelho. Um pedido por vez, sempre com o quadro mais novo; GPU com volta para CPU;
// Worker com volta para a página. `fechar` desliga a câmera de verdade, mesmo no meio da abertura.
import { Movimento, canais, escuro, espelhar, faixasDaCamera, medirCorpo, oQueFalta, quemEQuem, P, semRepetidos, sentar, Suave, temBusto, temTronco, tombaDe } from "./medidas.js";

export class SemCamera extends Error { constructor(motivo) { super(motivo); this.motivo = motivo; } }
const prazo = (promessa, ms, motivo) => { let r; return Promise.race([promessa, new Promise((_, erro) => { r = setTimeout(() => erro(new Error(motivo)), ms); })]).finally(() => clearTimeout(r)); };

function abrirCanal(separado) {
  let esperando = null;
  const receber = (m) => { const e = esperando; esperando = null; if (e) (m.tipo === "erro" ? e.erro(new Error(m.mensagem)) : e.ok(m)); };
  let enviar, fechar;
  if (separado) {
    const w = new Worker(new URL("./trabalhador.js", import.meta.url));
    w.onmessage = (ev) => receber(ev.data);
    w.onerror = (ev) => { ev.preventDefault?.(); receber({ tipo: "erro", mensagem: ev.message || "o Worker parou" }); };
    enviar = (m, t) => w.postMessage(m, t);
    fechar = () => w.terminate();
  } else {
    const motor = import("./motor.js").then((m) => m.criarMotor(receber));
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

/**
 * Abre tudo. `aoLer({ t, aspecto, pessoas })` a cada leitura; `aoCair(motivo)` se a câmera sumir depois.
 * Devolve na hora { fechar, pronto }: `pronto` é a promessa da abertura (rejeita com SemCamera).
 */
export function abrirLeitor({ detector, n, video, aoAbrir = () => {}, aoLer, aoCair = () => {}, aoLuz = () => {} }) {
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
    const w = video.videoWidth, h = video.videoHeight, faixas = faixasDaCamera(n);
    const quadros = await Promise.all(faixas.map((f) => createImageBitmap(video, Math.round(f.x * w), 0, Math.round(f.l * w), h)));
    if (!vivo) return quadros.forEach((q) => q.close());
    try {
      const r = await prazo(motor.canal.pedir({ tipo: "ler", quadros, faixas }, motor.canal.separado ? quadros : []), 10000, "a leitura parou");
      falhas = 0;
      if (vivo) aoLer({ t, aspecto, pessoas: r.pessoas });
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

/** De leitura solta para gente em cada marca: tira repetidos, reconhece quem é quem, suaviza. */
export class Turma {
  /** `sentados[m]`: quem está na marca m joga sentado. */
  constructor(marcas, detector, sentados = []) {
    this.sentados = sentados;
    this.quase = Array(marcas).fill(null); // vistos pela metade: { t, falta, pontos }, para dizer à pessoa o que fazer
    this.detector = detector; this.marcas = marcas;
    this.antes = Array(marcas).fill(null); this.visto = Array(marcas).fill(-Infinity);
    this.suaves = Array.from({ length: marcas }, () => new Suave());
    this.faces = Array(marcas).fill(null);
  }
  /** Devolve, por marca, null ou { x (0 a 1), pontos, corpo: {x,y,t} } (corpo) ou { x, canais, corpo } (rosto). */
  por({ t, aspecto, pessoas }) {
    let gente = pessoas.map((p) => {
      if (this.detector === "corpo") {
        const pontos = espelhar(p.pontos, aspecto);
        const meio = (pontos[P.ombroE].x + pontos[P.ombroD].x) / 2 / aspecto, m = Math.min(this.marcas - 1, Math.max(0, Math.floor(meio * this.marcas)));
        const sentado = !!this.sentados[m], bom = sentado ? temBusto(pontos) : temTronco(pontos), inteiros = sentado ? sentar(pontos) : pontos;
        if (!bom) this.quase[m] = { t, falta: oQueFalta(pontos, { sentado, largura: aspecto / this.marcas }) ?? "ombros", pontos };
        return { pontos: inteiros, corpo: medirCorpo(inteiros), bom };
      }
      const pontos = Object.fromEntries(Object.entries(p.pontos).map(([k, q]) => [k, { x: (1 - q.x) * aspecto, y: q.y }]));
      const corpo = { x: pontos[1].x, y: pontos[1].y, t: Math.hypot(pontos[10].x - pontos[152].x, pontos[10].y - pontos[152].y) };
      return { corpo, canais: canais(p.formas, tombaDe(pontos)), bom: Object.keys(p.formas).length > 0 };
    }).filter((g) => g.bom);
    gente = semRepetidos(gente.map((g) => g.corpo)).map((i) => gente[i]);
    // Depois de 1,5 s sumida, a pessoa volta a ser procurada pela marca.
    const antes = this.antes.map((x, m) => (t - this.visto[m] < 1500 ? x : null));
    const quem = quemEQuem(gente.map((g) => g.corpo.x / aspecto), this.marcas, antes);
    return quem.map((i, m) => {
      if (i < 0) return null;
      const g = gente[i], x = g.corpo.x / aspecto;
      this.antes[m] = x; this.visto[m] = t;
      if (this.detector === "corpo") return { x, corpo: g.corpo, pontos: this.suaves[m].por(t, g.pontos, g.corpo.t) };
      const f = this.faces[m];
      const c = f && t - f.t < 500 ? Object.fromEntries(Object.entries(g.canais).map(([k, v]) => [k, f.c[k] + 0.55 * (v - f.c[k])])) : g.canais;
      this.faces[m] = { t, c };
      return { x, corpo: g.corpo, canais: c };
    });
  }
}
