// O baralho e as fichas do poker, desenhados por código, com cara de massinha. Cada carta é um SVG: valor grande no alto e naipe grande embaixo, para ler de longe e em tela pequena.
import { LETRAS, nomeDaCarta } from "./cartas.js?v=e68027fb61";

const FORMA = [
  "M16 2C11 9 2 13 2 21a6.6 6.6 0 0 0 11.4 4.5C13 28 12 29.6 9.6 31h12.8C20 29.6 19 28 18.6 25.5A6.6 6.6 0 0 0 30 21C30 13 21 9 16 2Z",
  "M16 30C5 22 2 16 2 10.4A7.4 7.4 0 0 1 16 7.6 7.4 7.4 0 0 1 30 10.4C30 16 27 22 16 30Z",
  "M16 1.6C19 7 23 12 28 16 23 20 19 25 16 30.4 13 25 9 20 4 16 9 12 13 7 16 1.6Z",
  "M16 2a7 7 0 0 1 6 10.6A7 7 0 1 1 18.5 24.6C19 27.6 20.2 29.6 22.4 31H9.6c2.2-1.4 3.4-3.4 3.9-6.4A7 7 0 1 1 10 12.6 7 7 0 0 1 16 2Z",
];
const DUAS = ["#26304f", "#e0352f", "#e0352f", "#26304f"], QUATRO = ["#26304f", "#e0352f", "#1c78d6", "#12894a"];
export const corDoNaipe = (n, quatro) => (quatro ? QUATRO : DUAS)[n];
/** Valete, dama e rei ganham um chapéu em cima do naipe. */
const CHAPEU = { 9: "M-9 0 0-9 9 0 5 2H-5Z", 10: "M-10 1-7-7-3-2 0-9 3-2 7-7 10 1Z", 11: "M-11 1V-8L-5-3 0-10 5-3 11-8V1Z" };
const LADO = 'viewBox="0 0 60 84" xmlns="http://www.w3.org/2000/svg"', COSTAS = (() => {
  let p = ""; for (let y = 0; y < 5; y++) for (let x = 0; x < 3 + (y % 2 ? -1 : 0); x++) p += `<circle cx="${16 + x * 14 + (y % 2 ? 7 : 0)}" cy="${16 + y * 13}" r="4" fill="${y % 2 ? "#ffd76a" : "#ff9a86"}"/>`;
  return `<svg ${LADO} aria-hidden="true"><rect width="60" height="84" rx="9" fill="#9c3340"/><rect width="60" height="80" rx="9" fill="#e85d52"/><rect x="5" y="5" width="50" height="70" rx="6" fill="#d24a47"/>${p}<path d="M8 3h40" stroke="#fff" stroke-opacity=".45" stroke-width="2.4" stroke-linecap="round"/></svg>`;
})();
function frente(c, quatro) {
  const r = c >> 2, n = c & 3, cor = corDoNaipe(n, quatro), dez = r === 8, chapeu = CHAPEU[r];
  return `<svg ${LADO} role="img" aria-label="${nomeDaCarta(c)}"><rect width="60" height="84" rx="9" fill="#c9b48f"/><rect width="60" height="80" rx="9" fill="#fff8e8"/><path d="M8 3h40" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`
    + `<text x="${dez ? 4 : 6}" y="35" font-size="40" font-weight="800" fill="${cor}"${dez ? ' textLength="37" lengthAdjust="spacingAndGlyphs"' : ""}>${LETRAS[r]}</text>`
    + `<g transform="translate(${chapeu ? "21 45" : "19 40"}) scale(${chapeu ? 0.98 : 1.14})"><path d="${FORMA[n]}" fill="${cor}"/><ellipse cx="11" cy="13" rx="3" ry="4.4" transform="rotate(35 11 13)" fill="#fff" fill-opacity=".28"/></g>`
    + (chapeu ? `<path d="${chapeu}" transform="translate(37 45)" fill="#ffc83d" stroke="#c98a12" stroke-width="1.5" stroke-linejoin="round"/>` : `<g transform="translate(43 8) scale(.36)"><path d="${FORMA[n]}" fill="${cor}"/></g>`) + "</svg>";
}
const feitas = new Map();
/** `c` null = virada para baixo. */
export function carta(c, quatro = false, classe = "") {
  const k = c === null ? "x" : c + (quatro ? "q" : "d"); if (!feitas.has(k)) feitas.set(k, c === null ? COSTAS : frente(c, quatro));
  const e = document.createElement("span"); e.className = "pk-carta " + classe; e.innerHTML = feitas.get(k); return e;
}
export const naipeSolto = (n, quatro) => `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="${FORMA[n]}" fill="${corDoNaipe(n, quatro)}"/></svg>`;

const CORES = [["#ffc83d", "#c98a12"], ["#ff6b5e", "#b53a35"], ["#4aa8ff", "#1f6bb5"], ["#9b6bff", "#5f38b8"], ["#48c774", "#22834a"]];
/** Uma pilha de fichas: quanto mais vale, mais alta. `base` é o valor da aposta obrigatória. */
export function pilha(v, base = 20) {
  const n = v <= 0 ? 0 : Math.max(1, Math.min(5, Math.round(Math.log2(v / base + 1)) + 1)), e = document.createElement("span"); e.className = "pk-pilha"; let s = "";
  for (let i = 0; i < n; i++) { const [a, b] = CORES[(n + i) % 5], y = 25 - i * 4.6; s += `<ellipse cx="16" cy="${y + 3}" rx="14" ry="6.4" fill="${b}"/><ellipse cx="16" cy="${y}" rx="14" ry="6.4" fill="${a}"/><ellipse cx="16" cy="${y}" rx="8" ry="3.4" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.6" stroke-dasharray="4 3"/>`; }
  e.innerHTML = `<svg viewBox="0 0 32 36" aria-hidden="true">${s}</svg>`; return e;
}
