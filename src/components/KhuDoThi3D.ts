import * as THREE from "three";
import { Water } from "three/examples/jsm/objects/Water.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** Khu đô thị 3D (three.js) đặt trên ảnh vệ tinh. Đơn vị mét, x đông, z nam, y cao. Mọi thứ tính theo thời gian t nên xuất khung nào cũng ra đúng khung đó. */
export type Nha = { k: string; x: number; z: number; w: number; d: number; t: number; g: number };
export type DuLieu = { khung: number[]; sat: number[]; rong: number[]; vua: number[]; ranh: number[][]; vd3: number[][]; nha: Nha[]; cay: number[]; ho: { ngoai: number[][]; trong: number[][][] }[] };
export type TrangThai = { t: number; mat: THREE.Vector3; nhin: THREE.Vector3; fov: number; /** bán kính mặt bằng lan ra, mét */ lan: number; /** giây kể từ lúc bắt đầu mọc */ moc: number; ranh: number; ranhMo: number; /** 0 ban ngày, 1 chạng vạng */ toi: number };
const TAM = new THREE.Vector2(120, 40);
const ngau = (i: number) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const TANG = 3.15, BUOC = 3.6, COT = 16, HANG = 32;

/** Mặt tiền 16 gian × 32 tầng: màu, độ bóng (kính), đèn cửa sổ */
const matTien = (kieu: 0 | 1 | 2) => {
  const P = 64, W = COT * P, H = HANG * P, tao = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c.getContext("2d")!; };
  const m = tao(), r = tao(), e = tao();
  const nen = ["#F6F4F0", "#FAF8F4", "#F2E8D9"][kieu], xam = ["#8E969C", "#A9A39A", "#A98C6E"][kieu];
  m.fillStyle = nen; m.fillRect(0, 0, W, H); r.fillStyle = "rgb(0,215,0)"; r.fillRect(0, 0, W, H); e.fillStyle = "#000"; e.fillRect(0, 0, W, H);
  for (let i = 0; i < COT; i++) {
    const loai = [0, 1, 1, 2][i % 4];
    if (loai === 2) { m.fillStyle = xam; m.fillRect(i * P, 0, P, H); }
    for (let j = 0; j < HANG; j++) {
      const x = i * P, y = j * P, s = ngau(i * 53 + j * 7.3 + kieu * 911), kinh = (a: number, b: number, w: number, h: number) => {
        const g = m.createLinearGradient(0, y + b, 0, y + b + h), d = 0.75 + 0.4 * s; g.addColorStop(0, `rgb(${46 * d},${62 * d},${76 * d})`); g.addColorStop(1, `rgb(${86 * d},${106 * d},${120 * d})`);
        m.fillStyle = g; m.fillRect(x + a, y + b, w, h); r.fillStyle = "rgb(0,38,150)"; r.fillRect(x + a, y + b, w, h);
        if (s > 0.7) { m.fillStyle = "rgba(235,228,214,.75)"; m.fillRect(x + a, y + b, w * (0.25 + 0.3 * ngau(s * 99)), h); }
        if (ngau(i * 17.7 + j * 31.1 + kieu * 5) > 0.55) { const am = ngau(i * 3.1 + j * 9.7), c = am > 0.25 ? [255, 190 + 30 * s, 120 + 50 * s] : [225, 236, 255], v = 0.45 + 0.55 * ngau(i + j * 5.5); e.fillStyle = `rgb(${c.map((q) => Math.round(q * v)).join(",")})`; e.fillRect(x + a, y + b, w, h); }
        m.fillStyle = "rgba(240,240,238,.9)"; m.fillRect(x + a + w / 2 - 1, y + b, 2, h);
      };
      if (loai === 1) { kinh(4, 10, P - 8, 34); m.fillStyle = "rgba(60,64,70,.35)"; m.fillRect(x, y + 4, P, 6); m.fillStyle = "rgba(206,216,220,.92)"; m.fillRect(x + 2, y + 42, P - 4, 16); r.fillStyle = "rgb(0,90,40)"; r.fillRect(x + 2, y + 42, P - 4, 16); m.fillStyle = "#fff"; m.fillRect(x, y + 40, P, 3); }
      else if (loai === 0) kinh(14, 14, 36, 34); else { kinh(8, 16, 22, 30); m.fillStyle = "rgba(40,44,48,.35)"; m.fillRect(x + 38, y + 18, 18, 26); }
      m.fillStyle = loai === 2 ? "rgba(255,255,255,.35)" : "rgba(120,122,124,.45)"; m.fillRect(x, y + P - 4, W, 2);
    }
  }
  const tex = (c: CanvasRenderingContext2D, srgb: boolean) => { const t = new THREE.CanvasTexture(c.canvas); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const rm = tex(r, false);
  return new THREE.MeshStandardMaterial({ map: tex(m, true), roughnessMap: rm, metalnessMap: rm, roughness: 1, metalness: 1, emissiveMap: tex(e, true), emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true, envMapIntensity: 1 });
};

