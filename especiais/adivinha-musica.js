// O som do jogo 50, só no aparelho principal: a música inteira pelo player oficial do YouTube, o trecho da Apple ou um arquivo deste aparelho.
// Regras do YouTube que valem aqui: o player fica inteiro na tela, com 200x200 no mínimo, sem nada por cima e sem recorte. Por isso a cortina fica AO LADO dele e atrás, nunca na frente.
// O nome do vídeo aparece dentro do player nos primeiros segundos. Então ele começa mudo e pequeno, e a música só entra quando o nome já sumiu.
import { h } from "../comum/h.js?v=f77ef1637f";
import { pedirMusica } from "../comum/musica.js?v=f77ef1637f";
import { estaMudo } from "../comum/som.js?v=f77ef1637f";
import { nomeDoArquivo } from "./adivinha-nomes.js?v=f77ef1637f";
export const css = true;

const ANTES = 5, LIMPO = 4.6, FINAL = 25; // segundos: quanto o vídeo adianta mudo, quanto ele toca até o nome sumir, e quanto antes do fim ele sai (no fim o YouTube mostra outros vídeos)
const SEM_RESPOSTA = 15_000, DESISTE = 45_000; // ms: o player nem abriu; abriu mas não toca (anúncio comprido cabe aqui, e o anfitrião pode desistir antes)
const CARTAO = (() => { try { const k = sessionStorage.getItem("bp-tocador") ?? Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) => "abcdefghijkmnpqr"[n & 15]).join(""); sessionStorage.setItem("bp-tocador", k); return k; } catch { return "sem" + Math.random().toString(36).slice(2, 10); } })();

