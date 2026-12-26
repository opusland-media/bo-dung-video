import React from "react";
import * as THREE from "three";
import { continueRender, delayRender, staticFile } from "remotion";

/**
 * Bản đồ 3D (three.js): ảnh vệ tinh trải trên mặt đất, máy quay nghiêng/xoay tự do, cầu cạn có trụ, tàu, xe, máy bay khối.
 * Toạ độ: px trên khung Mapbox gốc (x sang đông, y xuống nam), h là độ cao cùng đơn vị. Vẽ lại toàn bộ theo từng khung hình nên xuất ra luôn giống nhau.
 * Xuất phải thêm `--gl=swangle` (máy đám mây không có card đồ hoạ).
 */
export type P2 = [number, number];
export type Cam3 = { cx: number; cy: number; s: number; tilt: number; head: number };
const W = 1080, H = 1920, FOV = 45, FOCAL = H / 2 / Math.tan((FOV * Math.PI) / 360);
const RAD = Math.PI / 180;

const goc = (c: Cam3) => {
  const D = FOCAL / c.s, a = c.tilt * RAD, q = c.head * RAD, f: P2 = [Math.sin(q), -Math.cos(q)];
  return { D, f, r: [Math.cos(q), Math.sin(q)] as P2, sa: Math.sin(a), ca: Math.cos(a), ex: c.cx - f[0] * D * Math.sin(a), ez: c.cy - f[1] * D * Math.sin(a), ey: D * Math.cos(a) };
};
/** Chiếu điểm bản đồ (độ cao h) ra màn hình. k: tỉ lệ so với điểm giữa khung; k <= 0 là nằm sau máy quay. */
export const chieu = (c: Cam3, p: P2, h = 0) => {
  const g = goc(c), dx = p[0] - g.ex, dy = h - g.ey, dz = p[1] - g.ez;
  const along = dx * g.f[0] + dz * g.f[1], z = along * g.sa - dy * g.ca, u = along * g.ca + dy * g.sa, x = dx * g.r[0] + dz * g.r[1];
  if (z <= 1e-3) return { x: 0, y: 0, k: 0 };
  return { x: W / 2 + (x * FOCAL) / z, y: H / 2 - (u * FOCAL) / z, k: g.D / z };
};

const anh = new Map<string, THREE.Texture>();
const taiAnh = (src: string) => {
  const c = anh.get(src);
  if (c) { anh.delete(src); anh.set(src, c); return Promise.resolve(c); }
  return new Promise<THREE.Texture>((ok, loi) => new THREE.TextureLoader().load(staticFile(src), (t) => {
    t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; anh.set(src, t); ok(t);
  }, undefined, () => loi(new Error("Không tải được " + src))));
};

const VS = `attribute float mo; varying float vm; varying vec2 vu; varying vec2 vw; varying float vd;
void main(){ vm=mo; vu=uv; vw=position.xz; vec4 p=modelViewMatrix*vec4(position,1.); vd=-p.z; gl_Position=projectionMatrix*p; }`;
const FS = `precision highp float; uniform sampler2D map; uniform float op, dem, D, sang; uniform vec3 suong; uniform vec4 lan; uniform vec3 n0, n1, n2; uniform vec3 nq; uniform vec2 mu; varying float vm; varying vec2 vu; varying vec2 vw; varying float vd;
void main(){ vec3 c=texture2D(map,vu).rgb; float g=dot(c,vec3(.3,.59,.11)); c=mix(vec3(g),c,.95)*sang;
 if(nq.x>0.){ float v=smoothstep(nq.y,nq.z,g); vec3 n=v<.5?mix(n0,n1,v*2.):mix(n1,n2,v*2.-1.); c=mix(c,n,nq.x); }
 c=mix(c,vec3(g)*vec3(.07,.10,.19)+vec3(.012,.018,.04),dem);
 float a=op*vm; if(lan.z>0.) a*=1.-smoothstep(lan.z*.72,lan.z,distance(vw,lan.xy));
 c=mix(c,suong,smoothstep(mu.y,mu.y*1.9+3.3,vd/D)*mu.x); gl_FragColor=vec4(c,a); }`;

export type Nen = { src: string; rect: readonly number[]; op?: number; lop?: number; dem?: number; lan?: [number, number, number]; mep?: number };
export type Nhuom = { mau: [string, string, string]; muc: number; tu?: number; den?: number; suong?: string };
export type ORieng = [string, number, number, number, number];
type RO = { px: number; color: string; op?: number; h?: number | ((i: number) => number); cong?: boolean; mau?: number; dash?: [number, number, number]; phang?: number; lech?: P2; ngang?: number; z?: number; mo?: (i: number) => number };

