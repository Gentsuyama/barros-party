// O conteúdo do jogo: times, campos, esquemas e apelidos. Tudo inventado: nenhum clube, seleção, jogador, liga ou marca de verdade.
// força: [ataque, meio, defesa] de 1 a 5. pano: 0 liso, 1 listras em pé, 2 faixas deitadas, 3 metade, 4 faixa cruzada, 5 xadrez, 6 peito.
const t = (nome, sigla, bicho, c1, c2, pano, calcao, meia, forma, forca, lema) => ({ nome, sigla, bicho, c1, c2, pano, calcao, meia, forma, forca, lema });
export const TIMES = [
  t("Capivaras do Brejo", "CAP", "🦫", "#1d7a74", "#ffd98a", 6, "#14524e", "#ffd98a", 0, [3, 4, 4], "Calma, que a gente chega"),
  t("Tucanos da Mata", "TUC", "🦜", "#1f2430", "#ff9f1c", 4, "#1f2430", "#ff9f1c", 1, [4, 4, 2], "Voa pela ponta"),
  t("Jacarés da Lagoa", "JAC", "🐊", "#2f9e58", "#d9f27a", 2, "#1c6b3a", "#d9f27a", 2, [3, 3, 5], "Boca aberta na defesa"),
  t("Onças do Cerrado", "ONC", "🐆", "#f5a623", "#3a2512", 5, "#3a2512", "#f5a623", 0, [5, 3, 3], "Bote certeiro"),
  t("Corujas da Meia-Noite", "COR", "🦉", "#3b2f7a", "#c9b8ff", 1, "#2a2158", "#c9b8ff", 1, [3, 5, 3], "Vê tudo no escuro"),
  t("Caranguejos do Mangue", "CAR", "🦀", "#e2472f", "#ffe1c4", 3, "#ffe1c4", "#e2472f", 2, [3, 3, 4], "De lado também vale"),
  t("Tatus da Toca", "TAT", "🐾", "#7f8f2e", "#fff3cf", 2, "#4c5a1a", "#fff3cf", 0, [2, 3, 5], "Ninguém passa"),
  t("Abelhas Unidas", "ABE", "🐝", "#ffd21f", "#2b2413", 2, "#2b2413", "#ffd21f", 3, [4, 5, 2], "Todo mundo na bola"),
  t("Pão de Queijo da Vila", "PDQ", "🧀", "#ffc94d", "#ffffff", 0, "#ffffff", "#ffc94d", 3, [4, 4, 4], "Sai quentinho"),
  t("Paçoca e Companhia", "PAC", "🥜", "#ff7a3d", "#fff1d6", 3, "#a83a1a", "#ff7a3d", 0, [3, 4, 3], "Esfarela a zaga"),
  t("Reino da Pamonha", "PAM", "🌽", "#f7dc4a", "#4a9b3a", 1, "#4a9b3a", "#f7dc4a", 1, [4, 3, 3], "Bem embrulhado"),
  t("Brigadeiro Bom de Bola", "BRI", "🍫", "#ff8fb3", "#5a2b1b", 6, "#5a2b1b", "#ff8fb3", 2, [5, 4, 2], "Festa na área"),
  t("Turma do Cuscuz", "CUS", "🍲", "#ffb347", "#c4452e", 4, "#c4452e", "#ffb347", 3, [3, 3, 3], "No vapor"),
  t("Tapioca Voadora", "TAP", "🥞", "#ffffff", "#e85a8a", 4, "#e85a8a", "#ffffff", 1, [4, 3, 2], "Vira no ar"),
  t("Melancia Mecânica", "MEL", "🍉", "#ff4f64", "#1f8f4d", 6, "#1f8f4d", "#1f8f4d", 0, [4, 4, 3], "Doce no passe"),
  t("Pipoca Pula-Pula", "PIP", "🍿", "#ffffff", "#e63b3b", 1, "#e63b3b", "#ffffff", 3, [4, 2, 3], "Estoura no fim"),
  t("Vila Soneca", "SON", "🌙", "#4f6fd8", "#f4f0ff", 3, "#2e4596", "#f4f0ff", 1, [2, 4, 4], "Acorda no segundo tempo"),
  t("Porto Pipa", "POR", "🪁", "#23b5d3", "#ffd23d", 4, "#ffffff", "#23b5d3", 2, [4, 4, 3], "A favor do vento"),
  t("Monte Cambalhota", "MON", "⛰️", "#7a4fd0", "#6ee0b0", 5, "#4d2f8c", "#6ee0b0", 0, [3, 4, 4], "Do alto, tudo rola"),
  t("Nova Bagunça", "BAG", "🎈", "#ff5fa8", "#38c7ff", 5, "#38c7ff", "#ff5fa8", 3, [5, 2, 2], "Ninguém entende, nem a gente"),
  t("Ventania do Vale", "VEN", "🌪️", "#8fe3e8", "#1d5c73", 2, "#1d5c73", "#8fe3e8", 1, [4, 5, 3], "Passou, já foi"),
  t("Pedra Torta", "PED", "🪨", "#6b7787", "#f06a3a", 6, "#3d4654", "#f06a3a", 2, [2, 3, 5], "Firme no lugar"),
  t("Lagoa Risonha", "LAG", "😄", "#19a974", "#ffffff", 1, "#ffffff", "#19a974", 3, [3, 4, 3], "Joga sorrindo"),
  t("Estação Foguete", "FOG", "🚀", "#14213d", "#ff3d3d", 4, "#ff3d3d", "#14213d", 0, [5, 5, 4], "Contagem regressiva"),
];
export const estrelas = (k) => Math.round((TIMES[k].forca[0] + TIMES[k].forca[1] + TIMES[k].forca[2]) / 1.5) / 2;

