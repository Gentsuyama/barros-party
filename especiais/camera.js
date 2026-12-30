// O especial de todos os jogos de câmera: abre o leitor, calibra, mede, manda poucas medidas e desenha os bonecos.
// `dados.cena` escolhe o jogo. O vídeo nunca sai deste aparelho: daqui só saem os números de `enviar`.
import { abrirLeitor, abrirMovimento, SemCamera, Turma } from "./camera/leitor.js?v=54c78d4f9d";
import { Calibragem, espacoDaMarca, espelhar, Movimento, esqueleto, MEMBROS, medirCorpo, normalizar, oQueFalta, P, Porteiro } from "./camera/medidas.js?v=54c78d4f9d";
import { boneco, bola, cabeca, caixa as cantos, contorno, COR, DAS_MARCAS, texto, tom } from "./camera/massinha.js?v=54c78d4f9d";
import { abrirSimulado, PARADO } from "./camera/simular.js?v=54c78d4f9d";
import { CENAS } from "./camera/cenas.js?v=54c78d4f9d";

export const css = true;

const MOTIVOS = {
  negada: ["A câmera não foi liberada.", "Toque no cadeado ao lado do endereço, libere a câmera e tente de novo."],
  "sem-camera": ["Não achei nenhuma câmera.", "Ligue uma webcam neste aparelho e tente de novo."],
  ocupada: ["A câmera não ligou.", "Feche outros programas que usam a câmera ou reconecte o cabo."],
  modelo: ["O leitor de movimento não abriu.", "Este aparelho ou navegador pode não aguentar. Tente de novo ou use outro."],
  endereco: ["Este endereço não pode usar a câmera.", "Abra o jogo pelo link seguro (https)."],
  sumiu: ["A câmera foi desligada.", "Confira o cabo e tente de novo."],
};
// O que a pessoa precisa fazer para a câmera conseguir ler: [título, ajuda].
const FALTA = {
  ninguem: ["Não estou vendo você", "Fique na frente da câmera, com a luz no rosto"],
  ombros: ["Só vejo um pedaço de você", "Mostre a cabeça e os dois ombros"],
  quadril: ["Estou vendo você!", "Vá para trás até caber no contorno"],
  pes: ["Quase lá!", "Mais para trás: mostre os pés"],
  cabeca: ["Quase lá!", "Sua cabeça ficou de fora: vá para trás"],
  perto: ["Quase lá!", "Um pouco para trás: suas mãos precisam caber"],
  rosto: ["Não estou vendo seu rosto", "Chegue perto e olhe para a câmera"],
  serio: ["Estou vendo você!", "Faça cara séria para começar"],
  parado: ["Estou vendo você!", "Fique parado na marca ou levante a mão"],
};
const RISCOS = [[P.ombroE, P.ombroD], [P.ombroE, P.quadrilE], [P.ombroD, P.quadrilD], [P.quadrilE, P.quadrilD], ...MEMBROS];
const el = (tag, classe, texto) => { const e = document.createElement(tag); e.className = classe; if (texto) e.textContent = texto; return e; };