/** Bút vẽ tức thời: mỗi khung hình gọi lại từ đầu. px = bề rộng tính theo điểm ảnh tại giữa khung. */
export class But3D {
  nhom = new THREE.Group(); rac: { dispose(): void }[] = [];
  constructor(public cam: Cam3, public g = goc(cam)) {}
  q = () => 1 / this.cam.s;
  /** bề rộng 1 px tại điểm p; m=1: nét đều nhau trên màn hình, m=0: xa thì nhỏ dần */
  w(p: P2, m = 0.5) { const z = this.sau(p); return Math.pow(Math.max(0.12, z / this.g.D), m) / this.cam.s; }
  sau(p: P2) { return Math.max(0.02 * this.g.D, ((p[0] - this.g.ex) * this.g.f[0] + (p[1] - this.g.ez) * this.g.f[1]) * this.g.sa + this.g.ey * this.g.ca); }
  them(geo: THREE.BufferGeometry, m: THREE.Material, z: number) { const o = new THREE.Mesh(geo, m); o.renderOrder = z; o.frustumCulled = false; this.rac.push(geo, m); this.nhom.add(o); return o; }
  khoi(pos: number[], idx: number[], col: number[] | null, m: THREE.Material, z: number) {
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); if (col) g.setAttribute("color", new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx);
    return this.them(g, m, z);
  }
  static phap(P: P2[]) {
    return P.map((_, i): P2 => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  }
  /** dải phẳng theo đường, mờ mềm hai mép nếu cong=true (cộng sáng) */
  dai(P: P2[], o: RO) {
    if (P.length < 2 || (o.op ?? 1) <= 0) return;
    const N = But3D.phap(P), c = new THREE.Color(o.color), pos: number[] = [], col: number[] = [], idx: number[] = [], L = o.lech ?? [0, 0];
    const cot = o.cong ? [-1, -0.45, 0, 0.45, 1] : [-1, 1], al = o.cong ? [0, 0.32, 1, 0.32, 0] : [1, 1];
    let s = 0;
    P.forEach((p, i) => {
      if (i) s += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]);
      const w = (this.w(p, o.phang ?? 0.5) * o.px) / 2, h = typeof o.h === "function" ? o.h(i) : o.h ?? 0;
      let a = (o.op ?? 1) * (o.mo ? o.mo(i) : 1);
      if (o.dash) a *= ((s + o.dash[2]) % (o.dash[0] + o.dash[1]) + o.dash[0] + o.dash[1]) % (o.dash[0] + o.dash[1]) < o.dash[0] ? 1 : 0;
      const ng = this.w(p, o.phang ?? 0.5) * (o.ngang ?? 0);
      cot.forEach((u, j) => { pos.push(p[0] + L[0] + N[i][0] * (w * u + ng), h, p[1] + L[1] + N[i][1] * (w * u + ng)); col.push(c.r, c.g, c.b, a * al[j]); });
      if (i) for (let j = 0; j + 1 < cot.length; j++) { const b = i * cot.length + j, a0 = b - cot.length; idx.push(a0, b, a0 + 1, a0 + 1, b, b + 1); }
    });
    this.khoi(pos, idx, col, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, depthTest: (o.z ?? 20) > 30, side: THREE.DoubleSide, blending: o.cong ? THREE.AdditiveBlending : THREE.NormalBlending }), o.z ?? 20);
  }
  /** tô vùng */
  vung(R: P2[], color: string, op: number) {
    if (op <= 0) return;
    const g = new THREE.ShapeGeometry(new THREE.Shape(R.map((p) => new THREE.Vector2(p[0], p[1])))); g.rotateX(Math.PI / 2);
    this.them(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, depthTest: false, side: THREE.DoubleSide }), 12);
  }
  /** cầu cạn: mặt cầu + thành + trụ. hs: độ cao từng điểm */
  cau(P: P2[], hs: number[], o: { px: number; color: string; op: number; nhip: number; dem?: number; that?: number }) {
    if (P.length < 2) return;
    const th = o.that ?? 0, N = But3D.phap(P), sang = 1 - 0.55 * (o.dem ?? 0), S: P2 = [0.75, 0.55];
    this.dai(P, { px: o.px * 1.25, color: "#000", op: 0.42 * o.op, lech: [0, 0], z: 14, phang: 0.5, h: 0 });
    // bóng đổ
    { const Q = P.map((p, i): P2 => [p[0] + S[0] * hs[i], p[1] + S[1] * hs[i]]); this.dai(Q, { px: o.px * 1.1, color: "#000", op: 0.38 * o.op, z: 15 }); }
    const pos: number[] = [], col: number[] = [], idx: number[] = [], c = new THREE.Color(o.color);
    const be = (r: number, g: number, b: number) => [r * sang, g * sang, b * sang, o.op];
    // mặt cắt: [ngang, cao(tỉ lệ bề dày), màu]
    const tron = (a: number[], b: number[]) => a.map((x, i) => x + (b[i] - x) * th), VG = [c.r, c.g, c.b, o.op];
    const T = tron(be(0.93, 0.93, 0.9), be(0.8, 0.81, 0.79)), M = tron(VG, be(0.56, 0.57, 0.57)), V = tron([1, 1, 0.92, o.op], be(0.72, 0.73, 0.72)), RA = tron(VG, be(0.24, 0.22, 0.21)), K = be(0.5, 0.53, 0.55), Kd = be(0.36, 0.39, 0.42);
    const day0 = 0.02, ray = (x: number): [number, number, number[]][] => [[x - 0.17, 0, M], [x - 0.17, day0, RA], [x - 0.1, day0, RA], [x - 0.1, 0, M], [x + 0.1, 0, M], [x + 0.1, day0, RA], [x + 0.17, day0, RA], [x + 0.17, 0, M]];
    // lan can bê tông có vạch vàng của tuyến, hai đường ray, lối đi giữa
    const cat: [number, number, number[]][] = [[-1, -1, Kd], [-1, 0.42, K], [-1, 0.42, T], [-0.93, 0.42, T], [-0.93, 0.42, VG], [-0.84, 0.42, VG], [-0.84, 0, M], ...ray(-0.42), [-0.07, 0, M], [-0.07, 0, V], [0.07, 0, V], [0.07, 0, M], ...ray(0.42), [0.84, 0, M], [0.84, 0.42, VG], [0.93, 0.42, VG], [0.93, 0.42, T], [1, 0.42, T], [1, 0.42, K], [1, -1, Kd]];
    P.forEach((p, i) => {
      const w = (this.w(p) * o.px) / 2, day = Math.min(w * 0.55, hs[i] * 0.6);
      cat.forEach(([u, v, m]) => { pos.push(p[0] + N[i][0] * w * u, hs[i] + v * day, p[1] + N[i][1] * w * u); col.push(...m); });
      if (i) for (let j = 0; j + 1 < cat.length; j++) { const b = i * cat.length + j, a = b - cat.length; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    });
    this.khoi(pos, idx, col, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: o.op < 1, side: THREE.DoubleSide }), 32);
    // trụ
    let s = 0, ke = 0; const tr: [P2, number, number, P2][] = [];
    for (let i = 1; i < P.length; i++) {
      const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
      while (ke <= s + l) { const u = (ke - s) / (l || 1), p: P2 = [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * u, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * u], h = hs[i - 1] + (hs[i] - hs[i - 1]) * u, w = this.w(p) * o.px, thua = (o.nhip * FOCAL) / this.sau(p); if (thua > 9 && h > 0.15 * w) tr.push([p, h, w * Math.min(1, (thua - 9) / 9), N[i]]); ke += o.nhip; }
      s += l;
    }
    if (tr.length) {
      const g = new THREE.CylinderGeometry(0.5, 0.5, 1, 8), im = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: new THREE.Color(0.8 * sang, 0.82 * sang, 0.82 * sang), transparent: o.op < 1, opacity: o.op }), tr.length * 2);
      const m = new THREE.Matrix4(), qn = new THREE.Quaternion();
      tr.forEach(([p, h, w, n], i) => {
        const ht = h - w * 0.3; /* trụ dừng dưới mặt cầu, không chọc lên thành đốm trắng */ m.compose(new THREE.Vector3(p[0], ht / 2, p[1]), qn.identity(), new THREE.Vector3(w * 0.2, ht, w * 0.2)); im.setMatrixAt(i * 2, m);
        qn.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.atan2(n[1], n[0])); m.compose(new THREE.Vector3(p[0], h - w * 0.32, p[1]), qn, new THREE.Vector3(w * 0.72, w * 0.16, w * 0.26)); im.setMatrixAt(i * 2 + 1, m);
      });
      im.frustumCulled = false; im.renderOrder = 31; this.nhom.add(im); this.rac.push(g, im.material as THREE.Material, im);
    }
  }
  /** tranh (chữ, vạch sơn) trải nằm trên mặt đất: tâm p, rộng x cao theo đơn vị bản đồ, xoay huong (rad, 0 = đọc từ tây sang đông) */
  tranh(ve: HTMLCanvasElement, p: P2, rong: number, huong: number, op = 1, z = 17) {
    const c = rong * (ve.height / ve.width), co = Math.cos(huong), si = Math.sin(huong), pos: number[] = [];
    [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].forEach(([u, v]) => { const x = u * rong, y = v * c; pos.push(p[0] + x * co - y * si, 0, p[1] + x * si + y * co); });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2)); g.setIndex([0, 2, 1, 0, 3, 2]);
    const t = new THREE.CanvasTexture(ve); t.anisotropy = 8; this.rac.push(t); return this.them(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: op, depthTest: false, depthWrite: false, side: THREE.DoubleSide }), z);
  }
  /** tranh dựng đứng như bảng hiệu: chân ở p, quay mặt về hướng huong; vẽ trước nhà và cầu nên bị nhà, cầu che phía trước */
  bang(ve: HTMLCanvasElement, p: P2, rong: number, huong: number, op = 1, z = 16) {
    const c = rong * (ve.height / ve.width), co = Math.cos(huong), si = Math.sin(huong), a = rong / 2;
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([p[0] - a * co, c, p[1] - a * si, p[0] + a * co, c, p[1] + a * si, p[0] + a * co, 0, p[1] + a * si, p[0] - a * co, 0, p[1] - a * si], 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2)); g.setIndex([0, 2, 1, 0, 3, 2]);
    const t = new THREE.CanvasTexture(ve); t.anisotropy = 8; this.rac.push(t); return this.them(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: op, depthTest: false, depthWrite: false, side: THREE.DoubleSide }), z);
  }
  /** cột cây số: thân trắng, đầu tròn sơn đỏ, mặt trước có chữ; quay mặt về máy quay */
  cotKm(p: P2, cao: number, so: string, ten: string, phong: string, huong: number, mau = "#D22B2B") {
    const cv = document.createElement("canvas"); cv.width = 512; cv.height = 768; const x = cv.getContext("2d")!;
    x.fillStyle = "#F5F1E6"; x.fillRect(0, 0, 512, 768); x.fillStyle = mau; x.fillRect(0, 0, 512, 270); x.textAlign = "center"; x.fillStyle = "#fff"; x.font = `800 150px ${phong}`; x.fillText(so, 256, 212, 440);
    x.fillStyle = "#1B1B1B"; const d = ten.split("|"); x.font = `800 ${d.length > 1 ? 118 : 140}px ${phong}`; d.forEach((q, i) => x.fillText(q, 256, 270 + (498 / (d.length + 1)) * (i + 1) + 40, 440));
    const t = new THREE.CanvasTexture(cv); t.anisotropy = 8; const s = new THREE.Shape(), w = 0.33; s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, 0.72); s.absarc(0, 0.72, w, 0, Math.PI, false); s.lineTo(-w, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false, curveSegments: 24 }); const q = g.getAttribute("position"), uv: number[] = []; for (let i = 0; i < q.count; i++) uv.push((q.getX(i) + w) / (2 * w), q.getY(i) / 1.05); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const o = new THREE.Mesh(g, [new THREE.MeshBasicMaterial({ map: t }), new THREE.MeshLambertMaterial({ color: "#B9B2A2" })]); this.rac.push(g, t, ...(o.material as THREE.Material[]));
    const G = new THREE.Group(); G.add(o); const S = [0.75, 0.55]; this.khoi([[-0.33, 0], [0.33, 0], [0.33, 1.05], [-0.33, 1.05]].flatMap(([u, h]) => [p[0] + (u * Math.cos(huong) + S[0] * h) * cao, 0, p[1] + (u * Math.sin(huong) + S[1] * h) * cao]), [0, 1, 2, 0, 2, 3], null, new THREE.MeshBasicMaterial({ color: "#000", transparent: true, opacity: 0.35, depthTest: false, side: THREE.DoubleSide }), 14);
    this.dat(G, p, 0, huong, cao, 35);
  }
  /** nhà cao tầng: [cao (m), ranh, đáy (m)]; moc(x, y) = 0..1 mức đã mọc lên; k = đơn vị bản đồ mỗi mét */
  nha(L: [number, P2[], number][], k: number, moc: (x: number, y: number) => number, dem = 0, mau?: string) {
    const pos: number[] = [], uv: number[] = [], col: number[] = [], nor: number[] = [], bp: number[] = [], S: P2 = [0.75, 0.55];
    L.forEach(([h, R0, day], i) => {
      const q = moc(R0[0][0], R0[0][1]); if (q <= 0.01) return;
      const H1 = h * k * q, H0 = day * k * q, t = 0.8 + ((i * 37) % 20) / 100, m = [[t, t * 0.985, t * 0.95], [t * 0.86, t * 0.93, t], [t * 0.96, t * 0.9, t * 0.82]][(i * 7) % 3];
      R0.forEach((a, j) => {
        const b = R0[(j + 1) % R0.length], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, n = [dz / l, 0, -dx / l], u1 = Math.max(1, Math.round((l / k) / 16)), v0 = day / 18, v1 = h / 18;
        const A = [a[0], H0, a[1]], B = [b[0], H0, b[1]], C = [b[0], H1, b[1]], D = [a[0], H1, a[1]];
        pos.push(...A, ...B, ...C, ...A, ...C, ...D); uv.push(0, v0, u1, v0, u1, v1, 0, v0, u1, v1, 0, v1); for (let z = 0; z < 6; z++) { nor.push(...n); col.push(...m); }
        const g = (p: P2, y: number) => [p[0] + S[0] * y, 0, p[1] + S[1] * y]; bp.push(...g(a, H0), ...g(b, H1), ...g(b, H0), ...g(a, H0), ...g(a, H1), ...g(b, H1));
      });
      THREE.ShapeUtils.triangulateShape(R0.map((p) => new THREE.Vector2(p[0], p[1])), []).forEach((f) => [...f].reverse().forEach((x) => { const p = R0[x]; pos.push(p[0], H1, p[1]); uv.push(0.02, 0.02); nor.push(0, 1, 0); col.push(m[0] * 0.95, m[1] * 0.95, m[2] * 0.95); bp.push(p[0] + S[0] * H1, 0, p[1] + S[1] * H1); }));
    });
    if (!pos.length) return;
    const gb = new THREE.BufferGeometry(); gb.setAttribute("position", new THREE.Float32BufferAttribute(bp, 3));
    // bóng đổ: dùng stencil để chỗ chồng nhau không đậm lên
    this.them(gb, new THREE.MeshBasicMaterial({ color: "#000", transparent: true, opacity: 0.4 * (1 - 0.5 * dem), depthTest: false, depthWrite: false, side: THREE.DoubleSide, stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilRef: 0, stencilZPass: THREE.IncrementStencilOp }), 13);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    const T = matNha(false), E = matNha(true), d = 1 - 0.8 * dem;
    this.them(g, new THREE.MeshLambertMaterial({ map: T, color: mau ? new THREE.Color(mau) : new THREE.Color(d, d * 0.98, d * 0.94), vertexColors: true, emissive: dem > 0.02 ? new THREE.Color(dem, dem, dem) : new THREE.Color(0, 0, 0), emissiveMap: dem > 0.02 ? E : null, side: THREE.DoubleSide }), 30);
  }
  dat(o: THREE.Object3D, p: P2, h: number, huong: number, k: number, z = 34) { o.position.set(p[0], h, p[1]); o.rotation.y = -huong; o.scale.setScalar(k); o.traverse((q) => { q.renderOrder = z; q.frustumCulled = false; }); this.nhom.add(o); }
  /** cột sáng đứng, quay mặt về máy */
  cot(p: P2, h0: number, cao: number, rong: number, color: string, op: number) {
    if (op <= 0) return;
    const c = new THREE.Color(color), r = this.g.r, pos: number[] = [], col: number[] = [], idx: number[] = [];
    [0, 0.5, 1].forEach((v, i) => { [-1, -0.25, 0, 0.25, 1].forEach((u, j) => { pos.push(p[0] + (r[0] * u * rong) / 2, h0 + cao * v, p[1] + (r[1] * u * rong) / 2); col.push(c.r, c.g, c.b, op * [0, 0.45, 1, 0.45, 0][j] * [1, 0.42, 0][i]); if (i && j < 4) { const b = i * 5 + j; idx.push(b - 5, b, b - 4, b - 4, b, b + 1); } }); });
    this.khoi(pos, idx, col, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), 40);
  }
  /** vòng tròn/quầng trên mặt đất */
  quang(p: P2, r: number, color: string, op: number, h = 0, vanh = false, z = 18) {
    if (op <= 0) return;
    const c = new THREE.Color(color), n = 40, vong = vanh ? [[0.9, 0], [0.95, 1], [1, 0]] : [[0, 1], [0.4, 0.4], [1, 0]], pos: number[] = [], col: number[] = [], idx: number[] = [];
    vong.forEach(([q, a], i) => { for (let j = 0; j <= n; j++) { const g = (j / n) * Math.PI * 2; pos.push(p[0] + Math.cos(g) * r * q, h, p[1] + Math.sin(g) * r * q); col.push(c.r, c.g, c.b, op * a); if (i && j < n) { const b = i * (n + 1) + j; idx.push(b - n - 1, b, b - n, b - n, b, b + 1); } } });
    this.khoi(pos, idx, col, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), z);
  }
}

