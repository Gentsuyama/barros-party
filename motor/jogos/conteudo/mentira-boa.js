// Perguntas esquisitas com resposta verdadeira. `tambem` = outros jeitos de escrever a verdade; `casa` = mentiras do app quando faltam as da sala.
                                            

                                                                                                           

const p = (idade       , pergunta        , certa        , tambem        , casa        )           =>
  ({ idade, pergunta, certa, tambem: tambem ? tambem.split(",") : [], casa: casa.split(",") });

export const PERGUNTAS             = [
  p(8, "Quantos corações tem um polvo?", "Três", "3,três corações,3 corações", "Cinco,Dois"),
  p(8, "De que cor é o sangue do polvo?", "Azulado", "azul,azul claro", "Verde,Transparente"),
  p(12, "Que animal faz cocô em forma de cubo?", "Vombate", "wombat,o vombate", "Tamanduá,Bicho-preguiça"),
  p(8, "De que cor é a pele do urso-polar, por baixo dos pelos?", "Preta", "preto", "Cor-de-rosa,Branca"),
  p(8, "O que a lontra-do-mar segura para não se afastar da outra enquanto dorme?", "A pata da outra", "pata,a pata,as patas,a mão da outra,mão,as mãos", "O próprio rabo,Uma concha"),
  p(8, "Qual é o único mamífero que voa de verdade?", "Morcego", "o morcego,morcegos", "Esquilo-voador,Gambá"),
  p(8, "Por que o flamingo fica cor-de-rosa?", "Pelo que ele come", "comida,a comida,alimentação,do que come,por causa da comida,o que ele come", "Pelo sol forte,Pela água salgada"),
  p(8, "Que fruta boia na água porque tem muito ar por dentro?", "Maçã", "a maçã", "Manga,Pera"),
  p(8, "O que alguns pinguins dão de presente no namoro?", "Uma pedrinha", "pedra,pedrinha,uma pedra,pedras", "Um peixinho,Uma pena"),
  p(8, "No cavalo-marinho, quem fica grávido?", "O macho", "macho,o pai,pai", "Quem for mais velho,O casal reveza"),
  p(12, "Que animal tem impressões digitais muito parecidas com as nossas?", "Coala", "o coala", "Guaxinim,Lontra"),
  p(12, "Quantos ossos a girafa tem no pescoço?", "Sete", "7,sete ossos,7 ossos", "Trinta e um,Doze"),
  p(8, "De que cor é a língua da girafa?", "Arroxeada", "roxa,roxo,roxa escura,preta,azul escuro", "Amarelada,Esverdeada"),
  p(12, "Em que parte do corpo ficam os ouvidos do grilo?", "Nas pernas", "pernas,nas patas,patas", "Na barriga,Nas antenas"),
  p(8, "Com que parte do corpo a borboleta sente o gosto?", "Com os pés", "pés,patas,com as patas,os pés", "Com as asas,Com as antenas"),
  p(8, "Que ave consegue voar para trás?", "Beija-flor", "o beija-flor,beija flor", "Andorinha,Coruja"),
  p(8, "Qual é o maior órgão do corpo humano?", "A pele", "pele", "O pulmão,O intestino"),
  p(12, "Qual é o menor osso do corpo humano?", "Estribo", "o estribo", "Ossinho do nariz,Ossinho do dedinho"),
  p(12, "Que planeta gira praticamente deitado?", "Urano", "o urano", "Marte,Netuno"),
  p(12, "Em que planeta um dia dura mais que um ano?", "Vênus", "o vênus", "Júpiter,Marte"),
  p(12, "Que planeta boiaria numa banheira gigante?", "Saturno", "o saturno", "Netuno,Marte"),
  p(12, "O que se usava para apagar lápis antes da borracha?", "Miolo de pão", "pão,miolo do pão", "Cera de vela,Casca de batata"),
  p(12, "Para que serve o líquido avermelhado que sai da pele do hipopótamo?", "Protetor solar", "protetor,proteger do sol,para proteger do sol", "Espantar mosquitos,Chamar o namorado"),
  p(8, "De que cor é a chamada caixa-preta dos aviões?", "Laranja", "alaranjada,cor de laranja,vermelho alaranjado", "Amarela,Prateada"),
  p(8, "O que a estrela-do-mar consegue fazer crescer de novo?", "Os braços", "braço,braços,as pontas,pontas", "Os dentes,Os olhos"),
  p(12, "Onde fica o coração do camarão?", "Na cabeça", "cabeça", "Na cauda,Na barriga"),
  p(12, "Quantas pálpebras o camelo tem em cada olho?", "Três pálpebras", "três,3,3 pálpebras", "Cinco,Uma só"),
  p(8, "O que o camelo guarda na corcova?", "Gordura", "banha,a gordura", "Água,Leite"),
  p(12, "Do que é feito o chifre do rinoceronte?", "Queratina", "o mesmo das unhas,unha,material da unha,cabelo", "Marfim,Cálcio puro"),
  p(8, "Que país tem o mapa em forma de bota?", "Itália", "a itália", "Grécia,Chile"),
  p(12, "Como o sapo costuma beber água?", "Pela pele", "pele,com a pele", "Pelo nariz,Pelos olhos"),
  p(8, "Que animal do mar dorme com metade do cérebro acordada?", "Golfinho", "o golfinho,golfinhos", "Caranguejo,Água-viva"),
  p(8, "Como o castor avisa os outros que há perigo?", "Batendo a cauda", "bate o rabo,batendo o rabo,com a cauda,com o rabo", "Piscando um olho,Jogando gravetos"),
  p(12, "Qual é o único continente sem formigas nativas?", "Antártida", "antártica,a antártida", "Europa,Oceania"),
  p(12, "Antes de ficar famosa na cor laranja, a cenoura era muitas vezes de que cor?", "Roxa", "roxo", "Cinza,Vermelha de bolinhas"),
  p(12, "Que metal é líquido na temperatura de um dia comum?", "Mercúrio", "o mercúrio", "Chumbo,Estanho"),
  p(8, "Como a lagartixa consegue grudar na parede?", "Com pelinhos minúsculos", "pelos,pelinhos,pelos minúsculos,pelinhos nas patas", "Com cola na barriga,Com ventosas de baba"),
  p(12, "Que bichinho as formigas criam como gado, para tirar um líquido doce?", "Pulgão", "pulgões,o pulgão", "Minhoca,Joaninha"),
  p(8, "Que planta pode crescer quase um metro em um só dia?", "Bambu", "o bambu", "Girassol,Cacto"),
  p(8, "O que dá para contar no tronco cortado para saber a idade da árvore?", "Os anéis", "anéis,anel,círculos,os círculos,aneis do tronco", "As rachaduras,As manchas"),
];
