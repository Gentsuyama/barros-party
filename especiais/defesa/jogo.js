// A partida na tela de cada um: junta o que chega da sala, os controles, o desenho em 3D, os sons e o painel. Na TV, só assiste.
import { corDe, h } from "../../comum/h.js?v=e68027fb61";
import { Cena, CONFETE } from "./cena.js?v=e68027fb61";
import { Cliente } from "./cliente.js?v=e68027fb61";
import { ajustes, Controles, guardar, temToque } from "./controles.js?v=e68027fb61";
import { ARMAS, ATIRA, MAX_NIVEL, MONSTROS, OBRAS, OFICIOS, precoMelhora, precoObra, S, SINAIS, SOPRO, vidaObra } from "./dados.js?v=e68027fb61";
import { casaDe, enxerga, lugar, meioX, meioZ, podeObra, raio } from "./mapas.js?v=e68027fb61";
import { EV } from "./mundo.js?v=e68027fb61";
import { abrirSom, fecharSom, ouvirDe, SOM } from "./som.js?v=e68027fb61";

const TIRO = ["#ff5a8f", "#ffb347", "#fff3cf", "#ffd23d", "", "#c9f0ff", "#d99a55", "#ffffff", "#e8f7ff", "#8fe05a", "#d5f2ff", "#ff5a6a", "#a87bff", "#ff8a2c", "#ffffff"];
const poe = (e, t) => { if (e.textContent !== t) e.textContent = t; }, some = (e, v) => { if (e.hidden !== v) e.hidden = v; }, volta = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const vibra = (v) => { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(v); } catch { /* iPhone não vibra */ } };
const estrelas = (n) => "★".repeat(n) + "☆".repeat(MAX_NIVEL - n);

