// Pratos da Cozinha Sabotada. Um por jogador na roda (no máximo 8).
                                            

                                                                                                 

const p = (prato        , fogo        , cortar        , emoji        )        => ({ prato, fogo, cortar, emoji, idade: 8 });

export const PRATOS          = [
  p("a sopa", "Fogo da sopa", "a cenoura", "🍲"),
  p("o arroz", "Fogo do arroz", "o alho", "🍚"),
  p("o feijão", "Fogo do feijão", "o louro", "🫘"),
  p("o bolo", "Forno do bolo", "a banana", "🍰"),
  p("o molho", "Fogo do molho", "o tomate", "🥫"),
  p("o macarrão", "Fogo do macarrão", "o manjericão", "🍝"),
  p("a torta", "Forno da torta", "a cebola", "🥧"),
  p("a farofa", "Fogo da farofa", "a salsinha", "🍳"),
];
