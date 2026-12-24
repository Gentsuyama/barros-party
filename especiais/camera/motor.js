// O reconhecimento em si (MediaPipe, servido por nós). Roda no Worker; se ele falhar, a mesma função roda na página.
// Só devolve pontos e números: o quadro é fechado aqui e nunca sai do aparelho.
// Um leitor por faixa da câmera, cada um cuidando de uma pessoa: lendo o quadro inteiro, o modelo perde quem está longe
// (medido: 4 pessoas a dois terços da altura, só 2 achadas; em faixas, as 4).
const daqui = (p) => new URL("../../" + p, import.meta.url).href;
const MODELO = { corpo: daqui("modelos/corpo.task"), rosto: daqui("modelos/rosto.task") };

export function criarMotor(responder) {
  let mp, arquivos, config, carimbo = 0, vazio;
  const leitores = [], trocou = [];
  const criar = (delegate) => {
    const comum = { baseOptions: { modelAssetPath: MODELO[config.detector], delegate }, runningMode: "VIDEO" };
    return config.detector === "corpo"
      ? mp.PoseLandmarker.createFromOptions(arquivos, { ...comum, numPoses: 1, minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5 })
      : mp.FaceLandmarker.createFromOptions(arquivos, { ...comum, numFaces: 1, outputFaceBlendshapes: true });
  };
  return async function tratar(m) {
    try {
      if (m.tipo === "iniciar") {
        config = m;
        mp = await import("../../mediapipe/vision_bundle.mjs");
        arquivos = await mp.FilesetResolver.forVisionTasks(daqui("mediapipe/wasm"));
        let onde = m.preferido;
        try { leitores.push(await criar(onde)); } catch (e) {
          if (onde === "CPU") throw e;
          leitores.push(await criar(onde = "CPU"));
        }
        while (leitores.length < m.n) leitores.push(await criar(onde));
        responder({ tipo: "pronto", onde });
      } else if (m.tipo === "ler") {
        carimbo = Math.max(performance.now(), carimbo + 1); // o MediaPipe exige tempo sempre crescente
        // De volta às coordenadas do quadro inteiro (0 a 1), como se fosse uma leitura só.
        const inteiro = (q, f) => ({ x: f.x + q.x * f.l, y: q.y, visibility: q.visibility });
        const pessoas = m.quadros.map((quadro, i) => {
          const r = leitores[i].detectForVideo(quadro, carimbo), f = m.faixas[i];
          if (config.detector === "corpo") return r.landmarks[0] && { pontos: r.landmarks[0].map((q) => inteiro(q, f)) };
          const p = r.faceLandmarks[0];
          return p && {
            pontos: Object.fromEntries([1, 10, 33, 152, 263].map((k) => [k, inteiro(p[k], f)])),
            formas: Object.fromEntries((r.faceBlendshapes[0]?.categories ?? []).map((c) => [c.categoryName, c.score])),
          };
        });
        // Faixa presa no vizinho não veria o dono chegar: um quadro vazio faz o leitor procurar de novo.
        const onde = pessoas.map((p) => p && (config.detector === "corpo" ? (p.pontos[23].x + p.pontos[24].x) / 2 : p.pontos[1].x));
        onde.forEach((x, i) => {
          if (x === undefined || Math.floor(x * onde.length) === i || carimbo - (trocou[i] ?? 0) < 700) return;
          if (!onde.some((y, k) => k !== i && y !== undefined && Math.abs(x - y) < 0.4 / onde.length)) return;
          trocou[i] = carimbo;
          vazio ??= new ImageData(64, 64);
          leitores[i].detectForVideo(vazio, ++carimbo);
        });
        responder({ tipo: "lido", pessoas: pessoas.filter(Boolean) });
      } else if (m.tipo === "fechar") leitores.forEach((l) => l.close());
    } catch (e) {
      responder({ tipo: "erro", mensagem: String(e?.message ?? e) });
    } finally {
      for (const q of m.quadros ?? []) q.close?.();
    }
  };
}
