// Sem servidor nosso no meio: o navegador busca os trechos direto na Apple, com as mesmas regras e filtros do servidor.
import { criarMusica } from "../motor/servidor/musica.js?v=33adc944dd";
import { faixas } from "../motor/faixas.js?v=33adc944dd";

const responder = criarMusica((url) => fetch(url, { signal: AbortSignal.timeout(9000), credentials: "omit", referrerPolicy: "no-referrer", redirect: "error" }), Date.now, faixas);
const capas = new Map();
export async function pedirMusica(caminho) {
  const r = await responder("/musica/" + caminho);
  return new Response(r.corpo, { status: r.codigo, headers: { "Content-Type": r.tipo } });
}
export function capaDaMusica(id) {
  if (!capas.has(id)) capas.set(id, pedirMusica("capa/" + id).then(async (r) => { if (!r.ok) throw new Error("sem capa"); return URL.createObjectURL(await r.blob()); }));
  return capas.get(id);
}
