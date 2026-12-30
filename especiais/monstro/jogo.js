// O aparelho é o jogo inteiro (tela cheia, seguindo o próprio monstrão); a TV, se houver, só assiste à cidade toda.
import { boneco as carinha, corDe, h } from "../../comum/h.js?v=54c78d4f9d";
import { Cena } from "./cena.js?v=54c78d4f9d";
import { CIDADES } from "./cidades.js?v=54c78d4f9d";
import { Cliente } from "./cliente.js?v=54c78d4f9d";
import { Controles } from "./controles.js?v=54c78d4f9d";
import { MONSTROS } from "./monstros.js?v=54c78d4f9d";
import { BRIGA, caidoPerto, CHEIO, criar, LIBERA, mataMata, PASSO, PRECISA, quadrasPara, quanto, SEG } from "./motor.js?v=54c78d4f9d";
import { barulho, calar } from "./som.js?v=54c78d4f9d";

const vibra = (v) => { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(v); } catch { /* iPhone não vibra */ } };
let nivelBom = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3 ? 1 : 0; // aparelho modesto já começa um degrau abaixo
const GAVETA = "bp-monstro-facil", poe = (e, t) => { if (e.textContent !== t) e.textContent = t; };

export function abrir(raiz, dados, api) {
  const eu = dados.eu, jogo = eu >= 0, { gente } = dados, cores = gente.map((g) => corDe(g.boneco));
  const tela = h("canvas", { class: "mon-tela", "aria-label": jogo ? "A cidade. Arraste o dedo para andar." : "A cidade inteira" });
  const tempo = h("b", { class: "mon-tempo" }), pontos = h("b", { class: "mon-pontos" }), nivelT = h("span"), nivelB = h("i"), nivel = h("div", { class: "mon-nivel" }, nivelT, nivelB), alto = h("div", { class: "mon-alto" }, h("div", {}, tempo, pontos), nivel);
  const vidaT = h("span"), vidaB = h("i"), lata = h("div", { class: "mon-lata", hidden: true }, vidaT, vidaB), lado = h("ol", { class: "mon-lado" }), aviso = h("div", { class: "mon-aviso", role: "status", hidden: true }), conta = h("div", { class: "mon-conta", hidden: true }), seta = h("div", { class: "mon-seta", hidden: true, "aria-hidden": "true" }, h("i"), h("b", {}, "🤖"));
  const volta = h("div", { class: "mon-volta", hidden: true }), escolha = h("section", { class: "mon-escolha", hidden: true }), problema = h("div", { class: "mon-sem3d", role: "alert", hidden: true });
  const fecha = h("button", { type: "button", class: "mon-acaba", "aria-label": "Acabar", hidden: true, onclick: () => { menu.hidden = !menu.hidden; } }, "🏁");
  const bOlho = h("button", { type: "button", class: "mon-acaba mon-olho", "aria-label": "Ver outro monstrão", hidden: true, onclick: () => trocarOlho() }, "👁️");
  const menu = h("div", { class: "mon-menu", role: "group", hidden: true }, h("b", {}, "Acabar o jogo agora?"), h("button", { type: "button", class: "bt", onclick: () => { menu.hidden = true; api.enviar("acabar"); } }, "Acabar e ver os pontos"), h("button", { type: "button", class: "bt forte", onclick: () => { menu.hidden = true; } }, "Continuar jogando"));
  raiz.append(tela, alto, lata, lado, aviso, conta, seta, volta, escolha, problema, fecha, bOlho, menu); raiz.style.setProperty("--cor", jogo ? cores[eu] : "#ffd23d");
  let cliente = null, cena = null, controles = null, vivo = true, ultimo = 0, quadros = [], amostra = null, avisoAte = 0, contaEra = null, ladoEra = "", paineis = 0, quadrosMs = [], fotos = null, cheioEra = false, escolhaEra = "", escolhido = false, boingEm = -1e9, coroaEra = -1, olho = -1, liberou = false;

  // ---------- 3D ----------
  const problemaCom = (t, s, b) => { problema.replaceChildren(h("b", {}, t), h("span", {}, s), h("button", { type: "button", class: "bt forte", onclick: () => location.reload() }, b)); problema.hidden = false; };
  const semente = () => ({ cidade: dados.cidade, semente: dados.serie, lado: quadrasPara(gente.length), mons: dados.mons, facil: gente.map(() => false), juntos: false, dura: 0, lugar: gente.map((_, i) => i) });
  function vestir() { cena?.turma(gente.map((g, i) => ({ mon: dados.mons[i], cor: cores[i], nome: i === eu ? null : g.nome }))); }
  try { cena = new Cena(tela, { tv: !jogo, nivel: nivelBom }); fotos = cena.retratos(); } catch (e) { console.warn("monstro: sem 3D", String(e?.message ?? e)); cena = null; problemaCom("Este aparelho não abriu o 3D", "Feche outras abas ou jogos e tente de novo. Se não der, entre na sala por outro navegador.", "Tentar de novo"); }
  const perdeu = (ev) => { ev.preventDefault(); if (vivo) problemaCom("O desenho parou", "O aparelho precisou da memória. O jogo continua na sala.", "Voltar ao jogo"); }; tela.addEventListener("webglcontextlost", perdeu);
  const vigia = new ResizeObserver(() => { const r = tela.getBoundingClientRect(); if (r.width > 2) cena?.medir(r.width, r.height); }); vigia.observe(tela);

  // ---------- o que acontece vira som, tremida e aviso ----------
  const avisar = (texto, ms = 1700, classe = "") => { aviso.textContent = texto; aviso.className = "mon-aviso " + classe; aviso.hidden = false; avisoAte = performance.now() + ms; };
  const perto = (i) => { if (!jogo) return 0.4; const de = olho < 0 ? eu : olho; if (i === de) return 1; const a = cliente.pos[i], b = cliente.pos[de]; return a && b ? Math.max(0, 1 - Math.hypot(a.x - b.x, a.z - b.z) / 34) * 0.5 : 0; };
  const SO_CERTO = new Set(["cresce", "ko", "volta", "nasce", "chefeCaiu", "golpe", "tromba", "caiu", "fim", "mira", "ergueu"]);

  // ---------- quem saiu do mata-mata: assiste seguindo outro monstrão e levanta prédios ----------
  const mata = () => !!cliente && mataMata(cliente.visto), saiu = () => jogo && !!cliente?.certo?.j[eu].saiu, vivos = (w) => w.j.flatMap((q, i) => (q.vivo ? [i] : []));
  let algoz = -1; // quem me desmontou, ou quem desmontou quem eu via
  function trocarOlho() { const l = vivos(cliente.visto); if (l.length) olho = l[(l.indexOf(olho) + 1) % l.length]; }
  function assistir() { // a cada quadro, depois que saí
    if (controles) { controles.soltar(); controles = null; raiz.classList.add("mon-saiu"); } const w = cliente.certo; if (olho < 0 || !w.j[olho].vivo) { const l = vivos(w); olho = w.j[algoz]?.vivo ? algoz : l.find((i) => gente[i].id) ?? l[0] ?? (olho < 0 ? eu : olho); }
  }
  tela.addEventListener("pointerdown", (ev) => {
    if (!saiu() || !cena || dados.fase !== "corrida") return; ev.preventDefault(); const w = cliente.certo; if (w.passo < w.j[eu].volta) return; const r = tela.getBoundingClientRect(), [x, z] = cena.noChao(ev.clientX - r.left, ev.clientY - r.top), o = caidoPerto(w, x, z);
    if (o < 0) return avisar("Toque onde um prédio já caiu.", 1300); cliente.jogar(o); vibra(15);
  });
  function aoVisto(e, w) { // o que é visto na hora: pancada, andar que cai, sopro
    if (SO_CERTO.has(e.t)) return; cena?.evento(e, w, olho < 0 ? eu : olho, cliente.pos); const v = perto(e.i), meu = e.i === eu && jogo;
    if (e.t === "soco") { barulho(e.j >= 0 ? "bate" : e.j === -2 ? "lata" : "soco", v); if (jogo && e.j === eu) { barulho("bate", 0.8); vibra(25); } } else if (e.t === "andar") { barulho(cliente.visto.mapa.t[e.o] ? "andar" : "miudo", v); if (meu && e.foi) vibra(12); } else if (e.t === "sopro") { barulho("sopro", v); if (meu) vibra([30, 20, 60]); }
    else if (e.t === "boing" && meu) { barulho("boing"); if (performance.now() - boingEm > 2500) { boingEm = performance.now(); avisar(`Esse pede tamanho ${e.n}. Cresça mais!`, 1500); } }
  }
  function aoCerto(e, w) {
    if (!SO_CERTO.has(e.t)) return; cena?.evento(e, w, olho < 0 || e.i === eu ? eu : olho, cliente.pos); const v = perto(e.i ?? eu), meu = e.i === eu && jogo;
    if (e.t === "ergueu") barulho("volta", meu ? 1 : 0.3); else if (e.t === "caiu") barulho("caiu", w.mapa.t[e.o] > 1 ? v : 0); else if (e.t === "cresce") { barulho("cresce", meu ? 1 : 0); if (meu) avisar(e.n === BRIGA && !w.b ? `Tamanho ${e.n}! Agora dá para trombar.` : `Tamanho ${e.n}!`, 1500, "bom"); }
    else if (e.t === "tromba") { const m = jogo && (e.i === eu || e.j === eu); barulho("tromba", m ? 1 : v); if (m) vibra(45); } else if (e.t === "mira") barulho("mira", 0.7); else if (e.t === "golpe") { barulho("golpe", 0.9); vibra(40); }
    else if (e.t === "ko") { if (meu || e.i === olho) algoz = e.de; barulho("ko", meu || e.de === eu ? 1 : v); if (meu) { vibra([90, 50, 90]); avisar(e.de >= 0 ? `${gente[e.de].nome} desmontou você!${mata() ? " Você está fora." : ""}` : "O robozão desmontou você!", 2000, "ruim"); } else if (e.de === eu && jogo) avisar(`Você desmontou ${gente[e.i].nome}! +${e.g}`, 1700, "bom"); else if (!jogo || mata()) avisar(e.de >= 0 ? `${gente[e.de].nome} desmontou ${gente[e.i].nome}!` : `O robozão desmontou ${gente[e.i].nome}!`, 1700); }
    else if (e.t === "volta") barulho("volta", meu ? 1 : 0); else if (e.t === "chefeCaiu") { api.som("fim", 0.8); avisar("O robozão desmontou! Vitória!", 4000, "bom"); }
    else if (e.t === "fim" && !w.b?.hp && !w.b) { api.som("fim", 0.7); avisar(w.cfg.dura ? "Acabou o tempo!" : "Chegaram à meta!", 4000, "bom"); } else if (e.t === "fim" && w.b?.hp > 0) avisar("Acabou o tempo!", 4000);
  }

  // ---------- as fases ----------
  function arrumar() {
    const andando = dados.fase !== "escolha" && !!dados.cfg; vestir(); raiz.dataset.fase = dados.fase; escolha.hidden = andando;
    if (andando && cliente?.r !== dados.serie) {
      cliente = new Cliente({ cfg: dados.cfg, r: dados.serie, eu, t0: dados.t0, agora: api.agora, enviar: api.enviar, aoCerto, aoVisto }); amostra = null; olho = algoz = -1; liberou = false; raiz.classList.remove("mon-saiu"); cliente.pedir(); cena?.cidade(cliente.visto.mapa); if (cena) { cena.painel = jogo ? [0, 0] : [0.09, 0]; cena.pronta = false; }
      if (jogo && !controles) { controles = new Controles(raiz, tela, (d) => cliente?.virar(d), () => { const q = cliente?.visto.j[eu]; if (q && q.folego < CHEIO && cliente.tempo > 0) { controles.bt.classList.remove("nega"); void controles.bt.offsetWidth; controles.bt.classList.add("nega"); return; } cliente?.soprar(); }); }
      const ms = Math.max(1500, dados.t0 - api.agora() + 1800); if (jogo && dados.fase === "contagem") avisar(dados.juntos ? "Cresça e derrube o robozão!" : mata() ? "Encoste nos prédios para crescer. 💥 Mata-mata: quem desmonta sai!" : "Encoste nos prédios para derrubar!", ms, "regra");
    } else if (cliente && andando) cliente.t0 = dados.t0;
    if (!andando) { if (!amostra) { amostra = criar(semente()); cena?.cidade(amostra.mapa); const Q = CIDADES[dados.cidade]; for (const q of amostra.j) { q.x = 0; q.z = Q.quadra / 2 + Q.rua / 2; } } mostrarEscolha(); }
    fecha.hidden = !dados.chefe || dados.fase !== "corrida"; if (fecha.hidden) menu.hidden = true;
  }
  function mostrarEscolha() {
    const C = CIDADES[dados.cidade], meu = jogo ? dados.mons[eu] : -1, id = jogo ? gente[eu].id : null, pronto = jogo && dados.prontos.includes(id), chave = JSON.stringify([dados.mons, dados.prontos, dados.facil, dados.chefe]); if (chave === escolhaEra) return; escolhaEra = chave; const falta = gente.filter((g) => g.id && !dados.prontos.includes(g.id)).length;
    if (!jogo) { escolha.replaceChildren(h("h2", {}, `${C.emoji} ${C.nome}`), h("p", {}, dados.juntos ? "Todos juntos contra o robozão" : "Escolham os monstrões no aparelho"), h("ul", { class: "mon-turma" }, gente.map((g, i) => h("li", { class: g.id && !dados.prontos.includes(g.id) ? "" : "ok" }, retrato(dados.mons[i]), h("b", {}, g.nome), h("small", {}, MONSTROS[dados.mons[i]].nome))))); return; }
    const M = MONSTROS[meu], ocupado = (k) => { const d = dados.mons.indexOf(k); return d >= 0 && d !== eu && gente[d].id && dados.prontos.includes(gente[d].id) ? gente[d].nome : null; };
    escolha.replaceChildren(
      h("div", { class: "mon-onde" }, `${C.emoji} ${C.nome}`),
      h("div", { class: "mon-painel" }, h("div", { class: "mon-ficha" }, h("h2", {}, M.nome), h("p", {}, "💪 " + M.jeitoDiz), h("p", {}, `💨 ${M.sopro.nome}: ${M.soproDiz.toLowerCase()}`)),
        h("div", { class: "mon-grade", role: "group", "aria-label": "Escolha o seu monstrão" }, MONSTROS.map((q, k) => { const de = ocupado(k); return h("button", { type: "button", class: k === meu ? "marcada" : "", disabled: !!de, "aria-pressed": String(k === meu), "aria-label": q.nome + (de ? ", é de " + de : ""), onclick: () => { if (k !== meu) { escolhido = true; api.enviar("monstro", k); } } }, retrato(k), de && h("small", {}, de)); })),
        h("div", { class: "mon-pe" }, !dados.facilDeTodos && h("button", { type: "button", class: "bt mon-facil", "aria-pressed": String(dados.facil), onclick: () => { try { localStorage.setItem(GAVETA, dados.facil ? "0" : "1"); } catch { /* navegação privada */ } api.enviar("facil", !dados.facil); } }, dados.facil ? "🐢 Fácil: ligado" : "🐢 Fácil: desligado"),
          h("button", { type: "button", class: "bt forte mon-pronto", disabled: pronto, onclick: () => api.enviar("pronto") }, pronto ? (falta ? `Esperando ${falta}` : "Vamos!") : "Pronto!"), dados.chefe && pronto && falta > 0 && h("button", { type: "button", class: "bt forte", onclick: () => api.enviar("seguir") }, "Começar já ▶"))));
  }
  function retrato(k) { const c = h("canvas", { width: 150, height: 150, "aria-hidden": "true" }); if (fotos) c.getContext("2d").drawImage(fotos[k], 0, 0); return c; }
  if (jogo && dados.fase === "escolha" && !dados.facil && !dados.facilDeTodos) try { if (localStorage.getItem(GAVETA) === "1") api.enviar("facil", true); } catch { /* navegação privada */ }

  // ---------- os números na tela ----------
  function painel(w) {
    const cfg = w.cfg, resta = cfg.dura ? Math.max(0, Math.ceil((cfg.dura - Math.max(0, cliente.tempo)) / SEG)) : null; const mm = mata(), turma = mm ? `👥 ${vivos(w).length}` : ""; poe(tempo, mm && resta === null ? turma : resta === null ? (w.b ? "Sem tempo" : `Meta ${quanto(w)}%`) : `${Math.floor(resta / 60)}:${String(resta % 60).padStart(2, "0")}${mm ? " " + turma : ""}`); if (mm && !liberou && w.passo >= LIBERA) { liberou = true; avisar("💥 Agora todos brigam, de qualquer tamanho!", 3000, "ruim"); } tempo.classList.toggle("alerta", resta !== null && resta <= 10 && cliente.tempo > 0);
    const ordem = w.j.map((_, i) => i).sort((a, b) => (w.j[b].saiu || 1e9) - (w.j[a].saiu || 1e9) || w.j[b].pontos - w.j[a].pontos || a - b);
    if (jogo) {
      const q = w.j[eu]; poe(pontos, `🧱 ${q.pontos}`); poe(nivelT, q.nv >= PRECISA.length ? "Tamanho máximo" : `Tamanho ${q.nv}`); const de = PRECISA[q.nv - 1], ate = PRECISA[q.nv]; nivelB.style.width = (ate ? Math.min(100, ((q.massa - de) * 100) / (ate - de)) : 100) + "%";
      const cheio = q.folego >= CHEIO; if (controles) { controles.bt.style.setProperty("--f", q.folego + "%"); controles.bt.classList.toggle("cheio", cheio); } if (cheio && !cheioEra) { barulho("cheio"); } cheioEra = cheio; volta.hidden = !!q.vivo || (mm && !saiu()); /* no mata-mata, só quando a sala confirma */ if (!q.vivo) { const s = Math.ceil((q.volta - w.passo) / SEG); poe(volta, !mm ? `Voltando em ${Math.max(1, s)}` : s > 0 ? `Você está fora. Próximo prédio em ${s}` : "Você está fora. Toque onde um prédio caiu para ele voltar!"); } bOlho.hidden = !saiu() || dados.fase !== "corrida" || vivos(w).length < 2;
    }
    if (w.b) { lata.hidden = false; const f = Math.max(0, (w.b.hp * 100) / w.b.max); poe(vidaT, `🤖 Robozão ${Math.ceil(f)}%`); vidaB.style.width = f + "%"; }
    if (!w.b && ordem[0] !== coroaEra && w.j[ordem[0]].pontos > 30) { if (jogo && !mm && ordem[0] === eu && coroaEra >= 0) avisar("👑 Você passou na frente!", 1500, "bom"); coroaEra = ordem[0]; }
    const mostra = jogo ? [...new Set([...ordem.slice(0, 3), eu])] : ordem, ch = JSON.stringify(mostra.map((i) => [i, w.j[i].pontos, w.j[i].nv, w.j[i].saiu, ordem.indexOf(i)])); if (ch !== ladoEra) { ladoEra = ch; lado.replaceChildren(...mostra.map((i) => { const li = h("li", { class: i === eu ? "minha" : "" }, h("i", {}, String(ordem.indexOf(i) + 1)), jogo ? null : carinha(gente[i].boneco), h("span", {}, i === eu ? "Você" : gente[i].nome), h("b", {}, w.j[i].saiu ? "fora" : String(w.j[i].pontos))); li.style.setProperty("--cor", cores[i]); return li; })); }
  }
  /** O robozão fora da tela: uma seta na beirada diz para que lado ele está. */
  function apontar(w) { const b = w.b; if (!b || b.hp <= 0 || !jogo || !w.j[eu].vivo) { seta.hidden = true; return; } const [x, y] = cena.naTela(b.x, b.z), m = Math.max(Math.abs(x), Math.abs(y)); seta.hidden = m < 0.95; if (seta.hidden) return; seta.style.left = 50 + (x / m) * 41 + "%"; seta.style.top = `max(${50 + (y / m) * 30}%, calc(var(--al) + ${Math.abs(x / m) > 0.35 ? 8.2 : 3.6}rem))`; /* nunca em cima do placar */ seta.firstChild.style.transform = `rotate(${Math.atan2(y * tela.clientHeight, x * tela.clientWidth)}rad)`; }
  function nitidez(dt) { quadros.push(dt); if (quadros.length < 60) return; const m = [...quadros].sort((a, b) => a - b)[30]; quadros = []; if (m > 23 && document.visibilityState === "visible" && cena?.baixar()) nivelBom = cena.nivel; }
  function quadro(em) {
    if (!vivo) return; requestAnimationFrame(quadro); const dt = Math.min(250, em - (ultimo || em)); ultimo = em; if (!cena || document.hidden) return; const t0 = performance.now();
    if (cliente) {
      if (saiu()) assistir(); controles?.olharControle(); cliente.quadro(dt); const t = cliente.tempo, falta = Math.ceil((-t * PASSO) / 1000), c = falta > 0 ? (falta <= 3 ? String(falta) : "") : t < 16 ? "Já!" : ""; if (c !== contaEra) { contaEra = c; poe(conta, c); conta.hidden = !c; if (c) barulho(c === "Já!" ? "vai" : "conta"); }
      const w = cliente.visto; cena.quadro({ w, pos: cliente.pos, frac: cliente.fracao, dt: dt / 1000, tempo: em / 1000, eu: olho < 0 ? eu : olho }); apontar(w); if (em - paineis > 100) { paineis = em; painel(w); }
    } else if (amostra) { const deitado = tela.clientWidth > tela.clientHeight; cena.painel = jogo ? (deitado ? [0.24, 0] : [0, 0.25]) : [0, 0]; cena.quadro({ w: amostra, pos: amostra.j, dt: dt / 1000, tempo: em / 1000, eu, mostra: jogo ? eu : -1 }); }
    if (avisoAte && em > avisoAte) { aviso.hidden = true; avisoAte = 0; } quadrosMs.push(performance.now() - t0); if (quadrosMs.length > 120) quadrosMs.shift(); if (dt < 240) nitidez(dt);
  }
  const chegou = ({ detail }) => { if (cliente) cliente.chegou(detail); };
  addEventListener("bp-vivo", chegou); arrumar(); requestAnimationFrame(quadro);
  // Para as provas medirem de fora (testes e ferramentas): nada aqui muda o jogo.
  raiz.prova = () => ({ fase: dados.fase, serie: dados.serie, cidade: dados.cidade, eu, olho, passo: cliente?.certo?.passo, visto: cliente?.visto.passo, agora: cliente?.tempo, pos: cliente?.pos.map((p) => [p.x, p.z]), j: jogo && cliente ? { ...cliente.visto.j[eu] } : null, corrige: cliente?.corrige, diferentes: cliente?.diferentes, nivel: cena?.nivel, chamadas: cena?.chamadas, triangulos: cena?.tris, geos: cena?.r.info.memory.geometries, ms: quadrosMs.reduce((a, b) => a + b, 0) / (quadrosMs.length || 1), escolhido });
  raiz.mundo = () => cliente?.visto;
  return {
    atualizar(d) { const era = dados; dados = d; if (era.fase !== d.fase || era.serie !== d.serie || era.t0 !== d.t0) arrumar(); else if (d.fase === "escolha") { vestir(); mostrarEscolha(); } fecha.hidden = !d.chefe || d.fase !== "corrida"; },
    desmontar() { vivo = false; removeEventListener("bp-vivo", chegou); tela.removeEventListener("webglcontextlost", perdeu); vigia.disconnect(); controles?.soltar(); cena?.soltar(); calar(); },
  };
}
