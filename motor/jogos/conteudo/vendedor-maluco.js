// Problemas do dia a dia para resolver com invenções inúteis. Próprios do projeto.
                                            

                                                       

const linha = (idade       , textos        )             => textos.split(";").map((texto) => ({ texto, idade }));

export const PROBLEMAS             = [
  ...linha(8, "meia molhada;pão que cai com a manteiga para baixo;sorvete que derrete rápido;cabelo que não baixa de manhã;controle remoto que some;soluço que não passa;cadarço que desamarra;louça que nunca acaba;pipoca que queima;cobertor curto demais"),
  ...linha(8, "coceira no meio das costas;mosquito zunindo no ouvido;guarda-chuva que vira com o vento;irmão que ocupa o sofá inteiro;gelo no pé na hora de dormir;biscoito que quebra dentro do leite;sol bem no olho;brinquedo espalhado pelo chão;sono na hora da lição;cachorro que não quer voltar do passeio"),
  ...linha(8, "tampa de pote que não abre;grão de arroz preso no dente;formiga no açúcar;chiclete no sapato;mochila pesada demais;porta que range;vontade de espirrar que não sai;suco que entorna na mesa;travesseiro sempre quente;fila do banheiro de manhã"),
  ...linha(12, "despertador que ninguém ouve;fone de ouvido todo embolado;celular que cai no rosto na cama;esquecer o nome de alguém;mensagem mandada para a pessoa errada;sacola que rasga na rua;não saber o que fazer para o jantar;óculos que embaçam;preguiça de levantar para apagar a luz;visita que não vai embora;pasta de dente no fim do tubo;planta que ninguém lembra de regar"),
];
