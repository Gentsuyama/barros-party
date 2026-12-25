                                            

                                         
const f = (...ts          )          => ts.map((t) => ({ idade: 8         , t }));

/** Pistas fracas que o fantasma pode mandar. Nunca texto livre. */
export const PISTAS = f(
  "Olhem quem fala pouco.", "Olhem quem fala demais.", "Cuidado com quem acusa rápido.", "Reparem em quem ri sem motivo.",
  "Vejam quem mudou de ideia.", "Desconfiem de quem concorda com tudo.", "Olhem quem votou junto.", "Alguém está calmo demais.",
);

/** Os papéis, em frases curtas (até 90 letras): carta secreta e folha "Papéis". */
                                                                                                                
const C = "Com a cidade, quando todos os culpados saem.", X = "Com os culpados, quando o lado deles empata em número com a cidade.";
export const FICHA                                                                                                                     = {
  culpado: { nome: "Culpado", emoji: "🦹", lado: "Culpados", carta: "Você é CULPADO", vence: X, noite: "Quem sai esta noite?", faz: "Toda noite escolhe quem vai sair do jogo. De dia, disfarça." },
  falsario: { nome: "Falsário", emoji: "🎭", lado: "Culpados", carta: "Você é o FALSÁRIO", vence: X, noite: "Quem vai parecer culpado?", faz: "Toda noite planta uma pista falsa: para o detetive, essa pessoa parece culpada." },
  detetive: { nome: "Detetive", emoji: "🔍", lado: "Cidade", carta: "Você é o DETETIVE", vence: C, noite: "Quem investigar?", faz: "Toda noite investiga alguém e descobre se é culpado. Cuidado com o falsário!" },
  anjo: { nome: "Anjo", emoji: "😇", lado: "Cidade", carta: "Você é o ANJO", vence: C, noite: "Quem proteger?", faz: "Toda noite protege alguém do ataque. Pode ser você." },
  perita: { nome: "Perita das Pegadas", emoji: "🔬", lado: "Cidade", carta: "Você é a PERITA", vence: C, noite: "De quem ver as pegadas?", faz: "Toda noite descobre se uma pessoa saiu de casa. Culpado sai, morador não." },
  delegada: { nome: "Delegada", emoji: "🚓", lado: "Cidade", carta: "Você é a DELEGADA", vence: C, noite: "Quem vai ficar preso em casa?", faz: "Toda noite prende alguém em casa: o poder dessa pessoa não funciona." },
  testemunha: { nome: "Testemunha", emoji: "👀", lado: "Cidade", carta: "Você é a TESTEMUNHA", vence: C, noite: "De quem você desconfia?", faz: "Na primeira noite recebe três nomes: um deles é culpado." },
  morador: { nome: "Morador", emoji: "🏠", lado: "Cidade", carta: "Você é MORADOR", vence: C, noite: "De quem você desconfia?", faz: "Toda noite aponta um suspeito. De manhã todos veem o mais apontado." },
};
export const ORDEM = Object.keys(FICHA)       ;
