import * as THREE from "three";
import { Water } from "three/examples/jsm/objects/Water.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** Khu đô thị 3D (three.js) đặt trên ảnh vệ tinh. Đơn vị mét, x đông, z nam, y cao. Mọi thứ tính theo thời gian t nên xuất khung nào cũng ra đúng khung đó. */
export type Nha = { k: string; x: number; z: number; w: number; d: number; t: number; g: number };
export type DuLieu = { khung: number[]; sat: number[]; rong: number[]; vua: number[]; gan: number[]; den: number[]; ranh: number[][]; vd3: number[][]; nha: Nha[]; cay: number[]; ho: { ngoai: number[][]; trong: number[][][] }[] };
export type TrangThai = { t: number; mat: THREE.Vector3; nhin: THREE.Vector3; fov: number; /** bán kính mặt bằng lan ra, mét */ lan: number; /** giây kể từ lúc bắt đầu mọc */ moc: number; ranh: number; ranhMo: number; /** 0 ban ngày, 1 chạng vạng */ toi: number };
const TAM = new THREE.Vector2(120, 40);
const ngau = (i: number) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const TANG = 3.15, BUOC = 3.6, COT = 16, HANG = 32;

const veTam = (W: number, H: number, nen: string) => { const tao = (f: string) => { const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d")!; g.fillStyle = f; g.fillRect(0, 0, W, H); return g; }; return { m: tao(nen), r: tao("rgb(0,215,0)"), e: tao("#000") }; };
type Tam = ReturnType<typeof veTam>;
/** một ô kính: khung nhôm, kính loang sáng, rèm, đèn trong nhà */
const oKinh = (q: Tam, x: number, y: number, w: number, h: number, hat: number, canh: number, sang = 0.5) => {
  const { m, r, e } = q, s = ngau(hat), s2 = ngau(hat + 3.7), g = m.createLinearGradient(x, y, x + w * 0.35, y + h), d = 0.7 + 0.5 * s;
  m.fillStyle = "#d9dbdb"; m.fillRect(x - 2, y - 2, w + 4, h + 4); g.addColorStop(0, `rgb(${34 * d},${48 * d},${58 * d})`); g.addColorStop(0.55, `rgb(${62 * d},${82 * d},${94 * d})`); g.addColorStop(1, `rgb(${40 * d},${54 * d},${62 * d})`);
  m.fillStyle = g; m.fillRect(x, y, w, h); r.fillStyle = "rgb(0,28,120)"; r.fillRect(x, y, w, h);
  if (s2 > 0.52) { const rw = w * (0.18 + 0.3 * ngau(hat + 9)); m.fillStyle = `rgba(${226 - 40 * s},${218 - 44 * s},${204 - 50 * s},.8)`; if (s2 > 0.8) m.fillRect(x, y, w, h * (0.3 + 0.5 * s)); else { m.fillRect(x, y, rw, h); m.fillRect(x + w - rw, y, rw, h); } }
  if (ngau(hat + 21) < sang) { const am = ngau(hat + 33), c = am > 0.22 ? [255, 176 + 40 * s, 96 + 70 * s] : [214, 230, 255], v = 0.3 + 0.7 * ngau(hat + 41), k = e.createLinearGradient(0, y, 0, y + h); k.addColorStop(0, `rgb(${c.map((z) => Math.round(z * v)).join(",")})`); k.addColorStop(1, `rgb(${c.map((z) => Math.round(z * v * 0.55)).join(",")})`); e.fillStyle = k; e.fillRect(x, y, w, h); }
  m.fillStyle = "#e4e5e4"; for (let i = 1; i < canh; i++) { m.fillRect(x + (w * i) / canh - 1.5, y, 3, h); e.fillStyle = "#000"; e.fillRect(x + (w * i) / canh - 1.5, y, 3, h); }
};
const thanhVat = (q: Tam, o = {}) => { const tex = (c: CanvasRenderingContext2D, srgb: boolean) => { const t = new THREE.CanvasTexture(c.canvas); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 12; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }, rm = tex(q.r, false); return new THREE.MeshStandardMaterial({ map: tex(q.m, true), roughnessMap: rm, metalnessMap: rm, roughness: 1, metalness: 1, emissiveMap: tex(q.e, true), emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true, envMapIntensity: 1.15, ...o }); };
/** Mặt tiền 16 gian × 32 tầng */
const matTien = (kieu: 0 | 1 | 2) => {
  const P = 96, W = COT * P, H = HANG * P, q = veTam(W, H, ["#E9E6DF", "#EFECE6", "#E3D8C7"][kieu]), { m } = q, nhan = ["#9AA3A8", "#B9AFA2", "#A58769"][kieu], nhan2 = ["#C9C7C0", "#D8D2C8", "#CDBBA2"][kieu];
  for (let i = 0; i < COT; i++) {
    const loai = [0, 1, 1, 2][i % 4], x = i * P; if (loai === 2) { m.fillStyle = nhan; m.fillRect(x, 0, P, H); } if (loai === 0) { m.fillStyle = nhan2; m.fillRect(x, 0, 14, H); }
    for (let j = 0; j < HANG; j++) {
      const y = j * P, h = i * 53.1 + j * 7.31 + kieu * 911; const l = ngau(h + 77) * 0.05; m.fillStyle = `rgba(90,84,74,${l})`; m.fillRect(x, y, P, P);
      if (loai === 1) oKinh(q, x + 6, y + 14, P - 12, P - 22, h, 3, 0.5); else if (loai === 0) { oKinh(q, x + 26, y + 24, 48, 46, h, 2, 0.4); m.fillStyle = "#f7f6f3"; m.fillRect(x + 20, y + 72, 60, 5); }
      else { oKinh(q, x + 12, y + 28, 30, 40, h, 1, 0.34); m.fillStyle = "rgba(52,54,56,.75)"; m.fillRect(x + 54, y + 26, 30, 46); m.fillStyle = "rgba(210,210,206,.8)"; for (let z = 0; z < 7; z++) m.fillRect(x + 54, y + 29 + z * 6.3, 30, 2.4); }
      const g = m.createLinearGradient(0, y, 0, y + 20); g.addColorStop(0, "rgba(20,20,24,.5)"); g.addColorStop(1, "rgba(20,20,24,0)"); m.fillStyle = g; m.fillRect(x, y, P, 20); m.fillStyle = "rgba(255,255,255,.55)"; m.fillRect(x, y + P - 5, P, 4);
    }
  }
  return thanhVat(q);
};
/** Dãy nhà phố thương mại: 16 căn × 4 tầng, tầng trệt là cửa hàng có bảng hiệu */
const PHO_W = 6.5 * 16, PHO_H = TANG * 4;
const matPho = () => {
  const U = 192, F = 144, q = veTam(U * 16, F * 4, "#eee"), { m, e } = q, mau = ["#EFE9DD", "#D9CDB8", "#F3F1EC", "#C9BBA5", "#E6DACA", "#BFC3C2", "#F0E4D2", "#D3B798"], bh = ["#8C2F23", "#1F4E5F", "#2F5D3A", "#A9762B", "#3A3F47", "#7A3B52"];
  for (let i = 0; i < 16; i++) { const x = i * U; m.fillStyle = mau[Math.floor(ngau(i * 5.1) * 8)]; m.fillRect(x, 0, U, F * 4); m.fillStyle = "rgba(70,64,56,.45)"; m.fillRect(x, 0, 4, F * 4);
    for (let j = 0; j < 4; j++) { const y = j * F, h = i * 17.3 + j * 3.9 + 400; if (j === 3) { oKinh(q, x + 14, y + 44, U - 28, F - 48, h, 4, 0.92); const c = bh[Math.floor(ngau(i * 2.7) * 6)]; m.fillStyle = c; m.fillRect(x + 6, y + 10, U - 12, 28); m.fillStyle = "rgba(255,255,255,.85)"; m.fillRect(x + 34, y + 20, 60 + 60 * ngau(i), 8); e.fillStyle = "#c98f4a"; e.fillRect(x + 34, y + 20, 60 + 60 * ngau(i), 8); }
      else { const rong = ngau(i * 9.1) > 0.45; if (rong) { oKinh(q, x + 22, y + 26, U - 44, F - 44, h, 4, 0.5); m.fillStyle = "rgba(48,50,54,.85)"; for (let z = 0; z < 22; z++) m.fillRect(x + 18 + z * 7.2, y + F - 44, 2.2, 32); m.fillRect(x + 16, y + F - 46, U - 32, 4); } else { oKinh(q, x + 24, y + 30, 58, 78, h, 2, 0.5); oKinh(q, x + 110, y + 30, 58, 78, h + 1, 2, 0.5); } m.fillStyle = "#f7f5f0"; m.fillRect(x, y + F - 8, U, 7); m.fillStyle = "rgba(30,28,26,.28)"; m.fillRect(x, y, U, 9); } } }
  return thanhVat(q);
};

/** khối hộp có toạ độ ảnh theo mét; mặt trên/dưới tách riêng (nhóm mái) */
const hop = (w: number, h: number, d: number, x: number, y: number, z: number, lech = 0, UW = BUOC * COT, UH = TANG * HANG) => {
  const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z);
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, mau = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const nx = n.getX(i), a = Math.abs(nx) > 0.5 ? p.getZ(i) * -Math.sign(nx) : p.getX(i) * Math.sign(n.getZ(i) || 1);
    uv.setXY(i, a / UW + lech, p.getY(i) / UH);
    const s = 0.72 + 0.28 * Math.min(1, Math.max(0, p.getY(i) / 24)); mau.set([s, s, s], i * 3);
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

/** Hậu kỳ: bóng khe kẽ (SSAO từ độ sâu) và chỉnh màu phim, chồng lên hình đã vẽ. */
class HauKy {
  private sau: THREE.WebGLRenderTarget; private ao: THREE.WebGLRenderTarget; private mau: THREE.FramebufferTexture; private q: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; private c2 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private s2 = new THREE.Scene(); private mAo: THREE.ShaderMaterial; private mGhep: THREE.ShaderMaterial; private mSau = new THREE.MeshBasicMaterial();
  constructor(private r: THREE.WebGLRenderer, w: number, h: number) {
    const dt = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); this.sau = new THREE.WebGLRenderTarget(w, h, { depthTexture: dt, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.ao = new THREE.WebGLRenderTarget(w, h); this.mau = new THREE.FramebufferTexture(w, h);
    const vs = "varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }", chung = "varying vec2 u; uniform sampler2D tS; uniform vec2 px; uniform mat4 pi_,pr; vec3 P(vec2 q){ float d=texture2D(tS,q).x; vec4 v=pi_*vec4(vec3(q,d)*2.-1.,1.); return v.xyz/v.w; }";
    const U = { tS: { value: dt as THREE.Texture }, px: { value: new THREE.Vector2(1 / w, 1 / h) }, pi_: { value: new THREE.Matrix4() }, pr: { value: new THREE.Matrix4() } }, o = { depthTest: false, depthWrite: false, toneMapped: false };
    this.mAo = new THREE.ShaderMaterial({ ...o, uniforms: U, vertexShader: vs, fragmentShader: chung + `
      void main(){ vec3 p=P(u); float z=-p.z; if(z>5200.){ gl_FragColor=vec4(1.); return; }
        vec3 a=P(u+vec2(px.x,0.))-p,b=p-P(u-vec2(px.x,0.)),c=P(u+vec2(0.,px.y))-p,d=p-P(u-vec2(0.,px.y)); vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
        vec2 g=mod(gl_FragCoord.xy,4.); float xo=(g.x*4.+g.y+.5)/16.*6.2832,occ=0.; 
        for(int i=0;i<18;i++){ float k=(float(i)+.5)/18.,an=float(i)*2.39996+xo,R=mix(3.,20.,mod(float(i),2.)); vec2 q=u+vec2(cos(an),sin(an))*sqrt(k)*R*vec2(pr[0][0],pr[1][1])*.5/z; if(q.x<0.||q.x>1.||q.y<0.||q.y>1.) continue; vec3 v=P(q)-p; float l=length(v)+1e-3; occ+=max(0.,dot(v/l,n)-.12)*(1.-smoothstep(R*.8,R*1.8,l)); }
        float A=1.-occ/18.*2.1; gl_FragColor=vec4(vec3(mix(clamp(A,.0,1.),1.,smoothstep(2600.,5200.,z))),1.); }` });
    this.mGhep = new THREE.ShaderMaterial({ ...o, uniforms: { ...U, tM: { value: this.mau }, tA: { value: this.ao.texture }, uToi: { value: 0 }, uT: { value: 0 }, vi: { value: new THREE.Matrix4() } }, vertexShader: vs, fragmentShader: chung + `
      uniform sampler2D tM,tA; uniform float uToi,uT; uniform mat4 vi; float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec3 m=texture2D(tM,u).rgb; float z0=-P(u).z,s=0.,w=0.; for(int x=-2;x<2;x++) for(int y=-2;y<2;y++){ vec2 q=u+(vec2(x,y)+.5)*px; float k=exp(-abs(-P(q).z-z0)/(z0*.006+1.)); s+=texture2D(tA,q).r*k; w+=k; }
        float ao=w>0.?s/w:1.,l=dot(m,vec3(.3,.59,.11)); ao=mix(ao,1.,smoothstep(.72,1.,l)*mix(.35,.9,uToi)); m*=mix(vec3(.16,.18,.24),vec3(1.),pow(ao,1.25));
        if(z0<26000.){ vec3 wp=(vi*vec4(P(u),1.)).xyz; vec2 q=wp.xz/1500.+vec2(uT*.035,uT*.012); float may=n(q)*.55+n(q*2.1+7.)*.28+n(q*4.3+3.)*.17; m*=mix(vec3(1.),vec3(.70,.75,.84),smoothstep(.52,.68,may)*(1.-uToi)*.85*(1.-smoothstep(6500.,11000.,z0))); }
        l=dot(m,vec3(.3,.59,.11)); m=mix(vec3(l),m,mix(.92,1.04,uToi)); m=mix(m,m*m*(3.-2.*m),.24); m*=mix(mix(vec3(.96,1.,1.05),vec3(1.03,1.,.955),smoothstep(.1,.75,l)),vec3(1.),uToi*.6);
        gl_FragColor=vec4(m,1.); }` });
    this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mAo); this.q.frustumCulled = false; this.s2.add(this.q);
  }
  /** `an`: vật không tính độ sâu (nước, kính, lá thưa) */
  ve(s: THREE.Scene, cam: THREE.PerspectiveCamera, an: THREE.Object3D[], toi: number, t: number) {
    const r = this.r, cu = an.map((o) => o.visible), bong = r.shadowMap.autoUpdate, tm = r.toneMapping; r.copyFramebufferToTexture(this.mau); an.forEach((o) => (o.visible = false)); r.shadowMap.autoUpdate = false; r.toneMapping = THREE.NoToneMapping;
    s.overrideMaterial = this.mSau; r.setRenderTarget(this.sau); r.clear(); r.render(s, cam); s.overrideMaterial = null; an.forEach((o, i) => (o.visible = cu[i])); r.shadowMap.autoUpdate = bong;
    const U = this.mAo.uniforms; U.pi_.value.copy(cam.projectionMatrixInverse); U.pr.value.copy(cam.projectionMatrix); this.mGhep.uniforms.uToi.value = toi; this.mGhep.uniforms.uT.value = t; this.mGhep.uniforms.vi.value.copy(cam.matrixWorld);
    this.q.material = this.mAo; r.setRenderTarget(this.ao); r.render(this.s2, this.c2); this.q.material = this.mGhep; r.setRenderTarget(null); r.render(this.s2, this.c2); r.toneMapping = tm;
  }
}

/** Tuyến đường, kênh, ranh xã theo OSM và nhà dân quanh dự án (dò trên ảnh vệ tinh) */
export type ViTri = { vd3: number[][]; ql22: number[][]; kah: number[][]; xa: number[][]; ansuong: number[]; s15: number[]; nha: number[][] };
export class KhuDoThi {
  r: THREE.WebGLRenderer; s = new THREE.Scene(); cam = new THREE.PerspectiveCamera(46, 9 / 16, 8, 60000);
  private nangLen: { m: THREE.Object3D; h: number; tre: number }[] = []; private mt: THREE.MeshStandardMaterial[]; private pho = matPho(); private datMt!: THREE.MeshStandardMaterial; private den: THREE.MeshStandardMaterial[] = [];
  private uLan = { value: 0 }; private uDem = { value: 0 }; private nuoc!: Water; private troi!: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>; private mtroi = new THREE.DirectionalLight(0xffffff, 3); private ban = new THREE.HemisphereLight(0xffffff, 0x556644, 0.5);
  private vien!: THREE.Mesh; private cays: { o: THREE.InstancedMesh; mt: THREE.Matrix4[]; tre: number[] }[] = []; private cot: THREE.Object3D[] = []; private ngoai: THREE.Object3D[] = []; private dan: THREE.Object3D[] = []; private hk!: HauKy; private an: THREE.Object3D[] = []; private lanCu = -1; private xe!: THREE.InstancedMesh; private denXe!: THREE.InstancedMesh; private pm: THREE.PMREMGenerator; private envToi = -1; private envRT?: THREE.WebGLRenderTarget; private sEnv = new THREE.Scene();
  constructor(cv: HTMLCanvasElement, w: number, h: number, public d: DuLieu, private vt: ViTri, tex: { dat: THREE.Texture; den: THREE.Texture; gan: THREE.Texture; s15: THREE.Texture; sat: THREE.Texture; vua: THREE.Texture; rong: THREE.Texture }) {
    const r = (this.r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true })); r.setSize(w, h, false);
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; this.pm = new THREE.PMREMGenerator(r); this.hk = new HauKy(r, w, h); this.cam.aspect = w / h;
    Object.values(tex).forEach((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; });
    this.mt = [matTien(0), matTien(1), matTien(2)]; this.s.fog = new THREE.Fog(0xffffff, 3000, 16000);
    this.taoTroi(); this.taoDat(tex); this.taoNuoc(); this.taoNha(); this.taoCay(); this.taoCotDen(); this.taoXe(); this.taoVien(); this.taoNhaDan();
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
          vec3 ng=mix(vec3(.80,.86,.90),vec3(.13,.36,.74),smoothstep(-.06,.30,y)); ng+=vec3(1.,.78,.5)*(.30*pow(c,6.)+.9*pow(c,90.));
          vec3 th=mix(vec3(.70,.36,.20),vec3(.22,.24,.42),smoothstep(-.01,.12,y)); th=mix(th,vec3(.04,.10,.27),smoothstep(.08,.36,y)); th+=vec3(1.,.42,.12)*(.12*pow(c,5.)+.35*pow(c,60.));
          vec3 k=mix(ng,th,uToi); vec2 p=d.xz/(d.y+.09)*1.25+uT*.012; float m=smoothstep(.60,.86,fb(p*1.3)+.12*fb(p*4.))*smoothstep(.02,.16,d.y);
          vec3 may=mix(vec3(1.0,.98,.95),mix(vec3(.60,.24,.20),vec3(.13,.10,.18),smoothstep(.05,.5,y)),uToi); k=mix(k,may,m*.78); gl_FragColor=vec4(k,1.); #include <tonemapping_fragment>\n#include <colorspace_fragment>\n gl_FragColor.rgb=mix(sRGBTransferOETF(vec4(uMu,1.)).rgb,gl_FragColor.rgb,smoothstep(0.,mix(.095,.075,uToi),d.y)); }`.replace("; #include", ";\n#include") });
    this.troi = new THREE.Mesh(new THREE.SphereGeometry(40000, 48, 32), m); this.troi.frustumCulled = false; this.s.add(this.troi); this.sEnv.add(new THREE.Mesh(new THREE.SphereGeometry(100, 48, 32), m));
    const dat = new THREE.Mesh(new THREE.CircleGeometry(99, 40), new THREE.MeshBasicMaterial({ color: 0x3c4632 })); dat.rotation.x = -Math.PI / 2; dat.position.y = -3; this.sEnv.add(dat);
  }
  private tam(b: number[], y: number, m: THREE.Material, thu: number) { const g = new THREE.PlaneGeometry(b[2] - b[0], b[3] - b[1]); g.rotateX(-Math.PI / 2); const o = new THREE.Mesh(g, m); o.position.set((b[0] + b[2]) / 2, y, (b[1] + b[3]) / 2); o.receiveShadow = true; o.renderOrder = thu; this.s.add(o); return o; }
  private taoDat(tex: { dat: THREE.Texture; den: THREE.Texture; gan: THREE.Texture; s15: THREE.Texture; sat: THREE.Texture; vua: THREE.Texture; rong: THREE.Texture }) {
    const d = this.d, ch = (map: THREE.Texture, o = {}) => new THREE.MeshStandardMaterial({ map, roughness: 1, metalness: 0, envMapIntensity: 0.55, ...o }), ve = (m: THREE.MeshStandardMaterial) => { m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vXZ;").replace("#include <project_vertex>", "#include <project_vertex>\nvXZ=(modelMatrix*vec4(transformed,1.)).xz;");
      s.uniforms.uDem = this.uDem; s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", "totalEmissiveRadiance+=vec3(1.,.62,.3)*uDem*smoothstep(.3,.6,lm)*pow(nn(vXZ*.03),2.)*.9*smoothstep(-650.,-1000.,vXZ.y);").replace("#include <common>", "#include <common>\nvarying vec2 vXZ; uniform float uDem; float hh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float nn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }")
        .replace("#include <map_fragment>", "#include <map_fragment>\nfloat lm=dot(diffuseColor.rgb,vec3(.3,.59,.11)); diffuseColor.rgb=mix(vec3(lm),diffuseColor.rgb,.74)*vec3(1.22,1.14,1.06); float gn=1.-smoothstep(250.,1500.,length(vViewPosition)); diffuseColor.rgb*=1.+gn*(.55*(nn(vXZ*.9)-.5)+.5*(nn(vXZ*2.7)-.5));"); }; return m; };
    this.tam(d.rong, -6, ve(ch(tex.rong)), 0);
    // ảnh nét hoà mép vào ảnh rộng
    const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d")!, im = x.createImageData(256, 256);
    for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) { const e = Math.min(i, j, 255 - i, 255 - j) / 40, v = 255 * Math.min(1, e) ** 1.3; im.data.set([v, v, v, 255], (j * 256 + i) * 4); }
    x.putImageData(im, 0, 0); const mo = new THREE.CanvasTexture(c); this.tam(this.vt.s15, -5, ve(ch(tex.s15, { alphaMap: mo, transparent: true })), 0.2); this.tam(d.vua, -4, ve(ch(tex.vua, { alphaMap: mo, transparent: true })), 0.4); this.tam(d.sat, -2, ve(ch(tex.sat, { alphaMap: mo, transparent: true })), 0.7); this.tam(d.gan, 0, ve(ch(tex.gan, { alphaMap: mo, transparent: true })), 1);
    const g = new THREE.ShapeGeometry(new THREE.Shape(d.ranh.map(([a, b]) => new THREE.Vector2(a, -b)))); g.rotateX(-Math.PI / 2); const [x0, z0, x1, z1] = d.khung, p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - x0) / (x1 - x0), 1 - (p.getZ(i) - z0) / (z1 - z0));
    const m = (this.datMt = ch(tex.dat, { transparent: true, emissiveMap: tex.den, emissive: 0xffffff, emissiveIntensity: 0 })); this.lanVao(m); const o = new THREE.Mesh(g, m); o.position.y = 0.8; o.receiveShadow = true; o.renderOrder = 2; this.s.add(o);
  }
  private taoNuoc() {
    const hs = this.d.ho.map((h) => { const s = new THREE.Shape(h.ngoai.map(([a, b]) => new THREE.Vector2(a, -b))); s.holes = h.trong.map((q) => new THREE.Path(q.map(([a, b]) => new THREE.Vector2(a, -b)))); return new THREE.ShapeGeometry(s); });
    const N = 256, c = document.createElement("canvas"); c.width = c.height = N; const x = c.getContext("2d")!, im = x.createImageData(N, N), so = Array.from({ length: 44 }, (_, i) => { const R = 2 + i * 0.8, a = ngau(i) * 6.2832, f = Math.round(Math.cos(a) * R), g = Math.round(Math.sin(a) * R); return [f, g, ngau(i + 90) * 6.28, 1 / (1.6 + Math.hypot(f, g))]; });
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let a = 0, b = 0; for (const [f, g, ph, am] of so) { const k = Math.cos(((i * f + j * g) / N) * 6.2832 + ph) * am; a += k * f; b += k * g; } const l = Math.hypot(a * 0.12, b * 0.12, 1); im.data.set([127.5 + (127.5 * a * 0.12) / l, 127.5 + (127.5 * b * 0.12) / l, 127.5 + 127.5 / l, 255], (j * N + i) * 4); }
    x.putImageData(im, 0, 0); const nm = new THREE.CanvasTexture(c); nm.wrapS = nm.wrapT = THREE.RepeatWrapping;
    const w = (this.nuoc = new Water(mergeGeometries(hs)!, { textureWidth: 720, textureHeight: 1280, waterNormals: nm, sunColor: 0xffffff, waterColor: 0x0d4a52, distortionScale: 2.1, fog: true }));
    const m = w.material as THREE.ShaderMaterial; m.uniforms.uLan = this.uLan; m.uniforms.size.value = 1.1; m.transparent = false;
    m.fragmentShader = m.fragmentShader.replace("float rf0 = 0.3;", "float rf0 = 0.035;").replace("vec3( 1.5, 1.0, 1.5 )", "vec3( .5, 1.0, .5 )").replace("float distance = length(worldToEye);", "float distance = length(worldToEye);").replace("void main() {", `uniform float uLan;\nvoid main() { float q=length(worldPosition.xz-vec2(${TAM.x.toFixed(1)},${TAM.y.toFixed(1)})); if(uLan-q+sin(atan(worldPosition.z,worldPosition.x)*9.)*14.<0.) discard;`);
    w.rotation.x = -Math.PI / 2; w.position.y = 1.4; w.renderOrder = 3; this.s.add(w);
  }
  private taoNha() {
    const mai = new THREE.MeshStandardMaterial({ color: 0x9d9a93, roughness: 0.95 }), ngoi = new THREE.MeshStandardMaterial({ color: 0x8a5a44, roughness: 0.9 }), trang = new THREE.MeshStandardMaterial({ color: 0xe9e6e0, roughness: 0.75 }), lan = new THREE.MeshPhysicalMaterial({ color: 0x9fb6bd, roughness: 0.12, metalness: 0.35, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }), pin = new THREE.MeshStandardMaterial({ color: 0x16243d, roughness: 0.25, metalness: 0.6 }), xanh = new THREE.MeshStandardMaterial({ color: 0x5d7f3a, roughness: 1 });
    const chop = new THREE.MeshStandardMaterial({ color: 0xffe2b0, emissive: 0xffc878, emissiveIntensity: 0, roughness: 0.5 }); this.den.push(chop);
    this.d.nha.forEach((b, i) => {
      const G = new THREE.Group(), T = b.t * TANG, them = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; G.add(o); }, le = Math.floor(ngau(i) * COT) / COT, gs: THREE.BufferGeometry[] = [], tr: THREE.BufferGeometry[] = [];
      const caoToc = b.k === "o18" || b.k === "o30" || b.k === "tm30", mt = this.mt[b.k === "tm30" ? 2 : b.k === "o18" ? 0 : 1]; let H = T;
      if (caoToc) {
        // thân dài chia 3 đoạn so le, có khe lõm, cột ban công nhô ra, chỏm mái
        const doc = b.d > b.w, L = Math.max(b.w, b.d), S0 = Math.min(b.w, b.d), kh = (l: number, h: number, s: number, dl: number, y: number, ds: number, mang = gs) => mang.push(doc ? hop(s, h, l, ds, y, dl, le) : hop(l, h, s, dl, y, ds, le));
        kh(L * 0.31, T, S0, -L * 0.345, 0, 0); kh(L * 0.31, T, S0, L * 0.345, 0, 0); kh(L * 0.4, T + TANG * 1.5, S0 * 0.74, 0, 0, 0);
        // ban công thật từng tầng: sàn, vách ngăn, lan can kính
        const kinh: THREE.BufferGeometry[] = [], nTang = Math.floor(T / TANG);
        for (const e of [-1, 1]) for (const [q, rong] of [[-0.42, 1.25], [-0.27, 1.25], [0.27, 1.25], [0.42, 1.25], [0, 2.1]]) {
          const mat = q === 0 ? S0 * 0.37 : S0 / 2, w = BUOC * rong, sau = q === 0 ? 1.9 : 1.6;
          for (let f = 3; f < nTang; f++) { kh(w, 0.32, sau, q * L, f * TANG - 0.16, e * (mat + sau / 2), tr); kh(w, 1.0, 0.07, q * L, f * TANG + 0.16, e * (mat + sau), kinh); }
          for (const c of [-1, 1]) kh(0.28, T - TANG * 3, sau * 0.92, q * L + (c * w) / 2, TANG * 3, e * (mat + sau * 0.46), tr);
        }
        { const o = new THREE.Mesh(mergeGeometries(kinh)!, lan); o.renderOrder = 5; G.add(o); this.an.push(o); }
        // gờ tầng và nẹp đứng
        for (let f = 6; f < nTang; f += 6) for (const q of [-0.345, 0.345]) kh(L * 0.31 + 0.5, 0.45, S0 + 0.5, q * L, f * TANG, 0, tr);
        for (const q of [-0.345, 0.345]) { kh(L * 0.31 + 0.7, 1.3, S0 + 0.7, q * L, T, 0, tr); kh(L * 0.12, 3.4, S0 * 0.42, q * L, T + 0.6, 0, tr); }
        kh(L * 0.4 + 0.6, 1.4, S0 * 0.74 + 0.8, 0, T + TANG * 1.5, 0, tr); kh(L * 0.16, 4.4, S0 * 0.4, 0, T + TANG * 1.5 + 0.6, 0, tr);
        // giàn mái, bồn nước, dàn nóng
        for (let z = 0; z < 9; z++) for (const q of [-0.345, 0.345]) kh(0.3, 0.3, S0 * 0.86, q * L + (z - 4) * L * 0.032, T + 4.6, 0, tr);
        for (const q of [-0.43, -0.26, 0.26, 0.43]) for (const e of [-1, 1]) { kh(0.35, 3.4, 0.35, q * L, T + 1.2, e * S0 * 0.4, tr); kh(1.5, 1.2, 1.5, q * L, T + 1.2, e * S0 * 0.2, tr); }
        const de: THREE.BufferGeometry[] = []; kh(L + 12, 7.5, S0 + 12, 0, 0, 0, de); them(chiaMai(de), [mt, xanh]); kh(L + 12.8, 0.9, S0 + 12.8, 0, 7.2, 0, tr); { const cay: THREE.BufferGeometry[] = []; for (let z = 0; z < 26; z++) { const u = ngau(i * 31 + z), v = ngau(i * 17 + z * 3.1), c = z % 4, a = c < 2 ? (u - 0.5) * (L + 9) : (c === 2 ? -1 : 1) * (L / 2 + 3.4), b2 = c < 2 ? (c ? -1 : 1) * (S0 / 2 + 3.6) : (u - 0.5) * (S0 + 8), g = new THREE.IcosahedronGeometry(0.9 + v * 0.9, 1); g.translate(doc ? b2 : a, 8.9, doc ? a : b2); g.deleteAttribute("uv"); cay.push(g); } them(mergeGeometries(cay)!, xanh); }
        const day: THREE.BufferGeometry[] = []; kh(L * 0.4 + 1, 0.7, S0 * 0.74 + 1.2, 0, T + TANG * 1.5 + 1.6, 0, day); for (const q of [-0.345, 0.345]) kh(L * 0.31 + 1.1, 0.5, S0 + 1.1, q * L, T + 1.5, 0, day); them(mergeGeometries(day)!, chop); H = T + 14;
      } else if (b.k === "truong") {
        const k = 13, m: THREE.BufferGeometry[] = []; for (const [w, d, x, z] of [[b.w, k, 0, -b.d / 2 + k / 2], [k, b.d - k, -b.w / 2 + k / 2, k / 2], [k, b.d - k, b.w / 2 - k / 2, k / 2]]) { gs.push(hop(w, T, d, x, 0, z, le)); const ngang = w > d; const r = maiDoc(ngang ? w : d, ngang ? d : w, T, 4.6, 0, 0); if (!ngang) r.rotateY(Math.PI / 2); r.translate(x, 0, z); m.push(r); } them(mergeGeometries(m)!, ngoi); for (let f = 1; f <= 4; f++) tr.push(hop(b.w - 2 * k, 0.3, 2.2, 0, f * TANG - 0.3, -b.d / 2 + k + 1.1)); for (let z = 0; z < 7; z++) tr.push(hop(0.5, T, 0.5, (z - 3) * ((b.w - 2 * k) / 6.4), 0, -b.d / 2 + k + 2)); H = T + 6;
      } else if (b.k === "pho") { const pg = [hop(b.w, T, b.d, 0, 0, 0, Math.floor(ngau(i) * 16) / 16, PHO_W, PHO_H)]; them(chiaMai(pg), [this.pho, mai]); const m: THREE.BufferGeometry[] = [], cx: THREE.BufferGeometry[] = [], pn: THREE.BufferGeometry[] = [];
        for (let q = 0; q < 8; q++) { const x = (q - 3.5) * (b.w / 8), u = ngau(i * 9 + q), wu = b.w / 8; tr.push(hop(0.25, 1, b.d, x - wu / 2, T, 0), hop(wu, 1, 0.25, x, T, b.d / 2), hop(wu, 1, 0.25, x, T, -b.d / 2), hop(wu - 0.6, 0.3, 1.5, x, TANG * 1.05, b.d / 2 + 0.7)); if (u < 0.4) { const g = maiDoc(wu - 1.4, b.d * 0.62, T + 0.4, 2.2, x, 0); m.push(g); } else if (u < 0.75) { tr.push(hop(wu * 0.55, 2.7, b.d * 0.4, x, T, -b.d * 0.22)); pn.push(hop(wu * 0.7, 0.16, b.d * 0.3, x, T + 1, b.d * 0.2)); } else { const g = new THREE.IcosahedronGeometry(1.2, 1); g.deleteAttribute("uv"); g.translate(x, T + 0.9, 2); cx.push(g); const g2 = g.clone().translate(1.6, 0, -3); cx.push(g2); tr.push(hop(wu * 0.8, 0.2, 3.4, x, T + 2.7, -b.d * 0.25)); } }
        if (m.length) them(mergeGeometries(m)!, ngoi); if (cx.length) them(mergeGeometries(cx)!, xanh); if (pn.length) them(mergeGeometries(pn)!, pin); H = T + 5; }
      else if (b.k === "nhaxe" || b.k === "vanhoa") { gs.push(hop(b.w, T, b.d, 0, 0, 0, le)); tr.push(hop(b.w + 2, 1.3, b.d + 2, 0, T, 0)); const pn: THREE.BufferGeometry[] = []; for (let x = 0; x < 6; x++) for (let z = 0; z < 5; z++) if (ngau(i + x * 7 + z * 3) > 0.12) pn.push(hop(b.w / 6 - 1.4, 0.25, b.d / 5 - 2, (x - 2.5) * (b.w / 6), T + 1.6, (z - 2) * (b.d / 5))); them(mergeGeometries(pn)!, pin); for (let z = 0; z < 22; z++) tr.push(hop(0.4, T, 0.7, (z - 10.5) * (b.w / 22), 0, b.d / 2 + 0.4), hop(0.4, T, 0.7, (z - 10.5) * (b.w / 22), 0, -b.d / 2 - 0.4)); H = T + 5; }
      else { gs.push(hop(b.w, T, b.d, 0, 0, 0, le)); for (const e of [-1, 1]) tr.push(hop(b.w + 0.8, 1.2, 0.4, 0, T, (e * b.d) / 2), hop(0.4, 1.2, b.d + 0.8, (e * b.w) / 2, T, 0)); for (let z = 0; z < 10; z++) tr.push(hop(2 + 2 * ngau(z + i), 1.6, 2, (ngau(z * 3 + i) - 0.5) * b.w * 0.8, T, (ngau(z * 5 + i) - 0.5) * b.d * 0.7)); H = T + 3; }
      if (gs.length) them(chiaMai(gs), [mt, mai]); if (tr.length) them(mergeGeometries(tr)!, trang);
      G.position.set(b.x, 0, b.z); G.rotation.y = -b.g; this.s.add(G); this.nangLen.push({ m: G, h: H + 4, tre: Math.hypot(b.x - TAM.x, b.z - TAM.y) / 330 + ngau(i + 3) * 0.45 });
    });
  }
  /** chùm lá vẽ tay: nhiều phiến lá nhỏ trên nền trong suốt */
  private anhLa(co: boolean) {
    const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!; g.translate(128, 128);
    if (co) for (let i = 0; i < 34; i++) { const y = -118 + i * 7, l = 58 * Math.sin(((i + 4) / 40) * Math.PI) + 10; g.strokeStyle = `rgb(${120 + 60 * ngau(i)},${135 + 60 * ngau(i)},${80})`; g.lineWidth = 5; for (const e of [-1, 1]) { g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(e * l * 0.6, y + 4, e * l, y + 24); g.stroke(); } }
    else for (let i = 0; i < 210; i++) { const a = ngau(i) * 6.283, d = Math.sqrt(ngau(i + 0.5)) * 104, k = 0.6 + 0.4 * ngau(i * 2.3); g.save(); g.translate(Math.cos(a) * d, Math.sin(a) * d); g.rotate(ngau(i * 3.1) * 6.28); g.fillStyle = `rgb(${205 * k + 30},${225 * k + 25},${150 * k + 10})`; g.beginPath(); g.ellipse(0, 0, 15, 7, 0, 0, 6.3); g.fill(); g.restore(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  private taoCay() {
    const mau = (g: THREE.BufferGeometry, f: (y: number) => number) => { const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const s = f(p.getY(i)); c.set([s, s, s], i * 3); } g.setAttribute("color", new THREE.BufferAttribute(c, 3)); return g; };
    // tán tròn: ba thuỳ lõi sẫm, phủ 46 chùm lá có pháp tuyến hướng ra ngoài
    const thuy = [[0, 0.68, 0, 0.27], [0.21, 0.52, 0.09, 0.22], [-0.18, 0.55, -0.12, 0.23], [0.02, 0.5, -0.2, 0.18]], loi = mergeGeometries(thuy.map(([x, y, z, r]) => { const g = new THREE.IcosahedronGeometry(r, 1); g.translate(x, y, z); return g; }))!; mau(loi, (y) => 0.22 + 0.5 * y);
    const tam = (n: number, dat: (i: number) => [THREE.Vector3, THREE.Vector3, number, number]) => { const P: number[] = [], Nn: number[] = [], U: number[] = [], C: number[] = [], I: number[] = []; for (let i = 0; i < n; i++) { const [p, nn, s, sang] = dat(i), a = new THREE.Vector3(ngau(i + 5) - 0.5, ngau(i + 6) - 0.5, ngau(i + 7) - 0.5).cross(nn).normalize(), b = nn.clone().cross(a).normalize(); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = p.clone().addScaledVector(a, u * s).addScaledVector(b, v * s); P.push(q.x, q.y, q.z); Nn.push(nn.x, nn.y * 0.8 + 0.25, nn.z); U.push((u + 1) / 2, (v + 1) / 2); C.push(sang, sang, sang); } I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g; };
    const la = tam(46, (i) => { const [x, y, z, r] = thuy[i % 4], h = 1 - 1.55 * ngau(i * 1.7), a = ngau(i * 2.9) * 6.283, k = Math.sqrt(Math.max(0, 1 - h * h)), n = new THREE.Vector3(Math.cos(a) * k, h, Math.sin(a) * k); return [new THREE.Vector3(x, y, z).addScaledVector(n, r * 0.95), n.clone().add(new THREE.Vector3(ngau(i) - 0.5, ngau(i + 1) - 0.3, ngau(i + 2) - 0.5).multiplyScalar(0.9)).normalize(), r * 0.62, 0.55 + 0.62 * (y + h * r)]; });
    const than = new THREE.CylinderGeometry(0.018, 0.03, 0.42, 5); than.translate(0, 0.2, 0); mau(than, () => 0.3);
    // cọ: thân cao, 12 tàu lá cong
    const thanCo = new THREE.CylinderGeometry(0.016, 0.026, 0.8, 6); thanCo.translate(0, 0.4, 0); mau(thanCo, () => 1);
    const taus = Array.from({ length: 12 }, (_, i) => { const g = new THREE.PlaneGeometry(0.17, 0.5, 1, 4), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const v = 0.25 - p.getY(k); p.setXYZ(k, p.getX(k), 0.13 * Math.sin(v * 5) - v * v * (0.9 + 0.7 * ngau(i)), v + 0.01); } g.rotateY((i / 12) * 6.283 + ngau(i) * 0.4); g.translate(0, 0.8, 0); g.computeVertexNormals(); return mau(g, () => 0.95); }), tau = mergeGeometries(taus)!;
    const T = (co: boolean) => new THREE.MeshStandardMaterial({ map: this.anhLa(co), alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.85, vertexColors: true, envMapIntensity: 0.7 }), D = new THREE.MeshStandardMaterial({ roughness: 1, vertexColors: true, envMapIntensity: 0.4 }), nau = new THREE.MeshStandardMaterial({ color: 0x8b7a66, roughness: 1 });
    const n = this.d.cay.length / 4, ds: number[][] = [[], [], []]; for (let i = 0; i < n; i++) ds[this.d.cay[i * 4 + 3]].push(i); const e = new THREE.Euler(), q = new THREE.Quaternion(), col = new THREE.Color();
    ds.forEach((id, l) => {
      const ms = (l === 1 ? [[thanCo, nau], [tau, T(true)]] : [[mergeGeometries([loi, than].map((g) => { const h = g.index ? g.toNonIndexed() : g.clone(); h.deleteAttribute("uv"); return h; }))!, D], [la, T(false)]]) as [THREE.BufferGeometry, THREE.Material][];
      const mt: THREE.Matrix4[] = [], tre: number[] = []; id.forEach((i) => { const [x, z, h] = this.d.cay.slice(i * 4, i * 4 + 3), r = l === 1 ? 1.15 : 0.92 + 0.35 * ngau(i + 31); mt.push(new THREE.Matrix4().compose(new THREE.Vector3(x, l === 2 ? -0.4 : 0.6, z), q.setFromEuler(e.set(0, ngau(i) * 6.28, 0)), new THREE.Vector3(h * r, h, h * r))); tre.push(l === 2 ? -1 : Math.hypot(x - TAM.x, z - TAM.y)); });
      ms.forEach(([g, m]) => { const o = new THREE.InstancedMesh(g, m, id.length); id.forEach((i, j) => { const u = ngau(i + 7), v = ngau(i + 13); o.setColorAt(j, m === nau ? col.set(0xffffff) : l === 2 ? col.setHSL(0.27 + 0.05 * u, 0.3, 0.27 + 0.1 * v) : col.setHSL(0.2 + 0.09 * u, 0.36 + 0.16 * v, 0.27 + 0.13 * ngau(i + 19))); if (l === 2) o.setMatrixAt(j, mt[j]); }); o.castShadow = l !== 2; o.receiveShadow = true; if (g === la || g === tau) this.an.push(o); o.frustumCulled = false; this.s.add(o); if (l !== 2) this.cays.push({ o, mt, tre }); else this.ngoai.push(o); });
    });
  }
  private taoCotDen() {
    const D = this.d.den, n = D.length / 2, c = new THREE.CylinderGeometry(0.09, 0.14, 8, 5); c.translate(0, 4, 0); const t = new THREE.BoxGeometry(1.8, 0.12, 0.14); t.translate(0.8, 8, 0); const g = mergeGeometries([c, t])!, b = new THREE.SphereGeometry(0.42, 8, 6); b.translate(1.5, 7.8, 0); const md = new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffc27a, emissiveIntensity: 0 }); this.den.push(md, md);
    const M = new THREE.Matrix4(); for (const [h, m] of [[g, new THREE.MeshStandardMaterial({ color: 0x4a4e52, roughness: 0.6 })], [b, md]] as [THREE.BufferGeometry, THREE.Material][]) { const o = new THREE.InstancedMesh(h, m, n); for (let i = 0; i < n; i++) o.setMatrixAt(i, M.makeRotationY(ngau(i) * 6.28).setPosition(D[i * 2], 0.8, D[i * 2 + 1])); o.frustumCulled = false; this.s.add(o); this.cot.push(o); }
  }
  private taoXe() {
    const th = new THREE.BoxGeometry(2.1, 1.1, 5.2); th.translate(0, 0.8, 0); const ca = new THREE.BoxGeometry(1.8, 0.9, 2.7); ca.translate(0, 1.75, 0.2); const n = 260;
    this.xe = new THREE.InstancedMesh(mergeGeometries([th, ca])!, new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.3 }), n); const mau = [0xf4f4f4, 0xd8dadd, 0x23262b, 0xb3261e, 0x2c5da8, 0x8c9196], c = new THREE.Color();
    for (let i = 0; i < n; i++) this.xe.setColorAt(i, c.set(mau[Math.floor(ngau(i * 3.3) * 6)])); this.xe.castShadow = true; this.xe.frustumCulled = false; this.s.add(this.xe);
    const a = new THREE.BoxGeometry(2, 0.5, 0.4); const dm = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0 }); this.den.push(dm); this.denXe = new THREE.InstancedMesh(a, dm, n); this.denXe.frustumCulled = false;
    // nhìn từ phía nam: xe đi lên bắc thấy đèn hậu đỏ, đi xuống nam thấy đèn pha trắng
    for (let i = 0; i < n; i++) this.denXe.setColorAt(i, c.set(i % 2 ? 0xff2a18 : 0xfff2d8)); this.s.add(this.denXe);
  }
  /** nhà dân thấp tầng quanh dự án: tường sáng, mái lấy đúng màu trên ảnh vệ tinh */
  private taoNhaDan() {
    const D = this.vt.nha, tuong = new THREE.BoxGeometry(1, 1, 1); tuong.translate(0, 0.5, 0); const mai = new THREE.ConeGeometry(0.76, 0.24, 4, 1); mai.rotateY(Math.PI / 4); mai.translate(0, 1.12, 0); const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
    [tuong, mai].forEach((g, l) => { const o = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.9, envMapIntensity: 0.5, flatShading: true }), D.length); D.forEach(([x, z, w, d, go, h, m], i) => { M.compose(new THREE.Vector3(x, 0, z), q.setFromEuler(e.set(0, -go, 0)), new THREE.Vector3(w * (l ? 1.04 : 0.94), h, d * (l ? 1.04 : 0.94))); o.setMatrixAt(i, M); if (l) c.setHex(m, THREE.SRGBColorSpace).lerp(new THREE.Color(i % 5 === 0 ? 0x8a5a44 : 0xb9b4aa), 0.3); else c.setHSL(0.08 + 0.05 * ngau(i), 0.14, 0.62 + 0.2 * ngau(i + 3)); o.setColorAt(i, c); }); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; this.s.add(o); this.dan.push(o); });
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
    this.s.environmentIntensity = tr(0.55, 0.62, toi); const f = this.s.fog as THREE.Fog; f.color.setRGB(tr(0.83, 0.86, toi), tr(0.885, 0.64, toi), tr(0.93, 0.5, toi), THREE.SRGBColorSpace);
    u.uMu.value.copy(f.color); this.cam.position.copy(k.mat); this.cam.fov = k.fov; this.cam.near = Math.max(8, k.mat.distanceTo(k.nhin) * 0.03); this.cam.lookAt(k.nhin); this.cam.updateProjectionMatrix(); this.troi.position.copy(k.mat);
    const xa = k.mat.distanceTo(k.nhin); f.near = xa * 1.1 + 600; f.far = xa * 1.6 + 11000;
    const m = this.mtroi; m.color.setRGB(1, tr(0.84, 0.52, toi), tr(0.62, 0.30, toi)); m.intensity = tr(5.0, 0.5, toi); const R = Math.min(1250, Math.max(620, xa * 0.62)), c = m.shadow.camera, tx = R / 2048; m.target.position.set(Math.round(k.nhin.x / tx) * tx, 0, Math.round((k.nhin.z - R * 0.12) / tx) * tx); m.position.copy(m.target.position).addScaledVector(new THREE.Vector3(sun.x, Math.max(sun.y, 0.28), sun.z).normalize(), 3000); c.left = c.bottom = -R; c.right = c.top = R; c.near = 500; c.far = 6000; c.updateProjectionMatrix();
    this.ban.intensity = tr(0.3, 0.62, toi); this.ban.color.setRGB(tr(0.85, 0.42, toi), tr(0.92, 0.5, toi), tr(1, 0.85, toi)); this.r.toneMappingExposure = tr(0.98, 1.25, toi);
    const den = THREE.MathUtils.smoothstep(toi, 0.35, 1); this.mt.forEach((q) => (q.emissiveIntensity = den * 2.6)); this.den.forEach((q) => (q.emissiveIntensity = den * 2.2));
    this.uLan.value = k.lan; this.nuoc.visible = k.lan > 5; const w = (this.nuoc.material as THREE.ShaderMaterial).uniforms; w.time.value = t * 0.55; w.sunDirection.value.copy(sun); (w.sunColor.value as THREE.Color).copy(m.color).multiplyScalar(tr(0.8, 0.5, toi)); (w.waterColor.value as THREE.Color).setRGB(tr(0.012, 0.012, toi), tr(0.19, 0.04, toi), tr(0.22, 0.08, toi));
    for (const b of this.nangLen) { const q = Math.min(1, Math.max(0, (k.moc - b.tre) / 1.5)), e = 1 - (1 - q) ** 3.2; b.m.visible = q > 0; b.m.position.y = 0.8 - (1 - e) * b.h; }
    const M = new THREE.Matrix4(), S = new THREE.Matrix4();
    if (this.lanCu !== k.lan) for (const { o, mt, tre } of this.cays) { mt.forEach((a, i) => { const q = Math.min(1, Math.max(0, (k.lan - tre[i] - 60) / 260)), s = q <= 0 ? 0 : 1 + 1.9 * (q - 1) ** 3 + 0.9 * (q - 1) ** 2; o.setMatrixAt(i, M.copy(a).multiply(S.makeScale(s, s, s))); }); o.instanceMatrix.needsUpdate = true; } this.lanCu = k.lan;
    this.dan.forEach((o) => { const v = THREE.MathUtils.smoothstep(-xa, -5600, -4000); o.visible = v > 0; o.scale.y = Math.max(0.01, v); }); this.ngoai.forEach((o) => { const v = THREE.MathUtils.smoothstep(-xa, -2600, -1900); o.visible = v > 0; o.scale.y = Math.max(0.01, v); }); this.cot.forEach((o) => (o.visible = k.lan > 1300)); this.uDem.value = den; this.datMt.emissiveIntensity = den * 1.15; this.pho.emissiveIntensity = den * 2.6;
    const [a0, a1, b1, b0] = this.d.vd3, lan = [[0.355, 0.3, 0.41, 0.145, 0.065], [0.64, 0.7, 0.58, 0.855, 0.935]], hien = k.lan > 1050 ? 1 : 0;
    for (let i = 0; i < this.xe.count; i++) { const len = i % 2, l = lan[len][Math.floor(ngau(i * 7.7) * 5)], v = (l > 0.2 && l < 0.8 ? 0.024 : 0.014) * (0.95 + 0.1 * ngau(Math.round(l * 1000))), s0 = (ngau(i * 1.9) + v * t) % 1, s = len ? 1 - s0 : s0, x = tr(tr(a0[0], a1[0], l), tr(b0[0], b1[0], l), s), z = tr(tr(a0[1], a1[1], l), tr(b0[1], b1[1], l), s), g = Math.atan2(b0[0] - a0[0], b0[1] - a0[1]); M.makeRotationY(g + (len ? Math.PI : 0)).scale(new THREE.Vector3(hien, hien, hien)).setPosition(x, 1, z); this.xe.setMatrixAt(i, M); const h = 2.8; M.setPosition(x + Math.sin(g) * h, 1.9, z + Math.cos(g) * h); this.denXe.setMatrixAt(i, M); }
    this.xe.instanceMatrix.needsUpdate = this.denXe.instanceMatrix.needsUpdate = true;
    this.vien.visible = k.ranh > 0 && k.ranhMo > 0; const n = this.vien.geometry.index!.count / 6; this.vien.geometry.setDrawRange(0, Math.floor(n * k.ranh) * 6); (this.vien.material as THREE.MeshBasicMaterial).opacity = k.ranhMo;
    this.r.render(this.s, this.cam); this.hk.ve(this.s, this.cam, [this.nuoc, this.vien, this.troi, ...this.an], toi, t);
  }
}
