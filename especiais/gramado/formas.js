// Peças de massinha: junta formas simples do three.js numa malha só, com a cor em cada ponto. Nenhum arquivo de modelo.
import * as T from "../../comum/tres/three.min.js?v=33adc944dd";
const cor = new T.Color();
/** itens: [geometria, cor, { x, y, z, rx, ry, rz, e, ex, ey, ez, q }]. q: de quem é a cor (0 a primeira do exemplar, 1 a segunda, 2 a da peça). */
export function junta(itens) {
  const p = [], n = [], c = [], q = [], idx = []; let base = 0;
  for (const [g, tinta, o = {}] of itens) {
    const e = o.e ?? 1, m = new T.Matrix4().compose(new T.Vector3(o.x ?? 0, o.y ?? 0, o.z ?? 0), new T.Quaternion().setFromEuler(new T.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0)), new T.Vector3(o.ex ?? e, o.ey ?? e, o.ez ?? e)); g.applyMatrix4(m); cor.set(tinta);
    const a = g.attributes.position, b = g.attributes.normal; for (let i = 0; i < a.count; i++) { p.push(a.getX(i), a.getY(i), a.getZ(i)); n.push(b.getX(i), b.getY(i), b.getZ(i)); c.push(cor.r, cor.g, cor.b); q.push(o.q ?? 2); }
    if (g.index) for (const i of g.index.array) idx.push(base + i); else for (let i = 0; i < a.count; i++) idx.push(base + i); base += a.count; g.dispose();
  }
  const r = new T.BufferGeometry(); r.setAttribute("position", new T.Float32BufferAttribute(p, 3)); r.setAttribute("normal", new T.Float32BufferAttribute(n, 3)); r.setAttribute("color", new T.Float32BufferAttribute(c, 3)); r.setAttribute("qual", new T.Float32BufferAttribute(q, 1)); r.setIndex(idx); return r;
}
export const bola = (r, a = 10, b = 7) => new T.SphereGeometry(r, a, b), caps = (r, h, a = 3, b = 8) => new T.CapsuleGeometry(r, h, a, b), caixa = (w, h, d) => new T.BoxGeometry(w, h, d), cil = (a, b, h, n = 8) => new T.CylinderGeometry(a, b, h, n), cone = (r, h, n = 7) => new T.ConeGeometry(r, h, n);
/** Material de muitos exemplares: cada um com as suas duas cores e o seu pano (listras, faixas...). */
export function tecido() {
  const m = new T.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float qual; attribute vec3 cor2; attribute float pano; varying vec3 vC1; varying vec3 vC2; varying vec3 vPe; varying float vQ; varying float vPano;").replace("#include <color_vertex>", "vColor = color; vC1 = vec3(1.0);\n#ifdef USE_INSTANCING_COLOR\nvC1 = instanceColor;\n#endif\nvC2 = cor2; vQ = qual; vPano = pano; vPe = position;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vC1; varying vec3 vC2; varying vec3 vPe; varying float vQ; varying float vPano;").replace("#include <color_fragment>", `
      vec3 k = vColor; if (vQ < 0.5) { float f = 0.0; float p = floor(vPano + 0.5);
        if (p == 1.0) f = step(0.5, fract(vPe.x * 5.4 + 0.25)); else if (p == 2.0) f = step(0.5, fract(vPe.y * 5.2)); else if (p == 3.0) f = step(0.0, vPe.x); else if (p == 4.0) f = step(abs(vPe.x * 0.8 + vPe.y - 0.3), 0.085); else if (p == 5.0) f = abs(step(0.5, fract(vPe.x * 3.6 + 0.25)) - step(0.5, fract(vPe.y * 3.4))); else if (p == 6.0) f = step(abs(vPe.y - 0.34), 0.07);
        k = mix(vC1, vC2, f); } else if (vQ < 1.5) k = vC2; diffuseColor.rgb = k;`);
  }; return m;
}
export const suave = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
