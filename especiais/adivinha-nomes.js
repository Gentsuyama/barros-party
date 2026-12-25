/** O nome da música tirado do arquivo: sem extensão, número da faixa nem sublinhado. "03 - Artista - Nome.mp3" vira { nome, artista }. */
export function nomeDoArquivo(arquivo) {
  const s = arquivo.replace(/\.[a-z0-9]{2,5}$/i, "").replace(/_+/g, " ").replace(/^\s*(?:\d{1,2}-\d{2}[\s.-]+|\d{1,3}\s*[.)-]+\s*|0\d\s+)/, "").replace(/\s+/g, " ").trim() || arquivo;
  const p = s.split(/\s+[-–]\s+/).filter(Boolean);
  return p.length > 1 ? { nome: p.slice(1).join(" - "), artista: p[0] } : { nome: s, artista: "" };
}
