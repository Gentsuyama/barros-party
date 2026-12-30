// 20. Amigo Ladrão: cada um blefa sobre o seu pacote e, na vez, fica com ele ou troca.
import { Recusa,                                                  } from "./contrato.js?v=02de06fb7f";
import { PRESENTES,               } from "./conteudo/amigo-ladrao.js?v=02de06fb7f";
import { daIdade, explicar, lerEscolha, nomeDe, quemFalta, seg } from "./util.js?v=02de06fb7f";

               
                                                                                                        
                                                                                             
                                                                                                          
  

const T_FALAR = 20, T_TROCAR = 30;

const daVez = (e        ) => e.ordem[e.vez % e.ordem.length];
const meu = (e        , id        ) => e.presentes[e.pacote[id]];
const frase = (p          ) => `No seu pacote: ${p.nome}.`;

function passar(e        , agora        ) {
  e.vez++;
  if (e.fase === "falar" && e.vez < e.ordem.length) e.prazo = agora + seg(T_FALAR);
  else if (e.fase === "falar") { e.fase = "trocar"; e.vez = 0; e.prazo = agora + seg(T_TROCAR); }
  else if (e.vez < e.ordem.length * e.voltas) e.prazo = agora + seg(T_TROCAR);
  else {
    const melhor = [...e.ordem].sort((a, b) => meu(e, b).nota - meu(e, a).nota)[0];
    e.fase = "fim"; e.vencedores = [melhor];
    e.texto = `${nomeDe(e.js, melhor)} ficou com o melhor presente: ${meu(e, melhor).nome}!`;
  }
}

const pacotes = (e        , destaque        )        => ({
  t: "lista",
  itens: e.ordem.map((id) => ({ texto: nomeDe(e.js, id), jogador: id, extra: `🎁 ${e.pacote[id] + 1}`, tom: id === destaque ? ("grande"         ) : undefined })),
});

function fazer(e        , id               )                {
  const tv = id === null, V = nomeDe(e.js, daVez(e));
  if (e.fase === "espiar") return !tv && e.prontos.includes(id) ? { agora: "Espere os outros espiarem.", porque: "Depois, cada um conta o que tem no pacote. Vale mentir." }
    : { agora: tv ? "Segurem o dedo no pacote do celular e espiem." : "Segure o dedo no pacote e espie.", porque: "Pode ser bom ou uma meia furada. Vence quem terminar com o melhor." };
  if (e.fase === "falar") return daVez(e) === id ? { agora: "Diga em voz alta o que tem no seu pacote.", porque: "Pode ser verdade ou mentira. Fale bem, e alguém vai querer trocar." }
    : { agora: `${tv ? "Escutem" : "Escute"} ${V}. Será verdade?`, porque: "Depois, na sua vez, você pode trocar de pacote com alguém." };
  if (e.fase === "trocar") return daVez(e) === id ? { agora: "Fique com o seu ou troque com alguém.", porque: "Trocou, os pacotes mudam de mão na hora. Ninguém mais vê o que tem dentro." }
    : { agora: tv ? `${V} decide: ficar ou trocar?` : `Convença ${V} a trocar, ou não, com você.`, porque: tv ? "Falem bem ou mal do seu pacote. No fim, vence o melhor presente." : "Quer se livrar do seu? Fale bem dele. Quer ficar? Fale mal." };
}

