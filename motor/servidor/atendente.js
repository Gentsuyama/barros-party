// Atende as telas ligadas às salas e manda a cada uma só a visão dela. Não sabe por onde a mensagem anda:
// no servidor é WebSocket (conexao.ts); na sala que mora no aparelho de quem criou, é o navegador (online/casa.ts).
import { PALCO, Recusa } from "../jogos/contrato.js?v=f77ef1637f";
                                                                

export const MAX_MENSAGEM = 256 * 1024;
                                                                                                                                                                                    

/** Visão grande (um desenho ao vivo) em que quase nada mudou: vai só o miolo diferente. null = não compensa. */
export function oQueMudou(antes        , texto        )                {
  if (texto.length < 1500) return null;
  const max = Math.min(antes.length, texto.length);
  let i = 0, f = 0;
  while (i < max && antes.charCodeAt(i) === texto.charCodeAt(i)) i++;
  while (f < max - i && antes.charCodeAt(antes.length - 1 - f) === texto.charCodeAt(texto.length - 1 - f)) f++;
  return i + f > texto.length / 2 ? JSON.stringify({ t: "mudou", i, f, v: texto.slice(i, texto.length - f) }) : null;
}

/** Limite de tentativas por endereço: ninguém adivinha salas. */
export class Tentativas {
          erros = new Map                                    ();
  max        ; janelaMs        ;
  constructor(max = 12, janelaMs = 60_000) { this.max = max; this.janelaMs = janelaMs; }
  conferir(ip        , agora        ) {
    const e = this.erros.get(ip);
    if (e && agora < e.ate && e.n >= this.max) throw new Recusa("Muitas tentativas. Espere um minuto.");
  }
  errou(ip        , agora        ) {
    if (this.erros.size > 5000) for (const [k, v] of this.erros) if (agora >= v.ate) this.erros.delete(k);
    const e = this.erros.get(ip);
    if (!e || agora >= e.ate) this.erros.set(ip, { n: 1, ate: agora + this.janelaMs });
    else e.n++;
  }
}

