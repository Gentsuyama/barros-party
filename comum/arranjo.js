// Escolhe o arranjo da tela principal só olhando os blocos: nenhum jogo precisa dizer nada. Função pura, sem página.
// Zonas: msg (o recado), pri (o principal), lado (o apoio), mando (botões de quem abriu a sala). Pé: a turma, com os pontos ou com quem já foi.
// Arranjos: palavra, gente, lista, figura, grade, faixa e cheia. docs/TELA-PRINCIPAL.md explica cada um. Quem dá o tamanho às zonas é telao.js.
const TEXTO = new Set(["texto", "emoji", "barra"]), MANDO = new Set(["mandoDosTimes", "barra-da-tela", "escolha", "botao", "entrada", "campos", "desenhar"]);
const LARGAS = new Set(["regua"]), ESP_LARGA = new Set(["corda"]), ESP_GRADE = new Set(["cartas"]), ESP_APOIO = new Set(["adivinha-capa", "adivinha-parar"]);
/** O jogo cobre a tela toda: câmera sempre, a música enquanto toca, e os jogos em que cada um joga no próprio aparelho, até acabar (ou até no fim, quando a festa é no próprio mapa). */
const ENCHEM = new Set(["buraco", "cerca", "cobrinhas", "defesa", "futebol", "obstaculos", "tinta", "vira-coisa"]), ATE_NO_FIM = new Set(["bombas", "poker", "ultimo"]);
const enche = (b) => b.nome === "camera" || (b.nome === "teclas" && b.dados.fase === "tocar") || ((b.nome === "esquadrao" || b.nome === "gramado") && b.dados.fase === "jogo") || (ENCHEM.has(b.nome) && b.dados.fase !== "fim") || ATE_NO_FIM.has(b.nome) || b.dados?.cheia === true;

const numero = (x) => /^[+-]?\d+$/.test(String(x ?? "").trim());
/** "pensando / pronto" de todo mundo: é a chamada, não o assunto da tela. */
export const ehChamada = (b) => b.t === "jogadores" && b.itens.length > 0 && b.itens.every((i) => i.nota === "pensando" || i.nota === "pronto");
/** Uma linha por pessoa, só com o total: é o placar do meio do jogo. */
export const ehPlacar = (b) => b.t === "lista" && b.itens.length > 1 && b.itens.every((i) => i.jogador && numero(i.extra) && !i.tom && !i.riscado);
/** Uma linha por equipe, com a cor dela. */
export const ehEquipes = (b) => b.t === "lista" && b.itens.length > 0 && b.itens.length <= 8 && b.itens.every((i) => i.cor);

/** `placar`: os pontos da sala, se a tela do jogo ainda não os mostra. `ganhos`: o placar da sala com o que cada um ganhou agora ("+2"), mesmo que a tela já mostre os pontos. */
export function repartir(tela, { fase = "jogo", placar = null, ganhos = null } = {}) {
  const z = { msg: [], pri: [], lado: [], mando: [] };
  // As placas dos times trazem junto os botões de quem manda (sortear, desfazer, zerar): eles descem para a faixa dos botões.
  const bs = tela.blocos.flatMap((b) => (b.t !== "placas" ? [b] : [...(b.itens.length ? [b] : []), ...(b.mexe ? [{ t: "mandoDosTimes", sortear: b.sortear, desfaz: b.desfaz, zera: b.zera }] : [])]));
  let chamada = null, pontos = placar, arranjo = null;
  const figura = bs.find((b) => ["desenho", "imagem"].includes(b.t) || (b.t === "placas" && !b.faixa) || (b.t === "especial" && !ESP_APOIO.has(b.nome)) || LARGAS.has(b.t));
  const chamadas = bs.filter(ehChamada), listas = bs.filter((b) => b.t === "lista");
  const temAssunto = bs.some((b) => !ehChamada(b) && b.t !== "trilha" && !MANDO.has(b.t));
  // O placar do jogo vai para o pé quando a tela tem outro assunto; sozinho, ele é o assunto.
  const placarDoJogo = fase === "jogo" && !pontos && listas.find((b) => ehPlacar(b) && bs.some((o) => o !== b && !TEXTO.has(o.t) && !MANDO.has(o.t) && !ehChamada(o)));
  if (placarDoJogo) pontos = placarDoJogo.itens.map((i) => ({ jogador: i.jogador, nome: i.texto, pontos: Number(i.extra), mais: ganhos?.find((x) => x.jogador === i.jogador)?.mais }));
  bs.forEach((b) => {
    if (b === placarDoJogo) return;
    if (temAssunto && b === chamadas[0]) { chamada = b.itens; return; }
    if (MANDO.has(b.t)) return z.mando.push(b);
    if (TEXTO.has(b.t)) return z.msg.push(b);
    if (b.t === "trilha") return z.lado.push(b); // o caminho do jogo fica numa coluna só dele
    if (figura && b !== figura && b.t === "placas" && b.itens.length === 1 && b.itens[0].texto) return z.msg.push(b); // "quem apertou PARAR": é o recado da hora
    if (b.t === "placas" && b.faixa) return z.lado.push(b); // só os pontos: faixa baixa, o assunto fica com o resto
    if (figura) { (b === figura || (b.t === "desenho" && b.par) ? z.pri : z.lado).push(b); return; }
    z.pri.push(b);
  });
  const par = figura?.t === "desenho" && z.pri.length > 1, nome = figura?.nome;
  if (figura?.t === "especial" && enche(figura)) arranjo = "cheia";
  // Grade que o jogo fixou (as 20 figuras dos Espiões) ou com apoio: usa a altura toda, e o resto fica ao lado.
  else if (figura && ESP_GRADE.has(nome) && (figura.dados.colunas || z.lado.length || (z.msg.length && figura.dados.cartas.length <= 6))) arranjo = "figura";
  else if (figura) arranjo = par || figura.t === "placas" || ESP_GRADE.has(nome) || figura.par ? "grade" : LARGAS.has(figura.t) || ESP_LARGA.has(nome) || nome === "teclas" ? "faixa" : "figura";
  else if (!z.pri.length) arranjo = "palavra";
  else {
    const temLista = z.pri.some((b) => b.t === "lista"), temGente = z.pri.some((b) => b.t === "jogadores");
    if (temLista && temGente) {
      // Equipe, a gente dela, equipe, a gente dela: vira uma coluna para cada. Senão, a gente de um lado e a lista do outro.
      if (z.pri.length >= 4 && ehEquipes(z.pri[0])) arranjo = "lista"; else { arranjo = "gente"; z.lado.push(...z.pri.filter((b) => b.t === "lista")); z.pri = z.pri.filter((b) => b.t !== "lista"); }
    } else arranjo = temLista ? "lista" : "gente";
  }
  if (arranjo === "cheia") pontos = null; // quem cobre a tela já mostra os pontos dele
  return { arranjo, zonas: z, chamada, pontos };
}
