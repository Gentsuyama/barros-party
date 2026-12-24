// Um canal direto entre dois aparelhos (WebRTC) que leva textos de qualquer tamanho e percebe quando o outro lado some.
const PEDACO = 15_000, ENTUPIDO = 6_000_000;

/** Corta em pedaços que todo navegador aceita, sem partir um emoji no meio. "1" na frente: é o último. */
export function cortar(texto) {
  const r = [];
  let i = 0;
  do {
    let fim = Math.min(texto.length, i + PEDACO);
    const c = texto.charCodeAt(fim - 1);
    if (fim < texto.length && c >= 0xd800 && c <= 0xdbff) fim--;
    r.push((fim >= texto.length ? "1" : "0") + texto.slice(i, fim));
    i = fim;
  } while (i < texto.length);
  return r;
}
export function juntador(max, aoTexto) {
  let partes = [], n = 0;
  return (p) => {
    n += p.length;
    if (n > max) throw new Error("mensagem grande demais");
    partes.push(p.slice(1));
    if (p[0] === "1") { const t = partes.join(""); partes = []; n = 0; aoTexto(t); }
  };
}

/** `ping`: de quanto em quanto pergunta (só um lado pergunta). `prazo`: silêncio que significa que o outro sumiu. */
export function criarCanal(dc, { max, ping = 0, prazo, aoAbrir, aoTexto, aoFechar }) {
  let visto = Date.now(), passo = Date.now(), fechado = false;
  const junta = juntador(max, aoTexto);
  const fechar = () => { if (fechado) return; fechado = true; clearInterval(relogio); try { dc.close(); } catch { /* já foi */ } aoFechar(); };
  const cada = ping || 5000;
  const relogio = setInterval(() => {
    const agora = Date.now();
    if (agora - passo > cada * 2) visto = agora; // o aparelho estava dormindo: dá um prazo novo antes de desistir
    passo = agora;
    if (dc.readyState !== "open") return;
    if (agora - visto > prazo) return fechar();
    if (ping) dc.send("p");
  }, cada);
  dc.onopen = () => { visto = Date.now(); aoAbrir(); };
  dc.onclose = dc.onerror = fechar;
  dc.onmessage = (e) => {
    visto = Date.now();
    if (typeof e.data !== "string") return;
    if (e.data === "p") { if (dc.readyState === "open") dc.send("o"); } else if (e.data !== "o") { try { junta(e.data); } catch { fechar(); } }
  };
  return {
    fechar,
    enviar(texto) {
      if (dc.readyState !== "open") return;
      if (dc.bufferedAmount > ENTUPIDO) return fechar(); // o outro não está recebendo: ele religa e pega o estado inteiro
      for (const p of cortar(texto)) dc.send(p);
    },
  };
}
