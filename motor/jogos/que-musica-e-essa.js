// 50. Que Música É Essa?: a música toca na tela principal, sem nome nem capa, até alguém apertar PARAR. Quem toca é web/especiais/adivinha-musica.js.
import { adivinha } from "./adivinha.js?v=76cacd76d3";
import CLIPES from "./conteudo/clipes.js?v=76cacd76d3";
import MUSICAS from "./conteudo/musicas.js?v=76cacd76d3";
import VIDEOS from "./conteudo/videos.js?v=76cacd76d3";

// "a:<número>" é música da Apple (tem trecho e capa; `videos` diz qual é o clipe dela). "v:<código>" só existe em vídeo.
const lista = MUSICAS                                                         , videos = VIDEOS                                               , clipes = CLIPES                                                                 ;
const ESTILOS                             = [["sertanejo", "Sertanejo", "🤠"], ["pop", "Pop", "🎤"], ["rock", "Rock", "🎸"], ["mpb", "MPB", "🇧🇷"], ["samba", "Samba e pagode", "🥁"], ["forro", "Forró", "🪗"], ["funk", "Funk", "🕺"], ["infantil", "Infantil", "🧸"], ["filmes", "Filmes e desenhos", "🎬"], ["anos", "Anos 80 e 90", "📼"], ["internacional", "Internacional", "🌎"], ["gospel", "Gospel", "🙏"], ["natal", "Natal", "🎄"]];
const todas = new Map(Object.values(lista).flat().map((m) => ["a:" + m[0], m])), soClipe = new Map(Object.values(clipes).flat().map((c) => ["v:" + c[0], c]));

export const jogo = adivinha({
  numero: 50, nome: "Que Música É Essa?", emoji: "🎧", musica: true, pergunta: "🎵 Que música é essa?", comecar: "Tocar", outra: "Próxima música", revelada: "🎉 Era essa!",
  estilos: [{ v: "tudo", rotulo: "Tudo misturado", emoji: "🎲" }, ...ESTILOS.map(([v, rotulo, emoji]) => ({ v, rotulo, emoji }))],
  chaves(estilo, soVideo) {
    const de =    (x                     ) => (estilo === "tudo" ? Object.values(x).flat() : x[estilo] ?? []), ids = de(lista).map((m) => m[0]);
    return [...new Set(soVideo ? [...ids.filter((id) => videos[id]).map((id) => "a:" + id), ...de(clipes).map((c) => "v:" + c[0])] : ids.map((id) => "a:" + id))];
  },
  item(chave) {
    const c = soClipe.get(chave);
    if (c) return { nome: c[1], artista: c[2], video: [c[0], c[3]] };
    const m = todas.get(chave) , video = videos[m[0]];
    return { nome: m[1], artista: m[2], ...(video ? { video } : {}) };
  },
});