export const jogo                 = explicar({
  numero: 20,
  iniciar(js, op, s, agora) {
    const presentes = s.varios(daIdade(PRESENTES, op.idade), js.length);
    return {
      js, presentes, pacote: Object.fromEntries(js.map((j, i) => [j.id, i])), ordem: s.embaralhar(js.map((j) => j.id)),
      voltas: js.length <= 4 ? 4 : js.length === 5 ? 3 : 2, fase: "espiar", vez: 0, prazo: agora + seg(30), prontos: [], semVolta: {}, jornal: [], trocas: 0,
      vencedores: [], texto: "",
    };
  },
  agir(e, id, a, _s, agora) {
    if (!e.js.some((j) => j.id === id)) throw new Recusa("Você não está no jogo.");
    if (e.fase === "espiar" && a.tipo === "pronto") {
      if (!e.prontos.includes(id)) e.prontos.push(id);
      if (e.prontos.length === e.js.length) { e.fase = "falar"; e.vez = 0; e.prazo = agora + seg(T_FALAR); }
    } else if (e.fase === "falar" && a.tipo === "falei") {
      if (daVez(e) !== id) throw new Recusa("Ainda não é a sua vez.");
      passar(e, agora);
    } else if (e.fase === "trocar" && (a.tipo === "ficar" || a.tipo === "trocar")) {
      if (daVez(e) !== id) throw new Recusa("Ainda não é a sua vez.");
      if (a.tipo === "ficar") e.jornal = [`${nomeDe(e.js, id)} ficou com o seu.`, ...e.jornal].slice(0, 3);
      else {
        const alvo = lerEscolha(a, e.ordem.filter((x) => x !== id && x !== e.semVolta[id]));
        [e.pacote[id], e.pacote[alvo]] = [e.pacote[alvo], e.pacote[id]];
        e.semVolta[alvo] = id; // não pode destrocar na hora
        e.trocas++;
        e.jornal = [`${nomeDe(e.js, id)} trocou com ${nomeDe(e.js, alvo)}!`, ...e.jornal].slice(0, 3);
      }
      delete e.semVolta[id];
      passar(e, agora);
    } else throw new Recusa("Agora não dá.");
  },
  tempo(e, agora) {
    if (e.fase === "fim" || agora < e.prazo) return;
    if (e.fase === "espiar") { e.fase = "falar"; e.vez = 0; e.prazo = agora + seg(T_FALAR); }
    else passar(e, agora);
  },
  visaoDoJogador(e, id)       {
    if (e.fase === "fim") return { titulo: e.vencedores.includes(id) ? "Você venceu!" : "Pacotes abertos", blocos: [{ t: "emoji", v: meu(e, id).emoji }, { t: "texto", v: `Você abriu: ${meu(e, id).nome}.`, tom: "grande" }, { t: "texto", v: e.texto }] };
    const p = meu(e, id);
    const carta        = { t: "segredo", titulo: `Espiar o pacote ${e.pacote[id] + 1}`, v: frase(p), ajuda: `${p.emoji} Vale ${p.nota} de ${PRESENTES.length}. Quanto maior, melhor.` };
    if (e.fase === "espiar") return { titulo: "Espie seu presente", prazo: e.prazo, blocos: [carta, { t: "botao", id: "pronto", rotulo: "Já espiei", off: e.prontos.includes(id) }] };
    const vez = daVez(e);
    if (e.fase === "falar") {
      if (vez === id) return { titulo: "Sua vez!", prazo: e.prazo, som: "tique:" + e.vez, blocos: [carta, { t: "botao", id: "falei", rotulo: "Já falei", nota: "Passa a vez para a próxima pessoa" }] };
      return { titulo: `Ouça ${nomeDe(e.js, vez)}`, prazo: e.prazo, blocos: [carta] };
    }
    if (vez === id) return {
      titulo: "Ficar ou trocar?", prazo: e.prazo, som: "tique:" + e.vez, blocos: [
        carta,
        { t: "botao", id: "ficar", rotulo: "Ficar com o meu", nota: "Nada muda nesta vez" },
        { t: "texto", v: "Ou trocar com:" },
        { t: "escolha", id: "trocar", colunas: 2, opcoes: e.ordem.filter((x) => x !== id).map((x) => ({ v: x, rotulo: `${nomeDe(e.js, x)} (🎁 ${e.pacote[x] + 1})`, jogador: x, ...(e.semVolta[id] === x && { nota: "Acabou de trocar com você" }), off: e.semVolta[id] === x })) },
      ],
    };
    return { titulo: `Vez de ${nomeDe(e.js, vez)}`, prazo: e.prazo, blocos: [...(e.jornal.length ? [{ t: "texto"         , v: "Antes: " + e.jornal[0], tom: "fraco"          }] : []), carta] };
  },
  visaoDoPalco(e)       {
    if (e.fase === "espiar") return { titulo: "Amigo Ladrão", prazo: e.prazo, fundo: "festa", blocos: [{ t: "emoji", v: "🎁" }, quemFalta(e.js, (i) => e.prontos.includes(i))] };
    if (e.fase === "falar") return { titulo: `${nomeDe(e.js, daVez(e))} conta`, prazo: e.prazo, som: "tique:" + e.vez, blocos: [pacotes(e, daVez(e))] };
    if (e.fase === "trocar") return {
      titulo: `Vez de ${nomeDe(e.js, daVez(e))}`, prazo: e.prazo, som: "susto:" + e.trocas, blocos: [
        { t: "texto", v: `Volta ${Math.floor(e.vez / e.ordem.length) + 1} de ${e.voltas}` },
        ...(e.jornal.length ? [{ t: "texto"         , v: e.jornal[0] }] : []),
        pacotes(e, daVez(e)),
      ],
    };
    return {
      titulo: "Todos abrem!", som: "aplauso", fundo: "festa", blocos: [
        { t: "texto", v: e.texto, tom: "grande" },
        { t: "lista", itens: [...e.ordem].sort((a, b) => meu(e, b).nota - meu(e, a).nota).map((id) => ({ texto: `${nomeDe(e.js, id)}: ${meu(e, id).emoji} ${meu(e, id).nome}`, jogador: id, extra: String(meu(e, id).nota) })) },
      ],
    };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.vencedores, texto: e.texto, pontos: Object.fromEntries(e.ordem.map((id) => [id, meu(e, id).nota])) } : null),
  segredos(e) {
    if (e.fase === "fim") return [];
    return e.js.map((j) => ({ texto: frase(meu(e, j.id)), podem: [j.id] }));
  },
}, fazer);
