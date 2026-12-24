// Presentes do Amigo Ladrão. A nota vai de 1 (pior) a 32 (melhor) e não se repete.
                                            

                                                                                   

const linhas                     = [
  ["um chiclete já mastigado", "🫧"], ["uma meia furada", "🧦"], ["um pão dormido", "🥖"], ["uma pedra com cara feia", "🪨"],
  ["um guarda-chuva sem pano", "🌂"], ["um pé de chinelo só", "🩴"], ["uma caneta sem tinta", "🖊️"], ["um pote sem tampa", "🫙"],
  ["um calendário do ano passado", "📅"], ["um sabonete em formato de pato", "🧼"], ["uma colher de pau", "🥄"], ["um cacto pequeno", "🌵"],
  ["um par de meias coloridas", "🧦"], ["uma lanterna de cabeça", "🔦"], ["um quebra-cabeça de mil peças", "🧩"], ["uma pipa gigante", "🪁"],
  ["um travesseiro de nuvem", "☁️"], ["um bolo de chocolate inteiro", "🎂"], ["uma caixa de lápis de cor", "🖍️"], ["um jogo de panelinhas de brigadeiro", "🍫"],
  ["uma bola que brilha no escuro", "⚽"], ["um kit de mágico", "🎩"], ["uma barraca de acampar", "⛺"], ["um telescópio", "🔭"],
  ["um patinete", "🛴"], ["um aquário com peixinhos", "🐠"], ["uma bicicleta nova", "🚲"], ["um videogame inventado pela vovó", "🕹️"],
  ["uma casa na árvore", "🌳"], ["um passeio de balão", "🎈"], ["um filhote de dragão de pelúcia enorme", "🐉"], ["um baú de tesouro cheio", "💰"],
];

export const PRESENTES             = linhas.map(([nome, emoji], i) => ({ nome, emoji, nota: i + 1, idade: 8 }));
