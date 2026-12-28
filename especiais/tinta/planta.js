// O mapa visto de cima, em desenho simples: o mapinha do canto e a lembrança do fim. Não usa 3D.
import { h } from "../../comum/h.js?v=4dcc2e86f7";
import { montarMapa } from "./mapas.js?v=4dcc2e86f7";
import { daFoto } from "./motor.js?v=4dcc2e86f7";
const TINTA = ["#f76400", "#4db8ff", "#5417b8", "#ffe600"].map((c) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16))), SUJO = [109, 90, 63];
export class Planta {
  constructor(M, cfg) { this.M = M; this.tela = h("canvas", { width: M.gw, height: M.gh }); this.x = this.tela.getContext("2d"); this.img = this.x.createImageData(M.gw, M.gh); this.cor = [null, ...TINTA]; if (cfg.modo === 3) this.cor[2] = SUJO; this.dona = {}; cfg.bases.forEach((b, t) => { if (cfg.modo !== 3 || !t) this.dona[b] = t + 1; }); }
  pintar(g) {
    const { M, img: { data: d }, cor, dona } = this; for (let c = 0; c < M.gw * M.gh; c++) {
      const k = M.conta[c], o = c * 4, x = c % M.gw, i = Math.floor(c / M.gw / 8) * M.W + Math.floor(x / 8); let q; const t = k === 3 && dona[M.base[i]] ? dona[M.base[i]] : g[c];
      if (!k) q = M.sol[i] === 2 ? [120, 158, 112] : [92, 96, 122]; else if (t) { q = cor[t]; if (t === 1 ? (x + Math.floor(c / M.gw) * 3) % 7 === 0 : t === 2 ? (x + Math.floor(c / M.gw)) % 6 < 2 : t === 4 ? Math.floor(c / M.gw) % 6 < 2 : x % 5 === 0) q = q.map((v) => v * 0.84); } else { const l = 214 + Math.min(34, M.alt[c] * 16); q = [l, l - 3, l - 12]; }
      const s = k ? 0.9 + Math.min(0.1, M.alt[c] * 0.05) : 1; d[o] = q[0] * s; d[o + 1] = q[1] * s; d[o + 2] = q[2] * s; d[o + 3] = 255;
    }
    this.x.putImageData(this.img, 0, 0);
  }
}
export function fotoDoFim(d) { const M = montarMapa(d.cfg.mapa), p = new Planta(M, d.cfg), v = daFoto(d.cfg, d.foto); p.pintar(v.g); p.tela.setAttribute("role", "img"); p.tela.setAttribute("aria-label", "O mapa pintado no fim da partida"); return p.tela; }
