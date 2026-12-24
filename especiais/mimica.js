// Celular na testa: a palavra enorme para os outros; inclinar para baixo = acertou, para cima = passar.
export const css = true;

const el_ = (tag, classe, texto) => {
  const n = document.createElement(tag);
  if (classe) n.className = classe;
  if (texto !== undefined) n.textContent = texto;
  return n;
};

export function montar(el, dados, api) {
  let d = dados, armado = false, trava = 0, temSensor = false, tela = null, vivo = true, piscada = 0;
  const caixa = el_("div", "mm");
  const aviso = el_("p", "mm-aviso");
  const palavra = el_("div", "mm-palavra");
  const conta = el_("p", "mm-conta");
  const comecar = el_("button", "mm-botao mm-comecar", "COMEÇAR");
  const botoes = el_("div", "mm-botoes");
  const passar = el_("button", "mm-botao mm-passar", "⬆ PASSAR");
  const acertou = el_("button", "mm-botao mm-acertou", "⬇ ACERTOU");
  const sensor = el_("button", "mm-botao mm-sensor", "Ligar o sensor de inclinar");
  botoes.append(passar, acertou);
  caixa.append(aviso, palavra, comecar, botoes, conta, sensor);
  el.append(caixa);

  function marcar(tipo) {
    const t = Date.now();
    if (d.modo !== "jogando" || t < trava) return;
    trava = t + 800;
    caixa.dataset.piscar = tipo;
    clearTimeout(piscada);
    piscada = setTimeout(() => delete caixa.dataset.piscar, 450);
    api.som(tipo === "acertou" ? "certo" : "tique");
    api.enviar(tipo, d.n);
  }

  function inclinou(ev) {
    if (ev.beta == null || ev.gamma == null) return;
    permitido = true;
    if (!temSensor) { temSensor = true; desenhar(); }
    // Quanto a tela aponta para o teto (1) ou para o chão (-1). Vale em pé ou deitado, Android ou iPhone.
    const z = Math.cos((ev.beta * Math.PI) / 180) * Math.cos((ev.gamma * Math.PI) / 180);
    if (Math.abs(z) < 0.35) armado = true; // voltou ao meio
    else if (armado && Math.abs(z) > 0.65 && d.modo === "jogando") { armado = false; marcar(z < 0 ? "acertou" : "passar"); }
  }

  const precisaPedir = typeof window.DeviceOrientationEvent?.requestPermission === "function";
  let permitido = !precisaPedir;
  async function pedirSensor() {
    if (permitido) return;
    try { permitido = (await window.DeviceOrientationEvent.requestPermission()) === "granted"; } catch { permitido = false; }
    if (vivo) desenhar();
  }
  async function manterAcesa() {
    try {
      const t = await navigator.wakeLock?.request("screen");
      if (vivo) tela = t; else t?.release();
    } catch { /* sem trava de tela: segue o jogo */ }
  }

  function caber() {
    if (d.modo !== "jogando") return;
    const largura = palavra.clientWidth;
    if (!largura) return;
    let px = Math.min(150, largura / 3);
    palavra.style.fontSize = px + "px";
    while (px > 26 && (palavra.scrollWidth > largura || palavra.scrollHeight > Math.max(160, window.innerHeight * 0.45))) {
      px -= 4;
      palavra.style.fontSize = px + "px";
    }
  }

  function desenhar() {
    const jogando = d.modo === "jogando";
    aviso.textContent = jogando ? "Na testa! A tela é para os outros." : "Encoste o celular na testa, com a tela para os outros.";
    palavra.textContent = jogando ? d.palavra : "🙆";
    palavra.classList.toggle("mm-grande", jogando);
    if (!jogando) palavra.style.fontSize = "";
    comecar.hidden = jogando;
    botoes.hidden = !jogando;
    conta.textContent = jogando
      ? `Acertos: ${d.acertos}` + (temSensor ? " · incline ou toque" : " · toque nos botões")
      : "Incline para baixo se acertou, para cima para passar.";
    sensor.hidden = permitido;
    caber();
  }

  comecar.addEventListener("click", async () => {
    await pedirSensor();
    manterAcesa();
    api.enviar("comecar");
  });
  sensor.addEventListener("click", pedirSensor);
  passar.addEventListener("click", () => marcar("passar"));
  acertou.addEventListener("click", () => marcar("acertou"));
  window.addEventListener("deviceorientation", inclinou);
  window.addEventListener("resize", caber);
  desenhar();
  requestAnimationFrame(caber);

  return {
    atualizar(novos) { d = novos; desenhar(); },
    desmontar() {
      vivo = false;
      clearTimeout(piscada);
      window.removeEventListener("deviceorientation", inclinou);
      window.removeEventListener("resize", caber);
      tela?.release?.().catch(() => {});
      caixa.remove();
    },
  };
}
