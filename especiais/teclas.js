// Teclas da Música: escolher (só o DJ), preparar e tocar. O som vem da Apple, por comum/musica.js.
import { h } from "../comum/h.js?v=2917761bb5";
import { capaDaMusica, pedirMusica } from "../comum/musica.js?v=2917761bb5";
import { estaMudo } from "../comum/som.js?v=2917761bb5";
import { escreverTeclas } from "./teclas/batidas.js?v=2917761bb5";
import { GRUPOS } from "./teclas/musicas.js?v=2917761bb5";

export const css = true;
const CORES = ["#ff6b5e", "#ffc83d", "#5ed3b8", "#9b6bff"], NIVEIS = [[1, "😊 Fácil"], [2, "😎 Normal"], [3, "🔥 Difícil"]];
const FOLGA = [0, 330, 270, 220], CAINDO = [0, 2000, 1700, 1400]; // ms de tolerância e de queda, por nível

// ---------- Som ----------
let ctx;
const contexto = () => (ctx ??= new AudioContext());
const acordar = () => { const c = contexto(); if (c.state === "suspended") c.resume().catch(() => {}); };
for (const e of ["pointerdown", "keydown"]) addEventListener(e, acordar, { passive: true });
const prontos = new Map(); // id -> promessa do som já aberto; só os últimos ficam
async function pedir(caminho) {
  const r = await pedirMusica(caminho);
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).erro ?? "Sem resposta. Confira a internet.");
  return r;
}
function abrirSom(id) {
  if (!prontos.has(id)) {
    const p = pedir("som/" + id).then((r) => r.arrayBuffer()).then((b) => new OfflineAudioContext(1, 1, 44100).decodeAudioData(b));
    p.catch(() => prontos.delete(id));
    prontos.set(id, p);
    if (prontos.size > 3) prontos.delete(prontos.keys().next().value);
  }
  return prontos.get(id);
}
/** Som mono em 22 mil amostras por segundo: o bastante para achar as batidas, e rápido no celular. */
async function mono(buffer) {
  const o = new OfflineAudioContext(1, Math.ceil(buffer.duration * 22050), 22050), f = o.createBufferSource();
  f.buffer = buffer; f.connect(o.destination); f.start();
  return (await o.startRendering()).getChannelData(0);
}

