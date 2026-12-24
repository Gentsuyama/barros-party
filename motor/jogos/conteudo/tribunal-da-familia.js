// Acusações bobas e provas malucas. Próprias do projeto.
                                            

                                                   

const linha = (idade       , textos        )         => textos.split(";").map((texto) => ({ texto, idade }));

/** Completam a frase "Fulano..." */
export const ACUSACOES         = [
  ...linha(8, "comeu a última rabanada;escondeu o controle remoto na geladeira;ensinou o cachorro a pedir pizza;usou a toalha de todo mundo;trocou o açúcar pelo sal;deixou a luz do banheiro acesa a noite toda;roncou tão alto que acordou o vizinho;calçou um pé de cada sapato de propósito;conversa escondido com as plantas;sumiu com um pé de cada meia da casa"),
  ...linha(8, "comeu o recheio e deixou o biscoito;contou o final do filme antes de começar;guardou o pote de sorvete cheio de feijão;cantou no chuveiro por duas horas;adotou uma formiga sem avisar ninguém;deu nome para todos os garfos;usou o rodo como guitarra na sala;escondeu brigadeiro dentro do travesseiro;fingiu dormir para não lavar a louça;riu sozinho no meio do almoço"),
  ...linha(8, "pintou um bigode no retrato da sala;fez pipoca e não chamou ninguém;deixou só um gole no fundo da garrafa;ocupou o melhor lugar do sofá por três dias;ensaiou discurso para o espelho;vestiu o pijama na festa da família;colecionou tampinhas na gaveta de talheres;prometeu fazer o bolo e comprou pronto"),
  ...linha(12, "mandou áudio de oito minutos para dizer um sim;criou um grupo só para falar do grupo;salvou o contato de todo mundo com apelido estranho;pôs o despertador para tocar vinte vezes;disse que estava chegando e ainda nem tinha tomado banho;levou marmita para uma festa e voltou com duas;abriu a geladeira quinze vezes procurando novidade;deu palpite na receita sem nunca ter cozinhado;fingiu não ver a mensagem da família;guardou todas as sacolas do mundo;pediu um pedacinho e comeu metade;tirou quarenta fotos iguais do mesmo prato"),
];

/** Objetos que a defesa tem de usar na história. */
export const PROVAS         = [
  ...linha(8, "um pé de meia furado;uma banana com óculos;um guarda-chuva sem pano;uma foto de um pato de gravata;um bilhete escrito por um peixe;meio pão de queijo;um chinelo que só anda para trás;um controle remoto sem pilha;uma pena de um pássaro muito fofoqueiro;um despertador que dorme demais"),
  ...linha(8, "um mapa desenhado em um guardanapo;uma colher torta;um boneco de massinha que viu tudo;um sapato cheio de confete;um pente sem dentes;uma lupa que só aumenta formiga;um diploma de soneca;uma pipoca do tamanho de um punho;um pote de tampa que não é dele;uma peruca de macarrão"),
  ...linha(8, "um ingresso de circo de pulgas;uma medalha de campeão de cosquinha;um caderno com uma única palavra: talvez;um abacaxi que serve de testemunha;uma buzina de bicicleta;um elefante de pelúcia com curativo;uma chave que não abre nada;um recibo de dez mil bananas"),
  ...linha(12, "um laudo assinado pelo papagaio do vizinho;uma ata de reunião das meias perdidas;um vídeo de segurança que só mostra o teto;um certificado de inocência feito à mão;uma receita de bolo manchada de calda;um boletim do tempo do ano passado;um cupom vencido de abraço grátis;um relatório de um gato muito sério;uma agenda cheia de desenhos de nuvem;um carimbo que diz quase;uma almofada que guarda segredos;um guardanapo com três assinaturas tortas"),
];
