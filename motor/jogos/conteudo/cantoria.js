// Só palavras soltas, comuns em cantigas e músicas. Nenhuma letra, título ou artista.
                                            

                                                     

const linha = (idade       , palavras        )         => palavras.split(",").map((palavra) => ({ palavra, idade }));

export const MOTES         = [
  ...linha(8, "lua,sol,estrela,céu,mar,rio,chuva,vento,flor,rosa,jardim,árvore,passarinho,borboleta,peixe,sapo,gato,cachorro,boi,cavalo"),
  ...linha(8, "casa,rua,cidade,janela,porta,escola,praia,fazenda,roda,ponte,barco,trem,carro,avião,bola,boneca,pipa,balão,sino,chapéu"),
  ...linha(8, "amor,coração,amigo,saudade,abraço,beijo,sorriso,alegria,sonho,festa,dança,música,canção,parabéns,feliz,natal,ano,dia,noite,manhã"),
  ...linha(8, "mãe,pai,menino,menina,criança,vida,mundo,terra,fogueira,neve,anel,pé,mão,olho,cabelo,sapato,azul,verde,amarelo,branco"),
  ...linha(12, "tempo,caminho,estrada,destino,esperança,lembrança,paz,liberdade,verão,madrugada,horizonte,segredo"),
];
