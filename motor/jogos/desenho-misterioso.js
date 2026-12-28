// 51. Desenho Misterioso: o desenho aparece sozinho, traço por traço, até alguém apertar PARAR. Só saem daqui os traços já feitos.
import { adivinha } from "./adivinha.js?v=e68027fb61";
import { NOSSOS } from "./conteudo/desenhos-nossos.js?v=e68027fb61";
import DESENHOS from "./conteudo/desenhos.js?v=e68027fb61";

                                                            
const todos = new Map              ((DESENHOS.desenhos                                                       ).map(([, nome, tema, d]) => [nome, { nome, tema, d: [...d] }]));
for (const { nome, tema, d } of NOSSOS) { const x = todos.get(nome); if (x) x.d.push(...d); else todos.set(nome, { nome, tema, d: [...d] }); }
const TEMAS                             = [["animais", "Animais", "🐶"], ["comida", "Comida", "🍕"], ["objetos", "Objetos", "🔑"], ["lugares", "Lugares e natureza", "🌳"], ["transportes", "Transportes", "🚗"], ["corpo", "Corpo e roupas", "👕"], ["brinquedos", "Brinquedos e esporte", "⚽"]];
/** A chave é a coisa, e não o desenho: ela não se repete na sessão, só o jeito de desenhar muda. */
const chaves = (tema        ) => [...todos].filter(([, x]) => tema === "tudo" || x.tema === tema).map(([nome]) => nome);

export const jogo = adivinha({
  numero: 51, nome: "Desenho Misterioso", emoji: "✏️", musica: false, pergunta: "✏️ O que é isso?", comecar: "Desenhar", outra: "Próximo desenho", revelada: "🎉 Era isso!", credito: DESENHOS.credito,
  estilos: [{ v: "tudo", rotulo: "Tudo", emoji: "🎲" }, ...TEMAS.map(([v, rotulo, emoji]) => ({ v, rotulo, emoji }))],
  chaves,
  item: (chave) => { const n = todos.get(chave) .nome; return { nome: n[0].toUpperCase() + n.slice(1), artista: "" }; },
  tracos(chave, vez) { const d = todos.get(chave) .d; return d[vez % d.length]; },
});