/* ---------- khối dựng sẵn (dài 1 đơn vị theo trục x, đáy ở h = 0) ---------- */
const nho = new Map<string, unknown>();
const mot = <T,>(k: string, f: () => T): T => { if (!nho.has(k)) nho.set(k, f()); return nho.get(k) as T; };
// màu tàu metro số 1 (Hitachi) đo từ ảnh VnExpress: thân bạc sáng, dải xanh dương sát mái và dưới cửa sổ
const XANH = "#0A84D0", BAC = "#E3E7E9";
const hong = (dau: boolean, ngam: boolean, dem: number) => mot(`h${dau}${ngam}${dem > 0.5}`, () => {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 256; const x = c.getContext("2d")!, xe = (a: string, l: number, t: number, w: number, h: number) => { x.fillStyle = a; x.fillRect(l, t, w, h); };
  const kinh = dem > 0.5 || ngam ? "#FFEFC0" : "#1A262E", than = ngam ? "#DDF4FB" : BAC;
  xe(than, 0, 0, 1024, 256); xe(XANH, 0, 0, 1024, 46); // dải xanh sát mái
  xe(XANH, 0, 158, 1024, 34); xe("#B4BBBF", 0, 226, 1024, 30); // dải xanh dưới cửa sổ, gầm xám
  for (let i = 0; i < 4; i++) { const l = 60 + i * 240; xe("#C3CACD", l, 60, 84, 164); xe(kinh, l + 8, 70, 30, 76); xe(kinh, l + 46, 70, 30, 76); xe("#8D979C", l + 40, 60, 4, 164); xe(XANH, l, 158, 84, 34); if (i < 3) { xe(kinh, l + 104, 74, 52, 66); xe(kinh, l + 164, 74, 52, 66); } }
  if (dau) { x.fillStyle = XANH; x.beginPath(); x.moveTo(1024, 0); x.lineTo(930, 0); x.quadraticCurveTo(925, 120, 1024, 200); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
});
// mặt đứng: mỗi ô 16 x 18 m gồm 4 cột, 5 tầng cửa kính (đêm: vài ô sáng đèn)
const matNha = (dem: boolean) => mot("mn" + dem, () => {
  const n = dem ? 8 : 1, c = document.createElement("canvas"); c.width = 128 * n; c.height = 160 * n; const x = c.getContext("2d")!; x.fillStyle = dem ? "#000" : "#fff"; x.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 4 * n; i++) for (let j = 0; j < 5 * n; j++) { const r = (((i * 73856093) ^ (j * 19349663)) >>> 0) % 100; x.fillStyle = dem ? (r < 38 ? (r % 3 ? "#FFD98A" : "#DCEBFF") : "#05070B") : "#6F8696"; x.fillRect(i * 32 + 5, j * 32 + 7, 23, 19); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / n, 1 / n); t.anisotropy = 8; return t;
});
const than = (dau: boolean, w: number, h: number) => mot(`t${dau}${w}${h}`, () => {
  const s = new THREE.Shape(); s.moveTo(-0.485, 0.02); s.lineTo(0.485, 0.02);
  if (dau) { s.lineTo(0.5, h * 0.3); s.quadraticCurveTo(0.47, h * 0.82, 0.36, h); } else s.lineTo(0.485, h);
  s.lineTo(-0.485, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: w * 0.86, bevelEnabled: true, bevelSize: 0.012, bevelThickness: w * 0.07, bevelSegments: 2, curveSegments: 8 });
  g.translate(0, 0, -w * 0.43); const u = g.getAttribute("uv") as THREE.BufferAttribute, p = g.getAttribute("position");
  for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) + 0.5, p.getY(i) / h);
  return g;
});
/** một toa tàu */
export const toaTau = (dau: boolean, ngam: boolean, dem = 0, duoi = false) => {
  const k = `m${ngam}${dem > 0.5}`;
  const side = mot(k + dau + "s", () => new THREE.MeshLambertMaterial({ map: hong(dau, ngam, dem), emissive: new THREE.Color(ngam || dem > 0.5 ? 0.4 : 0.12, ngam || dem > 0.5 ? 0.4 : 0.12, ngam || dem > 0.5 ? 0.4 : 0.12) }));
  const top = mot(k + "t", () => new THREE.MeshLambertMaterial({ color: ngam ? "#D6F3FB" : "#D3D8DA", emissive: ngam ? "#2A7F98" : "#2A2C2D" }));
  const G = new THREE.Group(); G.add(new THREE.Mesh(than(dau, 0.3, 0.3), [side, top]));
  // máy lạnh trên nóc và hai mép mái xanh
  [-0.22, 0.14].forEach((x) => { const o = new THREE.Mesh(mot("ml", () => new THREE.BoxGeometry(0.2, 0.03, 0.17)), mot("mml", () => new THREE.MeshLambertMaterial({ color: "#B9BFC2", emissive: "#1c1c1c" }))); o.position.set(x, 0.32, 0); G.add(o); });
  [-1, 1].forEach((u) => { const o = new THREE.Mesh(mot("mx1", () => new THREE.BoxGeometry(0.9, 0.012, 0.035)), mot("mmx", () => new THREE.MeshLambertMaterial({ color: XANH, emissive: "#06385A" }))); o.position.set(-0.04, 0.312, u * 0.128); G.add(o); });
  if (dau) {
    [[0.03, 0.045, 0.27, 0.49, 0.112, XANH], [0.03, 0.07, 0.27, 0.503, 0.055, "#EEF1F2"]].forEach(([x, y, z, px, py, m], i) => { const o = new THREE.Mesh(mot("mui" + i, () => new THREE.BoxGeometry(x as number, y as number, z as number)), mot("mmui" + i, () => new THREE.MeshLambertMaterial({ color: m as string, emissive: new THREE.Color(m as string).multiplyScalar(0.2) }))); o.position.set(px as number, py as number, 0); G.add(o); });
    const kinh = new THREE.Mesh(mot("kinh", () => new THREE.BoxGeometry(0.03, 0.15, 0.24)), mot("mk", () => new THREE.MeshBasicMaterial({ color: "#0D1920" }))); kinh.position.set(0.458, 0.205, 0); kinh.rotation.z = 0.42; G.add(kinh);
    [-1, 1].forEach((u) => { const d = new THREE.Mesh(mot("den", () => new THREE.SphereGeometry(0.022, 8, 6)), duoi ? mot("mdo", () => new THREE.MeshBasicMaterial({ color: "#FF3B30" })) : mot("md", () => new THREE.MeshBasicMaterial({ color: "#FFF4C4" }))); d.position.set(0.512, 0.07, u * 0.1); G.add(d); });
  }
  return G;
};
/** ô tô con */
export const oTo = (color: string) => {
  const G = new THREE.Group(); [-0.3, 0.3].forEach((x) => [-1, 1].forEach((u) => { const b = new THREE.Mesh(mot("bx", () => { const g = new THREE.CylinderGeometry(0.095, 0.095, 0.07, 12); g.rotateX(Math.PI / 2); return g; }), mot("mbx", () => new THREE.MeshLambertMaterial({ color: "#15181A" }))); b.position.set(x, 0.095, u * 0.2); G.add(b); }));
  const m = mot("xe" + color, () => new THREE.MeshLambertMaterial({ color, emissive: new THREE.Color(color).multiplyScalar(0.2) }));
  const a = new THREE.Mesh(mot("xa", () => new THREE.BoxGeometry(1, 0.2, 0.44)), m); a.position.y = 0.17; G.add(a);
  const b = new THREE.Mesh(mot("xb", () => { const g = new THREE.BoxGeometry(0.56, 0.2, 0.4), p = g.getAttribute("position"); for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * 0.72); p.setZ(i, p.getZ(i) * 0.84); } g.computeVertexNormals(); return g; }), mot("xk", () => new THREE.MeshLambertMaterial({ color: "#1B2B36", emissive: "#0A1116" }))); b.position.set(-0.05, 0.36, 0); G.add(b);
  const c = new THREE.Mesh(mot("xn", () => new THREE.BoxGeometry(0.36, 0.02, 0.32)), m); c.position.set(-0.05, 0.47, 0); G.add(c);
  [-1, 1].forEach((u) => { const d = new THREE.Mesh(mot("xd", () => new THREE.BoxGeometry(0.02, 0.07, 0.1)), mot("md", () => new THREE.MeshBasicMaterial({ color: "#FFF4C4" }))); d.position.set(0.505, 0.19, u * 0.15); G.add(d); const e = new THREE.Mesh(mot("xd", () => new THREE.BoxGeometry(0.02, 0.07, 0.1)), mot("mdo", () => new THREE.MeshBasicMaterial({ color: "#FF3B30" }))); e.position.set(-0.505, 0.2, u * 0.15); G.add(e); });
  return G;
};
/** máy bay khách */
export const mayBay = () => {
  const G = new THREE.Group(), m = mot("mb", () => new THREE.MeshLambertMaterial({ color: "#F4F7F8", emissive: "#555B60", side: THREE.DoubleSide })), x = mot("mx", () => new THREE.MeshLambertMaterial({ color: "#1F8FC4", emissive: "#0E4460", side: THREE.DoubleSide }));
  const th = new THREE.Mesh(mot("mth", () => { const g = new THREE.CapsuleGeometry(0.055, 0.86, 6, 14); g.rotateZ(Math.PI / 2); return g; }), m); th.position.y = 0.09; G.add(th);
  const canh = (P: number[][], y: number) => new THREE.Mesh(mot("c" + JSON.stringify(P), () => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(P.map((p) => new THREE.Vector2(p[0], p[1]))), { depth: 0.012, bevelEnabled: false }); g.rotateX(Math.PI / 2); g.translate(0, y, 0); return g; }), m);
  G.add(canh([[0.12, 0], [-0.14, 0.48], [-0.21, 0.48], [-0.1, 0], [-0.21, -0.48], [-0.14, -0.48]], 0.08), canh([[-0.36, 0], [-0.47, 0.17], [-0.51, 0.17], [-0.47, 0], [-0.51, -0.17], [-0.47, -0.17]], 0.12));
  const d = new THREE.Mesh(mot("mdd", () => { const g = new THREE.ExtrudeGeometry(new THREE.Shape([[-0.33, 0.12], [-0.46, 0.3], [-0.52, 0.3], [-0.48, 0.1]].map((p) => new THREE.Vector2(p[0], p[1]))), { depth: 0.012, bevelEnabled: false }); g.translate(0, 0, -0.006); return g; }), x); G.add(d);
  [-1, 1].forEach((u) => { const e = new THREE.Mesh(mot("mdc", () => { const g = new THREE.CylinderGeometry(0.03, 0.026, 0.12, 12); g.rotateZ(Math.PI / 2); return g; }), x); e.position.set(0.0, 0.045, u * 0.17); G.add(e); });
  return G;
};

