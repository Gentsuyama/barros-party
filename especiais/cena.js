// A cena da Memória do Caos: grade de figuras para olhar, marcar e conferir.
export const css = true;

const el_ = (tag, classe, texto) => {
  const n = document.createElement(tag);
  if (classe) n.className = classe;
  if (texto !== undefined) n.textContent = texto;
  return n;
};

export function montar(el, dados, api) {
  let d = dados, marcados = new Set(), rodada = dados.rodada, enviado = false, relogio = 0;
  const caixa = el_("div", "cn");
  el.append(caixa);

  function enviar() {
    if (enviado || !marcados.size) return;
    enviado = true;
    api.enviar("marcar", [...marcados]);
    desenhar();
  }

  function grade(itens, titulo, conferir) {
    const bloco = el_("div", "cn-bloco");
    if (titulo) bloco.append(el_("p", "cn-titulo", titulo));
    const g = el_("div", "cn-grade");
    g.style.gridTemplateColumns = `repeat(${d.colunas}, 1fr)`;
    const certas = new Set(conferir ? d.certas ?? [] : []);
    const minhas = new Set(d.marcar ? marcados : d.marcadas ?? []);
    itens.forEach((figura, i) => {
      const casa = el_(d.marcar ? "button" : "div", "cn-casa", figura);
      if (!figura) casa.classList.add("cn-vazia");
      if (certas.has(i)) casa.classList.add("cn-mudou");
      if (minhas.has(i)) casa.classList.add(!d.certas ? "cn-marcada" : certas.has(i) ? "cn-achou" : "cn-errou");
      if (d.marcar) {
        casa.setAttribute("aria-label", `Casa ${i + 1}: ${figura || "vazia"}`);
        casa.setAttribute("aria-pressed", String(minhas.has(i)));
        casa.disabled = enviado;
        casa.addEventListener("click", () => {
          if (marcados.has(i)) marcados.delete(i);
          else if (marcados.size < d.marcar) marcados.add(i);
          desenhar();
        });
      }
      g.append(casa);
    });
    bloco.append(g);
    return bloco;
  }

  function desenhar() {
    caixa.replaceChildren();
    caixa.classList.toggle("cn-duas", !!d.antes);
    caixa.classList.toggle("cn-palco", !!api.palco);
    if (d.antes) caixa.append(grade(d.antes, "Antes", true), grade(d.itens, "Depois", true));
    else caixa.append(grade(d.itens, "", true));
    if (d.marcar) {
      const botao = el_("button", "cn-pronto", enviado ? "Enviado!" : `Pronto (${marcados.size} de ${d.marcar})`);
      botao.disabled = enviado || !marcados.size;
      botao.addEventListener("click", enviar);
      caixa.append(botao);
    }
  }

  // Quem marcou e esqueceu o botão não perde a resposta.
  relogio = setInterval(() => { if (d.marcar && d.fim && api.agora() > d.fim - 1500) enviar(); }, 250);
  desenhar();

  return {
    atualizar(novos) {
      if (novos.rodada !== rodada) { rodada = novos.rodada; marcados = new Set(); enviado = false; }
      if (JSON.stringify(novos) === JSON.stringify(d)) return;
      d = novos;
      desenhar();
    },
    desmontar() { clearInterval(relogio); caixa.remove(); },
  };
}