export function abrir(raiz, dados, api) {
  const { gente, eu, ondas } = dados, joga = eu >= 0, L = lugar(dados.mapa), cores = gente.map((g) => corDe(g.boneco)), solta = []; let vivo = true, era = performance.now(), folha = null, montando = false, escolhida = 0, alvoObra = null, mirado = null, painelEm = 0, avisoEm = 0, boloEm = -9999, cadEu = 0, pedidoEm = 0, faseAntes = -1, ondaVista = -1, travou = false;
  const bt = (classe, texto, onclick, rotulo) => h("button", { type: "button", class: classe, "aria-label": rotulo, onclick }, texto);
  const tela = h("canvas", { class: "def-tela", "aria-label": "O jogo em 3D" }), mini = h("canvas", { class: "def-mini", width: L.W * 6, height: L.H * 6 }), titulo = h("strong"), sub = h("small"), barraBolo = h("i"), reserva = h("span"), chefe = h("div", { class: "def-chefe", hidden: true }, h("b"), h("p", {}, h("i")));
  const alto = h("div", { class: "def-alto" }, h("div", { class: "def-meio" }, titulo, sub), h("div", { class: "def-bolo" }, "🎂", h("p", {}, barraBolo), reserva), chefe), moedas = h("b"), estrela = h("b"), cofre = h("div", { class: "def-cofre" }, h("span", {}, "🪙 ", moedas), ...(joga ? [h("span", {}, "⭐ ", estrela)] : [])), aviso = h("div", { class: "def-aviso", hidden: true, role: "status" }), vem = h("div", { class: "def-vem", hidden: true });
  raiz.replaceChildren(tela, mini, alto, cofre, vem, aviso);
  const avisar = (t, tom = "", ms = 2200) => { poe(aviso, t); aviso.className = "def-aviso " + tom; aviso.hidden = false; avisoEm = performance.now() + ms; };
  const erro3D = h("div", { class: "def-erro", role: "alert", hidden: true }, h("b", {}, "O 3D parou neste aparelho."), h("p", {}, "Costuma voltar sozinho em alguns segundos."));
  const cena = new Cena(tela, L, gente.map((g, i) => ({ nome: g.nome, cor: cores[i] })), eu, { nivel: temToque() ? 1 : 0, aoPerder: () => { erro3D.hidden = false; }, aoVoltar: () => { erro3D.hidden = true; } }); raiz.append(erro3D);
  const cliente = new Cliente({ mapa: dados.mapa, eu, enviar: (t) => api.enviar("e", t) }), obras = new Map(), prox = gente.map(() => 0), contas = { quadros: 0, dts: [], cpu: 0, tiros: 0, acertos: 0 };

  // ---------- o painel de quem joga ----------
  let ctl = null, H = null;
  const meu = () => cliente.meu(), armaAgora = () => { const m = meu(), j = cliente.j; return !m || !j ? 0 : j.est === 2 ? SOPRO : m.a[j.mao] ?? 0; }, fase = () => cliente.estado.r ?? [0, 1, 0, 1000, 0, 0, 0, ondas], naMontagem = () => fase()[0] === 0;
  const precoAqui = (o, nv) => precoObra(o, nv, meu()?.of === 1);
  const fechar = () => { folha?.remove(); folha = null; raiz.classList.remove("com-folha"); if (ctl) ctl.parado = false; };
  const abrirFolha = (nome, fazer) => { const mesma = folha?.dataset.nome === nome; fechar(); if (mesma) return; modoMontar(false); folha = h("section", { class: "def-folha def-rola def-" + nome, "data-nome": nome, role: "dialog" }); folha.pinta = () => { const y = folha.scrollTop; folha.replaceChildren(...fazer()); folha.scrollTop = y; }; folha.pinta(); raiz.append(folha); raiz.classList.add("com-folha"); ctl.parado = true; ctl.soltarRato(); };
  const cabeca = (t, ...mais) => h("header", {}, h("b", {}, t), ...mais, bt("def-x", "×", fechar, "Fechar"));
  const chave = (rotulo, nota, liga, muda) => h("button", { type: "button", class: "def-chave" + (liga ? " ligado" : ""), "aria-pressed": String(!!liga), onclick: () => { muda(!liga); guardar(); folha?.pinta(); } }, h("span", {}, rotulo, h("small", {}, nota)), h("i", {}, liga ? "Sim" : "Não"));
  function modoMontar(v) { if (!joga || montando === v) return; if (v) fechar(); montando = v; raiz.classList.toggle("montando", v); some(H.fita, !v); ctl.bt.atira.firstChild.textContent = v ? "🔨" : "🎯"; ctl.bt.monta.firstChild.textContent = v ? "×" : "🔨"; if (v) pintarFita(true); else cena.escolher(null); }
  const loja = () => abrirFolha("loja", () => {
    const m = meu(), o = fase()[1]; if (!m) return [cabeca("Armas")];
    return [cabeca("Armas e ofício", h("span", { class: "def-tenho" }, `⭐ ${m.es}`)), h("p", { class: "def-nota" }, "Cada onda vencida dá estrelas. Você leva 3 armas: a nova troca com a que está na mão."),
      h("div", { class: "def-grade" }, ARMAS.slice(0, SOPRO).map((A, a) => { const s = m.a.indexOf(a), nv = s >= 0 ? m.nv[s] : 0, tarde = !nv && A.onda > o, custa = nv ? precoMelhora(a) : A.preco, cheia = nv >= MAX_NIVEL, da = !tarde && !cheia && m.es >= custa; return h("button", { type: "button", class: "def-item" + (nv ? " tenho" : ""), disabled: !da, onclick: () => { api.enviar("arma", a); SOM.moeda(); } }, h("span", { class: "def-emoji" }, A.emoji), h("b", {}, A.nome), h("small", {}, A.diz), h("i", {}, tarde ? `Na onda ${A.onda}` : cheia ? "★★★ No máximo" : nv ? `${estrelas(nv)} Melhorar ⭐${custa}` : `⭐ ${custa}`)); })),
      h("h3", {}, "Seu ofício"), h("p", { class: "def-nota" }, naMontagem() ? "Troque quando quiser entre as ondas." : "Dá para trocar quando a onda acabar."), h("div", { class: "def-grade larga" }, OFICIOS.map((O, k) => h("button", { type: "button", class: "def-item" + (m.of === k ? " tenho" : ""), disabled: !naMontagem() || m.of === k, onclick: () => { api.enviar("oficio", k); SOM.monta(); } }, h("span", { class: "def-emoji" }, O.emoji), h("b", {}, O.nome), h("small", {}, O.diz + " " + O.sempre), m.of === k ? h("i", {}, "É o seu") : ""))) ];
  });
  const sinais = () => abrirFolha("sinais", () => [cabeca("Avisar a turma"), h("div", { class: "def-grade" }, SINAIS.map((t, k) => bt("def-sinal", t, () => { api.enviar("sinal", k); fechar(); })))]);
  const menu = () => abrirFolha("menu", () => { const m = meu(); return [cabeca("Ajustes"),
    h("label", {}, "Velocidade de virar", h("input", { type: "range", min: 0.4, max: 2.2, step: 0.1, value: ajustes.sens, oninput: (e) => { ajustes.sens = +e.currentTarget.value; guardar(); } })),
    h("label", {}, "Tamanho dos botões", h("input", { type: "range", min: 0.8, max: 1.4, step: 0.05, value: ajustes.tam, oninput: (e) => { ajustes.tam = +e.currentTarget.value; ctl.arrumar(); guardar(); } })),
    chave("Atirar sozinho", "Mirou em um monstrinho, a arma atira.", ajustes.auto, (v) => { ajustes.auto = v; }), chave("Fácil para mim", "Mira que ajuda, mais força e menos dano.", m?.facil, (v) => { ajustes.facil = v; api.enviar("facil", v); setTimeout(() => folha?.pinta(), 250); }), chave("Ver pelos olhos", "A câmera fica no lugar dos olhos.", ajustes.primeira, (v) => { ajustes.primeira = v; }),
    h("details", {}, h("summary", {}, "Teclas do computador"), h("p", {}, "WASD anda, mouse mira, clique atira. Espaço rola, Q usa a habilidade, R recarrega, 1 a 3 troca a arma. F ou botão direito abre a montagem: roda ou números escolhem, clique monta. C armas, Z avisos, G pronto, V câmera.")),
    ...(dados.chefe ? [bt("def-acaba", "Acabar a partida", (e) => { const b = e.currentTarget; if (b.dataset.certeza) api.enviar("acabar"); else { b.dataset.certeza = 1; b.textContent = "Toque de novo para acabar"; } })] : [])]; });

  const podeAqui = () => { const a = alvoObra; return a ? cliente.estado.c.find((b) => b[0] === a.c) : null; };
  let fitaDe = "";
  function pintarFita(forca) {
    if (!montando) return; const b = podeAqui(), f = fase(), chaveFita = JSON.stringify([b, f[5], f[0], f[1], escolhida, meu()?.of]); if (!forca && chaveFita === fitaDe) return; fitaDe = chaveFita; const x = H.fita.scrollLeft;
    if (b) { const [c, o, nv, h100] = b, O = OBRAS[o], cheia = vidaObra(o, nv), falta = O.tapa && h100 * 100 < cheia - 60, conserta = O.tapa ? Math.max(1, Math.ceil(O.preco * 0.4 * (1 - Math.min(1, (h100 * 100) / cheia)))) : 0, sobe = nv < MAX_NIVEL ? precoAqui(o, nv + 1) : 0, faz = (q) => () => { api.enviar("obra", [c, q]); SOM.monta(); };
      H.fita.replaceChildren(h("div", { class: "def-aqui" }, h("div", { class: "def-obra aqui" }, h("span", { class: "def-emoji" }, O.emoji), h("b", {}, O.nome), h("small", {}, estrelas(nv))), h("button", { type: "button", class: "def-obra", disabled: !sobe || f[5] < sobe, onclick: faz(1) }, h("span", { class: "def-emoji" }, "⬆️"), h("b", {}, sobe ? "Melhorar" : "No máximo"), h("i", {}, sobe ? `🪙 ${sobe}` : "★★★")),
        ...(O.tapa ? [h("button", { type: "button", class: "def-obra", disabled: !falta || f[5] < conserta, onclick: faz(2) }, h("span", { class: "def-emoji" }, "🩹"), h("b", {}, falta ? "Consertar" : "Está inteira"), h("i", {}, falta ? `🪙 ${conserta}` : ""))] : []), h("button", { type: "button", class: "def-obra", disabled: f[0] !== 0, onclick: faz(3) }, h("span", { class: "def-emoji" }, "↩️"), h("b", {}, "Desmontar"), h("i", {}, "Devolve moedas"))), ...itens());
    } else { H.fita.replaceChildren(...itens()); H.fita.scrollLeft = x; }
    poe(H.fitaDiz, b ? OBRAS[b[1]].diz : OBRAS[escolhida].diz); if (b && !tinhaObra) H.fita.scrollLeft = 0; tinhaObra = !!b;
  }
  let tinhaObra = false;
  /** As 15 montagens, em cartões. */
  function itens() { const f = fase(); return OBRAS.map((O, o) => { const p = precoAqui(o, 1), tarde = O.onda > f[1]; return h("button", { type: "button", class: "def-obra " + O.tipo + (o === escolhida ? " ligado" : "") + (f[5] < p ? " caro" : ""), disabled: tarde, onclick: () => { escolhida = o; pintarFita(true); } }, h("span", { class: "def-emoji" }, O.emoji), h("b", {}, O.nome), h("i", {}, tarde ? `Onda ${O.onda}` : `🪙 ${p}`)); }); }
  const porQueNao = () => { const a = alvoObra, f = fase(); if (!a) return "Agora não dá."; const O = OBRAS[escolhida]; return !a.livre ? "Aqui não dá para montar." : f[5] < precoAqui(escolhida, 1) ? "Faltam moedas." : O.onda > f[1] ? `Aparece na onda ${O.onda}.` : ""; };
  function bate() { const b = podeAqui(); if (b) { const sobe = b[2] < MAX_NIVEL; if (!sobe) return avisar("Já está no máximo.", "", 1200); if (fase()[5] < precoAqui(b[1], b[2] + 1)) { SOM.nao(); return avisar("Faltam moedas para melhorar.", "ruim", 1400); } api.enviar("obra", [b[0], 1]); SOM.monta(); return; } const n = porQueNao(); if (n) { SOM.nao(); return avisar(n, "ruim", 1400); } api.enviar("monta", [alvoObra.c, escolhida]); SOM.monta(); vibra(12); }
  const pronto = () => { if (!naMontagem()) return; const m = meu(); api.enviar("pronto", !m?.pr); };
  const escolher = (d) => { const f = fase(); for (let k = 0; k < OBRAS.length; k++) { escolhida = (escolhida + d + OBRAS.length) % OBRAS.length; if (OBRAS[escolhida].onda <= f[1]) break; } pintarFita(true); H.fita.querySelectorAll('.def-obra.muro, .def-obra.torre, .def-obra.chao')[escolhida]?.scrollIntoView({ inline: "center", block: "nearest" }); };

  if (joga) {
    H = { vida: h("div", { class: "def-vida" }, h("span", {}, "❤️"), h("p", {}, h("i")), h("b")), mao: h("div", { class: "def-mao" }), slots: [0, 1, 2].map((s) => h("button", { type: "button", class: "def-slot", onclick: () => { ctl.slot = s + 1; } }, h("span"), h("small"))), balas: h("div", { class: "def-balas" }), mira: h("div", { class: "def-mira" }, h("i")), dor: h("div", { class: "def-dor" }), fita: h("div", { class: "def-fita def-rola", hidden: true }), fitaDiz: h("p", { class: "def-fita-diz" }), pronto: h("button", { type: "button", class: "def-pronto", hidden: true, onclick: pronto }), rumo: h("div", { class: "def-rumo", hidden: true }, h("i", {}, "➡️"), "🎂"), caiu: h("div", { class: "def-caiu", hidden: true }, h("b"), h("p", {}, h("i"))), prender: h("div", { class: "def-prender", hidden: true }, "Clique para mirar com o mouse"), marcas: h("div", { class: "def-marcas" }) };
    H.mao.append(...H.slots); raiz.append(H.dor, H.mira, H.marcas, H.vida, H.mao, H.balas, H.fita, H.fitaDiz, H.pronto, H.rumo, H.caiu, H.prender, h("div", { class: "def-icos" }, bt("def-ico", "🛒", () => loja(), "Armas e ofício"), bt("def-ico", "💬", () => sinais(), "Avisar a turma"), bt("def-ico", "⚙️", () => menu(), "Ajustes")));
    ctl = new Controles(raiz, tela, { loja, sinais, menu, montar: () => modoMontar(!montando), bate, pronto, montando: () => montando, olho: () => { ajustes.primeira = !ajustes.primeira; guardar(); }, preso: (v) => some(H.prender, v || ctl?.usou !== "rato" || !!folha), slot: (n) => { if (montando) { if (OBRAS[n - 1]?.onda <= fase()[1]) { escolhida = n - 1; pintarFita(true); } } else if (n < 4) ctl.slot = n; }, vizinho: (d) => { if (montando) return escolher(d); const m = meu(), j = cliente.j; if (!m || !j) return; for (let k = 1; k < 3; k++) { const s = (j.mao + d * k + 3) % 3; if (m.a[s] >= 0) { ctl.slot = s + 1; return; } } } });
    some(H.prender, ctl.toque); const som = () => abrirSom(); addEventListener("pointerdown", som); addEventListener("keydown", som); solta.push(() => { removeEventListener("pointerdown", som); removeEventListener("keydown", som); });
    const c = L.nasce[eu % L.nasce.length]; ctl.yaw = Math.atan2(meioX(L, c) - L.bx, meioZ(L, c) - L.bz + 0.01);
  } else { const som = () => abrirSom(); som(); addEventListener("pointerdown", som); solta.push(() => removeEventListener("pointerdown", som)); }

  // ---------- tiros que só se veem ----------
  function tiro(p, a, meuTiro) {
    const A = ARMAS[a], primeira = meuTiro && ajustes.primeira, de = cena.ponta(p, primeira), lugarDe = meuTiro ? null : [p.x, p.z]; SOM.tiro(a, lugarDe);
    if (A.perto) return cena.roda(p.x - Math.sin(p.yaw) * 1.2, p.z - Math.cos(p.yaw) * 1.2, 2, "#ff9ab0", 220);
    const n = Math.min(A.leque, 4); for (let k = 0; k < n; k++) {
      const g = p.yaw + (Math.random() - 0.5) * A.abre * (A.leque > 1 ? 2 : 1), dx = -Math.sin(g), dz = -Math.cos(g); let ate = raio(L, p.x, p.z, dx, dz, A.longe), m = null; if (A.area && p.pit < -0.12) ate = Math.min(ate, Math.max(2, 1.6 / Math.tan(-p.pit)));
      if (!A.fura) for (const b of cliente.bichos.values()) { const ex = b.x - p.x, ez = b.z - p.z, t = ex * dx + ez * dz; if (t > 0 && t < ate && !b.fundo && Math.abs(ex * dz - ez * dx) < MONSTROS[b.t].r + 0.25) { ate = t; m = b; } }
      const fim = [p.x + dx * ate, m ? (MONSTROS[m.t].voa ? 1.5 : MONSTROS[m.t].r) : A.area ? 0.3 : Math.max(0.2, 1.1 + Math.tan(p.pit) * ate * 0.5), p.z + dz * ate]; if (a === 7) cena.liga([de, fim], "#ffffff", 220, 0.09); else if (a === 12) { if (!m) cena.liga([de, fim], CONFETE, 150, 0.08); } else cena.voa(de, fim, a === 2 ? CONFETE[5] : TIRO[a], A.area ? 0.2 : a === 6 ? 0.22 : A.leque > 1 ? 0.09 : 0.1, a === 5 ? 18 : A.area ? 26 : 42, A.area ? 0.8 : 0);
    }
  }
  /** Quem está na mira: o de menor ângulo, dentro do alcance e sem parede no meio. */
  function mirar(l, x, z, A, facil) {
    let q = null, menor = 9; for (const b of l) { if (b.fundo || b.escondido) continue; const T = MONSTROS[b.t], ex = b.x - x, ez = b.z - z, d = Math.hypot(ex, ez); if (d > A.longe + T.r || d < 0.05) continue; const dif = volta(Math.atan2(-ex, -ez) - ctl.yaw), larg = Math.atan2(T.r + 0.3, d), f = Math.max(0, Math.abs(dif) - larg); if (f > (facil ? 0.6 : 0.2) && !(A.perto && Math.abs(dif) < 1.5)) continue; const nota = f + d * 0.006; if (nota < menor && (T.voa || enxerga(L, x, z, b.x, b.z))) { menor = nota; q = { b, dif, larg, d }; } } return q;
  }
  const lido = () => {
    const c = ctl.ler(), j = cliente.j, m = meu(), A = ARMAS[armaAgora()]; if (montando) c.b &= ~ATIRA; else if (ajustes.auto && mirado && !ctl.parado && Math.abs(mirado.dif) < mirado.larg + (m?.facil ? 0.08 : 0.02) + (A.perto ? 1.2 : 0)) c.b |= ATIRA;
    if (!ajustes.primeira && innerWidth >= innerHeight) c.yaw -= Math.atan(0.55 / Math.max(3, mirado?.d ?? 12)); // a câmera fica no ombro: o tiro vai para onde o alvo da tela aponta
    if (c.b & ATIRA && j && j.est !== 1 && fase()[0] !== 2) { const em = performance.now(); if (em >= cadEu && (j.est === 2 || (!j.rec && (!A.pente || j.pe > 0)))) { cadEu = Math.max(em - 25, cadEu) + A.cad * 1000; if (em - cadEu > A.cad * 1000) cadEu = em + A.cad * 1000; const o = cliente.onde(); contas.tiros++; tiro({ i: eu, x: o.x, z: o.z, yaw: c.yaw, pit: c.pit }, armaAgora(), true); } }
    return c;
  };

  // ---------- o que chega ----------
  const quem = (i) => (i === eu ? "Você" : gente[i]?.nome ?? "Alguém");
  function evento(a) {
    const [k, p, q, r, s, t] = a;
    if (k === EV.sai) { const x = r / 10, z = s / 10; cena.estoura(q, x, z); SOM.ploc([x, z], !!MONSTROS[q].chefe); if (t === eu && joga) { contas.acertos++; H.mira.classList.remove("vai"); void H.mira.offsetWidth; H.mira.classList.add("vai"); } if (MONSTROS[q].chefe) avisar(`${MONSTROS[q].emoji} ${MONSTROS[q].nome} estourou!`, "bom", 3000); }
    else if (k === EV.caiu) { avisar(p === eu ? "Você ficou tonto!" : `${quem(p)} caiu. Chegue perto para levantar!`, "ruim"); if (p === eu) vibra([80, 40, 80]); SOM.avisa(false); } else if (k === EV.levantou) { avisar(p === eu ? (q === eu ? "Você levantou!" : `${quem(q)} levantou você!`) : `${quem(q)} levantou ${quem(p) === "Você" ? "você" : quem(p)}!`, "bom"); SOM.avisa(true); } else if (k === EV.nuvem) { if (p === eu) avisar("Você virou nuvem! Sopre os monstrinhos até a próxima onda.", "", 4200); }
    else if (k === EV.onda) { avisar(`Onda ${p}!`, "ruim"); SOM.onda(); } else if (k === EV.venceu) { avisar(`Onda ${p} vencida! ${joga ? "Mais moedas e estrelas." : ""}`, "bom", 3500); SOM.avisa(true); cena.espalha(L.bx, 2.2, L.bz, CONFETE, 60, 6, 0.1, 1600); if (joga) vibra(40); } else if (k === EV.comido) { SOM.avisa(false); cena.tremor = 1; if (p >= 0) avisar(`Comeram o bolo! ${p ? `Ainda ${p === 1 ? "tem 1" : `têm ${p}`} de reserva.` : "Este é o último!"} A onda recomeça.`, "ruim", 5000); }
    else if (k === EV.estouro) { const x = p / 10, z = q / 10, R = r / 10; cena.roda(x, z, R, s === 92 ? "#e8a13c" : s === 90 ? "#ff5a4f" : s < 80 ? TIRO[s] || "#ffffff" : "#fff3cf", 380); cena.espalha(x, 0.4, z, s === 90 ? CONFETE : [s === 80 || s === 91 ? "#fff3cf" : TIRO[s] || "#e8a13c", "#ffffff"], s === 5 ? 6 : 12, 3.6, 0.1); if (s !== 5) SOM.estouro([x, z]); }
    else if (k === EV.habil) { const o = cena.anda[p]; if (o) { cena.roda(o.x, o.z, [9, 12, 6.5, 10, 2][q], ["#7dff9a", "#ffc83d", "#ff8a5a", "#8fd0ff", "#ffd23d"][q], 600); if (p !== eu) avisar(`${quem(p)}: ${OFICIOS[q].hab}!`, "bom", 1300); } SOM.habil(); } else if (k === EV.sinal) { balao(p, SINAIS[q]); SOM.moeda(); }
    else if (k === EV.quebrou) { const x = meioX(L, q), z = meioZ(L, q); cena.espalha(x, 0.8, z, ["#c98a4c", "#fff3da", "#7fc8ff"], 16, 4, 0.14); SOM.estouro([x, z]); } else if (k === EV.cuspe) cena.voa([p / 10, MONSTROS[t].voa ? 2 : 0.9, q / 10], [r / 10, 0.9, s / 10], t === 19 ? "#ff8a72" : "#a8c93a", t === 19 ? 0.32 : 0.15, 14, 1.2);
    else if (k === EV.arma) { const x = meioX(L, p), z = meioZ(L, p), b = obras.get(p); if (q) { cena.espalha(x, 0.2, z, ["#9a6a3e", "#c08a55"], 12, 3.4, 0.13); return; } if (b) b.dor = performance.now(); cena.roda(x, z, 1.4, b?.o === 11 ? "#ffe14a" : "#ff5a4f", 260); if (b?.o === 13) cena.espalha(x, 0.4, z, ["#ffffff", "#ff5a4f"], 5, 4, 0.08); }
    else if (k === EV.raio) { const pts = [[p / 10, 1.3, q / 10]]; for (let i = 3; i + 1 < a.length; i += 2) pts.push([a[i] / 10, 0.8, a[i + 1] / 10]); cena.liga(pts, CONFETE, 190, 0.1); } else if (k === EV.mordeu) { boloEm = performance.now(); SOM.bolo(); if (joga) vibra(20); cena.espalha(L.bx, 1.6, L.bz, ["#ff9ac4", "#fff6ea"], 6, 3, 0.1); }
    else if (k === EV.chefe) { avisar(`${MONSTROS[p].emoji} ${MONSTROS[p].nome}! ${MONSTROS[p].diz}`, "ruim", 4500); SOM.onda(); cena.tremor = 1; } else if (k === EV.roubou) avisar(`Um Mão-Leve levou ${p} moedas! Estoure antes que fuja.`, "ruim");
  }
  const baloes = new Map(); const balao = (i, t) => { baloes.get(i)?.e.remove(); const e = h("div", { class: "def-balao", cor: cores[i] }, h("b", {}, gente[i].nome), " ", t); raiz.append(e); baloes.set(i, { e, ate: performance.now() + 3200 }); };
  const chegou = (ev) => { let v; const em = performance.now(); try { v = cliente.recebe(ev.detail, em); } catch (e) { console.error(e); return; } if (!v) return pedir(); for (const a of v) evento(a); if ("c" in ev.detail) trocarObras(em, !!ev.detail.tudo); if (joga && ajustes.facil && !contas.facil && meu() && !meu().facil) { contas.facil = 1; api.enviar("facil", true); } if (folha && ("p" in ev.detail || "r" in ev.detail) && folha.dataset.nome === "loja") { const k = JSON.stringify([meu()?.es, meu()?.a, meu()?.nv, meu()?.of, fase()[0], fase()[1]]); if (folha.de !== k) { folha.de = k; folha.pinta(); } } if (vibrarDor()) vibra(25); };
  let hpAntes = 100; const vibrarDor = () => { const hp = cliente.j?.hp ?? 100, r = hp < hpAntes - 1; hpAntes = hp; if (r && joga) { H.dor.animate([{ opacity: 0.9 }, { opacity: 0 }], 420); SOM.levou(); } return r && joga; };
  const pedir = () => { const em = performance.now(); if (em - pedidoEm < 800) return; pedidoEm = em; api.enviar("vivo"); };
  function trocarObras(em, tudo) {
    const vistas = new Set(); for (const [c, o, nv, h100, tu] of cliente.estado.c) { vistas.add(c); let b = obras.get(c); const novo = !b || b.o !== o || b.nv !== nv; if (!b || b.o !== o) { const x = c % L.W, z = (c / L.W) | 0, cheio = (p, q) => L.solido[q * L.W + p], lado = cheio(x - 1, z) + cheio(x + 1, z), fr = cheio(x, z - 1) + cheio(x, z + 1); b = { c, x: meioX(L, c), z: meioZ(L, c), giro: Math.atan2(meioX(L, c) - L.larg / 2, meioZ(L, c) - L.fundo / 2) + Math.PI, coice: 0, prox: 0, vira: fr > lado ? Math.PI / 2 : lado ? 0 : Math.abs(x * 2 - L.bx) > Math.abs(z * 2 - L.bz) ? Math.PI / 2 : 0 }; obras.set(c, b); } const f = OBRAS[o].tapa ? Math.min(1, (h100 * 100) / vidaObra(o, nv)) : 1; if (!novo && f < b.f - 0.001) b.dor = em; Object.assign(b, { o, nv, f, ligada: tu }); if (novo) { b.nasceu = tudo ? -9999 : em; if (!tudo) { cena.espalha(b.x, 0.5, b.z, ["#ffffff", "#ffd23d"], 8, 2.6, 0.08, 450); if (joga) SOM.monta(); } } }
    for (const c of [...obras.keys()]) if (!vistas.has(c)) obras.delete(c); pintarFita();
  }
  /** As torres atiram na sala; aqui só se desenha o que se veria. */
  function torres(em, l, dt) {
    const luta = fase()[0] === 1; for (const b of obras.values()) { b.coice *= Math.exp(-dt / 90); const O = OBRAS[b.o]; if (O.tipo !== "torre" || !luta || em < b.prox) continue; let q = null, m = (O.longe * (1 + 0.1 * (b.nv - 1))) ** 2; for (const k of l) { if (k.fundo) continue; const d = (k.x - b.x) ** 2 + (k.z - b.z) ** 2 + (O.voa && !MONSTROS[k.t].voa ? 20 : 0); if (d < m) { m = d; q = k; } } if (!q) { b.prox = em + 180; continue; }
      b.prox = em + (O.cad * 1000) / (b.ligada ? 2 : 1); const alvo = Math.atan2(b.x - q.x, b.z - q.z); b.giro = alvo; b.coice = 1; const y = MONSTROS[q.t].voa ? 1.5 : 0.7, de = [b.x - Math.sin(alvo) * 0.7, 1.3, b.z - Math.cos(alvo) * 0.7]; if (b.o === 3) cena.voa(de, [q.x, y, q.z], "#8f2f4a", 0.11, 26, 0.3); else if (b.o === 4) cena.voa(de, [q.x, 0.4, q.z], "#fff3cf", 0.2, 16, 2.2); else if (b.o === 7) cena.voa(de, [q.x, y, q.z], "#ffd23d", 0.1, 16, 0.4); else if (b.o === 5) { b.prox = em + 1100; cena.roda(b.x, b.z, O.longe, "#c9f0ff", 900); } else if (b.o === 6) cena.roda(b.x, b.z, O.longe, "#dfe8fa", 420); else if (b.o === 8) { b.prox = em + 1600; cena.roda(b.x, b.z, 3, "#ffb3e6", 700); } }
  }

  // ---------- o mapinha ----------
  const planta = h("canvas", { width: L.W * 6, height: L.H * 6 }), px = planta.getContext("2d"); [...L.g].forEach((ch, c) => { px.fillStyle = ch === "#" ? "#dfe6ff" : ch === "o" ? "#8fa0cf" : ch === "~" ? "#2f7fc0" : ch === "," ? "#3f7a55" : "#5d6fa8"; px.fillRect((c % L.W) * 6, ((c / L.W) | 0) * 6, 6, 6); });
  function mapinha(l, g, em) {
    const x = mini.getContext("2d"), k = 3, f = fase(), bola = (a, b, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(a * k, b * k, r, 0, 7); x.fill(); }; x.drawImage(planta, 0, 0); if (f[0] === 0 || em % 800 < 500) for (const p of cliente.estado.q[1]) { const c = L.entra[p]; bola(meioX(L, c), meioZ(L, c), f[0] === 0 && em % 700 < 350 ? 9 : 7, "#ff4a5e"); }
    for (const b of obras.values()) { x.fillStyle = OBRAS[b.o].tipo === "chao" ? "#ff9fd8" : OBRAS[b.o].tipo === "torre" ? "#ffd23d" : "#ffffff"; x.fillRect(b.x * k - 3, b.z * k - 3, 6, 6); } for (const m of l) if (!m.escondido) bola(m.x, m.z, MONSTROS[m.t].chefe ? 7 : 3, m.foge ? "#ffd23d" : "#ff5a4f"); bola(L.bx, L.bz, 5, em - boloEm < 700 ? "#ff2a4e" : "#ff9ac4");
    for (const p of g) { if (p.i !== eu) bola(p.x, p.z, 4.5, p.est === 1 && em % 500 < 250 ? "#ff2a4e" : cores[p.i]); } const j = joga && cliente.onde(); if (j) { x.save(); x.translate(j.x * k, j.z * k); x.rotate(-ctl.yaw); x.fillStyle = "#fff"; x.strokeStyle = "#14203f"; x.lineWidth = 2; x.beginPath(); x.moveTo(0, -11); x.lineTo(7, 7); x.lineTo(0, 3); x.lineTo(-7, 7); x.closePath(); x.fill(); x.stroke(); x.restore(); }
  }

  function painel(em, l, g) {
    const r = fase(), [f, onda, ate, bolo, bolos, din, restam] = r, tk = cliente.tk(em), m = meu(), j = cliente.j; if (f !== faseAntes) { faseAntes = f; raiz.dataset.fase = f; }
    poe(titulo, `Onda ${onda}${ondas ? ` de ${ondas}` : ""}`); const seg = Math.max(0, Math.ceil((ate - tk) / S)); poe(sub, f === 0 ? (ate ? (seg <= 3 ? `Começa em ${seg}` : `Montagem ${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, "0")}`) : "Montem a defesa") : restam === 1 ? "Falta 1" : `Faltam ${restam}`);
    barraBolo.style.transform = `scaleX(${bolo / 1000})`; alto.classList.toggle("perigo", bolo < 350); alto.classList.toggle("mordendo", em - boloEm < 500); poe(reserva, bolos ? `+${bolos}` : ""); poe(moedas, String(din)); const c = cliente.chefe(); some(chefe, !c); if (c) { poe(chefe.firstChild, `${MONSTROS[c.t].emoji} ${MONSTROS[c.t].nome}`); chefe.querySelector("i").style.transform = `scaleX(${c.h})`; }
    if (f === 0 && ondaVista !== onda && cliente.estado.q[0].length) { ondaVista = onda; const q = cliente.estado.q[0]; vem.replaceChildren(h("b", {}, "Vem aí:"), ...q.map(([t, n]) => h("span", {}, `${MONSTROS[t].emoji} ${n}`)), ...q.filter(([t]) => MONSTROS[t].onda === onda || MONSTROS[t].chefe).map(([t]) => h("small", {}, `${MONSTROS[t].chefe ? "Chefão" : "Novo"}: ${MONSTROS[t].nome}. ${MONSTROS[t].diz}`))); } if (f !== 0) ondaVista = -1; some(vem, f !== 0 || montando);
    if (em > avisoEm) some(aviso, true); if (!joga || !m || !j) return;
    poe(estrela, String(m.es)); H.vida.classList.toggle("pouca", j.hp < 35); H.vida.querySelector("i").style.transform = `scaleX(${j.hp / 100})`; poe(H.vida.lastChild, String(j.hp));
    H.slots.forEach((b, s) => { const a = m.a[s]; b.classList.toggle("ligado", j.mao === s); b.classList.toggle("vazio", a < 0); poe(b.firstChild, a >= 0 ? ARMAS[a].emoji : "+"); poe(b.lastChild, a >= 0 ? "★".repeat(m.nv[s]) : ""); b.setAttribute("aria-label", a >= 0 ? ARMAS[a].nome : "Lugar vazio"); }); const A = ARMAS[armaAgora()]; poe(H.balas, j.est === 2 ? "☁️ Sopro" : j.rec ? "Recarregando..." : A.pente ? `${j.pe} / ${A.pente}` : "Não acaba"); H.balas.classList.toggle("pouca", !!A.pente && j.pe <= A.pente * 0.25);
    const O = OFICIOS[m.of], hb = ctl.bt.habil; poe(hb.firstChild, j.hb ? String(j.hb) : O.emoji); hb.classList.toggle("espera", !!j.hb); hb.setAttribute("aria-label", O.hab); some(hb, f !== 1 || !!j.est); some(ctl.bt.recarrega, montando || !A.pente || !!j.est); some(ctl.bt.rola, !!j.est || montando); const luz = !m.pr && f === 0;
    some(H.pronto, f !== 0); if (f === 0) { const g2 = gente.map((q, i) => i).filter((i) => gente[i].id && !cliente.estado.p[i][9]), sim = g2.filter((i) => cliente.estado.p[i][4]).length; poe(H.pronto, m.pr ? (g2.length > 1 ? `Esperando a turma (${sim} de ${g2.length})` : "Lá vêm eles!") : g2.length > 1 ? `Pronto! (${sim} de ${g2.length})` : "Pronto! Pode vir"); H.pronto.classList.toggle("ligado", !luz); }
    some(H.caiu, !j.est); if (j.est) { poe(H.caiu.firstChild, j.est === 1 ? (j.re ? "Estão levantando você!" : `Um amigo perto levanta você. ${j.falta}`) : "Você é uma nuvem: ande, sopre e monte. Volta na próxima onda."); some(H.caiu.lastChild, j.est !== 1); H.caiu.querySelector("i").style.transform = `scaleX(${j.re})`; } if (montando) pintarFita();
    if (em - boloEm < 1500) { const o = cliente.onde(), a = volta(Math.atan2(o.x - L.bx, o.z - L.bz) - ctl.yaw); some(H.rumo, Math.abs(a) < 0.5); H.rumo.firstChild.style.transform = `rotate(${-a - Math.PI / 2}rad)`; } else some(H.rumo, true);
    const caidos = g.filter((p) => p.est === 1 && p.i !== eu); while (H.marcas.children.length < caidos.length) H.marcas.append(h("div", {}, h("span", {}, "🆘"), h("b"))); [...H.marcas.children].forEach((e, k) => { const p = caidos[k]; some(e, !p); if (!p) return; poe(e.lastChild, gente[p.i].nome); let q = cena.naTela(p.x, 2.2, p.z); const o = cliente.onde(), a = volta(Math.atan2(o.x - p.x, o.z - p.z) - ctl.yaw); if (!q) q = [a > 0 ? 40 : cena.w - 40, cena.a * 0.4]; e.style.transform = `translate(${Math.max(40, Math.min(cena.w - 40, q[0]))}px,${Math.max(90, Math.min(cena.a * 0.62, q[1]))}px)`; });
  }

  // ---------- cada quadro ----------
  const medir = () => { const w = raiz.clientWidth, a = raiz.clientHeight; if (w > 20 && a > 20 && (w !== cena.w || a !== cena.a)) { cena.tamanho(w, a); ctl?.arrumar(); } };
  const vigia = new ResizeObserver(() => medir()); vigia.observe(raiz); solta.push(() => vigia.disconnect());
  function desenhar(em, dt) {
    const l = cliente.monstros(dt, em), g = cliente.turma(em), p = cliente.estado.p; let x = L.bx, z = L.bz, facil = false;
    if (joga && cliente.j) {
      ctl.controle(dt); cliente.andar(dt, lido); const o = cliente.onde(); x = o.x; z = o.z; facil = !!meu()?.facil; for (const b of l) b.escondido = !!MONSTROS[b.t].some && (b.x - x) ** 2 + (b.z - z) ** 2 > 90;
      const A = ARMAS[armaAgora()], T = (mirado = cliente.j.est === 1 || montando ? null : mirar(l, x, z, A, facil)); H.mira.classList.toggle("nele", !!T && Math.abs(T.dif) < T.larg);
      if (T && !ctl.parado && (ctl.usou !== "rato" || facil)) { const k = (facil ? 4.2 : 1.7) * (ctl.usou === "rato" ? 0.4 : 1) * Math.min(1, dt / 1000), fora = Math.max(0, Math.abs(T.dif) - T.larg * 0.35); ctl.yaw += Math.sign(T.dif) * Math.min(fora, Math.abs(T.dif)) * Math.min(1, k); }
      if (ctl.usou !== "rato" && !ajustes.primeira && em - ctl.moveu > 500) ctl.pit += (-0.12 - ctl.pit) * Math.min(1, dt / 500); // no dedo, a câmera volta sozinha para a altura boa
      cena.seguir(x, z, ctl.yaw, ctl.pit, ajustes.primeira, dt); ouvirDe(x, z, ctl.yaw);
    } else if (joga) cena.seguir(x, z + 3, 0, -0.2, false, dt); else { const a = em * 0.00004, e = cena.w / cena.a > 1.2 ? 1 : 1.35; cena.olhar(L.larg / 2 + Math.sin(a) * 5, 26 * e, L.fundo / 2 + 19 * e, L.larg / 2, 0, L.fundo / 2 + 1.5); ouvirDe(L.bx, L.bz, 0); }
    const turma = g.map((q) => { const t = p[q.i], sou = q.i === eu, j = sou ? cliente.j : q; return { i: q.i, x: sou ? x : q.x, z: sou ? z : q.z, yaw: sou ? ctl.yaw : q.ya, pit: sou ? ctl.pit : q.pi, est: j.est, arma: j.est === 2 ? 0 : Math.max(0, t[2][j.mao]), of: t[0], re: j.re, ol: j.ol, rola: j.ro > 0, rec: j.rec, atira: q.atira }; });
    cena.povoar(turma, dt, em, joga && ajustes.primeira); for (const q of turma) if (q.i !== eu && q.atira && q.est !== 1 && !q.rec && em >= prox[q.i]) { const a = q.est === 2 ? SOPRO : q.arma; prox[q.i] = em + ARMAS[a].cad * 1000; tiro(q, a, false); }
    cena.monstros(joga ? l.filter((b) => !b.escondido) : l, em); torres(em, l, dt); cena.montagens(obras.values(), em); cena.boloEm(fase()[3] / 1000, dt); cena.setas(fase()[0] === 0 ? cliente.estado.q[1].map((k) => [meioX(L, L.entra[k]), meioZ(L, L.entra[k])]) : [], em);
    if (montando && cliente.j) { const d = Math.max(1.2, Math.min(7, 4.2 + (ctl.pit + 0.12) * 6)), c = casaDe(L, x - Math.sin(ctl.yaw) * d, z - Math.cos(ctl.yaw) * d), ha = cliente.estado.c.find((b) => b[0] === c), livre = podeObra(L, c); alvoObra = { c, livre }; cena.escolher({ x: meioX(L, c), z: meioZ(L, c), o: ha ? -1 : escolhida, pode: ha || (livre && fase()[5] >= precoAqui(escolhida, 1)) }); }
    cena.faiscas(dt); cena.medir(dt, em); cena.desenhar(); for (const [i, b] of baloes) { if (em > b.ate) { b.e.remove(); baloes.delete(i); continue; } const q = turma.find((o) => o.i === i), s = q && cena.naTela(q.x, 2.7, q.z); b.e.style.transform = s ? `translate(${Math.max(70, Math.min(cena.w - 70, s[0]))}px,${Math.max(110, Math.min(cena.a - 90, s[1]))}px)` : `translate(${cena.w / 2}px,${cena.a * 0.3}px)`; }
    if (em - painelEm > 110) { painelEm = em; painel(em, l, g); mapinha(l, g, em); }
  }
  function quadro(em) {
    if (!vivo) return; requestAnimationFrame(quadro); em = performance.now(); const dt = Math.min(200, Math.max(0.1, em - era)); era = em; contas.quadros++; contas.dts.push(dt); if (contas.dts.length > 900) contas.dts.shift(); if (cliente.estado.r === null) pedir();
    try { desenhar(em, dt); contas.cpu = contas.cpu * 0.95 + (performance.now() - em) * 0.05; } catch (e) { if (!travou) { travou = true; console.error(e); } }
  }
  addEventListener("bp-vivo", chegou); medir(); pedir(); requestAnimationFrame(quadro);
  // Para as provas medirem de fora: nada aqui muda o jogo.
  raiz.prova = () => ({ eu, fase: cliente.estado.r, p: cliente.estado.p, c: cliente.estado.c, q: cliente.estado.q, j: cliente.j, onde: cliente.onde(), l: [...cliente.bichos.values()].map((b) => ({ n: b.n, t: b.t, x: b.x, z: b.z })), yaw: ctl?.yaw, usou: ctl?.usou, nivel: cena.nivel, chamadas: cena.chamadas, tris: cena.tris, cpu: contas.cpu, dts: contas.dts, tiros: contas.tiros, acertos: contas.acertos, correcoes: cliente.correcoes, maior: cliente.maior, memoria: { ...cena.r.info.memory }, k: cliente.k, travou, alvoObra, montando }); raiz.mexe = { ctl, cena, cliente, ajustes };
  return { atualizar(d) { dados = { ...dados, chefe: d.chefe }; }, desmontar() { vivo = false; removeEventListener("bp-vivo", chegou); for (const f of solta) f(); ctl?.soltar(); fecharSom(); cena.soltar(); raiz.prova = raiz.mexe = null; } };
}