/** `codigo`: a única sala que este aparelho hospeda; só quem é dono dele pode abrir. */
export function criarAtendente(salas       , opcoes                      = {}) {
  const ligacoes = new Set         ();
  const tentativas = new Tentativas();
  const envia = (l         , dados         ) => l.enviar(JSON.stringify(dados));

  function atualizar(sala      , agora = Date.now()) {
    const telas = [...ligacoes].filter((x) => x.sala === sala && (x.quem === PALCO || x.quem === sala.principal)).length;
    if (sala.telas !== telas) { sala.telas = telas; salas.acertarTurma(sala); } // ligou ou desligou uma tela principal: o som muda de aparelho na hora
    for (const l of ligacoes) {
      if (l.sala !== sala) continue;
      if (l.quem !== PALCO && !sala.pessoas.some((p) => p.id === l.quem)) { l.sala = null; envia(l, { t: "fora" }); continue; }
      const texto = JSON.stringify({ ...salas.visao(sala, l.quem, agora), palcos: telas });
      if (texto === l.ultima) continue; // nada mudou para esta tela
      const antes = l.ultima;
      l.ultima = texto;
      l.enviar((l.soMudou && antes && oQueMudou(antes, texto)) || texto);
    }
    if (!corre && salas.ritmo(sala)) corre = setTimeout(correr, salas.ritmo(sala));
  }

  // Jogo de correr: entre um tique e outro a sala anda mais vezes e manda a todos o mesmo texto curto. Nos outros jogos este relógio nem existe.
  let corre                                       = null;
  function correr() {
    const comeco = Date.now(); let ritmo = 0;
    corre = null;
    for (const s of new Set([...ligacoes].map((l) => l.sala))) {
      if (!s || !salas.ritmo(s) || salas.salas.get(s.codigo) !== s) continue;
      salas.andar(s, comeco); salas.mudou = true;
      const separado = salas.vivoSeparado(s), v = separado ? null : salas.vivo(s), agora = salas.ritmo(s);
      if (separado) for (const l of ligacoes) { const meu = l.sala === s ? salas.vivoDe(s, l.quem) : null; if (meu) envia(l, { t: "vivo", v: meu }); }
      if (v) { const texto = JSON.stringify({ t: "vivo", v }); for (const l of ligacoes) if (l.sala === s) l.enviar(texto); }
      if (!agora) atualizar(s, comeco); else ritmo = ritmo ? Math.min(ritmo, agora) : agora;
    }
    if (ritmo && !corre) corre = setTimeout(correr, Math.max(5, ritmo - (Date.now() - comeco)));
  }

  function sentar(l         , sala      , quem        , pessoa         ) {
    l.sala = sala; l.quem = quem; l.ultima = "";
    if (pessoa) pessoa.saiu = null;
    salas.mudou = true;
    envia(l, { t: "dentro", codigo: sala.codigo, id: quem, chave: pessoa ? pessoa.chave : sala.chavePalco });
  }

  function receber(l         , m          , agora        ) {
    if (m.t === "relogio" && m.d === 1) l.soMudou = true; // esta tela sabe montar a visão só com o pedaço novo
    if (m.t === "relogio") return envia(l, { t: "relogio", c: m.c, s: agora });
    if (["criar", "entrar", "voltar", "palco"].includes(m.t)) {
      if (l.sala) throw new Recusa("Você já está numa sala.");
      tentativas.conferir(l.ip, agora);
      if (m.t === "criar") {
        if (opcoes.codigo && (!l.dono || salas.salas.size)) throw new Recusa("Esta sala já está aberta.");
        tentativas.errou(l.ip, agora); // criar também conta: ninguém enche o servidor de salas
        const sala = salas.criar(agora, opcoes.codigo);
        if (m.palco) return sentar(l, sala, PALCO);
        try { const p = salas.entrar(sala, m, agora); return sentar(l, sala, p.id, p); } catch (e) { salas.salas.delete(sala.codigo); throw e; }
      }
      let sala      ;
      try { sala = salas.achar(m.codigo); } catch (e) { tentativas.errou(l.ip, agora); if (m.t === "voltar") return envia(l, { t: "fora" }); throw e; }
      if (m.t === "palco") return sentar(l, sala, PALCO);
      if (m.t === "voltar") {
        if (m.chave === sala.chavePalco) return sentar(l, sala, PALCO);
        const p = sala.pessoas.find((x) => x.chave === m.chave);
        if (!p) { tentativas.errou(l.ip, agora); return envia(l, { t: "fora" }); }
        // O mesmo lugar em dois aparelhos: vale o último que chegou.
        for (const x of ligacoes) if (x !== l && x.sala === sala && x.quem === p.id) { x.sala = null; envia(x, { t: "outro" }); }
        salas.voltou(sala, p.id);
        return sentar(l, sala, p.id, p);
      }
      const p = salas.entrar(sala, m, agora);
      if (l.dono) salas.voltou(sala, p.id, true); // saiu e entrou de novo no aparelho onde a sala mora
      return sentar(l, sala, p.id, p);
    }
    if (!l.sala) throw new Recusa("Entre numa sala primeiro.");
    if (m.t === "acao" && (m.acao                             )?.tipo === "vivo") { const v = salas.vivoSeparado(l.sala) ? salas.vivoDe(l.sala, l.quem, true) : salas.vivo(l.sala, true); if (v) envia(l, { t: "vivo", v }); return; } // também para a TV e para quem só assiste
    if (l.quem === PALCO && m.t !== "acao" && m.t !== "continuar") throw new Recusa("A tela grande não manda nisso.");
    salas.mensagem(l.sala, l.quem, m, agora);
  }

  return {
    ligacoes,
    chegou(enviar                         , ip        , dono = false)          {
      const l          = { enviar, ip, dono, sala: null, quem: "", ultima: "", soMudou: false, fichas: 60, em: Date.now() };
      ligacoes.add(l);
      return l;
    },
    /** `bruto` null: veio algo que não é texto. */
    texto(l         , bruto               ) {
      const agora = Date.now();
      // Balde de fichas: 30 mensagens por segundo, com folga para rajadas.
      l.fichas = Math.min(60, l.fichas + ((agora - l.em) / 1000) * 30); l.em = agora;
      if (l.fichas < 1) return;
      l.fichas--;
      let acao = false;
      try {
        let m          ;
        try { m = JSON.parse(bruto ); } catch { throw new Recusa("Não entendi."); }
        if (!m || typeof m !== "object" || typeof m.t !== "string") throw new Recusa("Não entendi.");
        acao = m.t === "acao";
        receber(l, m, agora);
      } catch (e) {
        if (!(e instanceof Recusa)) console.error("erro numa mensagem:", e);
        envia(l, { t: "recusa", v: e instanceof Recusa ? e.message : "Algo deu errado. Tente de novo." });
      }
      if (l.sala && !(acao && salas.ritmo(l.sala))) atualizar(l.sala, agora); // correndo, a virada vai no próximo `vivo`
    },
    saiu(l         ) {
      ligacoes.delete(l);
      if (!l.sala) return;
      const p = l.sala.pessoas.find((x) => x.id === l.quem);
      if (p && ![...ligacoes].some((x) => x.sala === l.sala && x.quem === l.quem)) p.saiu = Date.now();
      salas.mudou = true;
      atualizar(l.sala);
    },
    tique(agora = Date.now()) {
      salas.tique(agora);
      for (const s of new Set([...ligacoes].map((l) => l.sala))) {
        if (!s) continue;
        if (salas.salas.get(s.codigo) === s) atualizar(s, agora);
        else for (const l of ligacoes) if (l.sala === s) { l.sala = null; envia(l, { t: "fora" }); } // a sala fechou
      }
    },
  };
}
