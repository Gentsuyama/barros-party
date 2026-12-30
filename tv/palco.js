import { aviso, h, manterAceso } from "../comum/h.js?v=54c78d4f9d";
import { gaveta } from "../comum/gaveta.js?v=54c78d4f9d";
import { aoMudarCheia, emCheia, entrarCheia, podeCheia } from "../comum/cheia.js?v=54c78d4f9d";
import { Rede } from "../comum/rede.js?v=54c78d4f9d";
import { fundo, Tv } from "../comum/tv.js?v=54c78d4f9d";

const app = document.getElementById("app");
const jogos = await fetch("api/jogos").then((r) => r.json()).catch(() => []);
const pedida = new URLSearchParams(location.search).get("sala")?.toUpperCase();

let sala = null, tv = null;
const rede = new Rede(gaveta("bp-palco"), (m) => {
  if (m.t === "ligou") { document.body.classList.remove("sem-rede"); if (!m.voltando && !sala) pedida ? rede.enviar({ t: "palco", codigo: pedida }) : inicio(); }
  else if (m.t === "caiu") document.body.classList.add("sem-rede");
  else if (m.t === "recusa") { aviso(m.v); tv?.pintor?.recusou(); if (!sala && !tv?.vista) inicio(); }
  else if (m.t === "fora") { sala = null; inicio(); if (m.v) aviso(m.v); }
  else if (m.t === "sala") { const antes = sala; sala = m; tv.desenhar(sala, antes); }
});
tv = new Tv(app, rede, new Map(jogos.map((j) => [j.numero, j])));

// O botão de tela cheia aparece ao mexer no mouse ou tocar, e some sozinho para não tapar o jogo.
if (podeCheia()) {
  let some = 0; const bt = h("button", { type: "button", class: "bt cheia-tv", onclick: () => { manterAceso(); entrarCheia(); } }, "⛶ Tela cheia");
  const mostra = () => { clearTimeout(some); bt.hidden = emCheia(); some = setTimeout(() => { bt.hidden = true; }, 6000); };
  document.body.append(bt); for (const e of ["pointermove", "pointerdown", "keydown"]) addEventListener(e, mostra, { passive: true }); aoMudarCheia(mostra); mostra();
}

function inicio() {
  const c = h("input", { class: "codigo", maxLength: 4, placeholder: "ABCD", autocomplete: "off", "aria-label": "Código da sala" });
  tv.trocar("inicio", fundo("img/festa.jpg"), h("main", {}, h("h1", {}, "Barros Party"),
    h("button", { class: "bt forte grande", onclick: () => { manterAceso(); rede.enviar({ t: "criar", palco: true }); } }, "Começar a festa"),
    h("form", { onsubmit: (e) => { e.preventDefault(); manterAceso(); if (c.value) rede.enviar({ t: "palco", codigo: c.value }); } }, h("span", {}, "Já tem sala?"), c, h("button", { class: "bt" }, "Mostrar aqui"))));
}