const CAT = 4;
/** ô ảnh sắc nét: chỉ tải ô nằm trong khung nhìn */
const canO = (c: Cam3, o: ORieng) => {
  const [, z, l, t, d] = o, can = 2 ** (z - 14); // px z14 → px ảnh
  const ps = [[l, t], [l + d, t], [l, t + d], [l + d, t + d], [l + d / 2, t + d / 2]].map((p) => chieu(c, p as P2));
  const k = Math.max(...ps.map((p) => p.k)); if (k <= 0 || k * c.s < can * (z >= 17 ? 0.42 : 0.3)) return false;
  if (ps.some((p) => p.k <= 0)) return Math.hypot(l + d / 2 - c.cx, t + d / 2 - c.cy) < (1500 / c.s) + d;
  const xs = ps.map((p) => p.x), ys = ps.map((p) => p.y);
  return Math.max(...xs) > -20 && Math.min(...xs) < W + 20 && Math.max(...ys) > -20 && Math.min(...ys) < H + 20;
};

export const BanDo3D: React.FC<{ cam: Cam3; khung: number; nen: Nen[]; o: ORieng[]; thuMucO: string; moO: (x: number, y: number, z: number) => number; dem: number; ve: (b: But3D) => void; /** nhân độ phân giải canvas (bìa phóng to) */ net?: number; /** nhuộm mặt đất theo 3 màu (tối, vừa, sáng) và màu chân trời */ nhuom?: Nhuom; /** sương chân trời: [độ mờ 0..1, bắt đầu từ mấy lần khoảng cách tới giữa khung] */ muMo?: [number, number] }> = ({ cam, khung, nen, o, thuMucO, moO, dem, ve, net = 1, nhuom, muMo = [0.93, 1.7] }) => {
  const ref = React.useRef<HTMLCanvasElement>(null), gl = React.useRef<THREE.WebGLRenderer | null>(null);
  React.useLayoutEffect(() => {
    const tay = delayRender("Bản đồ 3D khung " + khung, { timeoutInMilliseconds: 90000 }); let bo = false;
    (async () => {
      if (!gl.current) {
        THREE.ColorManagement.enabled = false;
        gl.current = new THREE.WebGLRenderer({ canvas: ref.current!, antialias: true, preserveDrawingBuffer: true, alpha: false, stencil: true }); gl.current.setPixelRatio(net); gl.current.setSize(W, H, false); gl.current.outputColorSpace = THREE.LinearSRGBColorSpace;
      }
      const R = gl.current, g = goc(cam), suong = nhuom?.suong ? new THREE.Color(nhuom.suong) : new THREE.Color(0.17, 0.25, 0.27).lerp(new THREE.Color(0.025, 0.04, 0.085), dem);
      const can = o.filter((q) => canO(cam, q)), dung = nen.filter((n) => (n.op ?? 1) > 0);
      const [ta, tb] = await Promise.all([Promise.all(dung.map((n) => taiAnh(n.src))), Promise.all(can.map((q) => taiAnh(`${thuMucO}/${q[0]}.jpg`)))]);
      if (bo) return;
      for (const [k, t] of anh) { if (anh.size <= 90) break; if (!ta.includes(t) && !tb.includes(t)) { t.dispose(); anh.delete(k); } }
      const S = new THREE.Scene(); S.background = suong; const rac: { dispose(): void }[] = [];
      const cm = new THREE.PerspectiveCamera(FOV, W / H, g.D * 0.03, g.D * 60);
      cm.position.set(g.ex, g.ey, g.ez); cm.up.set(g.f[0] * g.ca, g.sa, g.f[1] * g.ca); cm.lookAt(cam.cx, 0, cam.cy);
      S.add(new THREE.AmbientLight("#ffffff", dem > 0.5 ? 1.6 : 2.0)); const nang = new THREE.DirectionalLight("#fff4dc", dem > 0.5 ? 0.8 : 2.0); nang.position.set(-0.75, 1.1, -0.55); S.add(nang);
      const mat = (l: number, t: number, w: number, h: number, tex: THREE.Texture, mo: (x: number, y: number) => number, u: Partial<Nen>, z: number, n: number) => {
        const p: number[] = [], uv: number[] = [], m: number[] = [], ix: number[] = [];
        for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = l + (w * i) / n, y = t + (h * j) / n; p.push(x, 0, y); uv.push(i / n, 1 - j / n); m.push(mo(x, y)); if (i < n && j < n) { const a = j * (n + 1) + i; ix.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); } }
        const G = new THREE.BufferGeometry(); G.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); G.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); G.setAttribute("mo", new THREE.Float32BufferAttribute(m, 1)); G.setIndex(ix);
        const M = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, uniforms: { map: { value: tex }, op: { value: u.op ?? 1 }, dem: { value: u.dem ?? dem }, D: { value: g.D }, sang: { value: 1.04 }, suong: { value: suong }, ...Object.fromEntries((nhuom?.mau ?? ["#000", "#000", "#000"]).map((m, i) => ["n" + i, { value: new THREE.Color(m) }])), mu: { value: new THREE.Vector2(...muMo) }, nq: { value: new THREE.Vector3(nhuom?.muc ?? 0, nhuom?.tu ?? 0.1, nhuom?.den ?? 0.7) }, lan: { value: new THREE.Vector4(...(u.lan ?? [0, 0, 0]), 0) } } });
        const o3 = new THREE.Mesh(G, M); o3.renderOrder = z; o3.frustumCulled = false; S.add(o3); rac.push(G, M);
      };
      dung.forEach((n, i) => { const [l, t, w, h] = n.rect, e = n.mep ?? 0; mat(l, t, w, h, ta[i], (x, y) => (e ? Math.max(0, Math.min(1, Math.min(x - l, l + w - x, y - t, t + h - y) / e)) : 1), n, n.lop ?? i, 24); });
      can.forEach((q, i) => mat(q[2], q[3], q[4], q[4], tb[i], (x, y) => moO(x, y, q[1]), {}, q[1] - 10, q[1] >= 17 ? 6 : CAT * 3));
      const b = new But3D(cam, g); ve(b); S.add(b.nhom);
      // cho mọi khối vào chung một lượt vẽ theo renderOrder, nếu không mặt đất (trong suốt) sẽ đè lên khối đặc
      b.nhom.traverse((x) => { const m = (x as THREE.Mesh).material; if (m) (Array.isArray(m) ? m : [m]).forEach((y) => { y.transparent = true; }); });
      R.render(S, cm); R.getContext().finish(); [...rac, ...b.rac].forEach((r) => r.dispose());
      // chờ trình duyệt ghép xong lớp chữ/lớp tối lên canvas (2 nhịp vẽ), nếu không khung chụp có thể thiếu lớp phủ và bị chớp sáng
      const nhip = () => new Promise<void>((xong) => { const h = setTimeout(xong, 400); requestAnimationFrame(() => { clearTimeout(h); xong(); }); });
      await nhip(); await nhip(); await nhip();
    })().then(() => continueRender(tay), (e) => { continueRender(tay); throw e; });
    return () => { bo = true; };
  });
  return <canvas ref={ref} width={W} height={H} style={{ position: "absolute", left: 0, top: 0, width: W, height: H }} />;
};

