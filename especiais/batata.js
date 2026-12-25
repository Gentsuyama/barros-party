// O celular da Batata Quente: desafio, botão de passar e a chacoalhada que "queima".
export const css = true;

const el_ = (tag, classe, texto) => {
  const n = document.createElement(tag);
  if (classe) n.className = classe;
  if (texto !== undefined) n.textContent = texto;
  return n;
};

export function montar(el, dados, api) {
  let d = dados, calor = 0, antes = 0, livreEm = 0, temSensor = false, queimou = false, quadro = 0, tela = null, vivo = true, libera = 0;
  const caixa = el_("div", "bq");
  const dono = el_("p", "bq-dono", "Este é o celular da batata");
  const com = el_("p", "bq-com");
  const batata = el_("div", "bq-batata", "🥔");
  const desafio = el_("p", "bq-desafio");
  const barra = el_("div", "bq-barra");
  const cheio = el_("div", "bq-cheio");
  barra.append(cheio);
  const botao = el_("button", "bq-botao");
  const errou = el_("button", "bq-errou", "Não consegui"); // só sem tempo: errar é o que queima
  const dica = el_("p", "bq-dica");
  caixa.append(dono, com, batata, desafio, barra, botao, errou, dica);
  el.append(caixa);

  const precisaPedir = typeof window.DeviceMotionEvent?.requestPermission === "function";
  let permitido = !precisaPedir;
  async function pedirSensor() {
    if (permitido) return;
    try { permitido = (await window.DeviceMotionEvent.requestPermission()) === "granted"; } catch { permitido = false; }
  }
  async function manterAcesa() {
    if (tela) return;
    try {
      const t = await navigator.wakeLock?.request("screen");
      if (vivo) tela = t; else t?.release();
    } catch { /* sem trava de tela: segue o jogo */ }
  }

  function mexeu(ev) {
    const a = ev.acceleration?.x != null ? ev.acceleration : null;
    const g = a ?? ev.accelerationIncludingGravity;
    if (!g || g.x == null) return;
    if (!temSensor) { temSensor = true; desenhar(); }
    const t = performance.now(), dt = Math.min(0.1, (t - antes) / 1000);
    antes = t;
    const forca = Math.hypot(g.x, g.y ?? 0, g.z ?? 0) - (a ? 0 : 9.8);
    // Passar com cuidado fica abaixo de 8; só chacoalhão esquenta.
    if (d.fase === "batata" && t > livreEm) calor += Math.max(0, Math.abs(forca) - 8) * dt * 12;
    if (calor >= 100 && !queimou) { queimou = true; api.som("susto"); api.enviar("chacoalhou", d.n); }
  }

  let quadroAntes = performance.now();
  function animar() {
    const t = performance.now();
    calor = Math.max(0, Math.min(100, calor - ((t - quadroAntes) / 1000) * 30));
    quadroAntes = t;
    cheio.style.width = calor + "%";
    const treme = (calor / 100) * 14;
    batata.style.transform = `translate(${Math.sin(t / 30) * treme}px, 0) rotate(${Math.sin(t / 260) * 6 + Math.sin(t / 40) * treme}deg)`;
    quadro = requestAnimationFrame(animar);
  }

  function travar(ms) {
    botao.disabled = true;
    clearTimeout(libera);
    libera = setTimeout(() => { botao.disabled = false; }, ms);
  }

  function desenhar() {
    const jogando = d.fase === "batata";
    com.textContent = jogando ? `Na mão de ${d.com}` : `Entregue para ${d.com}`;
    desafio.textContent = jogando ? d.desafio : d.semTempo ? "Façam uma roda. Quem não conseguir o desafio, queima!" : "Façam uma roda. O apito vem de surpresa!";
    botao.textContent = jogando ? `Passei para ${d.proximo}` : "COMEÇAR";
    errou.hidden = !jogando || !d.semTempo;
    barra.hidden = !jogando || !temSensor;
    dica.textContent = !jogando ? "Passem com cuidado." : temSensor ? "Suave! Se chacoalhar, queima." : "Cumpra o desafio e passe.";
    caixa.dataset.fase = d.fase;
  }

  botao.addEventListener("click", async () => {
    if (d.fase === "batata") { travar(1600); api.som("tique"); api.enviar("passei", d.n); return; }
    await pedirSensor();
    manterAcesa();
    api.enviar("comecar");
  });
  errou.addEventListener("click", () => { if (!errou.hidden) api.enviar("errou", d.n); });
  window.addEventListener("devicemotion", mexeu);
  let vez = dados.n + dados.fase;
  if (dados.fase === "batata") travar(1600);
  desenhar();
  animar();

  return {
    atualizar(novos) {
      d = novos;
      if (d.n + d.fase !== vez) {
        vez = d.n + d.fase;
        calor = 0; queimou = false; livreEm = performance.now() + 1500;
        if (d.fase === "batata") travar(1600); else { clearTimeout(libera); botao.disabled = false; }
      }
      desenhar();
    },
    desmontar() {
      vivo = false;
      cancelAnimationFrame(quadro);
      clearTimeout(libera);
      window.removeEventListener("devicemotion", mexeu);
      tela?.release?.().catch(() => {});
      caixa.remove();
    },
  };
}