let arquivos = [], solto = false; // os arquivos escolhidos ficam só na memória desta página
const som = new Audio(); som.loop = true; som.preload = "auto";
/** Meio segundo de silêncio: destrava o som no toque e segura o aviso de "tocando agora" do aparelho com um nome neutro. */
const SILENCIO = (() => { const n = 4000, b = new DataView(new ArrayBuffer(44 + n)), t = (i, s) => [...s].forEach((c, k) => b.setUint8(i + k, c.charCodeAt(0))); t(0, "RIFF"); b.setUint32(4, 36 + n, true); t(8, "WAVEfmt "); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 8000, true); b.setUint32(28, 8000, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); t(36, "data"); b.setUint32(40, n, true); for (let i = 0; i < n; i++) b.setUint8(44 + i, 128); return URL.createObjectURL(new Blob([b], { type: "audio/wav" })); })();
function disfarcar() {
  if (!("mediaSession" in navigator)) return;
  try { navigator.mediaSession.metadata = new MediaMetadata({ title: "Que música é essa?", artist: "Barros Party" }); } catch { /* sem aviso */ }
  for (const a of ["play", "pause", "stop", "seekto", "previoustrack", "nexttrack"]) try { navigator.mediaSession.setActionHandler(a, () => {}); } catch { /* não tem */ }
}
let api_yt = null;
const abrirYoutube = () => (api_yt ??= new Promise((ok, erro) => {
  const falhou = () => { api_yt = null; s.remove(); erro(new Error("sem YouTube")); }, s = h("script", { src: "https://www.youtube.com/iframe_api", onerror: falhou });
  if (window.YT?.Player) return ok(window.YT);
  const antes = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = () => { antes?.(); ok(window.YT); };
  setTimeout(() => { if (!window.YT?.Player) falhou(); }, SEM_RESPOSTA); document.head.append(s);
}));
/** Aberta por número (192.168...), a página não toca clipes: o YouTube responde "erro 150". */
const porNumero = /^[\d.]+$|^\[/.test(location.hostname);

export function montar(el, dados, api) {
  let d = dados, vez = 0, fonte = "", geracao = 0, tocadas = 0, player = null, comecou = 0, limpo = false, parado = 0, visto = -1, avisei = 0, abrindo = null, saiu = false, contei = "";
  const baldes = new Map(); // chave -> endereço do som já baixado
  const poe = (t, ...f) => h("div", { class: t }, ...f), palco = poe("adv-palco");
  const lugar = poe("adv-video"), capa = poe("adv-disco"), barras = poe("adv-barras", ...Array.from({ length: 9 }, () => h("i"))), liga = h("button", { type: "button", class: "bt forte adv-liga", onclick: () => destravar(true) }, "🔊 Toque para ligar o som"), recado = h("p", { class: "adv-recado", role: "status" }), ajuda = poe("adv-ajuda");
  const cortina = poe("adv-cortina", poe("adv-pano e"), poe("adv-pano d"), poe("adv-frente", h("b", {}, "?"), barras, liga, ajuda));
  palco.append(cortina, capa, lugar); el.classList.add("adv", "adv-musica"); el.append(palco, recado);

  const escolhe = h("input", { type: "file", accept: "audio/*", multiple: true, onchange: () => { for (const u of baldes.values()) URL.revokeObjectURL(u); baldes.clear(); arquivos = [...escolhe.files].slice(0, 2000); destravar(true); api.enviar("minhas", arquivos.length); } });
  const minhas = h("label", { class: "bt forte adv-minhas" }, "📁 Escolher músicas deste aparelho", escolhe), notaMinhas = h("small", {}, "As músicas não saem deste aparelho nem ficam guardadas no jogo.");
  const premium = h("details", {}, h("summary", {}, "Tem YouTube Premium?"), h("p", {}, "Entre na sua conta em ", h("a", { href: "https://www.youtube.com/", target: "_blank", rel: "noopener" }, "youtube.com"), " neste mesmo navegador. Assim os vídeos costumam vir sem anúncio."), h("p", {}, "O navegador precisa aceitar cookies de terceiros do YouTube. No iPhone pode não funcionar."), h("p", {}, "Os vídeos são do YouTube e seguem os ", h("a", { href: "https://www.youtube.com/t/terms", target: "_blank", rel: "noopener" }, "termos dele"), "."));
  ajuda.append(minhas, notaMinhas, premium);

  const sou = () => solto && d.tocador === CARTAO, revelada = () => d.fase === "revelada";
  const tapado = () => !!document.querySelector("dialog[open]"); // uma janela aberta cobriria o player
  const querTocar = () => sou() && d.vez > 0 && (["carregando", "valendo"].includes(d.fase) || (revelada() && !d.quieta)) && !(d.video && !fonte.startsWith("som") && tapado());

  /** O navegador só toca depois de um toque na página. Uma vez por sessão basta. */
  async function destravar(tocou) {
    if (!solto) { const estava = som.src; som.src = SILENCIO; disfarcar(); try { await som.play(); solto = true; if (!estava) som.pause(); } catch { if (tocou) recado.textContent = "O som não ligou. Toque de novo."; return pintar(); } }
    if (saiu) return;
    if (tocou || !d.tocador) { if (d.tocador !== CARTAO) { d = { ...d, tocador: CARTAO }; api.enviar("tocador", CARTAO); if (arquivos.length) api.enviar("minhas", arquivos.length); } }
    acertar();
  }
  function parar() {
    geracao++; fonte = ""; limpo = false; comecou = 0; visto = -1; parado = 0;
    som.pause();
    if (player) { const p = player; player = null; try { p.destroy(); } catch { /* já foi */ } }
    lugar.replaceChildren(); el.classList.remove("com-video", "grande");
  }
  async function endereco(chave) {
    if (baldes.has(chave)) return baldes.get(chave);
    let b;
    if (chave.startsWith("m:")) { b = arquivos[Number(chave.slice(2))]; if (!b) throw new Error("sem arquivo"); }
    else { const r = await pedirMusica("som/" + chave.slice(2)); if (!r.ok) throw new Error("sem trecho"); b = await r.blob(); }
    if (baldes.size > 4) { const [k, u] = baldes.entries().next().value; baldes.delete(k); URL.revokeObjectURL(u); }
    const u = URL.createObjectURL(b); baldes.set(chave, u); return u;
  }
  async function tocarSom() {
    const minha = ++geracao; fonte = "som";
    try {
      const u = await endereco(d.chave); if (minha !== geracao) return;
      if (som.src !== u) { som.src = u; som.currentTime = 0; }
      disfarcar(); som.volume = 1; await som.play(); if (minha !== geracao) return;
      if (d.fase === "carregando") api.enviar("comecou", d.vez);
    } catch (e) {
      if (minha !== geracao) return;
      if (e?.name === "NotAllowedError") { solto = false; fonte = ""; return pintar(); }
      if (revelada()) return; // a resposta já está na tela: só fica sem som
      api.enviar("falhou", d.vez);
    }
  }
  /** `junto`: o trecho da Apple continua tocando baixinho até o vídeo pegar. */
  async function tocarVideo(junto) {
    const minha = ++geracao, [codigo, inicio] = d.video, aberto = revelada(), desiste = () => { if (minha !== geracao) return; parar(); api.enviar("semVideo", d.vez); if (junto) { fonte = "som"; som.volume = 1; som.play().catch(() => {}); } };
    fonte = junto ? "som+video" : "video"; comecou = performance.now(); limpo = false; visto = -1; parado = 0; avisei = 0;
    if (porNumero) return desiste();
    if (junto) som.volume = 0.35; else { som.src = SILENCIO; som.volume = 1; disfarcar(); som.play().catch(() => {}); }
    try {
      const YT = await abrirYoutube(); if (minha !== geracao) return;
      const alvo = h("div"); lugar.replaceChildren(alvo); el.classList.add("com-video"); el.classList.toggle("grande", aberto);
      player = new YT.Player(alvo, { width: "100%", height: "100%", videoId: codigo, host: "https://www.youtube.com",
        playerVars: { autoplay: 1, controls: 0, disablekb: 1, fs: 0, rel: 0, iv_load_policy: 3, playsinline: 1, mute: aberto && !junto && !estaMudo() ? 0 : 1, start: Math.max(0, Math.floor(inicio + tocadas - (aberto ? 0 : ANTES))), origin: location.origin },
        events: { onReady: () => legenda(minha), onError: desiste, onAutoplayBlocked: () => { if (minha === geracao) desiste(); } } });
      player.desiste = desiste;
    } catch { desiste(); }
  }
  /** Vídeo que começa mudo liga a legenda sozinho, e a letra entregaria a música. */
  const legenda = (minha) => { if (minha === geracao) try { player.unloadModule?.("captions"); } catch { /* sem legenda */ } };
  /** O tique: acompanha o vídeo, a janela aberta por cima e o botão de som do jogo. */
  function vigiar() {
    som.muted = estaMudo();
    if (!!fonte !== querTocar() && !abrindo) return acertar();
    if (!player || !player.getCurrentTime) { if (fonte.endsWith("video") && performance.now() - comecou > SEM_RESPOSTA + 2000) player?.desiste?.(); return; }
    const agora = player.getCurrentTime() || 0, anda = player.getPlayerState() === 1 && agora !== visto, dura = player.getDuration() || 0, t = performance.now();
    if (!limpo) legenda(geracao);
    if (visto < 0 && anda) player.de = agora;
    if (anda) { parado = 0; visto = agora; } else parado ||= t;
    if (visto < 0 || !anda) {
      if (d.fase === "valendo" && parado && t - parado > 900) { api.enviar("espera", d.vez); } // engasgou, ou entrou um anúncio: o tempo do jogo para junto
      if (t - Math.max(comecou, avisei) > DESISTE) player.desiste();
      return;
    }
    avisei = t;
    if (!limpo && (revelada() ? agora > player.de + 0.2 : agora >= player.de + LIMPO)) {
      limpo = true; legenda(geracao); if (fonte === "som+video") { som.pause(); fonte = "video"; som.src = SILENCIO; som.volume = 1; som.play().catch(() => {}); }
    }
    if (limpo) {
      const mudo = player.isMuted(); if (mudo !== estaMudo()) estaMudo() ? player.mute() : player.unMute();
      if (!estaMudo()) player.setVolume(100);
      if (d.fase === "carregando") api.enviar("comecou", d.vez);
      if (d.grande && d.fase !== "carregando") el.classList.add("grande");
      tocadas = Math.max(0, agora - d.video[1]);
    }
    if (dura && dura - agora < FINAL && dura > FINAL * 2) { if (revelada()) { tocadas = 0; player.seekTo(d.video[1], true); } else if (limpo) { tocadas = 0; api.enviar("acabou", d.vez); parar(); fonte = "fim"; } }
  }
  const calmo = matchMedia("(prefers-reduced-motion: reduce)");
  /** A cortina abre em menos de um segundo; um toque pula. Só depois dela aberta o vídeo entra. */
  function abrirCortina(depois) {
    const vai = () => { clearTimeout(abrindo?.t); if (!abrindo) return; abrindo = null; if (!saiu) depois(); };
    abrindo = { vai, t: setTimeout(vai, calmo.matches ? 0 : 800) };
  }
  palco.addEventListener("click", () => abrindo?.vai());
  function acertar() {
    if (saiu) return;
    pintar();
    if (fonte === "fim" && d.fase !== "valendo") fonte = "";
    if (!querTocar()) { if (fonte) parar(); return; }
    if (abrindo || fonte === "fim") return;
    if (revelada() && d.video) {
      if (fonte === "som") return tocarVideo(true);
      if (!fonte) return tocarVideo(false);
      el.classList.add("grande"); if (fonte === "video") limpo = false; // o mesmo player cresce, sem recomeçar
      return;
    }
    if (!fonte) return d.video ? tocarVideo(false) : tocarSom();
    if (!d.video && fonte.endsWith("video")) { parar(); tocarSom(); }
  }
  async function pintarDisco() {
    const id = revelada() && !d.video && d.chave.startsWith("a:") ? d.chave : "";
    if (capa.dataset.id === id) return;
    capa.dataset.id = id; capa.replaceChildren();
    if (!id) return;
    try { const { capaDaMusica } = await import("../comum/musica.js?v=f77ef1637f"), src = await capaDaMusica(id.slice(2)); if (capa.dataset.id === id) capa.replaceChildren(h("img", { src, alt: "Capa do disco" })); } catch { /* sem capa */ }
  }
  function pintar() {
    el.dataset.fase = d.fase || "inicio"; el.classList.toggle("aberta", revelada());
    liga.hidden = sou() || (revelada() && !!d.tocador); liga.textContent = d.tocador && d.tocador !== CARTAO ? "🔊 Tocar o som aqui" : "🔊 Toque para ligar o som"; liga.classList.toggle("forte", !d.tocador || d.tocador === CARTAO);
    minhas.hidden = notaMinhas.hidden = d.minhas === null || !["", "revelada", "falhou"].includes(d.fase); premium.hidden = d.vez > 0;
    if (d.minhas !== null) minhas.firstChild.textContent = d.minhas ? `📁 ${d.minhas} ${d.minhas === 1 ? "música" : "músicas"}. Trocar` : "📁 Escolher músicas deste aparelho";
    ajuda.hidden = minhas.hidden && premium.hidden;
    recado.textContent = porNumero && !d.grande && d.vez === 0 ? `Neste endereço o YouTube não abre os clipes, só toca o trecho. No computador que liga o jogo, abra localhost${location.port ? ":" + location.port : ""}/palco.` : solto || !recado.textContent.startsWith("O som") ? "" : recado.textContent;
    recado.hidden = !recado.textContent; pintarDisco();
  }
  function atualizar(n) {
    const revelou = n.fase === "revelada" && !revelada() && n.vez === d.vez, meu = d.tocador === CARTAO && n.tocador !== CARTAO && n.tocador !== "";
    if (n.vez !== vez) { vez = n.vez; clearTimeout(abrindo?.t); abrindo = null; parar(); tocadas = 0; som.removeAttribute("src"); }
    else if (n.volta !== d.volta && fonte && n.fase !== "revelada") parar();
    if (meu) parar();
    d = n;
    if (revelada() && d.chave.startsWith("m:") && sou() && d.nome === "" && contei !== d.vez) { contei = d.vez; const f = arquivos[Number(d.chave.slice(2))]; if (f) api.enviar("nomeMinha", { vez: d.vez, ...nomeDoArquivo(f.name) }); }
    if (revelou && !(player && fonte === "video")) { pintar(); abrirCortina(acertar); if (!fonte && !d.video) acertar(); return; }
    if (!d.tocador && solto) return void destravar(false);
    acertar();
  }
  const relogio = setInterval(vigiar, 120);
  const primeira = dados; d = { ...dados, vez: 0, fase: "" }; atualizar(primeira);
  if (!solto && (!d.tocador || d.tocador === CARTAO) && navigator.userActivation?.hasBeenActive !== false) destravar(false); // quem já tocou na página não precisa tocar de novo
  return { atualizar, desmontar() { saiu = true; clearInterval(relogio); parar(); clearTimeout(abrindo?.t); for (const u of baldes.values()) URL.revokeObjectURL(u); som.removeAttribute("src"); } };
}