// atr: quanto o chão segura a bola; quica: quanto ela pula; anda: quanto a pessoa corre; clima: o que cai do céu.
export const CAMPOS = [
  { nome: "Campinho da Praça", emoji: "🌳", clima: "sol", diz: "Sol e grama macia", chao: ["#5cb850", "#52ab47"], fora: "#7ccb62", ceu: ["#69bdf5", "#d9f3ff"], luz: 1, atr: 1, quica: 0.6, anda: 1, volta: "arvores", bancada: 1 },
  { nome: "Panelão", emoji: "🏟️", clima: "noite", diz: "Noite, luz e casa cheia", chao: ["#3f9f49", "#37913f"], fora: "#2f6d3a", ceu: ["#0d1533", "#2a3a78"], luz: 0.92, atr: 0.95, quica: 0.6, anda: 1, volta: "torres", bancada: 3 },
  { nome: "Praia do Coco", emoji: "🏖️", clima: "sol", diz: "Areia: a bola quica pouco", chao: ["#f0d79a", "#e8cc8a"], fora: "#f6e2b0", ceu: ["#4ec3ee", "#e5fbff"], luz: 1.05, atr: 1.45, quica: 0.4, anda: 0.96, volta: "coqueiros", bancada: 1, linha: "#3f7fd0" },
  { nome: "Quadra da Escola", emoji: "🏫", clima: "sombra", diz: "Piso liso: a bola corre", chao: ["#3b86c9", "#357cbc"], fora: "#d9773f", ceu: ["#f2dcb8", "#fff4df"], luz: 0.98, atr: 0.78, quica: 0.66, anda: 1.02, volta: "paredes", bancada: 2 },
  { nome: "Vale da Chuva", emoji: "🌧️", clima: "chuva", diz: "Molhado: a bola escorrega", chao: ["#3d8f55", "#36834c"], fora: "#4d8a55", ceu: ["#5a6d86", "#a9b8c6"], luz: 0.82, atr: 0.74, quica: 0.5, anda: 0.98, volta: "arvores", bancada: 2 },
  { nome: "Pico Gelado", emoji: "❄️", clima: "neve", diz: "Neve: a bola freia", chao: ["#dfeef7", "#d2e5f1"], fora: "#f2f9fd", ceu: ["#9cc6e8", "#eef8ff"], luz: 1, atr: 1.3, quica: 0.45, anda: 0.97, volta: "pinheiros", bancada: 2, linha: "#e2472f" },
  { nome: "Terrão da Serra", emoji: "🌅", clima: "tarde", diz: "Terra batida, fim de tarde", chao: ["#c98652", "#c07d4a"], fora: "#a8683c", ceu: ["#ff9a5a", "#ffe0a8"], luz: 0.95, atr: 0.9, quica: 0.7, anda: 1, volta: "morros", bancada: 1 },
  { nome: "Jardim das Nuvens", emoji: "☁️", clima: "vento", diz: "Lá no alto, com vento", chao: ["#7fd1a0", "#74c696"], fora: "#ffffff", ceu: ["#a9b8ff", "#ffe6f4"], luz: 1.04, atr: 1, quica: 0.68, anda: 1, volta: "nuvens", bancada: 2, vento: 1.1 },
];

