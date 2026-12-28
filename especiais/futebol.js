// Futebol de Carros na tela. No aparelho de cada um: 3D em tela cheia, atrás do próprio carro. Na tela principal: câmera de transmissão e placar grande.
// A física e a rede moram em futebol/motor.js e futebol/cliente.js; o desenho, em futebol/cena.js. Aqui se junta tudo: relógio, câmera, botões e avisos.
import { h } from "../comum/h.js?v=4dcc2e86f7";
import { trazer } from "../comum/trazer.js?v=4dcc2e86f7";
import { CAMPOS } from "./futebol/campos.js?v=4dcc2e86f7";
import { Previsao } from "./futebol/cliente.js?v=4dcc2e86f7";
import { ajustes, Controles, guardar, temToque } from "./futebol/controles.js?v=4dcc2e86f7";
import { CONTA, GOL, JOGA, mundo, NADA, PASSO, PODERES, REPLAY, SINAIS, T_CONTA, T_GOL, TIPOS } from "./futebol/motor.js?v=4dcc2e86f7";
import { abrirSom, fecharSom, ouvirDe, ronco, SOM } from "./futebol/som.js?v=4dcc2e86f7";

export const css = true;
const CONFETE = ["#ffd23f", "#ff5d8f", "#3fc1ff", "#57cc99", "#ffffff"], NOMES_CARRO = [["Joaninha", "🐞"], ["Caçamba", "🛻"], ["Flecha", "🏎️"], ["Busão", "🚌"], ["Sorveteiro", "🍦"], ["Trator", "🚜"], ["Banheira", "🛁"], ["Dino", "🦖"]];
const vibra = (v) => { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(v); } catch { /* iPhone não vibra */ } };
const poe = (e, t) => { if (e.textContent !== t) e.textContent = t; }, minutos = (p) => { const s = Math.max(0, Math.ceil(p / 60)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

export function montar(el, dados, api) {
  const eu = dados.eu, jogo = eu >= 0, cores = dados.times.map((t) => t.cor), meu = jogo ? dados.cfg.lados[eu] : -1;
  const tela = h("canvas", { class: "fut-tela", "aria-label": jogo ? "O jogo. Arraste o dedo para dirigir." : "A partida" }), raiz = h("div", { class: "fut " + (jogo ? "fut-jogo" : "fut-tv") });
  const gols = [h("b", { class: "fut-gols", cor: cores[0] }, "0"), h("b", { class: "fut-gols", cor: cores[1] }, "0")], relogio = h("b", { class: "fut-relogio" }), copa = h("small", { class: "fut-copa" }), placar = h("div", { class: "fut-placar" }, jogo ? null : h("span", { class: "fut-nome", cor: cores[0] }, dados.times[0].nome), gols[0], h("div", {}, relogio, copa), gols[1], jogo ? null : h("span", { class: "fut-nome", cor: cores[1] }, dados.times[1].nome));
  const aviso = h("div", { class: "fut-aviso", role: "status", hidden: true }), seta = h("div", { class: "fut-seta", hidden: true }, "➤"), tanque = h("div", { class: "fut-tanque" }, h("i"), h("b")), dica = h("div", { class: "fut-dica" }), pulaReplay = h("button", { type: "button", class: "bt forte fut-pula-replay", hidden: true, onclick: () => pular() }, "Pular replay ▶"), lado = h("div", { class: "fut-lado" });
  const redondo = (cls, e, nome, f) => h("button", { type: "button", class: "fut-mini " + cls, "aria-label": nome, onclick: f }, e), btCam = redondo("fut-cam", "🎥", "Trocar a câmera", () => trocarCamera()), btSinal = redondo("fut-fala", "💬", "Mandar um sinal", () => abre(sinais)), btMenu = redondo("fut-menu", "⚙️", "Ajustes do jogo", () => { pintarMenu(); abre(menu); });
  const sinais = h("div", { class: "fut-folha fut-sinais", hidden: true }, SINAIS.map((t, i) => h("button", { type: "button", class: "bt", onclick: () => { sinais.hidden = true; api.enviar("sinal", i); } }, t))), menu = h("div", { class: "fut-folha fut-rola", hidden: true }), garagem = h("div", { class: "fut-garagem fut-rola", hidden: true });
  const abre = (f) => { const era = f.hidden; sinais.hidden = menu.hidden = true; f.hidden = !era; };
  raiz.append(tela, placar, aviso, pulaReplay); if (jogo) raiz.append(seta, dica, tanque, h("div", { class: "fut-minis" }, btCam, btSinal, btMenu), sinais, menu, garagem); else raiz.append(lado); el.append(raiz);

  // ---------- estado do aparelho ----------
  let M = null, P = null, cena = null, Cena = null, vivo = true, acabou = false, tempoP = null, ultimo = performance.now(), larg = 0, alto = 0, nivel = 0, quadros = [], pediu = -1e9, recebeu = performance.now(), manda = [], foi = 0, avisoAte = 0, semNada = 0, feitos = 0, contou = 0, painelEm = 0, semGl = false;
  const cam = { x: 0, y: 8, z: -20, ax: 0, ay: 1, az: 0, dx: 0, dz: 1, treme: 0, novo: true }, bola = [0, 0, 0], cs = dados.gente.map(() => ({ p: [0, 0, 0], f: [0, 0, 1], u: [0, 1, 0], v: [0, 0, 0], turbo: false, gig: 0, vira: 0 }));
  const agoraP = () => (api.agora() - dados.t0) / PASSO, avisar = (t, ms = 1600, classe = "") => { aviso.textContent = t; aviso.className = "fut-aviso " + classe; aviso.hidden = false; avisoAte = performance.now() + ms; };
  function pedir() { if (acabou || performance.now() - pediu < 700) return; pediu = performance.now(); api.enviar("vivo"); }

  async function arrumar() { // um campo novo: refaz a conta e o cenário
    M = mundo(dados.cfg); P = new Previsao(M, eu); tempoP = null; cam.novo = true; pediu = -1e9; pedir(); cena?.soltar(); cena = null; if (semGl) return;
    try { Cena ??= (await trazer(() => import("./futebol/cena.js?v=4dcc2e86f7"))).Cena; await document.fonts?.ready; if (!vivo || acabou) return; const novo = trocarTela(); cena = new Cena(novo, M, dados.gente, cores); cena.nivel = nivel; larg = 0; }
    catch (e) { semGl = true; console.warn("sem 3D:", e); raiz.append(h("div", { class: "fut-folha fut-sem3d" }, h("b", {}, "Este aparelho não abriu o 3D."), h("p", {}, "Feche outras abas e recarregue a página. Enquanto isso, um robô pode dirigir por você."), h("button", { type: "button", class: "bt forte", onclick: () => location.reload() }, "Recarregar"))); }
  }
  let telaDe = tela; function trocarTela() { if (!telaDe.usada) { telaDe.usada = true; return telaDe; } const n = telaDe.cloneNode(); n.usada = true; telaDe.replaceWith(n); telaDe = n; if (controles) { controles.soltar(); controles.bola.remove(); raiz.querySelector(".fut-botoes")?.remove(); controles = ligar(); } return n; }

  // ---------- a sala falou ----------
  function chegou({ detail: m }) {
    if (acabou || !P || (m.k !== undefined && m.k !== dados.k)) return; recebeu = performance.now(); const evs = P.receber(m); if (evs === null) return pedir();
    for (const e of evs) oficial(e);
  }
  const nome = (i) => (i === eu ? "Você" : dados.gente[i]?.nome ?? "");
  /** O que a sala confirmou: gol, defesa, sinal. */
  function oficial(e) {
    if (e.t === "gol") {
      const nosso = !jogo || e.time === meu; cena?.estouro(...e.p, [cores[e.time], "#ffffff", "#ffd23f"], 90, 17, 0.9); SOM.gol(null, nosso); cam.treme = 1; vibra(nosso ? [60, 40, 60, 40, 120] : 120);
      const quem = e.i < 0 ? "Gol contra!" : e.i === eu ? "GOOOL! Foi você!" : `GOL de ${nome(e.i)}!`; avisar(quem + (e.passe >= 0 ? `\nPasse: ${e.passe === eu ? "você" : nome(e.passe)}` : "") + `\n${Math.round(e.vel * 3.6)} km/h`, 2300, "gol " + (e.time ? "t1" : "t0"));
      if (jogo && nosso) for (let i = 0; i < 40; i++) cena?.solta(cs[eu].p[0] + (Math.random() - 0.5) * 8, cs[eu].p[1] + 5 + Math.random() * 4, cs[eu].p[2] + (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 4, 1, (Math.random() - 0.5) * 4, CONFETE[i % 5], 0.35, 1.6, 6);
    } else if (e.t === "defesa") { SOM.defesa(cs[e.i].p); avisar(e.i === eu ? "Que defesa! 🛡️" : `Defesa de ${nome(e.i)}! 🛡️`, 1300, e.i === eu ? "bom" : ""); }
    else if (e.t === "sinal") cena?.sinal(e.i, SINAIS[e.q]); else if (e.t === "ouro") avisar("Prorrogação!\nO próximo gol ganha.", 2600, "bom"); else if (e.t === "ganha" && e.i === eu) { SOM.ganha(); avisar(`${PODERES[e.q].emoji} ${PODERES[e.q].nome}`, 1200, "bom"); }
  }
  /** O que acabou de acontecer na minha previsão: som e faísca na hora, sem esperar a rede. */
  function agora(e) {
    const p = e.p ?? cs[e.i]?.p, meuE = e.i === eu; if (e.t === "toque") { SOM.toque(p, e.f); cena?.estouro((bola[0] + p[0]) / 2, (bola[1] + p[1]) / 2, (bola[2] + p[2]) / 2, ["#ffffff", "#ffe066"], Math.min(20, 4 + e.f * 0.6), 5, 0.35); if (meuE) { vibra(e.f > 14 ? 35 : 15); cam.treme = Math.max(cam.treme, Math.min(0.4, e.f / 60)); } }
    else if (e.t === "quica") SOM.quica(p, e.f); else if (e.t === "pula") SOM.pula(p); else if (e.t === "gira") SOM.gira(p); else if (e.t === "tromba") SOM.tromba(p, e.f); else if (e.t === "empurra") { SOM.empurra(p); cena?.estouro(p[0], p[1] + 0.5, p[2], ["#ffd23f", "#ffffff"], 18, 8, 0.5); if (meuE) { avisar(`${nome(e.por)} empurrou você!`, 1000, "ruim"); vibra([50, 30, 50]); cam.treme = 0.5; } else if (e.por === eu) avisar(`Você empurrou ${nome(e.i)}!`, 1100, "bom"); }
    else if (e.t === "turbo") { if (meuE) SOM.turbo(p, e.g); } else if (e.t === "poder") { SOM.poder(p); cena?.estouro(p[0], p[1] + 1, p[2], ["#c77dff", "#ffffff", "#3fc1ff"], 24, 9, 0.5); if (!meuE) avisar(`${PODERES[e.q].emoji} ${nome(e.i)}`, 900); } else if (e.t === "apito") { SOM.apito(null); avisar("Valendo!", 700, "bom"); } else if (e.t === "cai" && meuE) SOM.quica(p, 10);
  }

  // ---------- comandos ----------
  const pular = () => { if (P?.certo?.fase !== REPLAY || !jogo) return false; api.enviar("pular"); return true; };
  const trocarCamera = () => { ajustes.camBola = !ajustes.camBola; guardar(); avisar(ajustes.camBola ? "🎥 A câmera olha para a bola" : "🎥 A câmera segue o carro", 1100); };
  const ligar = () => new Controles(raiz, telaDe, { camera: trocarCamera, sinais: () => abre(sinais), pular, sinal: (i) => api.enviar("sinal", i) }); let controles = null;
  function facil(v) { ajustes.facil = v; guardar(); api.enviar("facil", v); }
  const temFacil = () => !!P?.certo?.c[eu].fa;
  function pintarMenu() {
    const linha = (t, op, vale, f) => h("div", { class: "fut-op" }, h("b", {}, t), h("div", { class: "segmento" }, op.map(([v, r]) => h("button", { type: "button", class: v === vale ? "sim" : "", "aria-pressed": String(v === vale), onclick: () => { f(v); setTimeout(pintarMenu, 260); pintarMenu(); } }, r))));
    menu.replaceChildren(linha("Ajuda para acertar a bola", [[true, "🐢 Fácil"], [false, "Normal"]], temFacil(), facil), linha("Direção", [[true, "Vai para onde eu aponto"], [false, "Volante"]], controles?.aponta, (v) => { ajustes.aponta = v; guardar(); }), linha("Câmera", [[true, "Olha a bola"], [false, "Segue o carro"]], ajustes.camBola, (v) => { ajustes.camBola = v; guardar(); }),
      temToque() ? linha("Botões", [[false, "Na direita"], [true, "Na esquerda"]], ajustes.canhoto, (v) => { ajustes.canhoto = v; guardar(); controles?.modo(controles.usou); }) : h("p", { class: "fut-teclas" }, "Setas ou WASD dirigem. Espaço pula, Shift é turbo, X derrapa, C troca a câmera, E usa o poder, T abre os sinais."),
      dados.chefe && dados.fase === "jogo" ? h("button", { type: "button", class: "bt", onclick: () => { menu.replaceChildren(h("b", {}, "Acabar a partida agora?"), h("button", { type: "button", class: "bt forte fut-sim", onclick: () => api.enviar("acabar") }, "Sim, acabar"), h("button", { type: "button", class: "bt", onclick: () => { menu.hidden = true; } }, "Não")); } }, "🏁 Acabar a partida") : null, h("button", { type: "button", class: "bt forte", onclick: () => { menu.hidden = true; } }, "Fechar"));
  }
  function pintarGaragem() {
    if (!jogo) return; const k = dados.gente[eu].carro; garagem.replaceChildren(h("b", {}, "Escolha o seu carrinho"), h("div", { class: "fut-carros" }, NOMES_CARRO.map(([n, e], i) => h("button", { type: "button", class: i === k ? "sim" : "", "aria-pressed": String(i === k), onclick: () => { dados.gente[eu].carro = i; cena?.trocarCarro(eu, i); api.enviar("carro", i); pintarGaragem(); } }, h("span", {}, e), h("small", {}, n)))));
  }

  // ---------- câmera ----------
  const lisa = [0, 1, 0], suave = (a, b, k) => a + (b - a) * k;
  function camera(dt, v, repete) {
    const c = cena.cam, pe = alto > larg; let quer, olha, fov, k = 1 - Math.exp(-dt * 9), kd = 1 - Math.exp(-dt * 7);
    if (!jogo && !repete) { // transmissão: do lado do campo, andando com a bola. O time amarelo ataca para a direita.
      const m = cs.reduce((s, q) => s + q.p[2], 0) / cs.length, z = Math.max(-M.L * 0.62, Math.min(M.L * 0.62, bola[2] * 0.75 + m * 0.25)), abre = pe ? 1.5 : 1; quer = [-(M.W + 13 * abre), 19 * abre, z * 0.8]; olha = [bola[0] * 0.3 - 2, 1, z]; fov = pe ? 72 : 50; k = 1 - Math.exp(-dt * 2.6); kd = k;
    } else if (repete) { const s = Math.sign(repete.gz) || 1; quer = [repete.gx > 0 ? -13 : 13, 6.5, repete.gz - s * 19]; const x = Math.abs(quer[0]); while (M.contorno(quer[0], quer[2]) < 1.5 && x > 1) quer[0] *= 0.9; olha = [bola[0], bola[1], bola[2]]; fov = pe ? 78 : 52; if (repete.novo) cam.novo = true; k = 1 - Math.exp(-dt * 2); kd = 1 - Math.exp(-dt * 8); }
    else if (dados.fase === "abre") { const q = cs[eu], a = performance.now() / 2600; quer = [q.p[0] + Math.cos(a) * 6.4, q.p[1] + 2.4, q.p[2] + Math.sin(a) * 6.4]; olha = [q.p[0], q.p[1] - (pe ? 0.9 : 0.6), q.p[2]]; fov = pe ? 66 : 46; }
    else {
      const q = cs[eu], bx = bola[0] - q.p[0], bz = bola[2] - q.p[2], db = Math.hypot(bx, bz), some = v.fase !== JOGA && v.fase !== CONTA; let dx, dz; if (ajustes.camBola && !some && db > 2.2) { dx = bx / db; dz = bz / db; } else if (ajustes.camBola && !some) { dx = cam.dx; dz = cam.dz; } else { const l = Math.hypot(q.f[0], q.f[2]); if (l > 0.35 && !q.gira) { dx = q.f[0] / l; dz = q.f[2] / l; } else { dx = cam.dx; dz = cam.dz; } }
      const g = 1 - Math.exp(-dt * (ajustes.camBola ? 8 : 5)); if (cam.novo) { cam.dx = dx; cam.dz = dz; } else { cam.dx = suave(cam.dx, dx, g); cam.dz = suave(cam.dz, dz, g); const l = Math.hypot(cam.dx, cam.dz) || 1; if (l < 0.2) { cam.dx = dx; cam.dz = dz; } else { cam.dx /= l; cam.dz /= l; } }
      const longe = (pe ? 9.6 : 8.2) * (q.gig ? 1.35 : 1), sobe = pe ? 4.6 : 3.5, alvoY = ajustes.camBola && !some ? Math.max(-1, Math.min(9, (bola[1] - q.p[1]) * Math.min(1, 9 / Math.max(6, db)))) : 0.4; quer = [q.p[0] - cam.dx * longe, q.p[1] + sobe - Math.min(2, alvoY * 0.22), q.p[2] - cam.dz * longe]; olha = [q.p[0] + cam.dx * 5, q.p[1] + 1.2 + alvoY * 0.62, q.p[2] + cam.dz * 5]; fov = (pe ? 82 : 68) + (q.turbo ? 6 : 0); k = 1 - Math.exp(-dt * 16); kd = 1 - Math.exp(-dt * 20);
      for (let i = 0; i < 9; i++) { const d = M.longe(...quer); if (d > 0.7) break; M.normal(...quer, d, lisa); for (let k = 0; k < 3; k++) quer[k] += lisa[k] * (0.8 - d); } // encostou na parede: desliza por ela, sem grudar no carro
    }
    if (cam.novo) { k = kd = 1; cam.novo = false; cam.fov = fov; } cam.x = suave(cam.x, quer[0], k); cam.y = suave(cam.y, quer[1], k); cam.z = suave(cam.z, quer[2], k); cam.ax = suave(cam.ax, olha[0], kd); cam.ay = suave(cam.ay, olha[1], kd); cam.az = suave(cam.az, olha[2], kd); cam.fov = suave(cam.fov, fov, 1 - Math.exp(-dt * 5));
    cam.treme = Math.max(0, cam.treme - dt * 1.8); const t = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : cam.treme * cam.treme * 0.5; c.position.set(cam.x + (Math.random() - 0.5) * t, cam.y + (Math.random() - 0.5) * t, cam.z + (Math.random() - 0.5) * t); c.lookAt(cam.ax, cam.ay, cam.az); if (Math.abs(c.fov - cam.fov) > 0.05) { c.fov = cam.fov; c.updateProjectionMatrix(); }
    const l = Math.hypot(cam.ax - cam.x, cam.az - cam.z) || 1; ouvirDe(cam.x, cam.z, -(cam.az - cam.z) / l, (cam.ax - cam.x) / l);
  }

  // ---------- cada quadro ----------
  function quadro(em) {
    if (!vivo) return; requestAnimationFrame(quadro); const ms = Math.min(250, em - ultimo); ultimo = em; const dt = ms / 1000; if (!P) return;
    const alvo = dados.fase === "jogo" ? agoraP() : 0; if (tempoP === null || Math.abs(alvo - tempoP) > 15) tempoP = alvo; else { tempoP += ms / PASSO; tempoP += (alvo - tempoP) * Math.min(1, ms / 400); } // o relógio da sala chega aos pouquinhos: corrige sem soluço
    if (dados.fase === "jogo" && em - recebeu > 1500) pedir(); if (!P.visto) { if (em - pediu > 900) pedir(); return; }
    const evs = dados.fase === "jogo" ? P.ate(tempoP + 1) : []; P.suavizar(ms); const v = P.visto, certo = P.certo; feitos++;
    // Onde está cada coisa neste quadro.
    let repete = null, some = false, bw = v.b.w; if (certo.fase === REPLAY && v.fase === REPLAY) { const base = certo.p - certo.ft - T_GOL, r = certo.ft + Math.max(0, Math.min(40, tempoP - certo.p)), q = r < 200 ? base - 195 + r : base + 5 + (r - 200) * 0.45, a = P.naFita(Math.floor(q)), b = P.naFita(Math.floor(q) + 1) ?? a; if (a) { const f = q - Math.floor(q), g = P.naFita(base); repete = { gx: g ? g[0] : 0, gz: g ? g[2] : 0, novo: contou !== certo.larg }; contou = certo.larg; for (let k = 0; k < 3; k++) bola[k] = suave(a[k], b[k], f); bw = [a[3], a[4], a[5]]; some = q > base; for (const [i, c] of cs.entries()) { const o = 6 + i * 9; for (let k = 0; k < 3; k++) { c.p[k] = suave(a[o + k], b[o + k], f); c.f[k] = suave(a[o + 3 + k], b[o + 3 + k], f); c.u[k] = suave(a[o + 6 + k], b[o + 6 + k], f); c.v[k] = (b[o + k] - a[o + k]) * 60; } c.turbo = Math.hypot(...c.v) > 18; } if (some && !cam.boom) { cam.boom = true; const t = g?.[2] > 0 ? 0 : 1; cena?.estouro(g[0], g[1], g[2], [cores[t], "#ffffff", "#ffd23f"], 70, 14, 0.9); } } }
    if (!repete) { if (cam.boom !== undefined && certo.fase !== REPLAY) { if (cam.boom) cam.novo = true; cam.boom = undefined; } P.bola(tempoP, bola); some = certo.fase === GOL || certo.fase === REPLAY; for (const [i, c] of cs.entries()) { P.carro(i, tempoP, c.p, c.f, c.u); const q = v.c[i]; c.v[0] = q.v[0]; c.v[1] = q.v[1]; c.v[2] = q.v[2]; c.turbo = q.tj > 0; c.gig = q.gig; c.gira = q.gi > 0; const e = q.ent; c.vira = Math.floor(e / 225) & 16 ? 0 : ((e % 15) - 7) / 7; } }
    for (const e of evs) agora(e);
    if (jogo && dados.fase === "jogo") { // o dedo
      if (controles && !v.c[eu].rb) { const l = Math.hypot(cam.ax - cam.x, cam.az - cam.z) || 1, solta = !menu.hidden && controles.usou === "toque"; const r = P.entrar(solta ? NADA : controles.ler((cam.ax - cam.x) / l, (cam.az - cam.z) / l, !v.c[eu].ch), tempoP); if (r) manda.push(...r); if (P.conferir()) semNada++; } else if (v.c[eu].rb) P.agora = -1;
      if (manda.length && em - foi > 52) { foi = em; api.enviar("dedo", manda.splice(0, 40)); }
      const q = v.c[eu]; ronco(Math.hypot(...q.v), q.tj > 0, v.fase !== REPLAY);
    }
    if (cena && medirTela()) { nitidez(ms); camera(dt, v, repete); cena.desenhar({ bola, bw, some, cs, past: v.past, gelo: v.gelo > 0 && !repete, parado: false }, dt, { eu, nomes: jogo ? (alto > larg ? 0.042 : 0.062) : 0.056 }); if (jogo) apontar(v, some, repete); }
    if (em - painelEm > 100) { painelEm = em; painel(v, certo); }
  }
  function medirTela() { const r = raiz.getBoundingClientRect(); if (r.width < 2) return false; if (r.width !== larg || r.height !== alto) { larg = r.width; alto = r.height; cena.tamanho(larg, alto); } return true; }
  /** O aparelho não dá conta? Desenha com menos pontos. */
  function nitidez(ms) { quadros.push(ms); const n = quadros.length; if (n < 80 && !(n === 14 && Math.min(...quadros) > 45)) return; const m = quadros.sort((a, b) => a - b)[Math.floor(n * 0.6)]; quadros = []; if (m > 23 && nivel < 5 && document.visibilityState === "visible") { cena.nivel = ++nivel; larg = 0; } }
  /** A bola saiu da tela: a seta na beirada mostra o lado. */
  function apontar(v, some, repete) {
    const c = cena.cam, p = cam.p ??= c.position.clone(); p.set(...bola).project(c); const atras = p.z > 1, fora = atras || Math.abs(p.x) > 0.96 || Math.abs(p.y) > 0.96, mostra = fora && !some && !repete && v.fase === JOGA; seta.hidden = !mostra; if (!mostra) return; let x = p.x, y = p.y; if (atras) { x = -x; y = -Math.abs(y) - 0.3; } const k = 1 / Math.max(Math.abs(x) / 0.84, Math.abs(y) / 0.62, 0.001); x *= k; y *= k; seta.style.left = (x * 0.5 + 0.5) * larg + "px"; seta.style.top = (0.5 - y * 0.5) * alto + "px"; seta.style.transform = `translate(-50%,-50%) rotate(${Math.atan2(-y * alto, x * larg)}rad)`;
  }
  let tique = -1;
  function painel(v, certo) {
    if (!aviso.hidden && performance.now() > avisoAte) aviso.hidden = true; poe(gols[0], String(certo.g0)); poe(gols[1], String(certo.g1)); const t = M.cfg.tempo;
    poe(relogio, dados.fase === "abre" ? minutosOuMeta() : v.ouro ? "+" + minutos(v.rel) : t ? (v.rel > 0 ? minutos(v.rel) : "0:00") : `até ${M.cfg.gols}`); relogio.classList.toggle("acabando", !!t && !v.ouro && v.rel < 600); poe(copa, dados.copa ? `🏆 ${dados.copa[0]} a ${dados.copa[1]}` : v.ouro ? "gol de ouro" : "");
    if (t && !v.ouro && v.fase === JOGA && v.rel <= 600 && v.rel > 0) { const s = Math.ceil(v.rel / 60); if (s !== tique) { tique = s; SOM.tique(null); if (s === 10) avisar("10 segundos!", 900); } }
    if (dados.fase === "jogo" && v.fase === CONTA) { const s = Math.ceil((T_CONTA - v.ft) / 55); if (s > 0 && s !== tique) { tique = s; SOM.tique(null); } if (s > 0) avisar(String(s), 200, "conta"); }
    if (dados.fase === "abre") { const s = Math.ceil((dados.t0 - api.agora()) / 1000); avisar(`${CAMPOS[M.cfg.campo].emoji} ${CAMPOS[M.cfg.campo].nome}\n${TIPOS[M.cfg.tipo].emoji} ${TIPOS[M.cfg.tipo].nome}${s > 0 && s < 60 ? `, em ${s}` : ""}`, 400, "abre"); }
    if (dados.fase === "intervalo") avisar(`Fim de jogo: ${dados.gols[0]} a ${dados.gols[1]}\n🏆 Copinha: ${dados.copa[0]} a ${dados.copa[1]}`, 400, "abre"); garagem.hidden = !jogo || dados.fase !== "abre";
    pulaReplay.hidden = !(jogo && certo.fase === REPLAY && dados.fase === "jogo"); if (!jogo) { poe(lado, certo.fase === REPLAY ? "🎬 Replay" : ""); return; }
    raiz.classList.toggle("em-replay", certo.fase === REPLAY || dados.fase !== "jogo"); const q = v.c[eu], tu = Math.round(q.tu); tanque.style.setProperty("--tu", tu + "%"); raiz.style.setProperty("--tu", tu + "%"); poe(tanque.lastChild, M.P.turbo ? "∞" : String(tu)); const b = controles?.bt; if (b) { b.poder.hidden = !M.P.poderes; b.poder.classList.toggle("tem", q.pod > 0); poe(b.poder.firstChild, q.pod ? PODERES[q.pod].emoji : "⏳"); b.freio.hidden = controles.aponta; b.pula.classList.toggle("tem", !q.ch && q.pl === 1 && q.tp < 80); }
    raiz.classList.toggle("com-poder", !!M.P.poderes); if (M.P.poderes && controles?.usou !== "toque") poe(dica, q.pod ? `E: ${PODERES[q.pod].emoji} ${PODERES[q.pod].nome}` : ""); else if (v.fase !== CONTA || !feitos) poe(dica, ""); else poe(dica, `${M.P.cesta ? "Acerte a cesta do lado" : "Faça gol no lado"} ${dados.times[1 - meu].nome.replace("Time ", "").toLowerCase()}! ` + (controles?.usou === "toque" ? (controles.aponta ? "Arraste o dedo: o carro vai para lá" : "Arraste o dedo para virar") : "Setas dirigem, Espaço pula, Shift é turbo"));
    poe(btCam.firstChild ?? btCam, ajustes.camBola ? "🎥" : "🚗");
  }
  const minutosOuMeta = () => (M.cfg.tempo ? minutos(M.cfg.tempo) : `até ${M.cfg.gols}`);

  // ---------- liga e desliga ----------
  const fora = [], ouvir = (o, t, f, op) => { o.addEventListener(t, f, op); fora.push(() => o.removeEventListener(t, f, op)); };
  addEventListener("bp-vivo", chegou); ouvir(document, "pointerdown", abrirSom); ouvir(document, "keydown", abrirSom); if (navigator.userActivation?.hasBeenActive) abrirSom();
  if (jogo) { document.documentElement.classList.add("fut-cheia"); controles = ligar(); pintarGaragem(); if (ajustes.facil && dados.fase === "abre") api.enviar("facil", true); }
  void arrumar(); requestAnimationFrame(quadro);
  // Para as provas medirem de fora (ferramentas): nada aqui muda o jogo.
  raiz.prova = () => ({ fase: dados.fase, k: dados.k, eu, nivel, pronto: !!cena && !!P?.visto, v: P?.visto ? { p: P.visto.p, fase: P.visto.fase, ft: P.visto.ft, g: [P.certo.g0, P.certo.g1], bola: [...bola], carro: jogo ? [...cs[eu].p] : null, frente: jogo ? [...cs[eu].f] : null, vel: jogo ? Math.hypot(...P.visto.c[eu].v) : 0, tu: jogo ? P.visto.c[eu].tu : 0, fa: jogo ? P.visto.c[eu].fa : 0, rel: P.visto.rel } : null, certo: P?.certo?.p, agora: tempoP, refeitos: P?.refeitos, diferente: P?.diferente, pior: P?.pior, cam: { ...cam, p: undefined }, chamadas: cena?.r.info.render.calls, tri: cena?.r.info.render.triangles, repetiu: semNada });
  raiz.medidor = () => ({ P, M, dados, cena, ajustes, cam });
  return {
    atualizar(d) {
      const era = dados; dados = d; if (acabou) return; if (era.k !== d.k) { void arrumar(); pintarGaragem(); } else { if (era.fase !== d.fase) { pediu = -1e9; pedir(); if (d.fase === "jogo") recebeu = performance.now(); } if (era.t0 !== d.t0) tempoP = null; }
      for (const [i, g] of d.gente.entries()) if (cena && era.gente[i]?.carro !== g.carro) cena.trocarCarro(i, g.carro); if (jogo && era.gente[eu].carro !== d.gente[eu].carro) pintarGaragem(); if (d.fase === "fim") sair();
    },
    desmontar() { sair(); vivo = false; },
  };
  function sair() { if (acabou) return; acabou = true; removeEventListener("bp-vivo", chegou); for (const f of fora.splice(0)) f(); controles?.soltar(); fecharSom(); cena?.soltar(); cena = null; P = null; document.documentElement.classList.remove("fut-cheia"); }
}
