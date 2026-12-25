// Ajudantes de tela que celular e palco dividem.
export function h(tag, props = {}, ...filhos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "cor") e.style.setProperty("--cor", v);
    else if (k in e && k !== "list") e[k] = v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  e.append(...filhos.flat().filter((f) => f !== null && f !== undefined && f !== false));
  return e;
}

export const CORES = ["#ffd23d", "#ff6b5e", "#5ed3b8", "#a87bff", "#ff9f1c", "#4aa8ff", "#ff8fab", "#d94fd5", "#d8e04a", "#8ff0c8", "#ff7f3f", "#7f8cff", "#2fb5c8", "#f2a07b", "#ffe88a", "#8a5cf0"];
export const corDe = (boneco) => CORES[(boneco ?? 0) % CORES.length];
/** `equipe`: a cor da equipe, um anel em volta do boneco. */
export const boneco = (n, classe = "", equipe = null) => { const e = umBoneco(n, equipe ? classe + " da-equipe" : classe); if (equipe) e.style.setProperty("--equipe", equipe); return e; };
const umBoneco = (n, classe) => h("img", { class: "boneco " + classe, src: `img/bonecos/${(n ?? 0) % 16}.webp`, alt: "", cor: corDe(n), draggable: false });
export const capa = (numero) => `img/capas/${numero}.jpg`;
/** Jogo novo ainda sem capa: mostra a do Duelo de Rabiscos. */
export const semCapa = (e) => { if (!e.currentTarget.src.endsWith("/44.jpg")) e.currentTarget.src = capa(44); };
export const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

/** Objetivo, passos, quem vence e dica. */
export function comoJogar(j) {
  return h("div", { class: "como" },
    h("p", { class: "objetivo" }, j.objetivo),
    h("ol", {}, j.passos.map((p) => h("li", {}, p))),
    h("p", { class: "vence" }, h("b", {}, "Quem vence: "), j.vence),
    h("p", { class: "dica" }, "💡 " + j.dica));
}

export function falar(j) {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const f = new SpeechSynthesisUtterance([j.nome, j.objetivo, ...j.passos, "Quem vence: " + j.vence, "Dica: " + j.dica].join(". "));
  f.lang = "pt-BR";
  f.voice = speechSynthesis.getVoices().find((v) => v.lang.replace("_", "-") === "pt-BR") ?? null;
  speechSynthesis.speak(f);
}
export const calar = () => window.speechSynthesis?.cancel();

/** Chuva de confete por uns segundos. */
export function confete() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const c = h("canvas", { class: "confete", width: innerWidth, height: innerHeight });
  document.body.append(c);
  const x = c.getContext("2d");
  const p = Array.from({ length: 140 }, (_, i) => ({ x: Math.random() * c.width, y: -Math.random() * c.height, v: 2 + Math.random() * 4, g: Math.random() * 6, l: 6 + Math.random() * 10, c: CORES[i % CORES.length] }));
  const fim = performance.now() + 5000;
  (function passo(t) {
    x.clearRect(0, 0, c.width, c.height);
    for (const f of p) {
      f.y += f.v; f.g += 0.08; f.x += Math.sin(f.g);
      x.save(); x.translate(f.x, f.y); x.rotate(f.g); x.fillStyle = f.c; x.fillRect(-f.l / 2, -f.l / 4, f.l, f.l / 2); x.restore();
    }
    if (t < fim) requestAnimationFrame(passo); else c.remove();
  })(performance.now());
}

let trava = null;
/** Tela acesa durante a festa, quando o navegador deixa. */
export async function manterAceso() {
  try { trava ??= await navigator.wakeLock?.request("screen"); trava?.addEventListener("release", () => { trava = null; }); } catch { trava = null; }
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") manterAceso(); });

let avisoAberto;
export function aviso(texto) {
  avisoAberto?.remove();
  const este = avisoAberto = h("div", { class: "aviso-flutua", role: "status" }, texto);
  document.body.append(este);
  setTimeout(() => este.remove(), 3500);
}
