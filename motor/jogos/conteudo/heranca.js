// Documentos da Herança. Inventados para o projeto.
                                            

                                                                            
                                                                                                     

const d = (cat           , emoji        , valor        , nome        )            => ({ cat, emoji, valor, nome, idade: 8 });

export const NOME_CATEGORIA                            = { imovel: "imóvel", veiculo: "veículo", bicho: "bicho", objeto: "objeto", papel: "papel" };

export const TESTAMENTO = "Rascunho do testamento";

export const DOCUMENTOS              = [
  d("papel", "📜", 2, TESTAMENTO),
  d("imovel", "🏖️", 9, "Escritura da casa de praia"),
  d("imovel", "🏡", 7, "Escritura do sítio"),
  d("imovel", "🏢", 8, "Escritura do apartamento"),
  d("imovel", "🏚️", 3, "Escritura do galpão torto"),
  d("imovel", "🏝️", 6, "Posse de uma ilhota"),
  d("imovel", "🅿️", 4, "Vaga de garagem eterna"),
  d("veiculo", "🚗", 6, "Recibo do fusca azul"),
  d("veiculo", "🛥️", 8, "Registro da lancha"),
  d("veiculo", "🚲", 2, "Nota da bicicleta dupla"),
  d("veiculo", "🚚", 5, "Documento da kombi"),
  d("veiculo", "🛵", 4, "Papel da lambreta"),
  d("veiculo", "🚜", 5, "Nota do trator verde"),
  d("bicho", "🦜", 4, "Guarda do papagaio falante"),
  d("bicho", "🐐", 3, "Guarda da cabra Jurema"),
  d("bicho", "🐢", 3, "Guarda do jabuti centenário"),
  d("bicho", "🐈", 2, "Guarda do gato mandão"),
  d("bicho", "🐎", 7, "Registro do cavalo campeão"),
  d("bicho", "🐔", 1, "Guarda das sete galinhas"),
  d("objeto", "🕰️", 5, "Certificado do relógio cuco"),
  d("objeto", "🎹", 6, "Recibo do piano desafinado"),
  d("objeto", "🖼️", 8, "Laudo do quadro do tio"),
  d("objeto", "🪙", 7, "Inventário das moedas antigas"),
  d("objeto", "🛋️", 1, "Nota do sofá rasgado"),
  d("objeto", "🏆", 2, "Lista dos troféus de dominó"),
  d("papel", "🗺️", 5, "Mapa do quintal com um X"),
  d("papel", "🔑", 4, "Chave do cofre e bilhete"),
  d("papel", "📒", 6, "Caderneta das dívidas"),
  d("papel", "🧾", 3, "Receita secreta de pudim"),
  d("papel", "💌", 1, "Carta que ninguém abriu"),
  d("papel", "🎟️", 4, "Bilhete de sorteio do bairro"),
  d("objeto", "⛵", 3, "Caixa do barco de garrafa"),
];