/** nhà ga: hai ke đợi, mái vòm trắng; ga ngầm: hộp kính xanh sát đất */
export const nhaGa = (ngam: boolean, dem = 0) => {
  const G = new THREE.Group(), hop = (k: string, x: number, y: number, z: number, px: number, py: number, pz: number, m: THREE.Material) => { const o = new THREE.Mesh(mot(k, () => new THREE.BoxGeometry(x, y, z)), m); o.position.set(px, py, pz); G.add(o); };
  if (ngam) {
    const kinh = mot("gk", () => new THREE.MeshLambertMaterial({ color: "#7FE6FF", emissive: "#1C6E85", transparent: true, opacity: 0.6 })), tr = mot("gt", () => new THREE.MeshLambertMaterial({ color: "#EEF3F4", emissive: "#333" }));
    hop("g1", 1, 0.03, 0.5, 0, 0.015, 0, tr); hop("g2", 0.86, 0.13, 0.36, 0, 0.09, 0, kinh); hop("g3", 0.94, 0.02, 0.44, 0, 0.165, 0, tr); return G;
  }
  const be = mot("gb" + (dem > 0.5), () => new THREE.MeshLambertMaterial({ color: "#C9CFD1", emissive: dem > 0.5 ? "#332b18" : "#111" })), tr = mot("gm" + (dem > 0.5), () => new THREE.MeshLambertMaterial({ color: "#F7F9FA", emissive: dem > 0.5 ? "#4a3f22" : "#333", side: THREE.DoubleSide }));
  [-1, 1].forEach((u) => { hop("g4", 1, 0.05, 0.1, 0, 0.0, u * 0.19, be); [-0.42, -0.14, 0.14, 0.42].forEach((x) => hop("g5", 0.02, 0.2, 0.02, x, 0.11, u * 0.225, be)); });
  // mái vòm hai bên, chừa khe giữa để thấy tàu
  [0.42, 1.92].forEach((a) => { const o = new THREE.Mesh(mot("gmv" + a, () => { const g = new THREE.CylinderGeometry(0.26, 0.26, 1.06, 12, 1, true, a, 0.8); g.rotateZ(Math.PI / 2); return g; }), tr); o.position.y = 0.1; G.add(o); });
  return G;
};

