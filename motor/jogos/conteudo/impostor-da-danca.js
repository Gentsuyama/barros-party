// 60 instruções de dança. Próprias, sem marca, música nem pessoa real. Têm de dar para ver só pelo boneco: braços, pernas, tronco.
                                            
const l = (idade       , v          ) => v.map((x) => ({ v: x, idade }));

export const DANCAS                                = [
  ...l(8, [
    "Dance como um robô com fome", "Dance como um polvo contente", "Dance como quem pisa em chão quente", "Dance como uma galinha chique",
    "Dance como um boneco de mola", "Dance como quem espanta mosquito", "Dance como um pinguim atrasado", "Dance como quem rega um jardim enorme",
    "Dance como um macaco no cipó", "Dance como quem lava uma janela gigante", "Dance como um caranguejo na praia", "Dance como uma onda do mar",
    "Dance como quem segura um guarda-chuva no vento", "Dance como um astronauta sem peso", "Dance como quem mexe um panelão de sopa", "Dance como um helicóptero",
    "Dance como quem pula poças de chuva", "Dance como um elefante de tromba comprida", "Dance como quem rema um barquinho", "Dance como uma árvore na ventania",
    "Dance como quem pinta uma parede bem alta", "Dance como um sapo animado", "Dance como quem puxa uma corda pesada", "Dance como uma borboleta preguiçosa",
    "Dance como quem toca uma bateria imaginária", "Dance como um relógio de ponteiros", "Dance como quem empilha caixas", "Dance como um cavalo de desfile",
    "Dance como quem estende roupa no varal", "Dance como um foguete decolando", "Dance como quem anda na corda bamba", "Dance como um urso coçando as costas",
    "Dance como quem amassa pão", "Dance como uma máquina de lavar", "Dance como quem dirige um ônibus cheio", "Dance como um canguru elegante",
    "Dance como quem pega estrelas no céu", "Dance como um esquiador descendo a montanha", "Dance como quem joga boliche", "Dance como um trem saindo da estação",
    "Dance como quem nada de costas", "Dance como um espantalho acordando", "Dance como quem procura a chave no bolso", "Dance como uma cobra encantada",
    "Dance como quem salva um pênalti", "Dance como um limpador de para-brisa", "Dance como quem embala um bebê", "Dance como uma pipa no céu",
  ]),
  ...l(12, [
    "Dance como quem perdeu o ônibus", "Dance como um garçom com dez bandejas", "Dance como quem tenta matar aula de ginástica", "Dance como um maestro bravo",
    "Dance como quem procura sinal de celular", "Dance como um zumbi na academia", "Dance como quem estaciona um avião", "Dance como um segurança de festa",
  ]),
  ...l(16, [
    "Dance como quem abriu a conta de luz", "Dance como quem está na fila do banco", "Dance como quem monta um armário sem manual", "Dance como quem finge trabalhar quando a chefia chega",
  ]),
];