/** khối hộp có toạ độ ảnh theo mét; mặt trên/dưới tách riêng (nhóm mái) */
const hop = (w: number, h: number, d: number, x: number, y: number, z: number, lech = 0) => {
  const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z);
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, mau = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const nx = n.getX(i), a = Math.abs(nx) > 0.5 ? p.getZ(i) * -Math.sign(nx) : p.getX(i) * Math.sign(n.getZ(i) || 1);
    uv.setXY(i, a / (BUOC * COT) + lech, p.getY(i) / (TANG * HANG));
    const s = 0.62 + 0.38 * Math.min(1, Math.max(0, p.getY(i) / 26)); mau.set([s, s, s], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(mau, 3)); return g;
};
/** tách tam giác mái (pháp tuyến hướng lên) sang vật liệu trơn */
const chiaMai = (gs: THREE.BufferGeometry[]) => {
  const g = mergeGeometries(gs)!, ix = g.index!.array, n = g.attributes.normal, a: number[] = [], b: number[] = [];
  for (let i = 0; i < ix.length; i += 3) (Math.abs(n.getY(ix[i])) > 0.5 ? b : a).push(ix[i], ix[i + 1], ix[i + 2]);
  g.setIndex([...a, ...b]); g.clearGroups(); g.addGroup(0, a.length, 0); g.addGroup(a.length, b.length, 1); return g;
};
const maiDoc = (w: number, d: number, y: number, h: number, x: number, z: number) => {
  const a = w / 2 + 1.2, b = d / 2 + 1.2, r = Math.max(0, a - b), v = [[-a, 0, b], [a, 0, b], [a, 0, -b], [-a, 0, -b], [-r, h, 0], [r, h, 0]], f = [[0, 1, 5], [0, 5, 4], [2, 3, 4], [2, 4, 5], [1, 2, 5], [3, 0, 4]], p: number[] = [];
  f.forEach((q) => q.forEach((i) => p.push(v[i][0] + x, v[i][1] + y, v[i][2] + z)));
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
};

