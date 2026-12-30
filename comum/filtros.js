// Como achar um jogo na lista: grupos e filtros. Sem tela aqui, para dar para testar.
export const GRUPOS = [
  ["deducao", "Dedução", "🌙"], ["traicao", "Traição", "🎭"], ["blefe", "Blefe", "🤥"], ["conversa", "Conversa", "💬"], ["rir", "Para rir", "😂"],
  ["desenho", "Desenho", "✏️"], ["palavras", "Palavras", "🔤"], ["figuras", "Figuras", "🖼️"], ["cabeca", "Pensar", "🧠"], ["times", "Em times", "🚩"],
  ["juntos", "Todos juntos", "🤝"], ["rapidos", "Rápidos", "⚡"], ["mexer", "Mexer o corpo", "🤸"], ["musica", "Música", "🎵"], ["camera", "Câmera", "📷"],
];

/** Ferramentas para montar a brincadeira, e o Bingo: ficam na entrada "Diversos/Família", fora da lista comum e dos filtros. */
export const diverso = (j) => j.familia === "diversos";
/** Só o número de pessoas impede de verdade; na câmera, quem passa do máximo joga em grupos. */
export const cabe = (j, n) => (n >= j.min || !!j.telaLivre) && (n <= j.max || j.familia === "camera");

// [chave, pergunta, opções [valor, texto]]. Valor null = tanto faz. "aqui" = quem está na sala agora.
export const FILTROS = [
  ["gente", "Quantas pessoas?", [2, 3, 4, 5, 6, 8, 10, 12, 16].map((n) => [n, String(n)])],
  ["tv", "Televisão", [["sem", "📱 Não precisa de TV"], ["com", "📺 Só com TV"], ["longe", "🌎 Cada um na sua casa"]]],
  ["aparelho", "Na hora do jogo", [["cada", "Cada um no seu celular"], ["tela", "Todos na mesma tela"], ["roda", "Um celular passa na roda"]]],
  ["tempo", "Tempo", [["curto", "Até 5 min"], ["medio", "6 a 12 min"], ["longo", "15 min ou mais"]]],
];

const TESTES = {
  gente: (j, v, aqui) => cabe(j, v === "aqui" ? aqui : v),
  tv: (j, v) => (v === "sem" ? j.modos.includes("so-celulares") : v === "com" ? !j.modos.includes("so-celulares") : j.modos.includes("a-distancia")),
  aparelho: (j, v) => j.aparelho === v,
  tempo: (j, v) => (v === "curto" ? j.minutos <= 5 : v === "medio" ? j.minutos > 5 && j.minutos < 15 : j.minutos >= 15),
};
/** O jogo passa em todos os filtros ligados? `f` = { gente, tv, ... }; o que faltar ou for null não filtra. */
export const passa = (j, f, aqui = 0) => !diverso(j) && Object.entries(TESTES).every(([k, t]) => f[k] === undefined || f[k] === null || t(j, f[k], aqui));
export const ligados = (f) => Object.values(f).filter((v) => v !== undefined && v !== null).length;
