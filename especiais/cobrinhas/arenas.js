// As arenas das Cobrinhas: cada uma com um tema e uma regra só dela. Tudo em fração do raio (de -1 a 1, a partir do meio), para a arena crescer com o número de gente.
// zonas: chão que muda o andar. muros: [x, y, largura, altura] (abre: porteira que abre e fecha). bolas: amortecedores [x, y, raio em casas]. portas: pares que se ligam.
const gira = (k, f) => Array.from({ length: k }, (_, i) => f((i * 2 * Math.PI) / k, i));
const c4 = (x) => Math.round(x * 1e4) / 1e4; // seno e cosseno arredondados: a conta sai igual em todo aparelho
const po = (a, r) => [c4(Math.cos(a) * r), c4(Math.sin(a) * r)];
const roda = (t, x, y, r, mais) => ({ t, x, y, r, ...mais });

export const ARENAS = [
  { id: "quintal", nome: "Quintal", emoji: "🌻", regra: "Sem surpresa: só comer e cercar.", chao: "#7cc653", chao2: "#6bb646", fora: "#3f7d3a", borda: "#e9c48b" },
  { id: "portais", nome: "Portais", emoji: "🌀", regra: "Entre num portal e saia no outro da mesma cor.", chao: "#4b3f8f", chao2: "#43387f", fora: "#1f1a47", borda: "#a89bff", escura: true,
    portas: gira(3, (a) => [...po(a + 0.5, 0.62), ...po(a + 0.5 + Math.PI, 0.3)]) },
  { id: "gelo", nome: "Lago Gelado", emoji: "❄️", regra: "No gelo a cobrinha escorrega e demora a virar.", chao: "#dcecf5", chao2: "#cfe3ef", fora: "#7fa9c4", borda: "#ffffff",
    zonas: [roda("gelo", 0, 0, 0.3), ...gira(4, (a) => { const [x, y] = po(a + 0.78, 0.68); return roda("gelo", x, y, 0.22); })] },
  { id: "rio", nome: "Dois Rios", emoji: "🌊", regra: "A correnteza empurra: um rio vai, o outro volta.", chao: "#8ccf6a", chao2: "#7cc25b", fora: "#4a8a4b", borda: "#e6d3a0",
    zonas: [{ t: "corrente", x: -1, y: -0.56, w: 2, h: 0.26, dx: 9, dy: 0 }, { t: "corrente", x: -1, y: 0.3, w: 2, h: 0.26, dx: -9, dy: 0 }] },
  { id: "biscoito", nome: "Muros de Biscoito", emoji: "🍪", regra: "Os muros não machucam, mas fecham o caminho.", chao: "#f4d9b0", chao2: "#edcd9d", fora: "#a86f43", borda: "#8a5530",
    muros: [[-0.5, -0.5, 0.34, 0.05], [-0.5, -0.5, 0.05, 0.34], [0.16, -0.5, 0.34, 0.05], [0.45, -0.5, 0.05, 0.34], [-0.5, 0.45, 0.34, 0.05], [-0.5, 0.16, 0.05, 0.34], [0.16, 0.45, 0.34, 0.05], [0.45, 0.16, 0.05, 0.34], [-0.14, -0.025, 0.28, 0.05]] },
  { id: "noite", nome: "Noite de Lanterna", emoji: "🔦", regra: "Está escuro! Só se vê perto da cabeça.", chao: "#4f7f63", chao2: "#477559", fora: "#16263a", borda: "#8fb39c", noite: true, escura: true },
  { id: "areia", nome: "Areia Fofa", emoji: "🏜️", regra: "Na areia escura todo mundo anda devagar.", chao: "#f6d98a", chao2: "#efcf7a", fora: "#c08a48", borda: "#d9a35c",
    zonas: [...gira(5, (a) => { const [x, y] = po(a, 0.6); return roda("areia", x, y, 0.2); }), roda("areia", 0, 0, 0.17)] },
  { id: "redemoinho", nome: "Redemoinhos", emoji: "🐚", regra: "O redemoinho puxa para o meio, onde está a comida.", chao: "#53c3d6", chao2: "#47b7cb", fora: "#1f6f94", borda: "#f3e0a8",
    zonas: gira(3, (a) => { const [x, y] = po(a - 0.52, 0.52); return roda("redemoinho", x, y, 0.27, { comida: true }); }) },
  { id: "doces", nome: "Chuva de Doces", emoji: "🍬", regra: "De tempo em tempo chovem doces num canto. Corra!", chao: "#ffc2da", chao2: "#ffb3d0", fora: "#c7649a", borda: "#ffffff", chuva: 240 },
  { id: "carrossel", nome: "Carrossel", emoji: "🎠", regra: "O anel gira e leva você junto.", chao: "#ffe2a0", chao2: "#ffd98a", fora: "#c2574f", borda: "#ff8b6b",
    zonas: [roda("anel", 0, 0, 0.74, { dentro: 0.46, forca: 9 })] },
  { id: "porteiras", nome: "Porteiras", emoji: "🚪", regra: "As porteiras abrem e fecham. Não fique preso!", chao: "#a9d676", chao2: "#9bca67", fora: "#5d7f3b", borda: "#c98d52",
    muros: [[-0.025, -0.95, 0.05, 0.27], [-0.025, -0.4, 0.05, 0.8], [-0.025, 0.68, 0.05, 0.27], [-0.68, -0.025, 0.36, 0.05], [0.32, -0.025, 0.36, 0.05], [-0.025, -0.68, 0.05, 0.28, "abre"], [-0.025, 0.4, 0.05, 0.28, "abre"], [-0.32, -0.025, 0.295, 0.05, "fecha"], [0.025, -0.025, 0.295, 0.05, "fecha"]] },
  { id: "fliperama", nome: "Fliperama", emoji: "🎯", regra: "Bateu no botão, voou para o outro lado!", chao: "#38507f", chao2: "#324873", fora: "#141f3d", borda: "#ff5d8f", escura: true,
    bolas: [...gira(6, (a) => [...po(a, 0.56), 1.5]), ...gira(3, (a) => [...po(a + 0.52, 0.24), 1.2])] },
  { id: "pista", nome: "Pista Turbo", emoji: "🏁", regra: "Pise nas setas e corra de graça.", chao: "#c5b6e8", chao2: "#baa9e0", fora: "#6b559f", borda: "#ffffff",
    zonas: [{ t: "turbo", x: -0.6, y: -0.05, w: 1.2, h: 0.1 }, { t: "turbo", x: -0.05, y: -0.6, w: 0.1, h: 1.2 }, roda("turbo", 0, 0, 0.72, { dentro: 0.64 })] },
];