// Cada esquema é o número de jogadores em cada linha, da defesa ao ataque (o goleiro não conta).
export const ESQUEMAS = {
  5: [["Losango", [1, 2, 1]], ["Quadrado", [2, 2]], ["Muralha", [2, 1, 1]], ["Pra Frente", [1, 1, 2]]],
  7: [["Equilíbrio", [2, 3, 1]], ["Muralha", [3, 2, 1]], ["Dupla no Ataque", [2, 2, 2]], ["Pra Frente", [1, 3, 2]]],
  11: [["Clássico", [4, 4, 2]], ["Três na Frente", [4, 3, 3]], ["Meio Cheio", [3, 5, 2]], ["Muralha", [5, 4, 1]], ["Pra Frente", [3, 4, 3]]],
};
const LADOS = { 1: [0], 2: [-0.55, 0.55], 3: [-0.82, 0, 0.82], 4: [-0.88, -0.32, 0.32, 0.88], 5: [-0.9, -0.46, 0, 0.46, 0.9] };
/** O lugar de cada um: u de 0 (o próprio gol) a 1 (o gol do rival), z de -1 a 1, e o papel. O primeiro é o goleiro. */
export function lugares(tam, k) {
  const linhas = (ESQUEMAS[tam][k] ?? ESQUEMAS[tam][0])[1], r = [{ u: 0.02, z: 0, papel: "G" }], n = linhas.length;
  linhas.forEach((q, l) => LADOS[q].forEach((z) => r.push({ u: 0.22 + (0.58 * l) / (n - 1) - (l === 0 || q < 3 ? 0 : (1 - Math.abs(z)) * 0.03), z, papel: l === 0 ? "D" : l === n - 1 ? "A" : "M" })));
  return r;
}
export const APELIDOS = ["Pipoca", "Bolota", "Farofa", "Jujuba", "Biscoito", "Pudim", "Azeitona", "Quindim", "Chuchu", "Rabanete", "Cocada", "Canjica", "Beiju", "Foguinho", "Trovoada", "Canela", "Pimentão", "Faísca", "Cebolito", "Batuta", "Girassol", "Mingau", "Picolé", "Torresmo", "Fubá", "Gergelim", "Caramelo", "Rolinho", "Tampinha", "Pestana", "Soneca", "Relâmpago", "Pirulito", "Marmelo", "Tamborim", "Berimbau", "Cambota", "Zigue", "Zague", "Bigode", "Catapora", "Meia-Lua", "Topete", "Cascudo"];
export const apelido = (time, n) => APELIDOS[(time * 7 + n * 5) % APELIDOS.length];
export const NIVEIS = ["Passeio", "Pelada", "Disputa", "Craque"];

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const brilho = (h) => rgb(h).reduce((s, v, i) => { v /= 255; return s + [0.2126, 0.7152, 0.0722][i] * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); }, 0);
export const contraste = (a, b) => { const x = brilho(a), y = brilho(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
/** A letra das pílulas do placar e os fundos onde elas aparecem, no celular e na TV. */
export const LETRA = "#1d2b4f", FUNDOS = ["#0b1330", "#141f3c", "#1d2b4f", "#324684"];
/** A mesma cor, mais clara só o quanto precisa para aparecer no fundo escuro. O tom fica; o uniforme não muda. */
export function claro(c) {
  const v = rgb(c).map((x) => x / 255), M = Math.max(...v), m = Math.min(...v), d = M - m, s = d ? d / (1 - Math.abs(M + m - 1)) : 0; let l = (M + m) / 2, r = c;
  while (l < 1 && (contraste(r, LETRA) < 4.5 || FUNDOS.some((f) => contraste(r, f) < 3))) { l = Math.min(1, l + 0.01); const k = s * (1 - Math.abs(2 * l - 1)); r = "#" + v.map((x) => Math.round(255 * (l + k * (d ? (x - m) / d - 0.5 : 0))).toString(16).padStart(2, "0")).join(""); }
  return r;
}
const longe = (a, b) => { const p = rgb(a), q = rgb(b); return Math.hypot((p[0] - q[0]) * 0.9, (p[1] - q[1]) * 1.2, (p[2] - q[2]) * 0.8); };
const PELES = ["#c98a5e", "#9a6240", "#6f452d", "#b57750", "#5a3a28", "#f6cfae", "#e8b48c", "#efc3a0"]; // camisa da cor da pele parece falta de camisa
/** As cores em campo. Se os dois times se parecem, ou somem no chão, o segundo veste a camisa reserva. */
export function uniformes(a, b, campo) {
  const A = TIMES[a], B = TIMES[b], de = (x, troca) => (troca ? { c1: x.c2, c2: x.c1, pano: x.pano, calcao: x.c2, meia: x.c1 } : { c1: x.c1, c2: x.c2, pano: x.pano, calcao: x.calcao, meia: x.meia }), chao = CAMPOS[campo]?.chao[0] ?? "#5cb850";
  const ua = de(A, longe(A.c1, chao) < 70 && longe(A.c2, chao) > 90), nota = (u) => Math.min(longe(u.c1, ua.c1), longe(u.c1, chao) * 1.3, PELES.some((p) => longe(u.c1, p) < 58) ? 60 : 999);
  const ub = [de(B, false), de(B, true), { c1: "#ffffff", c2: B.c1, pano: 6, calcao: B.c1, meia: "#ffffff" }, { c1: "#20263c", c2: B.c1, pano: 6, calcao: "#20263c", meia: B.c1 }]; const bom = ub.find((u) => nota(u) > 125) ?? ub.sort((x, y) => nota(y) - nota(x))[0];
  return [ua, bom];
}