export function montar(el, dados, api) {
  let d = dados, vivo = true, parte = null;
  const abrir = () => { parte?.fim?.(); el.replaceChildren(); parte = d.fase === "escolher" ? escolher() : d.fase === "carregar" ? preparar() : tocar(); };

  // ---------- O DJ escolhe ----------
  function escolher() {
    let grupo = GRUPOS[0], ocupado = false, relogio = 0, ouvindo = null;
    const aviso = h("p", { class: "tk-aviso", role: "status" }), lista = h("div", { class: "tk-lista" }), abas = h("div", { class: "tk-abas" });
    const busca = h("input", { type: "search", maxLength: 60, placeholder: "Buscar qualquer música", "aria-label": "Buscar qualquer música", enterkeyhint: "search" });
    const parar = () => { try { ouvindo?.f.stop(); } catch { /* já parou */ } ouvindo?.b.classList.remove("tocando"); ouvindo = null; };
    async function usar(m) {
      if (ocupado) return;
      ocupado = true; parar(); acordar();
      aviso.textContent = `Ouvindo "${m.nome}" e escrevendo as teclas...`; el.classList.add("tk-ocupado");
      try {
        const { teclas } = escreverTeclas(await mono(await abrirSom(m.id)), 22050);
        if (!vivo || d.fase !== "escolher") return;
        api.enviar("musica", { ...m, teclas });
        relogio = setTimeout(() => { ocupado = false; el.classList.remove("tk-ocupado"); aviso.textContent = "Não deu certo com essa. Tente outra."; }, 3000);
      } catch (e) { ocupado = false; el.classList.remove("tk-ocupado"); aviso.textContent = `Não consegui abrir essa música. ${e.message}`; }
    }
    async function previa(m, b) {
      const era = ouvindo?.b === b; parar(); if (era) return;
      acordar(); const eu = (ouvindo = { b, f: null }); b.classList.add("tocando");
      try { const som = await abrirSom(m.id); if (ouvindo !== eu || !vivo) return; eu.f = contexto().createBufferSource(); eu.f.buffer = som; eu.f.connect(contexto().destination); eu.f.onended = () => { if (ouvindo === eu) parar(); }; eu.f.start(); }
      catch (e) { if (ouvindo === eu) parar(); aviso.textContent = e.message; }
    }
    const mostrar = (l) => lista.replaceChildren(...l.map((m) => { const ouvir = h("button", { type: "button", class: "tk-ouvir", "aria-label": `Ouvir um pedaço de ${m.nome}` }, "▶"); ouvir.onclick = () => previa(m, ouvir);
      return h("div", { class: "tk-linha" + (d.tocadas?.includes(m.id) ? " ja" : "") }, ouvir, h("button", { type: "button", class: "tk-musica", onclick: () => usar(m) }, h("b", {}, m.nome), h("span", {}, m.artista))); }));
    const doGrupo = (g) => g.musicas.map(([id, nome, artista]) => ({ id, nome, artista }));
    const pintar = () => { abas.replaceChildren(...GRUPOS.map((g) => h("button", { type: "button", class: g === grupo ? "sim" : "", onclick: () => { grupo = g; busca.value = ""; pintar(); } }, `${g.emoji} ${g.nome}`))); if (grupo) mostrar(doGrupo(grupo)); };
    async function procurar(ev) {
      ev.preventDefault(); const q = busca.value.trim(); if (q.length < 2) return;
      busca.blur(); aviso.textContent = "Procurando...";
      try { const l = await (await pedir("busca?q=" + encodeURIComponent(q))).json(); if (!vivo) return; grupo = null; pintar(); mostrar(l); aviso.textContent = l.length ? "" : "Não achei. Tente o nome do artista."; } catch (e) { aviso.textContent = e.message; }
    }
    const surpresa = () => { const todas = GRUPOS.flatMap(doGrupo).filter((m) => !d.tocadas?.includes(m.id)); void usar(todas[Math.floor(Math.random() * todas.length)]); };
    el.append(h("div", { class: "tk-escolha" }, h("form", { class: "tk-busca", onsubmit: procurar }, busca, h("button", { class: "bt" }, "Buscar")), aviso,
      h("button", { type: "button", class: "bt forte tk-surpresa", onclick: surpresa }, "🎲 Música surpresa"), abas, lista, h("p", { class: "tk-credito" }, "Trechos de 30 segundos: Apple Music")));
    pintar();
    // Distraiu? Quase no fim do tempo, vai uma surpresa.
    const olho = setInterval(() => { if (!ocupado && d.prazo - api.agora() < 15_000) surpresa(); }, 1000);
    return { fim() { clearInterval(olho); clearTimeout(relogio); parar(); el.classList.remove("tk-ocupado"); } };
  }

  const cartaz = () => { const foto = h("img", { alt: "", onerror: (e) => { e.target.hidden = true; } }); porCapa(foto); return h("div", { class: "tk-cartaz" }, foto, h("div", {}, h("b", {}, d.musica.nome), h("span", {}, d.musica.artista))); };
  const porCapa = (img) => { capaDaMusica(d.musica.id).then((u) => { img.src = u; }, () => { img.hidden = true; }); };

  // ---------- Todos se preparam ----------
  function preparar() {
    const estado = h("p", { class: "tk-aviso", role: "status" }, "Baixando a música..."), caixa = h("div", { class: "tk-preparo" + (api.palco ? " tv" : "") }, cartaz());
    let som = "baixando";
    const pintar = () => {
      if (api.palco) { estado.textContent = `${d.prontos} de ${d.gente} prontos. Escolham o nível e toquem em Pronto no celular.`; return; }
      niveis.replaceChildren(...NIVEIS.map(([n, nome]) => h("button", { type: "button", class: "tk-nivel" + (d.nivel === n ? " sim" : ""), disabled: d.pronto, onclick: () => api.enviar("nivel", n) }, nome)));
      botao.disabled = d.pronto || som === "baixando"; botao.textContent = d.pronto ? "Esperando os outros..." : "Pronto!";
      estado.textContent = som === "falhou" ? "O som não abriu aqui, mas dá para jogar pelas teclas." : som === "baixando" ? "Baixando a música..." : "Toque nas teclas quando elas chegarem na linha.";
    };
    const niveis = h("div", { class: "tk-niveis" }), botao = h("button", { type: "button", class: "bt forte tk-pronto", onclick: () => { acordar(); api.enviar("pronto"); } }, "Pronto!");
    caixa.append(estado); if (!api.palco) caixa.append(niveis, botao);
    caixa.append(h("p", { class: "tk-credito" }, "Trecho: Apple Music")); el.append(caixa); pintar();
    abrirSom(d.musica.id).then(() => { som = "ok"; }, () => { som = "falhou"; }).then(() => { if (vivo && d.fase === "carregar") pintar(); });
    return { mudou: pintar };
  }

  // ---------- Tocar ----------
  function tocar() {
    const nivel = d.nivel, folga = FOLGA[nivel], queda = CAINDO[nivel], minhas = d.teclas.filter((t) => t[2] <= nivel).map(([t, p]) => ({ t, p, foi: 0, em: 0 }));
    const tela = h("canvas", { class: "tk-tela", "aria-label": "Teclas caindo. No teclado: D, F, J e K." }), x = tela.getContext("2d");
    const ouvir = h("button", { type: "button", class: "tk-som" }), topo = h("div", { class: "tk-topo" }, h("b", {}, d.musica.nome), h("span", {}, d.musica.artista));
    const placar = api.palco ? h("div", { class: "tk-placar" }) : null, capa = new Image(); porCapa(capa);
    const caixa = h("div", { class: "tk-jogo" + (api.palco ? " tv" : "") }, tela, topo, placar, ouvir); el.append(caixa);
    let W = 0, H = 0, z = 1, quadro = 0, soma = 0, combo = 0, melhor = 0, mandado = 0, ultimo = "", dito = null, erro = null, fonte = null, ganho = null, ligado = d.som, chegou = null;
    const brilhos = [], aperto = [0, 0, 0, 0];

    // Som na hora certa: começa junto com o relógio do servidor, descontando o atraso da caixa de som.
    abrirSom(d.musica.id).then((b) => { chegou = b; }, () => {});
    function soar() {
      const c = ctx, mudo = !ligado || estaMudo();
      if (ganho) ganho.gain.value = mudo ? 0 : 1;
      if (fonte || !chegou || !c || c.state !== "running") return;
      const falta = (d.t0 - api.agora()) / 1000 - (c.outputLatency || c.baseLatency || 0);
      if (-falta > chegou.duration - 0.5) return;
      ganho = c.createGain(); ganho.gain.value = mudo ? 0 : 1; ganho.connect(c.destination);
      fonte = c.createBufferSource(); fonte.buffer = chegou; fonte.connect(ganho);
      if (falta > 0) fonte.start(c.currentTime + falta); else fonte.start(0, -falta);
    }
    const pintaSom = () => { const preso = ligado && contexto().state !== "running"; ouvir.textContent = preso ? "🔇 Toque aqui para ligar o som" : ligado ? "🔊" : api.palco ? "🔇" : "🔈 Ouvir aqui"; ouvir.setAttribute("aria-label", ligado ? "Desligar a música neste aparelho" : "Ouvir a música neste aparelho"); };
    ouvir.onclick = () => { const preso = ligado && contexto().state !== "running"; acordar(); if (!preso) ligado = !ligado; pintaSom(); soar(); };
    if (d.som) contexto();

    const agora = () => api.agora() - d.t0;
    function apertar(p) {
      const t = agora(); aperto[p] = performance.now();
      if (t < -1500) return;
      const perto = minhas.filter((n) => !n.foi && Math.abs(n.t - t) <= folga), n = perto.find((q) => q.p === p);
      if (!n) { if (perto.length) { combo = 0; erro = { p, em: performance.now() }; } return; }
      const dif = Math.abs(n.t - t), v = dif <= 95 ? 3 : dif <= 180 ? 2 : 1;
      n.foi = v; n.em = performance.now(); soma += v; combo++; melhor = Math.max(melhor, combo);
      dito = { v: ["", "Ok", "Boa!", "Perfeito!"][v], em: n.em, cor: ["", "#cdd6ee", "#5ed3b8", "#ffc83d"][v] };
      for (let k = 0; k < 8; k++) brilhos.push({ p, a: Math.random() * 6.28, r: 0.4 + Math.random(), em: n.em });
      navigator.vibrate?.(12);
    }
    const mandar = (fim = false) => {
      if (api.palco) return;
      const v = [Math.round((1000 * soma) / Math.max(1, 3 * minhas.length)), combo, melhor], s = v.join();
      if (s === ultimo || (!fim && performance.now() - mandado < 900)) return;
      ultimo = s; mandado = performance.now(); api.enviar("toque", v);
    };
    if (!api.palco) {
      tela.addEventListener("pointerdown", (e) => { e.preventDefault(); const r = tela.getBoundingClientRect(); apertar(Math.max(0, Math.min(3, Math.floor(((e.clientX - r.left) / r.width) * 4)))); });
      tela.addEventListener("contextmenu", (e) => e.preventDefault());
    }
    const tecla = (e) => { const p = "dfjk".indexOf(e.key.toLowerCase()); if (p >= 0 && !e.repeat && !api.palco) apertar(p); };
    addEventListener("keydown", tecla);

    const medir = () => { const r = tela.getBoundingClientRect(); z = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; tela.width = Math.round(W * z); tela.height = Math.round(H * z); };
    const olho = new ResizeObserver(medir); olho.observe(tela); medir();
    const escreve = (s, px, py, tam, cor) => { x.font = `800 ${tam}px "Baloo 2 Variable", system-ui, sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round"; x.lineWidth = tam * 0.22; x.strokeStyle = "#1d2b4f"; x.strokeText(s, px, py); x.fillStyle = cor; x.fillText(s, px, py); };

    function desenhar() {
      if (!vivo) return;
      quadro = requestAnimationFrame(desenhar);
      const t = agora(), p = performance.now(), L = W / 4, linha = H * 0.8, alt = Math.min(H * 0.17, L * 1.35), v = (linha + alt) / queda;
      soar();
      for (const n of minhas) {
        if (n.foi) continue;
        if (api.palco && t >= n.t) { n.foi = 3; n.em = p; for (let k = 0; k < 8; k++) brilhos.push({ p: n.p, a: Math.random() * 6.28, r: 0.4 + Math.random(), em: p }); }
        else if (!api.palco && t > n.t + folga) { n.foi = -1; n.em = p; combo = 0; }
      }
      mandar(t > (minhas.at(-1)?.t ?? 0) + folga + 60);
      x.setTransform(z, 0, 0, z, 0, 0);
      const f = x.createLinearGradient(0, 0, 0, H); f.addColorStop(0, "#fff7ea"); f.addColorStop(1, "#ffe1c4"); x.fillStyle = f; x.fillRect(0, 0, W, H);
      for (let k = 0; k < 4; k++) {
        const a = Math.max(0, 1 - (p - aperto[k]) / 220);
        if (a) { const g = x.createLinearGradient(0, H * 0.35, 0, H); g.addColorStop(0, CORES[k] + "00"); g.addColorStop(1, CORES[k]); x.globalAlpha = a * 0.6; x.fillStyle = g; x.fillRect(k * L, 0, L, H); x.globalAlpha = 1; }
        if (erro?.p === k && p - erro.em < 260) { x.fillStyle = `rgba(255,60,60,${0.45 * (1 - (p - erro.em) / 260)})`; x.fillRect(k * L, 0, L, H); }
        x.fillStyle = "#1d2b4f22"; if (k) x.fillRect(k * L - 1, 0, 2, H);
        x.beginPath(); x.roundRect(k * L + 5, linha - alt * 0.5, L - 10, alt, 14); x.lineWidth = 3; x.strokeStyle = CORES[k]; x.stroke(); x.fillStyle = CORES[k] + "2e"; x.fill();
      }
      for (const n of minhas) {
        const y = linha + (t - n.t) * v, idade = p - n.em;
        if (y < -alt || y > H + alt || (n.foi > 0 && idade > 260)) continue;
        x.save(); x.translate(n.p * L + L / 2, n.foi > 0 ? Math.min(y, linha + alt * 0.2) : y);
        if (n.foi > 0) { const s = 1 + idade / 700; x.scale(s, s); x.globalAlpha = 1 - idade / 260; } else if (n.foi < 0) x.globalAlpha = 0.3;
        const g = x.createLinearGradient(0, -alt / 2, 0, alt / 2); if (n.foi > 0) { g.addColorStop(0, "#fff"); g.addColorStop(1, CORES[n.p]); } else { g.addColorStop(0, "#3d4a78"); g.addColorStop(1, "#141b38"); }
        x.beginPath(); x.roundRect(-L / 2 + 6, -alt / 2, L - 12, alt, 14); x.fillStyle = g; x.fill();
        if (!n.foi) { x.fillStyle = CORES[n.p]; x.beginPath(); x.roundRect(-L / 2 + 14, alt / 2 - 12, L - 28, 5, 3); x.fill(); x.fillStyle = "#ffffff30"; x.beginPath(); x.roundRect(-L / 2 + 14, -alt / 2 + 8, L - 28, 6, 3); x.fill(); }
        x.restore();
      }
      for (let i = brilhos.length; i--;) { const b = brilhos[i], k = (p - b.em) / 500; if (k > 1) { brilhos.splice(i, 1); continue; } x.globalAlpha = 1 - k; x.fillStyle = CORES[(b.p + (i % 2)) % 4]; x.beginPath(); x.arc(b.p * L + L / 2 + Math.cos(b.a) * L * b.r * k, linha + Math.sin(b.a) * L * b.r * k, 6 * (1 - k) + 2, 0, 7); x.fill(); x.globalAlpha = 1; }
      if (!api.palco) {
        if (combo > 2) { escreve(String(combo), W / 2, H * 0.24, Math.min(76, W * 0.2), "#ffc83d"); escreve("seguidas", W / 2, H * 0.24 + Math.min(54, W * 0.15), 20, "#fff"); }
        if (dito && p - dito.em < 450) escreve(dito.v, W / 2, linha - alt * 1.05 - (p - dito.em) / 25, 32, dito.cor);
        x.fillStyle = "#1d2b4f33"; x.fillRect(0, H - 8, W, 8); x.fillStyle = "#5ed3b8"; x.fillRect(0, H - 8, (W * soma) / Math.max(1, 3 * minhas.length), 8);
      }
      const conta = Math.ceil(-t / 1000); if (conta > 0 && conta <= 3) escreve(String(conta), W / 2, H * 0.45, Math.min(150, W * 0.4), "#ffc83d");
    }
    function pintarPlacar() {
      if (!placar) return;
      const l = [...api.jogadores].filter((j) => d.anda[j.id]).sort((a, b) => d.anda[b.id].pts - d.anda[a.id].pts);
      placar.classList.toggle("muitos", l.length > 6); placar.replaceChildren(...l.map((j) => { const a = d.anda[j.id], i = h("i"); i.style.width = a.pts / 10 + "%"; i.style.background = j.cor; return h("div", {}, h("b", {}, j.nome), h("span", {}, String(a.pts)), h("em", {}, i), h("small", {}, ...(a.combo > 4 ? [`🔥 ${a.combo}`, h("u", {}, " seguidas")] : []))); }));
    }
    pintarPlacar(); pintaSom(); const olhaSom = setInterval(pintaSom, 700); desenhar();
    return { mudou: pintarPlacar, fim() { mandar(true); cancelAnimationFrame(quadro); clearInterval(olhaSom); olho.disconnect(); removeEventListener("keydown", tecla); if (ganho) { const g = ganho, s = fonte; g.gain.setTargetAtTime(0, ctx.currentTime, 0.25); setTimeout(() => { try { s.stop(); } catch { /* já parou */ } }, 1200); } } };
  }

  abrir();
  return {
    atualizar(n) { const antes = d; d = n; if (n.fase !== antes.fase || n.rodada !== antes.rodada) abrir(); else parte?.mudou?.(); },
    desmontar() { parte?.fim?.(); vivo = false; el.replaceChildren(); },
  };
}