export class KhuDoThi {
  r: THREE.WebGLRenderer; s = new THREE.Scene(); cam = new THREE.PerspectiveCamera(46, 9 / 16, 8, 60000);
  private nangLen: { m: THREE.Object3D; h: number; tre: number }[] = []; private mt: THREE.MeshStandardMaterial[]; private den: THREE.MeshStandardMaterial[] = [];
  private uLan = { value: 0 }; private nuoc!: Water; private troi!: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>; private mtroi = new THREE.DirectionalLight(0xffffff, 3); private ban = new THREE.HemisphereLight(0xffffff, 0x556644, 0.5);
  private vien!: THREE.Mesh; private cay!: THREE.InstancedMesh; private cayMt: THREE.Matrix4[] = []; private cayTre: number[] = []; private xe!: THREE.InstancedMesh; private denXe!: THREE.InstancedMesh; private pm: THREE.PMREMGenerator; private envToi = -1; private envRT?: THREE.WebGLRenderTarget; private sEnv = new THREE.Scene();
  constructor(cv: HTMLCanvasElement, w: number, h: number, public d: DuLieu, tex: { dat: THREE.Texture; sat: THREE.Texture; vua: THREE.Texture; rong: THREE.Texture }) {
    const r = (this.r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true })); r.setSize(w, h, false);
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; this.pm = new THREE.PMREMGenerator(r); this.cam.aspect = w / h;
    Object.values(tex).forEach((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; });
    this.mt = [matTien(0), matTien(1), matTien(2)]; this.s.fog = new THREE.Fog(0xffffff, 3000, 16000);
    this.taoTroi(); this.taoDat(tex); this.taoNuoc(); this.taoNha(); this.taoCay(); this.taoXe(); this.taoVien();
    const m = this.mtroi; m.castShadow = true; m.shadow.mapSize.set(4096, 4096); m.shadow.bias = -0.0004; m.shadow.normalBias = 1.2; this.s.add(m, m.target, this.ban);
  }
  private lanVao(m: THREE.Material, vien = true) {
    m.onBeforeCompile = (s) => {
      s.uniforms.uLan = this.uLan; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vXZ;").replace("#include <project_vertex>", "#include <project_vertex>\nvXZ=(modelMatrix*vec4(transformed,1.)).xz;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vXZ; uniform float uLan;").replace("#include <map_fragment>", `#include <map_fragment>\nfloat q=length(vXZ-vec2(${TAM.x.toFixed(1)},${TAM.y.toFixed(1)})); float mep=uLan-q+sin(atan(vXZ.y,vXZ.x)*9.)*14.; if(mep<0.) discard;`)
        .replace("#include <opaque_fragment>", vien ? "outgoingLight+=vec3(.75,.95,1.)*2.2*exp(-mep/9.)*step(uLan,1500.);\n#include <opaque_fragment>" : "#include <opaque_fragment>");
    };
  }
  private taoTroi() {
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uToi: { value: 0 }, uSun: { value: new THREE.Vector3() }, uT: { value: 0 }, uMu: { value: new THREE.Color() } },
      vertexShader: "varying vec3 v; void main(){ v=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: `varying vec3 v; uniform float uToi,uT; uniform vec3 uSun,uMu;
        float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        float fb(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+17.; a*=.5; } return s; }
        void main(){ vec3 d=normalize(v); float y=max(d.y,0.); vec3 sun=normalize(uSun); float c=max(dot(d,sun),0.);
          vec3 ng=mix(vec3(.80,.86,.90),vec3(.13,.36,.74),smoothstep(-.06,.42,y)*1.0-.05); ng+=vec3(1.,.78,.5)*(.30*pow(c,6.)+.9*pow(c,90.));
          vec3 th=mix(vec3(.62,.27,.15),vec3(.20,.13,.26),smoothstep(-.02,.17,y)); th=mix(th,vec3(.025,.045,.13),smoothstep(.1,.5,y)); th+=vec3(1.,.42,.12)*(.12*pow(c,5.)+.35*pow(c,60.));
          vec3 k=mix(ng,th,uToi); vec2 p=d.xz/(d.y+.09)*1.25+uT*.012; float m=smoothstep(.60,.86,fb(p*1.3)+.12*fb(p*4.))*smoothstep(.02,.16,d.y);
          vec3 may=mix(vec3(1.0,.98,.95),mix(vec3(.60,.24,.20),vec3(.13,.10,.18),smoothstep(.05,.5,y)),uToi); k=mix(k,may,m*.78); gl_FragColor=vec4(k,1.); #include <tonemapping_fragment>\n#include <colorspace_fragment>\n gl_FragColor.rgb=mix(sRGBTransferOETF(vec4(uMu,1.)).rgb,gl_FragColor.rgb,smoothstep(0.,.13,d.y)); }`.replace("; #include", ";\n#include") });
    this.troi = new THREE.Mesh(new THREE.SphereGeometry(40000, 48, 32), m); this.troi.frustumCulled = false; this.s.add(this.troi); this.sEnv.add(new THREE.Mesh(new THREE.SphereGeometry(100, 48, 32), m));
    const dat = new THREE.Mesh(new THREE.CircleGeometry(99, 40), new THREE.MeshBasicMaterial({ color: 0x3c4632 })); dat.rotation.x = -Math.PI / 2; dat.position.y = -3; this.sEnv.add(dat);
  }
  private tam(b: number[], y: number, m: THREE.Material, thu: number) { const g = new THREE.PlaneGeometry(b[2] - b[0], b[3] - b[1]); g.rotateX(-Math.PI / 2); const o = new THREE.Mesh(g, m); o.position.set((b[0] + b[2]) / 2, y, (b[1] + b[3]) / 2); o.receiveShadow = true; o.renderOrder = thu; this.s.add(o); return o; }
  private taoDat(tex: { dat: THREE.Texture; sat: THREE.Texture; vua: THREE.Texture; rong: THREE.Texture }) {
    const d = this.d, ch = (map: THREE.Texture, o = {}) => new THREE.MeshStandardMaterial({ map, roughness: 1, metalness: 0, envMapIntensity: 0.55, ...o });
    this.tam(d.rong, -6, ch(tex.rong), 0);
    // ảnh nét hoà mép vào ảnh rộng
    const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d")!, im = x.createImageData(256, 256);
    for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) { const e = Math.min(i, j, 255 - i, 255 - j) / 40, v = 255 * Math.min(1, e) ** 1.3; im.data.set([v, v, v, 255], (j * 256 + i) * 4); }
    x.putImageData(im, 0, 0); const mo = new THREE.CanvasTexture(c); this.tam(d.vua, -3, ch(tex.vua, { alphaMap: mo, transparent: true }), 0.5); this.tam(d.sat, 0, ch(tex.sat, { alphaMap: mo, transparent: true }), 1);
    const g = new THREE.ShapeGeometry(new THREE.Shape(d.ranh.map(([a, b]) => new THREE.Vector2(a, -b)))); g.rotateX(-Math.PI / 2); const [x0, z0, x1, z1] = d.khung, p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - x0) / (x1 - x0), 1 - (p.getZ(i) - z0) / (z1 - z0));
    const m = ch(tex.dat, { transparent: true }); this.lanVao(m); const o = new THREE.Mesh(g, m); o.position.y = 0.8; o.receiveShadow = true; o.renderOrder = 2; this.s.add(o);
  }
  private taoNuoc() {
    const hs = this.d.ho.map((h) => { const s = new THREE.Shape(h.ngoai.map(([a, b]) => new THREE.Vector2(a, -b))); s.holes = h.trong.map((q) => new THREE.Path(q.map(([a, b]) => new THREE.Vector2(a, -b)))); return new THREE.ShapeGeometry(s); });
    const N = 256, c = document.createElement("canvas"); c.width = c.height = N; const x = c.getContext("2d")!, im = x.createImageData(N, N), so = Array.from({ length: 44 }, (_, i) => { const R = 2 + i * 0.8, a = ngau(i) * 6.2832, f = Math.round(Math.cos(a) * R), g = Math.round(Math.sin(a) * R); return [f, g, ngau(i + 90) * 6.28, 1 / (1.6 + Math.hypot(f, g))]; });
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let a = 0, b = 0; for (const [f, g, ph, am] of so) { const k = Math.cos(((i * f + j * g) / N) * 6.2832 + ph) * am; a += k * f; b += k * g; } const l = Math.hypot(a * 0.12, b * 0.12, 1); im.data.set([127.5 + (127.5 * a * 0.12) / l, 127.5 + (127.5 * b * 0.12) / l, 127.5 + 127.5 / l, 255], (j * N + i) * 4); }
    x.putImageData(im, 0, 0); const nm = new THREE.CanvasTexture(c); nm.wrapS = nm.wrapT = THREE.RepeatWrapping;
    const w = (this.nuoc = new Water(mergeGeometries(hs)!, { textureWidth: 720, textureHeight: 1280, waterNormals: nm, sunColor: 0xffffff, waterColor: 0x0d4a52, distortionScale: 3.2, fog: true }));
    const m = w.material as THREE.ShaderMaterial; m.uniforms.uLan = this.uLan; m.uniforms.size.value = 0.55; m.transparent = false;
    m.fragmentShader = m.fragmentShader.replace("float rf0 = 0.3;", "float rf0 = 0.07;").replace("void main() {", `uniform float uLan;\nvoid main() { float q=length(worldPosition.xz-vec2(${TAM.x.toFixed(1)},${TAM.y.toFixed(1)})); if(uLan-q+sin(atan(worldPosition.z,worldPosition.x)*9.)*14.<0.) discard;`);
    w.rotation.x = -Math.PI / 2; w.position.y = 1.4; w.renderOrder = 3; this.s.add(w);
  }
  private taoNha() {
    const mai = new THREE.MeshStandardMaterial({ color: 0xc9c6bf, roughness: 0.95 }), ngoi = new THREE.MeshStandardMaterial({ color: 0xb4532c, roughness: 0.85 }), trang = new THREE.MeshStandardMaterial({ color: 0xf2f0ec, roughness: 0.7 }), xanh = new THREE.MeshStandardMaterial({ color: 0x5d7f3a, roughness: 1 });
    const chop = new THREE.MeshStandardMaterial({ color: 0xffe2b0, emissive: 0xffc878, emissiveIntensity: 0, roughness: 0.5 }); this.den.push(chop);
    this.d.nha.forEach((b, i) => {
      const G = new THREE.Group(), T = b.t * TANG, them = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; G.add(o); }, le = Math.floor(ngau(i) * COT) / COT, gs: THREE.BufferGeometry[] = [], tr: THREE.BufferGeometry[] = [];
      const caoToc = b.k === "o18" || b.k === "o30" || b.k === "tm30", mt = this.mt[b.k === "tm30" ? 2 : b.k === "o18" ? 0 : 1]; let H = T;
      if (caoToc) {
        // thân dài chia 3 đoạn so le, có khe lõm, cột ban công nhô ra, chỏm mái
        const doc = b.d > b.w, L = Math.max(b.w, b.d), S0 = Math.min(b.w, b.d), kh = (l: number, h: number, s: number, dl: number, y: number, ds: number, mang = gs) => mang.push(doc ? hop(s, h, l, ds, y, dl, le) : hop(l, h, s, dl, y, ds, le));
        kh(L * 0.31, T, S0, -L * 0.345, 0, 0); kh(L * 0.31, T, S0, L * 0.345, 0, 0); kh(L * 0.4, T + TANG * 1.5, S0 * 0.74, 0, 0, 0);
        for (const e of [-1, 1]) for (const q of [-0.42, -0.27, 0.27, 0.42]) kh(BUOC, T - TANG * 2, 1.7, q * L, TANG * 2, e * (S0 / 2 + 0.8));
        for (const e of [-1, 1]) kh(BUOC * 1.6, T, 1.4, 0, 0, e * (S0 * 0.37 + 0.6));
        for (const q of [-0.345, 0.345]) { kh(L * 0.31 + 0.8, 1.5, S0 + 0.8, q * L, T, 0, tr); kh(L * 0.13, 4.2, S0 * 0.45, q * L, T + 1, 0, tr); }
        kh(L * 0.4 + 0.6, 1.6, S0 * 0.74 + 0.8, 0, T + TANG * 1.5, 0, tr); kh(L * 0.2, 5.5, S0 * 0.42, 0, T + TANG * 1.5 + 1, 0, tr);
        for (const e of [-1, 1]) for (const q of [-0.495, -0.195, 0.195, 0.495]) kh(0.9, T + 2.2, 1.5, q * L, 0, e * (S0 / 2 + 0.5), tr);
        const de: THREE.BufferGeometry[] = []; kh(L + 12, 7.5, S0 + 12, 0, 0, 0, de); them(chiaMai(de), [mt, xanh]); kh(L + 12.8, 0.9, S0 + 12.8, 0, 7.2, 0, tr);
        const day: THREE.BufferGeometry[] = []; kh(L * 0.4 + 1, 0.7, S0 * 0.74 + 1.2, 0, T + TANG * 1.5 + 1.6, 0, day); for (const q of [-0.345, 0.345]) kh(L * 0.31 + 1.1, 0.5, S0 + 1.1, q * L, T + 1.5, 0, day); them(mergeGeometries(day)!, chop); H = T + 14;
      } else if (b.k === "truong") {
        const k = 13, m: THREE.BufferGeometry[] = []; for (const [w, d, x, z] of [[b.w, k, 0, -b.d / 2 + k / 2], [k, b.d - k, -b.w / 2 + k / 2, k / 2], [k, b.d - k, b.w / 2 - k / 2, k / 2]]) { gs.push(hop(w, T, d, x, 0, z, le)); const ngang = w > d; const r = maiDoc(ngang ? w : d, ngang ? d : w, T, 4.6, 0, 0); if (!ngang) r.rotateY(Math.PI / 2); r.translate(x, 0, z); m.push(r); } them(mergeGeometries(m)!, ngoi); H = T + 6;
      } else if (b.k === "pho") { gs.push(hop(b.w, T, b.d, 0, 0, 0, le)); for (let q = 0; q < 8; q++) tr.push(hop(b.w / 8 - 0.8, 2.6 * (0.5 + ngau(i * 9 + q)), b.d * 0.5, (q - 3.5) * (b.w / 8), T, -b.d * 0.12)); H = T + 4; }
      else if (b.k === "nhaxe" || b.k === "vanhoa") { gs.push(hop(b.w, T, b.d, 0, 0, 0, le)); tr.push(hop(b.w + 3, 1.6, b.d + 3, 0, T, 0), hop(b.w * 0.5, 3.5, b.d * 0.4, 0, T, 0)); H = T + 5; }
      else { gs.push(hop(b.w, T, b.d, 0, 0, 0, le)); tr.push(hop(b.w + 0.8, 1.2, b.d + 0.8, 0, T, 0)); H = T + 3; }
      them(chiaMai(gs), [mt, mai]); if (tr.length) them(mergeGeometries(tr)!, trang);
      G.position.set(b.x, 0, b.z); G.rotation.y = -b.g; this.s.add(G); this.nangLen.push({ m: G, h: H + 4, tre: Math.hypot(b.x - TAM.x, b.z - TAM.y) / 330 + ngau(i + 3) * 0.45 });
    });
  }
  private taoCay() {
    const la: THREE.BufferGeometry[] = []; for (const [x, y, z, r] of [[0, 0.66, 0, 0.34], [0.2, 0.5, 0.1, 0.25], [-0.17, 0.52, -0.13, 0.26]]) { const g = new THREE.IcosahedronGeometry(r, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.16 * Math.sin(p.getX(i) * 31 + p.getY(i) * 47 + p.getZ(i) * 23); p.setXYZ(i, p.getX(i) * k + x, p.getY(i) * k * 0.95 + y, p.getZ(i) * k + z); } g.computeVertexNormals(); la.push(g); }
    const g = mergeGeometries(la)!, c = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < c.length / 3; i++) { const s = 0.45 + 0.65 * g.attributes.position.getY(i); c.set([s, s, s], i * 3); } g.setAttribute("color", new THREE.BufferAttribute(c, 3));
    const n = this.d.cay.length / 3, m = (this.cay = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 1, vertexColors: true, envMapIntensity: 0.6 }), n)); const e = new THREE.Euler(), q = new THREE.Quaternion(), col = new THREE.Color();
    for (let i = 0; i < n; i++) { const [x, z, h] = this.d.cay.slice(i * 3, i * 3 + 3); this.cayMt.push(new THREE.Matrix4().compose(new THREE.Vector3(x, 0.6, z), q.setFromEuler(e.set(0, ngau(i) * 6.28, 0)), new THREE.Vector3(h, h * 1.1, h))); this.cayTre.push(Math.hypot(x - TAM.x, z - TAM.y)); m.setColorAt(i, col.setHSL(0.24 + 0.05 * ngau(i + 7), 0.42 + 0.14 * ngau(i + 13), 0.25 + 0.12 * ngau(i + 19))); }
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.s.add(m);
  }
  private taoXe() {
    const th = new THREE.BoxGeometry(2.1, 1.1, 5.2); th.translate(0, 0.8, 0); const ca = new THREE.BoxGeometry(1.8, 0.9, 2.7); ca.translate(0, 1.75, 0.2); const n = 260;
    this.xe = new THREE.InstancedMesh(mergeGeometries([th, ca])!, new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.3 }), n); const mau = [0xf4f4f4, 0xd8dadd, 0x23262b, 0xb3261e, 0x2c5da8, 0x8c9196], c = new THREE.Color();
    for (let i = 0; i < n; i++) this.xe.setColorAt(i, c.set(mau[Math.floor(ngau(i * 3.3) * 6)])); this.xe.castShadow = true; this.xe.frustumCulled = false; this.s.add(this.xe);
    const a = new THREE.BoxGeometry(2, 0.5, 0.4); const dm = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0 }); this.den.push(dm); this.denXe = new THREE.InstancedMesh(a, dm, n); this.denXe.frustumCulled = false;
    // nhìn từ phía nam: xe đi lên bắc thấy đèn hậu đỏ, đi xuống nam thấy đèn pha trắng
    for (let i = 0; i < n; i++) this.denXe.setColorAt(i, c.set(i % 2 ? 0xff2a18 : 0xfff2d8)); this.s.add(this.denXe);
  }
  private taoVien() {
    const p = [...this.d.ranh, this.d.ranh[0]], v: number[] = [], ix: number[] = [], w = 5; let k = 0;
    for (let i = 0; i < p.length - 1; i++) { const [ax, az] = p[i], [bx, bz] = p[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 10), nx = (-(bz - az) / L) * w, nz = ((bx - ax) / L) * w; for (let j = 0; j < n; j++) { const a = j / n, b = (j + 1.05) / n; for (const [s, q] of [[a, 1], [a, -1], [b, 1], [b, -1]]) v.push(ax + (bx - ax) * s + nx * q, 3, az + (bz - az) * s + nz * q); ix.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); k += 4; } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); this.vien = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, side: THREE.DoubleSide, depthTest: false, toneMapped: false })); this.vien.renderOrder = 4; this.vien.frustumCulled = false; this.s.add(this.vien);
  }
  ve(k: TrangThai) {
    const { t, toi } = k, tr = THREE.MathUtils.lerp, sun = new THREE.Vector3(-0.72, tr(0.52, 0.075, toi), tr(0.18, -0.95, toi)).normalize();
    const u = this.troi.material.uniforms; u.uToi.value = toi; u.uSun.value.copy(sun); u.uT.value = t;
    if (Math.abs(this.envToi - toi) > 0.02 || !this.envRT) { this.envRT?.dispose(); this.envRT = this.pm.fromScene(this.sEnv, 0, 0.1, 200); this.s.environment = this.envRT.texture; this.envToi = toi; }
    // three.js trộn sương SAU tone mapping nên màu sương là màu hiển thị; trời trộn cùng màu này ở chân trời
    this.s.environmentIntensity = tr(0.55, 1.1, toi); const f = this.s.fog as THREE.Fog; f.color.setRGB(tr(0.85, 0.80, toi), tr(0.875, 0.55, toi), tr(0.90, 0.43, toi), THREE.SRGBColorSpace);
    u.uMu.value.copy(f.color); this.cam.position.copy(k.mat); this.cam.fov = k.fov; this.cam.lookAt(k.nhin); this.cam.updateProjectionMatrix(); this.troi.position.copy(k.mat);
    const xa = k.mat.distanceTo(k.nhin); f.near = xa * 1.1 + 600; f.far = xa * 1.6 + 11000;
    const m = this.mtroi; m.color.setRGB(1, tr(0.86, 0.52, toi), tr(0.66, 0.30, toi)); m.intensity = tr(4.6, 0.8, toi); const R = Math.min(1250, Math.max(620, xa * 0.62)), c = m.shadow.camera, tx = R / 2048; m.target.position.set(Math.round(k.nhin.x / tx) * tx, 0, Math.round((k.nhin.z - R * 0.12) / tx) * tx); m.position.copy(m.target.position).addScaledVector(new THREE.Vector3(sun.x, Math.max(sun.y, 0.28), sun.z).normalize(), 3000); c.left = c.bottom = -R; c.right = c.top = R; c.near = 500; c.far = 6000; c.updateProjectionMatrix();
    this.ban.intensity = tr(0.3, 0.55, toi); this.ban.color.setRGB(tr(0.85, 0.5, toi), tr(0.92, 0.5, toi), tr(1, 0.8, toi)); this.r.toneMappingExposure = tr(0.98, 1.25, toi);
    const den = THREE.MathUtils.smoothstep(toi, 0.35, 1); this.mt.forEach((q) => (q.emissiveIntensity = den * 1.25)); this.den.forEach((q) => (q.emissiveIntensity = den * 2.2));
    this.uLan.value = k.lan; this.nuoc.visible = k.lan > 5; const w = (this.nuoc.material as THREE.ShaderMaterial).uniforms; w.time.value = t * 0.55; w.sunDirection.value.copy(sun); (w.sunColor.value as THREE.Color).copy(m.color).multiplyScalar(tr(0.8, 0.5, toi)); (w.waterColor.value as THREE.Color).setRGB(tr(0.012, 0.012, toi), tr(0.19, 0.04, toi), tr(0.22, 0.08, toi));
    for (const b of this.nangLen) { const q = Math.min(1, Math.max(0, (k.moc - b.tre) / 1.5)), e = 1 - (1 - q) ** 3.2; b.m.visible = q > 0; b.m.position.y = 0.8 - (1 - e) * b.h; }
    const M = new THREE.Matrix4(), S = new THREE.Matrix4(); this.cayMt.forEach((a, i) => { const q = Math.min(1, Math.max(0, (k.lan - this.cayTre[i] - 60) / 260)), s = q <= 0 ? 0 : 1 + 1.9 * (q - 1) ** 3 + 0.9 * (q - 1) ** 2; this.cay.setMatrixAt(i, M.copy(a).multiply(S.makeScale(s, s, s))); }); this.cay.instanceMatrix.needsUpdate = true;
    const [a0, a1, b1, b0] = this.d.vd3, lan = [[0.355, 0.3, 0.41, 0.145, 0.065], [0.64, 0.7, 0.58, 0.855, 0.935]], hien = k.lan > 1050 ? 1 : 0;
    for (let i = 0; i < this.xe.count; i++) { const len = i % 2, l = lan[len][Math.floor(ngau(i * 7.7) * 5)], v = (l > 0.2 && l < 0.8 ? 0.024 : 0.014) * (0.95 + 0.1 * ngau(Math.round(l * 1000))), s0 = (ngau(i * 1.9) + v * t) % 1, s = len ? 1 - s0 : s0, x = tr(tr(a0[0], a1[0], l), tr(b0[0], b1[0], l), s), z = tr(tr(a0[1], a1[1], l), tr(b0[1], b1[1], l), s), g = Math.atan2(b0[0] - a0[0], b0[1] - a0[1]); M.makeRotationY(g + (len ? Math.PI : 0)).scale(new THREE.Vector3(hien, hien, hien)).setPosition(x, 1, z); this.xe.setMatrixAt(i, M); const h = 2.8; M.setPosition(x + Math.sin(g) * h, 1.9, z + Math.cos(g) * h); this.denXe.setMatrixAt(i, M); }
    this.xe.instanceMatrix.needsUpdate = this.denXe.instanceMatrix.needsUpdate = true;
    this.vien.visible = k.ranh > 0 && k.ranhMo > 0; const n = this.vien.geometry.index!.count / 6; this.vien.geometry.setDrawRange(0, Math.floor(n * k.ranh) * 6); (this.vien.material as THREE.MeshBasicMaterial).opacity = k.ranhMo;
    this.r.render(this.s, this.cam);
  }
}
