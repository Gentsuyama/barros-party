// Escalas: a ponta esquerda vale 0 e a direita vale 100. Próprias do projeto.
                                            

                                                                         

const linha = (idade       , pares        )           =>
  pares.split(",").map((p) => { const [esquerda, direita] = p.split("|"); return { esquerda, direita, idade }; });

export const ESCALAS           = [
  ...linha(8, "frio|quente,macio|duro,pequeno|enorme,lento|rápido,leve|pesado,silencioso|barulhento,doce|azedo,cheiroso|fedido,fácil|difícil,chato|divertido"),
  ...linha(8, "feio|bonito,barato|caro,seco|molhado,velho|novo,calmo|assustador,comum|raro,bagunçado|arrumado,sem graça|engraçado,fraco|forte,perto|longe"),
  ...linha(12, "comida ruim|comida ótima,coisa de criança|coisa de adulto,inútil|muito útil,presente péssimo|presente perfeito,dá preguiça|dá animação,pouca gente gosta|todo mundo gosta,acordar tarde|acordar cedo,coisa de inverno|coisa de verão,fora de moda|na moda,nojento|delicioso"),
  ...linha(12, "programa em casa|programa na rua,dá para esconder|impossível esconder,bicho medroso|bicho corajoso,talento sem valor|talento incrível,mico pequeno|mico gigante,some rápido|dura para sempre,desnecessário levar na viagem|essencial na viagem,pior cheiro|melhor cheiro,matéria chata|matéria legal,regra boba|regra importante"),
  ...linha(12, "profissão tranquila|profissão estressante,música para dormir|música para dançar,combina pouco com pizza|combina muito com pizza,esquece na hora|lembra para sempre,coisa de gente quieta|coisa de gente agitada,pouco educado|muito educado,desculpa fraca|desculpa boa,tarefa rápida|tarefa que não acaba"),
];
