// Os três mundos e as suas escadas. Bicho novo é uma linha aqui e um desenho em arte.js: o motor só conhece os tipos de habilidade.
// vel: unidades por segundo. giro: de 0 a 1, o quanto obedece na hora (baixo = pesado, escorrega). hab: o tipo, em HABILIDADES.
/** dura e volta em segundos. nota: o que faz, em poucas palavras. livre: ninguém come quem está usando. */
export const HABILIDADES = {
  corre: { dura: 1.6, volta: 5, nota: "Dispara na frente!" },
  bote: { dura: 0.42, volta: 3.2, nota: "Avança de uma vez!" },
  salto: { dura: 0.62, volta: 3, nota: "Pula por cima de todos!", livre: true },
  plana: { dura: 1.7, volta: 5.5, nota: "Passa por cima de tudo!", livre: true },
  cavar: { dura: 2.2, volta: 6, nota: "Some por baixo e ninguém pega!", livre: true },
  casco: { dura: 2.4, volta: 6, nota: "Fecha e ninguém morde!", livre: true },
  infla: { dura: 2, volta: 6.5, nota: "Incha e empurra quem chega!", livre: true },
  tinta: { dura: 1, volta: 6, nota: "Solta uma nuvem que atrasa!" },
  lingua: { dura: 0.35, volta: 3, nota: "Puxa a comida de longe!" },
  choque: { dura: 0.4, volta: 6.5, nota: "Deixa todos em volta tontos!" },
  rugido: { dura: 0.4, volta: 6, nota: "Empurra todo mundo para longe!" },
  some: { dura: 3.4, volta: 7, nota: "Ninguém vê você!" },
  suga: { dura: 1.5, volta: 6, nota: "Puxa os menores para a boca!" },
};
const b = (nome, artigo, emoji, vel, giro, hab, golpe, icone) => ({ nome, artigo, emoji, vel, giro, hab, golpe, icone });
export const MUNDOS = [
  { nome: "Fundo do Mar", curto: "Mar", emoji: "🌊", nota: "Do camarão à baleia.", toca: "coral", bichos: [
    b("Camarão", "o", "🦐", 6.2, 0.3, "salto", "Pulinho", "💨"),
    b("Cavalo-marinho", "o", "🐴", 5.7, 0.2, "some", "Disfarce", "🫥"),
    b("Peixe-palhaço", "o", "🐠", 6.5, 0.26, "corre", "Nadada", "⚡"),
    b("Baiacu", "o", "🐡", 5.7, 0.2, "infla", "Inchar", "🎈"),
    b("Água-viva", "a", "🪼", 5.4, 0.1, "choque", "Choque", "✨"),
    b("Polvo", "o", "🐙", 5.9, 0.22, "tinta", "Tinta", "🖤"),
    b("Tartaruga", "a", "🐢", 5.5, 0.12, "casco", "Casco", "🛡️"),
    b("Arraia", "a", "🪁", 5.9, 0.12, "cavar", "Na areia", "🏖️"),
    b("Golfinho", "o", "🐬", 6.3, 0.16, "plana", "Pirueta", "🌀"),
    b("Tubarão", "o", "🦈", 5.9, 0.09, "bote", "Dentada", "🦷"),
    b("Baleia", "a", "🐋", 5.9, 0.08, "suga", "Bocão", "🌪️"),
  ] },
  { nome: "Mata Fechada", curto: "Mata", emoji: "🌳", nota: "Da formiga à onça.", toca: "tronco", bichos: [
    b("Formiga", "a", "🐜", 6.2, 0.4, "corre", "Correria", "⚡"),
    b("Grilo", "o", "🦗", 5.9, 0.3, "salto", "Salto", "💨"),
    b("Sapo", "o", "🐸", 5.7, 0.28, "lingua", "Língua", "👅"),
    b("Camaleão", "o", "🦎", 5.6, 0.25, "some", "Disfarce", "🫥"),
    b("Ouriço", "o", "🦔", 5.7, 0.24, "infla", "Espinhos", "🌵"),
    b("Jabuti", "o", "🐢", 5.3, 0.2, "casco", "Casco", "🛡️"),
    b("Tatu", "o", "🕳️", 5.9, 0.22, "cavar", "Cavar", "🕳️"),
    b("Macaco", "o", "🐒", 6.2, 0.26, "plana", "Cipó", "🌿"),
    b("Sucuri", "a", "🐍", 5.6, 0.14, "bote", "Bote", "🎯"),
    b("Lobo-guará", "o", "🐺", 6.1, 0.18, "rugido", "Uivo", "🌙"),
    b("Onça-pintada", "a", "🐆", 6.4, 0.18, "bote", "Pulo da onça", "🐾"),
  ] },
  { nome: "Alto do Céu", curto: "Céu", emoji: "☁️", nota: "Do vaga-lume ao dragão.", toca: "ninho", bichos: [
    b("Vaga-lume", "o", "✨", 6, 0.3, "choque", "Clarão", "💡"),
    b("Abelha", "a", "🐝", 6.2, 0.32, "corre", "Zum", "⚡"),
    b("Borboleta", "a", "🦋", 5.6, 0.2, "tinta", "Pó mágico", "🌸"),
    b("Beija-flor", "o", "🐦", 6.4, 0.4, "salto", "Zás", "💨"),
    b("Morcego", "o", "🦇", 5.9, 0.24, "some", "Sombra", "🫥"),
    b("Arara", "a", "🦜", 5.9, 0.18, "rugido", "Grito", "📣"),
    b("Tucano", "o", "🐤", 5.7, 0.18, "lingua", "Bicão", "🍌"),
    b("Urubu", "o", "🪶", 5.7, 0.1, "plana", "Planar", "🪂"),
    b("Pelicano", "o", "🦢", 5.6, 0.12, "suga", "Papo", "🌪️"),
    b("Gavião", "o", "🦅", 6.1, 0.12, "bote", "Mergulho", "🎯"),
    b("Dragão", "o", "🐉", 6.1, 0.12, "rugido", "Sopro", "🔥"),
  ] },
];
export const DEGRAUS = 11, TOPO = DEGRAUS - 1;