/** xe khách / xe tải thùng */
export const xeLon = (color: string, tai: boolean) => {
  const G = new THREE.Group(), m = mot("xl" + color, () => new THREE.MeshLambertMaterial({ color, emissive: new THREE.Color(color).multiplyScalar(0.18) })), k = mot("xk", () => new THREE.MeshLambertMaterial({ color: "#1B2B36", emissive: "#0A1116" }));
  const h = (n: string, x: number, y: number, z: number, px: number, py: number, v: THREE.Material) => { const o = new THREE.Mesh(mot(n, () => new THREE.BoxGeometry(x, y, z)), v); o.position.set(px, py, 0); G.add(o); };
  if (tai) { h("t1", 0.74, 0.3, 0.27, -0.13, 0.22, m); h("t2", 0.2, 0.22, 0.26, 0.38, 0.17, mot("cb", () => new THREE.MeshLambertMaterial({ color: "#E8ECEE", emissive: "#222" }))); h("t3", 0.03, 0.09, 0.23, 0.475, 0.21, k); }
  else { h("b1", 1, 0.27, 0.25, 0, 0.19, m); h("b2", 0.92, 0.09, 0.256, -0.01, 0.24, k); h("b3", 0.02, 0.14, 0.22, 0.495, 0.22, k); }
  h("b4", 0.8, 0.07, 0.24, 0, 0.04, mot("mbx", () => new THREE.MeshLambertMaterial({ color: "#15181A" })));
  return G;
};