export function montar(raiz, dados, api) {
  const modoSimulado = new URLSearchParams(location.search).get("simular"), simulado = modoSimulado !== null;
  const caixa = el("div", "cam"), tela = el("canvas", "cam-tela"), video = el("video", "cam-video");
  video.muted = true; video.playsInline = true; video.hidden = true;
  const aviso = el("p", "cam-aviso"), erro = el("div", "cam-erro");
  const escuro = el("strong", "cam-escuro", "Está escuro: acenda a luz"); escuro.hidden = true;
  aviso.setAttribute("role", "status"); erro.setAttribute("role", "alert"); aviso.hidden = erro.hidden = true;
  caixa.append(tela, video, aviso, erro); raiz.append(caixa);

  // Quando não há tela grande, o celular mostra a "mesa": a câmera de lá não pode abrir em cada celular.
  if (dados.dono === "@palco" && !api.palco) {
    erro.append(el("strong", "", "A câmera deste jogo é a da tela grande."), el("span", "", "Abram o endereço do palco num notebook ou na TV com câmera."));
    erro.hidden = false; tela.hidden = true;
    return { atualizar() {}, desmontar() { caixa.remove(); } };
  }

  // O jogo ocupa a janela inteira; título, relógio e botões ficam por cima.
  caixa.classList.add("cam-cheia");
  const cheia = el("button", "cam-botao cam-inteira", "⛶ Tela cheia"); cheia.type = "button"; cheia.setAttribute("aria-label", "Tela cheia");
  const pintaCheia = () => { cheia.textContent = document.fullscreenElement ? "✕" : "⛶ Tela cheia"; cheia.setAttribute("aria-label", document.fullscreenElement ? "Sair da tela cheia" : "Tela cheia"); };
  cheia.hidden = !document.fullscreenEnabled; pintaCheia();
  cheia.onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
  document.addEventListener("fullscreenchange", pintaCheia);
  caixa.append(cheia);

  const ctx = tela.getContext("2d"), cena = CENAS[dados.cena];
  let d = dados, vivo = true, leitor = null, turma = null, calibragem = null, turnoCalibrado = 0, falta = 5, avisado = 0, resposta = null;
  let estado = "abrindo", luzFraca = false, quadro = 0, W = 0, H = 0, topo = 0, HT = 0, tocando = "", torcida = d.torcida, palmas = 0, voltou = false;
  const porteiro = new Porteiro();
  const jogador = (id) => (api.jogadores ?? []).find((j) => j.id === id);
  // A cor é a do boneco; se duas pessoas da mesma câmera têm a mesma, valem as das marcas.
  const cor = (id) => { const j = jogador(id), i = d.lugares.indexOf(id); const suas = d.lugares.map((x) => jogador(x)?.cor); return j?.cor && suas.filter((c) => c === j.cor).length < 2 ? j.cor : DAS_MARCAS[Math.max(0, i) % 4]; };
  const q = { d, gente: [], api, u: 20, agora: api.agora(), lida: api.agora(), cor }; // lida = hora em que a última imagem foi feita

  const soMovimento = dados.detector === "movimento";
  let desde = 0, deMentira = null;
  function novaTurma() {
    desde = 0; q.mov = null; q.foto = null;
    q.gente = d.lugares.map((id, i) => ({ id, nome: jogador(id)?.nome ?? `Marca ${i + 1}`, cor: cor(id), visto: false, corpo: null, canais: null, base: null, ref: null, cru: null, falta: null, sentado: !!d.sentados?.includes(id), mem: { lugar: Math.max(0, d.dono === "@palco" ? i : (api.jogadores ?? []).findIndex((j) => j.id === id)) } }));
    if (!soMovimento) turma = new Turma(d.lugares.length, d.detector, q.gente.map((g) => g.sentado));
  }

  /** Estátua: não reconhece ninguém. Todos na imagem, alguns segundos para se arrumar, e só o movimento conta. */
  function aoMexer(l) {
    if (l.pessoas) l.mov = moverBonecos(l);
    if (l.mov) q.mov = { ...l.mov, manchas: l.pessoas ? l.mov.manchas : l.mov.manchas.map((m) => ({ ...m, x: 1 - m.x - m.l })) }; // espelhado, como a tela
    if (d.fase === "calibrar") {
      desde ||= l.t; falta = Math.max(0, 6 - (l.t - desde) / 1000);
      if (!falta && !resposta) { resposta = { turno: d.turno, marcas: d.lugares.map((_, m) => m) }; api.som("certo"); }
    } else if (q.mov) cena.ler(q, null, l.t, simulado ? null : video);
    if (!porteiro.livre(l.t)) return;
    let a = null;
    if (d.fase === "calibrar" || voltou) { if ((resposta || voltou) && l.t - avisado > 1500) { avisado = l.t; voltou = false; a = { tipo: "calibrado", v: { turno: d.turno, marcas: d.lugares.map((_, m) => m) } }; } }
    else a = cena.enviar(q, l.t);
    if (a) { porteiro.passou(l.t); api.enviar(a.tipo, a.v); }
  }
  /** Sem câmera, os bonecos são desenhados num quadro pequeno e passam pela mesma conta da imagem de verdade. */
  function moverBonecos(l) {
    deMentira ??= { mov: new Movimento(), g: Object.assign(document.createElement("canvas"), { width: 480, height: 270 }).getContext("2d"), p: Object.assign(document.createElement("canvas"), { width: 48, height: 27 }).getContext("2d", { willReadFrequently: true }) };
    const { mov, g, p } = deMentira;
    g.fillStyle = COR.cartao; g.fillRect(0, 0, 480, 270);
    l.pessoas.forEach((x, m) => {
      const pontos = espelhar(x.pontos, l.aspecto), corpo = medirCorpo(pontos), eu = q.gente[m];
      if (!eu) return; // quem só passou na frente (simulação) não tem boneco
      eu.cru = { pontos, corpo }; eu.visto = true;
      boneco(g, normalizar(pontos, corpo), { x: corpo.x * 270, y: corpo.y * 270, s: corpo.t * 270, cor: eu.cor, sombra: false, agora: 0 });
    });
    p.imageSmoothingQuality = "high"; p.drawImage(g.canvas, 0, 0, 48, 27);
    return mov.por(l.t, p.getImageData(0, 0, 48, 27).data);
  }

  function aoLer(l) {
    if (!vivo) return;
    estado = "lendo";
    q.agora = api.agora(); q.lida = q.agora - (performance.now() - l.t);
    if (soMovimento) return aoMexer(l);
    if (d.fase !== "calibrar" && !turma.trava.jogando) turma.comecar();
    const lidos = turma.por(l);
    q.outros = simulado ? l.pessoas.filter((p) => p.intruso) : [];
    lidos.forEach((p, m) => {
      const g = q.gente[m], vez = turma.trava.vezDe(m);
      if (vez !== g.vez) { // a câmera escolheu (ou, com a mão levantada, reconheceu) alguém para esta marca
        if (g.vez) g.ref = g.base = null;
        g.vez = vez; g.achado = l.t; api.som("tique");
      }
      g.lidaAntes = g.lida; if (p) g.lida = q.lida;
      if (p) { g.cru = { ...p, aspecto: l.aspecto }; g.ultimo = l.t; }
      g.visto = l.t - (g.ultimo ?? -Infinity) < 600;
      g.chama = !g.visto && turma.trava.aceitaMao(m, l.t);
    });
    if (d.fase === "calibrar" && turnoCalibrado !== d.turno) {
      calibragem ??= new Calibragem(cena.essenciais ?? d.lugares.length);
      // Pés na câmera e cara séria só são cobrados no começo: quem joga sentado, ou é risonho, também joga.
      const cobra = l.t - (calibragem.de ?? l.t) < 12000;
      const exige = (p, m) => (d.detector === "rosto" ? (cena.serio && p.canais.sorriso >= 0.4 ? "serio" : null)
        : oQueFalta(p.pontos, { sentado: q.gente[m].sentado, pes: !!cena.pes, largura: l.aspecto / d.lugares.length }));
      const bom = (p, m) => !cobra || !exige(p, m);
      q.gente.forEach((g, m) => {
        const p = lidos[m], meio = turma.quase[m];
        const falta = p ? (cobra ? exige(p, m) : null) : turma.esperando(m, l.t) ? "parado" : meio && l.t - meio.t < 1500 ? meio.falta : g.visto ? g.falta?.v ?? null : d.detector === "rosto" ? "rosto" : "ninguem";
        // Só troca a frase quando o motivo novo se firma: texto piscando ninguém lê.
        if (g.novo?.v !== falta) g.novo = { v: falta, t: l.t };
        if (!g.falta || l.t - g.novo.t > 350) g.falta = g.novo;
        g.pontos = p ? p.pontos : meio && l.t - meio.t < 1500 ? meio.pontos : null;
      });
      const r = calibragem.por(l.t, lidos.slice(0, calibragem.marcas).map((p, m) => p && { pronto: bom(p, m), ref: d.detector === "rosto" ? p.canais : medirCorpo(p.pontos) }));
      falta = r.falta;
      if (r.refs) {
        r.refs.forEach((ref, m) => { if (!ref) return; if (d.detector === "rosto") q.gente[m].base = ref; else q.gente[m].ref = ref; });
        turnoCalibrado = d.turno; calibragem = null; turma.comecar();
        resposta = { turno: d.turno, marcas: q.gente.map((g, m) => (g.visto ? m : -1)).filter((m) => m >= 0) };
        api.som("certo");
      }
    }
    lidos.forEach((p, m) => {
      if (!p) return;
      const g = q.gente[m];
      if (d.detector === "rosto") g.canais = p.canais;
      else { g.ref ??= medirCorpo(p.pontos); g.corpo = normalizar(p.pontos, g.ref); }
      if (d.fase !== "calibrar") cena.ler(q, g, l.t);
    });
    // O "calibrado" se repete até o servidor mudar de fase; o resto sai no ritmo do porteiro (menos de 5 por segundo).
    if (!porteiro.livre(l.t)) return;
    let a = null;
    if (voltou && d.fase !== "calibrar") {
      // A câmera voltou no meio do jogo: avisa quem está nela, para o servidor tirar a tela de erro dos celulares.
      const marcas = q.gente.map((g, m) => (g.visto ? m : -1)).filter((m) => m >= 0);
      if (marcas.length) { voltou = false; a = { tipo: "calibrado", v: { turno: d.turno, marcas } }; }
    } else if (d.fase === "calibrar") { voltou = false; if (resposta?.turno === d.turno && l.t - avisado > 1500) { avisado = l.t; a = { tipo: "calibrado", v: resposta }; } }
    else a = cena.enviar(q, l.t);
    if (a) { porteiro.passou(l.t); api.enviar(a.tipo, a.v); }
  }

  function falhou(motivo) {
    if (!vivo) return;
    leitor?.fechar(); leitor = null; estado = "erro"; aviso.hidden = true; video.hidden = true;
    const [titulo, ajuda] = MOTIVOS[motivo] ?? MOTIVOS.ocupada;
    const de_novo = el("button", "cam-botao", "Tentar de novo"), pular = el("button", "cam-botao cam-pular", "Pular este jogo");
    de_novo.type = pular.type = "button";
    de_novo.onclick = abrir; pular.onclick = () => api.enviar("pular");
    erro.replaceChildren(el("strong", "", titulo), el("span", "", ajuda), de_novo, pular);
    erro.hidden = false; voltou = true;
    api.enviar("semcamera", motivo);
  }
  function abrir() {
    erro.hidden = true; estado = "abrindo"; turnoCalibrado = 0; calibragem = null; resposta = null;
    leitor?.fechar();
    const n = d.lugares.length;
    leitor = simulado
      ? abrirSimulado({ detector: soMovimento ? "corpo" : d.detector, tremor: soMovimento ? 0 : 1, n, aoLer, perto: modoSimulado === "perto", intruso: modoSimulado === "intruso" ? () => d.fase !== "calibrar" : null, pista: (m, t) => (d.fase === "calibrar" ? {} : cena.simular(q, m, t)) })
      : (soMovimento ? abrirMovimento : abrirLeitor)({ detector: d.detector, n, video, pedir: (t, aspecto) => turma.pedido(t, aspecto), aoLer, aoCair: falhou, aoLuz: (e) => { luzFraca = e; escuro.hidden = !e; }, aoAbrir: () => { estado = "carregando"; aviso.hidden = false; } });
    if (simulado) aviso.hidden = false;
    aviso.textContent = simulado ? "Simulação: câmera desligada" : "Câmera ligada. O vídeo não sai deste aparelho.";
    aviso.append(escuro);
    aviso.classList.toggle("cam-ligada", !simulado);
    const este = leitor;
    este.pronto.then((onde) => { if (onde && vivo) console.info("leitor:", onde); }, (e) => { if (leitor === este) falhou(e instanceof SemCamera ? e.motivo : "modelo"); });
  }

  let medida = "", mediu = 0;
  const proporcao = () => (video.videoWidth ? video.videoWidth / video.videoHeight : 16 / 9);
  function medir() {
    // HT = a altura toda do lugar dela (é o tamanho da imagem). H = o que sobra entre o título e o aviso (é onde a cena escreve).
    const cabeca = raiz.closest(".tela")?.querySelector(".topo-tela"), alto = Math.max(0, cabeca?.getBoundingClientRect().bottom ?? 0) + 6;
    const JW = raiz.clientWidth || innerWidth, JH = raiz.clientHeight || innerHeight; // o lugar dela, não a janela: embaixo pode haver uma tira de botões
    let fim = JH - (aviso.hidden ? 0 : aviso.offsetHeight);
    for (const b of raiz.parentElement?.children ?? []) if (b !== raiz && b.offsetHeight) fim = Math.min(fim, b.getBoundingClientRect().top - 6);
    const nova = [JW, JH, Math.min(alto, JH * 0.3), Math.max(JH * 0.45, fim)].map(Math.round), chave = nova.join();
    if (chave === medida) return;
    medida = chave; W = nova[0]; HT = nova[1]; topo = nova[2]; H = nova[3] - topo;
    const z = Math.min(2, devicePixelRatio || 1, Math.max(1, 1920 / W));
    tela.width = Math.round(W * z); tela.height = Math.round(HT * z);
    q.u = Math.max(13, Math.min(W / 24, H / 15)) * (api.palco ? 1.12 : 1);
  }

  const rascunho = document.createElement("canvas"), borrao = document.createElement("canvas");
  /** Um espelho grande: o que a câmera vê, o contorno de onde ficar, os pontos lidos e o que falta. */
  function desenharCalibracao() {
    const n = q.gente.length, u = q.u, topo = u * 3.7, asp = proporcao();
    const a = Math.min(H - topo - u * 0.5, (W - u) / asp), l = a * asp, x0 = (W - l) / 2, y0 = topo;
    const X = (x) => x0 + (x / asp) * l, Y = (y) => y0 + y * a; // dos pontos (já espelhados) para a tela
    ctx.save(); cantos(ctx, x0, y0, l, a, u * 0.8); ctx.clip();
    ctx.fillStyle = COR.cartao; ctx.fillRect(x0, y0, l, a);
    if (!simulado && video.readyState >= 2) { ctx.save(); ctx.translate(x0 + l, y0); ctx.scale(-1, 1); ctx.drawImage(video, 0, 0, l, a); ctx.restore(); ctx.fillStyle = "rgba(20,31,60,.35)"; ctx.fillRect(x0, y0, l, a); }
    if (!soMovimento) q.gente.forEach((g, m) => {
      const larga = asp / n, cx = larga * (m + 0.5), pronto = estado === "lendo" && g.visto && !g.falta?.v, cor = pronto ? "#5ed3b8" : "#ffffff";
      if (m) { ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fillRect(x0 + (l * m) / n - 1, y0, 2, a); }
      if (d.detector === "rosto" && !pronto) { ctx.lineWidth = u * 0.18; ctx.strokeStyle = cor; bola(ctx, X(cx), Y(0.47), a * Math.min(0.24, larga * 0.36), a * Math.min(0.32, larga * 0.48)); ctx.stroke(); }
      else if (d.detector === "corpo") {
        const t = espacoDaMarca("corpo", larga, g.sentado);
        if (!pronto) contorno(ctx, rascunho, esqueleto(g.sentado ? [-28, -8, 28, 8, -3, -3, 3, 3] : PARADO), { x: X(cx), y: Y(g.sentado ? 0.36 + 1.45 * t : 0.94 - 1.72 * t), s: t * a }, cor);
      }
      if (simulado && g.visto && g.cru) {
        if (d.detector === "corpo") boneco(ctx, normalizar(g.cru.pontos, g.cru.corpo), { x: X(g.cru.corpo.x), y: Y(g.cru.corpo.y), s: g.cru.corpo.t * a, cor: g.cor, sombra: false, agora: q.agora });
        else cabeca(ctx, g.cru.canais, { x: X(cx), y: Y(0.47), r: a * Math.min(0.2, larga * 0.3), cor: g.cor });
      }
      if (d.detector === "corpo" && g.pontos && estado === "lendo") {
        ctx.lineWidth = u * 0.16; ctx.lineCap = "round"; ctx.strokeStyle = ctx.fillStyle = g.cor;
        for (const [i, k] of RISCOS) if (g.pontos[i].v >= 0.5 && g.pontos[k].v >= 0.5) { ctx.beginPath(); ctx.moveTo(X(g.pontos[i].x), Y(g.pontos[i].y)); ctx.lineTo(X(g.pontos[k].x), Y(g.pontos[k].y)); ctx.stroke(); }
        for (const k of new Set([P.nariz, ...RISCOS.flat()])) if (g.pontos[k].v >= 0.5) { bola(ctx, X(g.pontos[k].x), Y(g.pontos[k].y), u * 0.22); ctx.fill(); }
      }
      const travado = estado === "lendo" && g.visto && g.vez > 0;
      if (travado) { // a moldura e o nome dizem à família quem a câmera escolheu
        const c = g.cru.corpo, face = d.detector === "rosto", lado = c.t * (face ? 0.75 : 0.95), y1 = Math.max(0.01, c.y - c.t * (face ? 0.95 : 1.95)), y2 = Math.min(0.99, c.y + c.t * (face ? 0.85 : 1.9));
        const pulso = Math.max(0, 1 - (performance.now() - (g.achado ?? 0)) / 500) * u * 0.6;
        cantos(ctx, X(c.x - lado) - pulso, Y(y1) - pulso, (X(c.x + lado) - X(c.x - lado)) + pulso * 2, (y2 - y1) * a + pulso * 2, u * 0.7);
        ctx.lineWidth = u * 0.28; ctx.strokeStyle = g.cor; ctx.stroke();
        texto(ctx, "Te achei!", X(c.x), Math.max(y0 + u * 0.8, Y(y1) - u * 0.75), u, tom(g.cor, 0.3), { largura: (l / n) * 0.94 });
      }
      texto(ctx, (n > 1 ? `${m + 1}  ` : "") + g.nome + (g.sentado ? " (sentado)" : ""), X(cx), y0 + a - u * 0.8, u * 0.95, pronto ? "#5ed3b8" : tom(g.cor, 0.3), { largura: (l / n) * 0.94 });
    });
    if (soMovimento && simulado) for (const g of q.gente) if (g.cru) boneco(ctx, normalizar(g.cru.pontos, g.cru.corpo), { x: X(g.cru.corpo.x), y: Y(g.cru.corpo.y), s: g.cru.corpo.t * a, cor: g.cor, sombra: false, agora: q.agora });
    ctx.restore();
    if (soMovimento) {
      const abre = estado !== "lendo";
      texto(ctx, abre ? "Libere a câmera, por favor" : luzFraca ? "Está escuro: acendam a luz" : resposta ? "Tudo certo!" : "Todo mundo na imagem!", W / 2, u * 1.15, u * 1.6, COR.amarelo, { largura: W * 0.94 });
      texto(ctx, abre ? "O navegador vai perguntar" : "Afastem até caber a turma toda, com espaço para dançar", W / 2, u * 2.75, u * 1.05, COR.branco, { largura: W * 0.94 });
      if (!abre && falta > 0) texto(ctx, String(Math.ceil(falta)), W / 2, y0 + a * 0.5, u * 4.6, COR.branco);
      return;
    }
    const essenciais = q.gente.slice(0, cena.essenciais ?? 9), quem = essenciais.find((g) => g.falta?.v), motivo = quem && FALTA[quem.falta.v];
    let [frase, ajuda] = estado === "abrindo" ? ["Libere a câmera, por favor", "O navegador vai perguntar"] : estado === "carregando" ? ["Acordando o leitor de movimento...", "Vá para o seu lugar, dentro do contorno"]
      : resposta?.turno === d.turno ? ["Tudo certo!", "Já vai começar"] : falta < 5 ? ["Isso! Não saia daí", "Começa já"] : luzFraca ? ["Está escuro", "Acenda a luz"]
      : quem?.falta.v === "parado" && d.detector === "rosto" ? [n > 1 ? `${quem.nome}: estou vendo você!` : "Estou vendo você!", "Fique paradinho, olhando para a câmera"]
      : motivo ? [n > 1 ? `${quem.nome}: ${motivo[0].charAt(0).toLowerCase()}${motivo[0].slice(1)}` : motivo[0], motivo[1]] : ["Isso! Não saia daí", ""];
    if (estado === "lendo" && quem?.falta.v === "quadril" && falta >= 5 && d.senta) ajuda = api.palco ? `${ajuda}, ou toque em "Jogar sentado" no celular` : 'Vá para trás, ou "Jogar sentado"';
    texto(ctx, frase, W / 2, u * 1.15, u * 1.6, COR.amarelo, { largura: W * 0.94 });
    texto(ctx, ajuda, W / 2, u * 2.75, u * 1.05, COR.branco, { largura: W * 0.94 });
    // O número fica ao lado do espelho, ou embaixo, quando cabe: no meio ele tampa quem a câmera acabou de achar.
    const beira = x0 > u * 4.5, pe = H - y0 - a > u * 6;
    if (falta < 5 && falta > 0) texto(ctx, String(Math.ceil(falta)), beira ? x0 / 2 : W / 2, !beira && pe ? y0 + a + u * 3 : y0 + a * 0.4, u * 4.6, COR.branco);
  }

  // Na tela grande, conta aos celulares o que está acontecendo. Só palavras de uma lista curta.
  let contado = "", contadoEm = -Infinity;
  function contar(g, m) {
    if (!api.palco || !vivo) return;
    const v = { turno: d.turno, g, m }, chave = JSON.stringify(v);
    if (chave === contado || (g !== "escondida" && performance.now() - contadoEm < 500)) return;
    contado = chave; contadoEm = performance.now(); api.enviar("situacao", v);
  }
  // Aba escondida ou coberta: o navegador congela a câmera e o desenho. Isto ainda sai.
  const aoEsconder = () => { if (document.hidden) contar("escondida", []); else if (d.fase !== "calibrar") contar("lendo", []); };
  document.addEventListener("visibilitychange", aoEsconder);

  /** A pessoa como fundo do jogo: a imagem da câmera, espelhada, e a conta que leva um ponto lido até a tela. */
  function vista() {
    const asp = proporcao(), inteira = Math.min(HT, W / asp), toda = Math.max(HT, W / asp);
    const a = Math.min(toda, inteira * 1.35), l = a * asp, fx = (W - l) / 2, fy = (HT - a) / 2 - topo; // enche a janela; corta só um pouco das beiradas
    const lv = Math.min(W, l), x0 = (W - lv) / 2;
    return { a, x0, l: lv, fx, fy, inteiro: l, X: (x) => fx + x * a, Y: (y) => fy + y * a, de: (x0 - fx) / a, ate: (x0 + lv - fx) / a };
  }
  function desenharFundo() {
    const v = q.v;
    if (!simulado && (v.inteiro < W - 1 || v.a < HT - 1)) { // sobrou beirada: a própria imagem, bem borrada, em vez de uma faixa vazia
      borrao.width = 24; borrao.height = 14; borrao.getContext("2d").drawImage(video, 0, 0, 24, 14);
      ctx.save(); ctx.translate(W, -topo); ctx.scale(-1, 1); ctx.drawImage(borrao, 0, 0, W, HT); ctx.restore(); ctx.fillStyle = "rgba(20,31,60,.5)"; ctx.fillRect(0, -topo, W, HT);
    }
    ctx.fillStyle = COR.cartao; ctx.fillRect(v.fx, v.fy, v.inteiro, v.a);
    if (!simulado) { ctx.save(); ctx.translate(v.fx + v.inteiro, v.fy); ctx.scale(-1, 1); ctx.drawImage(video, 0, 0, v.inteiro, v.a); ctx.restore(); }
    else for (const g of q.gente) if (g.cru) boneco(ctx, normalizar(g.cru.pontos, g.cru.corpo), { x: v.X(g.cru.corpo.x), y: v.Y(g.cru.corpo.y), s: g.cru.corpo.t * v.a, cor: g.cor, apagado: !g.visto, sombra: false, agora: q.agora });
    if (simulado) for (const p of q.outros ?? []) { const c = espelhar(p.pontos, 16 / 9), k = medirCorpo(c); boneco(ctx, normalizar(c, k), { x: v.X(k.x), y: v.Y(k.y), s: k.t * v.a, cor: "#8b93ad", sombra: false, agora: q.agora }); }
    ctx.fillStyle = "rgba(20,31,60,.18)"; ctx.fillRect(v.fx, v.fy, v.inteiro, v.a);
    // Uma setinha da cor do jogador sobre a cabeça: a sala toda vê quem a câmera está seguindo.
    if (!soMovimento) for (const g of q.gente) if (g.visto && g.cru?.pontos) {
      const c = g.cru, n = c.pontos[P.nariz], x = v.X(n.x), y = v.Y(n.y - c.corpo.t * 0.55), s = q.u * 0.55;
      ctx.beginPath(); ctx.moveTo(x - s, y - s * 1.2); ctx.lineTo(x + s, y - s * 1.2); ctx.lineTo(x, y); ctx.closePath(); ctx.lineJoin = "round"; ctx.lineWidth = s * 0.35; ctx.strokeStyle = "#fff"; ctx.stroke(); ctx.fillStyle = g.cor; ctx.fill();
    }
  }

  /** O dono sumiu: a vaga é dele, e a tela chama por ele em vez de pegar outra pessoa. */
  function chamar() {
    if (soMovimento || estado !== "lendo") return;
    const n = q.gente.length, u = q.u;
    q.gente.forEach((g, i) => {
      if (g.visto) return;
      const o = cena.onde?.(q, W, H, i) ?? (q.v ? { x: q.v.x0 + (q.v.l * (i + 0.5)) / n, y: H * 0.45, l: q.v.l / n } : { x: (W * (i + 0.5)) / n, y: H * 0.45, l: W / n });
      const l = Math.min(o.l * 0.96, u * 13), a = u * 4;
      cantos(ctx, o.x - l / 2, o.y - a / 2, l, a, u * 0.8); ctx.fillStyle = "rgba(16,20,48,.82)"; ctx.fill(); ctx.lineWidth = u * 0.16; ctx.strokeStyle = g.cor; ctx.stroke();
      texto(ctx, n > 1 ? `${g.nome}, cadê você?` : "Cadê você?", o.x, o.y - u * 0.75, u * 1.35, COR.amarelo, { largura: l * 0.92 });
      texto(ctx, !g.chama ? "Volte para a marca" : d.detector === "rosto" ? "Volte e abra a boca" : "Volte e levante a mão", o.x, o.y + u * 0.85, u * 1.05, COR.branco, { largura: l * 0.92 });
    });
  }

  function laco() {
    if (!vivo) return;
    quadro = requestAnimationFrame(laco);
    if (performance.now() - mediu > 250) { mediu = performance.now(); medir(); } // botões e título aparecem e somem
    if (d.fase === "calibrar" && estado !== "erro") contar(estado !== "lendo" ? estado : luzFraca ? "escuro" : "lendo", estado === "lendo" && !soMovimento ? q.gente.map((g) => g.falta?.v ?? (g.visto ? null : d.detector === "rosto" ? "rosto" : "ninguem")) : []);
    const z = tela.width / W;
    ctx.setTransform(z, 0, 0, z, 0, topo * z);
    ctx.fillStyle = COR.fundo; ctx.fillRect(0, -topo, W, HT);
    q.agora = api.agora();
    q.v = cena.fundo && (simulado || video.readyState >= 2) ? vista() : null;
    if (!q.gente.length || estado === "erro") return;
    const calibra = d.fase === "calibrar" || estado !== "lendo";
    // No jogo só aparecem bonecos: um espelho pequeno no canto deixa a pessoa se ver e se achar.
    caixa.classList.toggle("cam-jogando", !calibra); // no jogo, o botão de tela cheia vira só o desenho
    video.hidden = calibra || simulado || !!q.v || !video.srcObject;
    if (calibra) return desenharCalibracao();
    if (q.v) desenharFundo();
    if (cena.fundo && !q.v) return;
    cena.desenhar(ctx, W, H, q);
    if (d.fase !== "fim") chamar();
  }

  function musica() {
    const m = cena.musica?.(d), chave = m ? m.join() : "";
    if (chave === tocando) return;
    tocando = chave;
    if (m) api.musica.tocar(...m); else api.musica.parar();
  }

  const olheiro = new ResizeObserver(medir);
  olheiro.observe(raiz);
  novaTurma(); medir(); musica(); abrir(); laco(); aoEsconder();
  return {
    atualizar(novos) {
      const antes = d;
      d = q.d = novos;
      if (d.torcida > torcida && performance.now() - palmas > 3000) { palmas = performance.now(); api.som("aplauso"); }
      torcida = d.torcida;
      const trocouJeito = String(d.sentados) !== String(antes.sentados);
      if (trocouJeito) turnoCalibrado = 0; // sentou ou levantou: mede de novo
      if (d.turno !== antes.turno || d.lugares.join() !== antes.lugares.join() || trocouJeito) {
        novaTurma(); calibragem = null; resposta = null; falta = 5;
        if (d.lugares.length !== antes.lugares.length && !soMovimento) abrir(); // o motor é aberto para um número certo de pessoas
      }
      musica();
    },
    desmontar() {
      vivo = false;
      document.removeEventListener("visibilitychange", aoEsconder); document.removeEventListener("fullscreenchange", pintaCheia);
      cancelAnimationFrame(quadro); olheiro.disconnect(); leitor?.fechar();
      if (tocando) api.musica.parar();
      caixa.remove();
    },
  };
}
