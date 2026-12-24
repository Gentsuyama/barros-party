// Sugestões de tema para quem não sabe o que escrever.
                                            

                                                       

const linha = (idade       , textos        )             => textos.split(";").map((texto) => ({ texto, idade }));

export const SUGESTOES             = [
  ...linha(8, "uma comida que você não suporta;um bicho que já chegou perto de você;um lugar aonde você já foi;uma coisa que você sabe fazer com o corpo;seu primeiro dia em algum lugar;um tombo engraçado;um brinquedo que você amava;um medo que você já teve;uma mania sua;um sonho esquisito;algo que você já perdeu;algo que você já quebrou;um presente que você ganhou;uma coisa que você coleciona ou já colecionou;um apelido que já te deram;uma comida que você misturou;uma fantasia que você já usou;um prêmio ou medalha;algo que você aprendeu sozinho;uma vez em que você se perdeu"),
  ...linha(8, "um bicho de estimação;sua matéria preferida na escola;uma apresentação para muita gente;a maior coisa que você já cozinhou;uma viagem de carro ou de ônibus;um esporte que você tentou;um instrumento musical;uma festa de aniversário;algo que você faz escondido e é bobo;uma coisa que você achou na rua"),
  ...linha(12, "seu primeiro trabalho ou tarefa paga;uma vergonha na escola;um corte de cabelo que deu errado;uma fila em que você ficou muito tempo;uma coincidência inacreditável;um curso que você largou;uma coisa que seus pais não sabem (leve!);um objeto que você guarda há anos"),
  ...linha(16, "um emprego estranho;uma compra da qual você se arrependeu;um mico em reunião ou entrevista;uma mudança de casa"),
];
