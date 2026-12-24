// A corda do Cabo de Guerra, com os bonecos de massinha puxando. Só a tela grande toca o tambor.
export const css = true;

const NS = "http://www.w3.org/2000/svg";
const CORES = ["#ffc83d", "#ff6b5e"];
const s_ = (tag, atributos = {}, pai) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(atributos)) n.setAttribute(k, v);
  pai?.append(n);
  return n;
};

export function montar(el, dados, api) {
  let d = dados, quadro = 0, pos = dados.pos, desenhados = "", bonecos = [], tocada = -1, t0 = 0;
  const svg = s_("svg", { viewBox: "0 0 1000 430", class: "cd", role: "img", "aria-label": "Cabo de guerra" });
  s_("rect", { x: 0, y: 330, width: 1000, height: 100, rx: 40, class: "cd-chao" }, svg);
  s_("rect", { x: 493, y: 310, width: 14, height: 110, rx: 7, class: "cd-meio" }, svg);
  const vitorias = [s_("text", { x: 40, y: 60, class: "cd-estrelas" }, svg), s_("text", { x: 960, y: 60, class: "cd-estrelas cd-direita" }, svg)];
  const pulso = s_("circle", { cx: 500, cy: 55, r: 30, class: "cd-pulso" }, svg);
  const tudo = s_("g", {}, svg);
  const corda = s_("path", { class: "cd-corda" }, tudo);
  const fios = s_("path", { class: "cd-fios" }, tudo);
  const laco = s_("path", { d: "M486 252 L514 252 L522 312 L500 296 L478 312 Z", class: "cd-laco" }, tudo);
  const times = s_("g", {}, tudo);
  const festa = s_("text", { x: 500, y: 140, class: "cd-festa" }, svg);
  el.append(svg);

  function boneco(time, i, total, id) {
    const j = api.jogadores.find((x) => x.id === id);
    const passo = Math.min(92, 340 / Math.max(1, total));
    const lado = time === 0 ? -1 : 1;
    const x = 500 + lado * (90 + passo * i + passo / 2);
    const g = s_("g", {}, times);
    const corpo = s_("g", {}, g);
    const cor = CORES[time];
    s_("path", { d: "M-6 40 L-26 78 M6 40 L20 78", class: "cd-perna", stroke: cor }, corpo);
    s_("ellipse", { cx: 0, cy: 22, rx: 27, ry: 28, fill: cor }, corpo);
    s_("image", { href: `img/bonecos/${(j?.boneco ?? 0) % 16}t.webp`, x: -45, y: -72, width: 90, height: 90 }, corpo);
    // Braços esticados até a corda, na direção do centro.
    s_("path", { d: `M0 6 L${-lado * 30} 24`, class: "cd-perna", stroke: cor }, corpo);
    s_("circle", { cx: -lado * 32, cy: 25, r: 10, fill: j?.cor || "#5ed3b8" }, corpo);
    // Com muita gente os nomes se alternam em duas linhas para não encavalar.
    const nome = s_("text", { x: 0, y: total > 3 && i % 2 ? 128 : 106, class: "cd-nome" }, g);
    const n = j?.nome || "";
    nome.textContent = total > 3 && n.length > 8 ? n.slice(0, 7) + "…" : n;
    bonecos.push({ g, corpo, x, lado, atraso: i * 0.6 });
  }

  function desenhar() {
    const chave = JSON.stringify(d.times);
    if (chave !== desenhados) {
      desenhados = chave;
      times.replaceChildren();
      bonecos = [];
      d.times.forEach((t, time) => t.forEach((id, i) => boneco(time, i, t.length, id)));
    }
    vitorias.forEach((v, i) => { v.textContent = "⭐".repeat(d.vitorias[i]) || "☆"; });
    festa.textContent = (d.fase === "placar" || d.fase === "fim") && d.ganhou >= 0 ? (d.ganhou === 0 ? "🎉 Amarelo!" : "Coral! 🎉") : "";
  }

  function animar() {
    const agora = api.agora();
    const puxando = d.fase === "puxar";
    if (d.t0 !== t0) { t0 = d.t0; tocada = -1; }
    const k = Math.floor((agora - d.t0) / d.periodo);
    const parte = k >= 0 ? (agora - d.t0 - k * d.periodo) / d.periodo : 1;
    if (puxando && k >= 0 && k !== tocada) { tocada = k; if (api.palco && parte < 0.25) api.som("tambor"); }
    const batida = puxando && k >= 0 ? Math.max(0, 1 - parte * 3) : 0;
    pulso.setAttribute("r", String(28 + batida * 22));
    pos += (d.pos - pos) * 0.12;
    tudo.setAttribute("transform", `translate(${pos * 1.2} 0)`);
    const y = 275 + batida * 6;
    corda.setAttribute("d", `M60 ${y} Q500 ${y + 14 - batida * 14} 940 ${y}`);
    fios.setAttribute("d", corda.getAttribute("d"));
    laco.setAttribute("transform", `translate(0 ${7 - batida * 3})`);
    for (const b of bonecos) {
      const esforco = puxando ? 12 + batida * 10 + Math.sin(agora / 110 + b.atraso) * 2 : 0;
      b.g.setAttribute("transform", `translate(${b.x} 250)`);
      b.corpo.setAttribute("transform", `rotate(${b.lado * esforco} 0 70)`);
    }
    quadro = requestAnimationFrame(animar);
  }

  desenhar();
  animar();
  return {
    atualizar(novos) { d = novos; desenhar(); },
    desmontar() {
      cancelAnimationFrame(quadro);
      svg.remove();
    },
  };
}
