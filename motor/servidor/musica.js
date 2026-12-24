// Músicas de verdade: trechos de 30 segundos da busca aberta da Apple (iTunes), sem chave nem cadastro.
// As páginas continuam sem poder falar com ninguém de fora: quem fala com a Apple é o servidor, e só com estes endereços.
// Nada é gravado em disco; os últimos trechos ficam na memória para a turma toda baixar daqui.
const API = "https://itunes.apple.com/";
const SOM = /^https:\/\/audio-ssl\.itunes\.apple\.com\/[\w./%-]+\.m4a$/, CAPA = /^https:\/\/[a-z0-9-]+\.mzstatic\.com\/[\w./%=-]+$/;
const POR_MINUTO = 18, GUARDA = 24, MAX = 4_000_000;

                                                                                                
                                                                                                          
                                                       

/** Só o que o jogo usa, e nada que a Apple marque como explícito. */
export function lerFaixas(dados         )          {
  const l = (dados                         )?.results;
  if (!Array.isArray(l)) return [];
  return l.filter((x) => x?.kind === "song" && Number.isSafeInteger(x.trackId) && typeof x.trackName === "string" && typeof x.artistName === "string"
    && x.trackExplicitness !== "explicit" && SOM.test(x.previewUrl) && CAPA.test(x.artworkUrl100))
    .map((x) => ({ id: x.trackId, nome: x.trackName.slice(0, 80), artista: x.artistName.slice(0, 80), previa: x.previewUrl, capa: x.artworkUrl100.replace(/100x100bb/, "400x400bb") }));
}

/** Guarda os últimos `n`; dois pedidos iguais ao mesmo tempo viram um só; erro não fica guardado. */
class Memoria    {
          m = new Map                    ();         n        ;
  constructor(n        ) { this.n = n; }
  pegar(k        , faz                  )             {
    let p = this.m.get(k);
    if (p) this.m.delete(k); else { p = faz(); p.catch(() => this.m.delete(k)); }
    this.m.set(k, p);
    if (this.m.size > this.n) this.m.delete(this.m.keys().next().value );
    return p;
  }
}

export function criarMusica(busca        = (u) => fetch(u, { signal: AbortSignal.timeout(9000), redirect: "manual" }), relogio = Date.now, prontas          = []) {
  const faixas = new Memoria              (600), buscas = new Memoria         (200), arquivos = new Memoria                         (GUARDA);
  const sabidas = new Map(prontas.map((f) => [String(f.id), f])); // endereços já conhecidos: não gastam consulta
  let pedidos           = [];
  async function api(caminho        )                   {
    const agora = relogio();
    pedidos = pedidos.filter((t) => agora - t < 60_000);
    if (pedidos.length >= POR_MINUTO) throw new Error("cheio");
    pedidos.push(agora);
    const r = await busca(API + caminho);
    if (!r.ok) throw new Error("apple " + r.status);
    return lerFaixas(await r.json());
  }
  const faixa = async (id        ) => sabidas.get(id) ?? faixas.pegar(id, async () => (await api(`lookup?id=${id}&country=BR`)).find((f) => String(f.id) === id) ?? null);
  const arquivo = (url        ) => arquivos.pegar(url, async () => {
    const r = await busca(url);
    if (!r.ok || Number(r.headers.get("content-length") ?? 0) > MAX) throw new Error("arquivo");
    const b = new Uint8Array(await r.arrayBuffer());
    if (b.length > MAX) throw new Error("arquivo");
    return b;
  });
  const publica = ({ id, nome, artista }       ) => ({ id, nome, artista });
  const json = (codigo        , v         , cache         )           => ({ codigo, tipo: "application/json; charset=utf-8", corpo: JSON.stringify(v), cache });

  return async function responder(url        )                    {
    try {
      const u = new URL(url, "http://x");
      if (u.pathname === "/musica/busca") {
        const q = (u.searchParams.get("q") ?? "").replace(/\s+/g, " ").trim().toLowerCase();
        if (q.length < 2 || q.length > 60) return json(400, { erro: "Escreva o nome da música ou do artista." });
        const l = await buscas.pegar(q, () => api(`search?term=${encodeURIComponent(q)}&country=BR&entity=song&limit=24&explicit=No`));
        for (const f of l) void faixas.pegar(String(f.id), async () => f);
        return json(200, l.map(publica), "private, max-age=600");
      }
      const m = /^\/musica\/(faixa|som|capa)\/(\d{1,15})$/.exec(u.pathname);
      if (!m) return json(404, { erro: "Não encontrado" });
      const f = await faixa(m[2]);
      if (!f) return json(404, { erro: "Essa música não está disponível." });
      if (m[1] === "faixa") return json(200, publica(f));
      const som = m[1] === "som", pega = (x       ) => arquivo(som ? x.previa : x.capa);
      const corpo = await pega(f).catch(async (e) => { // a Apple mudou o endereço que a gente sabia: pergunta de novo
        if (!sabidas.delete(m[2])) throw e;
        const novo = await faixa(m[2]);
        if (!novo) throw e;
        return pega(novo);
      });
      return { codigo: 200, tipo: som ? "audio/mp4" : "image/jpeg", corpo, cache: "private, max-age=3600" };
    } catch (e) {
      return json(503, { erro: (e         ).message === "cheio" ? "Muitas buscas seguidas. Espere um minuto." : "Sem resposta da Apple. Confira a internet." });
    }
  };
}
export const responderMusica = criarMusica();
