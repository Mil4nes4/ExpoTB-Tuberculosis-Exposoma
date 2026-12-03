/* Explorador: esquirlas triangulares en 3D (globo) y 2D (mapa plano), serie, ranking, comparar y ficha.
   Las esquirlas cubren la superficie de cada país en proporción a su área (puntos precalculados en
   public/esquirlas.json). Solo se carga en /explorador. */
import * as THREE from "three";
import { valor, type Dataset, type Pais } from "@/lib/datos";
import { CMP_COL, escala, listaRanking, listaSerie, mezclar, percentil, RK_N, SIN_DATO, varMeta, type VarExp } from "@/lib/explorador";
import { clamp, colorInc, decDe, ease, fmt, fmtV, lerp, VARS, type Clave } from "@/lib/meta";
import type { SubExp } from "@/lib/estado";
import { escalaUI, esMovil, type Motor } from "@/components/motor/motor";

export type Mundo = { features: { properties: { iso3: string }; geometry: { type: string; coordinates: unknown } }[] };
export type Esquirlas = { isos: string[]; lon: number[]; lat: number[]; p: number[] };
export type EstadoGlobo = { sub: SubExp; modo: "3d" | "2d"; var: VarExp; yi: number; pais: string; comp: string[]; orden: "mayor" | "menor"; grupo: string; claves: Clave[]; colorDe: (k: Clave) => string };
export type Avisos = { elegirPais: (iso: string) => void; irSub: (s: SubExp) => void };
type Op = { dur?: number; amp?: number; ret?: (s: Sh, g: Pose) => number };
type Info = { iso?: string; yi?: number; k?: Clave; core?: number; med?: number } | null;
type Pose = { p: THREE.Vector3; q: THREE.Quaternion; s: THREE.Vector3; c: THREE.Color; info: Info; sup: boolean; lift: number };
type Sh = {
  i: number; sup: boolean; lon: number; lat: number; iso: string | null; r: number; r2: number; r3: number; giro: number;
  p: THREE.Vector3; q: THREE.Quaternion; s: THREE.Vector3; c: THREE.Color; fp: THREE.Vector3; fq: THREE.Quaternion; fs: THREE.Vector3; fc: THREE.Color;
  tp: THREE.Vector3 & { n?: number[] }; tq: THREE.Quaternion; ts: THREE.Vector3; tc: THREE.Color; t0: number; del: number; dur: number; amp: number; fin: boolean; enSup: boolean; lift: number; info: Info;
};
type Anillos = number[][][];

const V3 = THREE.Vector3, Q = THREE.Quaternion, C = THREE.Color, PI = Math.PI, EZ = new V3(0, 0, 1);
const RG = 2, CAMZ = 9, FOV = 38, YOFF = -RG * ((14 * PI) / 180);
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
function poligonos(g: { type: string; coordinates: unknown }): Anillos[] {
  return (g.type === "Polygon" ? [g.coordinates] : g.coordinates) as Anillos[];
}
function dentroAnillo(x: number, y: number, a: number[][]) {
  let r = false;
  for (let i = 0, j = a.length - 1; i < a.length; j = i++) { const xi = a[i]![0]!, yi = a[i]![1]!, xj = a[j]![0]!, yj = a[j]![1]!; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi || 1e-12) + xi) r = !r; }
  return r;
}

export class Globo {
  activo = false;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private cam: THREE.PerspectiveCamera;
  private grupo = new THREE.Group();
  private malla: THREE.InstancedMesh;
  private esfera: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
  private costas: THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial>;
  private contorno: THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial>;
  private guias: THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial>;
  private guiasObj = 0;
  private U = { uMouse: { value: new THREE.Vector2(9, 9) }, uAspect: { value: 1 }, uFuerza: { value: 0 }, uRadio: { value: 0.09 }, uTanFov: { value: Math.tan(((FOV / 2) * PI) / 180) } };
  private SH: Sh[] = [];
  private FLOT: THREE.Vector3[] = [];
  private NSUP: number; private NT: number;
  private FEAT: { iso: string; polys: Anillos[]; b: [number, number, number, number] }[];
  private K = 1; private Kobj = 1; private Kini = 1; private tMorf = 0; private morfando = false; private animando = false;
  private ET: { html: string; p: THREE.Vector3; anc: string; cls: string }[] = [];
  private etEls: { el: HTMLDivElement; p: THREE.Vector3; anc: string }[] = [];
  private LT = { x: 0, y: 0, s: 1 }; private caja: [number, number] = [4.7, 4.7];
  private rx = 0; private ry = 0; private gx = 0; private gy = 0; private gs = 1; private rot = { x: 0, y: 0 }; private arr = { x: 0, y: 0 };
  private mxN = 9; private myN = 9; private sobre = false;
  private arrastre: { x: number; y: number; ax: number; ay: number; mov: number; pan: { x: number; y: number }; toque: boolean } | null = null;
  // mapa 2D en pantallas táctiles: pellizco para acercar y arrastre para moverse
  private zoom = 1; private pan = { x: 0, y: 0 }; private toques = new Map<number, { x: number; y: number }>();
  private pinza: { d0: number; z0: number; u: { x: number; y: number } } | null = null;
  private zui = 1; private movil = false;
  private hoverInfo: Info = null;
  private raf = 0; private vis = 0;
  private slots: Record<string, Record<string, number>> = { rk: {}, cmp: {} };
  private quitar: (() => void)[] = [];
  st: EstadoGlobo;

  constructor(private lienzo: HTMLCanvasElement, private etqs: HTMLElement, private cruz: HTMLElement, private tip: HTMLElement, private zonaLibre: () => { l: number; r: number; t: number; b: number },
    mundo: Mundo, private E: Esquirlas, private D: Dataset, st: EstadoGlobo, private avisos: Avisos, private quieto: () => boolean) {
    this.st = st;
    const movil = (this.movil = esMovil());
    this.renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: !movil, alpha: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(movil ? 1.5 : 2, devicePixelRatio || 1)); this.renderer.setSize(innerWidth, innerHeight);
    this.cam = new THREE.PerspectiveCamera(FOV, innerWidth / innerHeight, 0.1, 100); this.cam.position.set(0, 0, CAMZ);
    this.U.uAspect.value = innerWidth / innerHeight;
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.55 * PI));
    const l1 = new THREE.DirectionalLight(0xffffff, 0.95 * PI); l1.position.set(3, 4, 6); this.scene.add(l1);
    const l2 = new THREE.PointLight(0xff7a44, 0.7 * PI * 6, 24, 1); l2.position.set(-5, -2, 4); this.scene.add(l2);
    const l3 = new THREE.PointLight(0x55c8ff, 0.5 * PI * 6, 24, 1); l3.position.set(5, -3, -1); this.scene.add(l3);
    this.scene.add(this.grupo);
    // esquirla: triángulo con punta trasera
    const geo = new THREE.BufferGeometry();
    { const A = [0.2, 0, 0], B = [-0.1, 0.1732, 0], Cc = [-0.1, -0.1732, 0], Dd = [0, 0, -0.09], t: number[] = []; const tri = (a: number[], b: number[], c: number[]) => t.push(...a, ...b, ...c);
      tri(A, B, Cc); tri(A, Dd, B); tri(B, Dd, Cc); tri(Cc, Dd, A); geo.setAttribute("position", new THREE.Float32BufferAttribute(t, 3)); geo.computeVertexNormals(); }
    // empuje del cursor en el sombreador: cada esquirla se aparta del puntero en pantalla
    const mat = new THREE.MeshStandardMaterial({ metalness: 0.3, roughness: 0.38, flatShading: true, side: THREE.DoubleSide });
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.U);
      sh.vertexShader = "uniform vec2 uMouse; uniform float uAspect; uniform float uFuerza; uniform float uRadio; uniform float uTanFov;\n" + sh.vertexShader.replace("#include <project_vertex>", `
        vec4 mvPosition = vec4( transformed, 1.0 );
        #ifdef USE_INSTANCING
          mvPosition = instanceMatrix * mvPosition;
          vec4 cen = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        #else
          vec4 cen = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        #endif
        mvPosition = modelViewMatrix * mvPosition;
        vec4 cc = projectionMatrix * cen; vec2 nd = cc.xy / cc.w;
        vec2 dd = (nd - uMouse) * vec2(uAspect, 1.0); float dist = length(dd);
        float q = clamp(1.0 - dist / uRadio, 0.0, 1.0);
        float fz = uFuerza * uRadio * 0.36 * q * q * (3.0 - 2.0 * q);
        vec2 dir = dist > 0.0001 ? dd / dist : vec2(0.0);
        mvPosition.xy += dir * fz * (-cen.z * uTanFov);
        gl_Position = projectionMatrix * mvPosition;`);
    };
    // esquirlas flotantes: menos en celular
    this.NSUP = E.lon.length; this.NT = this.NSUP + (movil ? 360 : 900);
    this.malla = new THREE.InstancedMesh(geo, mat, this.NT);
    this.malla.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.malla.setColorAt(0, new C()); this.malla.instanceColor!.setUsage(THREE.DynamicDrawUsage); this.malla.frustumCulled = false; this.grupo.add(this.malla);
    this.esfera = new THREE.Mesh(new THREE.SphereGeometry(1.97, 48, 24), new THREE.MeshBasicMaterial({ color: 0x8b9096, wireframe: true, transparent: true, opacity: 0, depthWrite: false })); this.grupo.add(this.esfera);
    // países: anillos y caja para elegir con el cursor; costas como segmentos que siguen la curvatura
    this.FEAT = mundo.features.map((f) => {
      const polys = poligonos(f.geometry); let x0 = 999, x1 = -999, y0 = 999, y1 = -999;
      for (const pl of polys) for (const q of pl[0]!) { x0 = Math.min(x0, q[0]!); x1 = Math.max(x1, q[0]!); y0 = Math.min(y0, q[1]!); y1 = Math.max(y1, q[1]!); }
      return { iso: f.properties.iso3, polys, b: [x0, y0, x1, y1] };
    });
    const segs: number[] = [];
    for (const F of this.FEAT) this.segmentos(F.polys, segs);
    this.costas = this.lineasDe(segs, 0xc9ccce);
    this.contorno = this.lineasDe([], 0xffffff);
    this.guias = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xe8e8e6, transparent: true, opacity: 0, depthWrite: false })); this.grupo.add(this.guias);
    // estado de cada esquirla
    let sem = 9; const az = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < this.NT; i++) {
      const sup = i < this.NSUP, iso = sup ? E.isos[E.p[i]!] ?? null : null;
      this.SH.push({ i, sup, lon: sup ? (E.lon[i]! * PI) / 180 : 0, lat: sup ? (E.lat[i]! * PI) / 180 : 0, iso, r: az(), r2: az(), r3: az(), giro: az() * PI * 2,
        p: new V3(), q: new Q(), s: new V3(0.001, 0.001, 0.001), c: new C("#444"), fp: new V3(), fq: new Q(), fs: new V3(), fc: new C(), tp: new V3(), tq: new Q(), ts: new V3(), tc: new C(),
        t0: 0, del: 0, dur: 1, amp: 0, fin: true, enSup: false, lift: 0, info: null });
    }
    this.FLOT = this.SH.map((s) => { const d = new V3(s.r - 0.5, s.r2 - 0.5, s.r3 - 0.5).normalize(); const r = 2.9 + s.r2 * 2.6; return new V3(d.x * r * 1.5, d.y * r * 0.85, d.z * r * 0.6 - 1.2); });
    this.eventos();
  }

  // ---------- geometría ----------
  private segmentos(polys: Anillos[], out: number[]) {
    for (const pl of polys) for (const r of pl) for (let j = 0; j < r.length - 1; j++) { const a = r[j]!, b = r[j + 1]!; if (Math.abs(a[0]! - b[0]!) > 90) continue; out.push(a[0]!, a[1]!, b[0]!, b[1]!); }
  }
  private posSup(lon: number, lat: number, k: number, lift: number, out: THREE.Vector3 & { n?: number[] }) {
    let x: number, y: number, z: number, nx: number, ny: number, nz: number;
    if (k < 0.002) { x = RG * lon; y = RG * lat; z = RG; nx = 0; ny = 0; nz = 1; }
    else { const Rk = RG / k, cl = Math.cos(k * lat); nx = cl * Math.sin(k * lon); ny = Math.sin(k * lat); nz = cl * Math.cos(k * lon); x = Rk * nx; y = Rk * ny; z = Rk * nz - Rk + RG; }
    y += (1 - k) * YOFF;
    out.set(x + nx * lift, y + ny * lift, z + nz * lift); out.n = [nx, ny, nz]; return out;
  }
  private lineasDe(lista: number[], color: number) {
    const n = lista.length / 2, g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false }));
    l.userData.ll = lista; this.grupo.add(l); return l;
  }
  private vtmp = new V3() as THREE.Vector3 & { n?: number[] };
  private actualizarLineas(l: THREE.LineSegments, k: number, lift: number) {
    const ll = l.userData.ll as number[], pos = (l.geometry.attributes.position as THREE.BufferAttribute).array as Float32Array;
    for (let i = 0, j = 0; i < ll.length; i += 2, j += 3) { this.posSup((ll[i]! * PI) / 180, (ll[i + 1]! * PI) / 180, k, lift, this.vtmp); pos[j] = this.vtmp.x; pos[j + 1] = this.vtmp.y; pos[j + 2] = this.vtmp.z; }
    l.geometry.attributes.position!.needsUpdate = true; l.geometry.computeBoundingSphere();
  }
  private ponerContorno(iso: string) {
    this.grupo.remove(this.contorno); this.contorno.geometry.dispose();
    const F = this.FEAT.find((x) => x.iso === iso), l: number[] = [];
    if (F) this.segmentos(F.polys, l);
    const op = this.contorno.material.opacity;
    this.contorno = this.lineasDe(l, 0xffffff); this.contorno.material.opacity = op;
    this.actualizarLineas(this.contorno, this.K, 0.13 * this.K + 0.02);
  }
  private ponerGuias(arr: number[]) {
    this.guias.geometry.dispose(); this.guias.geometry = new THREE.BufferGeometry();
    this.guias.geometry.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3));
    this.guias.material.opacity = 0; this.guiasObj = arr.length ? 0.3 : 0;
  }

  // ---------- poses ----------
  private lejos() { return !(this.st.sub === "globo" && this.st.modo === "3d"); }
  // flotantes: en el globo 3D rodean la esfera; en mapa y gráficos se alejan y se vuelven polvo pequeño
  private flot(i: number, lj: boolean) {
    const s = this.SH[i]!, f = this.FLOT[i]!;
    return lj ? { p: f.clone().setZ(f.z - 7), s: i % 3 ? 0.0001 : 0.035 + s.r * 0.04 } : { p: f.clone(), s: 0.16 + s.r * 0.2 };
  }
  private nuevo(): Pose[] {
    const lj = this.lejos(), cf = [new C("#2b333a"), new C("#3a3127"), new C("#29343a")];
    return this.SH.map((s) => { const f = this.flot(s.i, lj); return { p: f.p, q: new Q().setFromAxisAngle(new V3(s.r, s.r2, s.r3).normalize(), s.giro), s: new V3().setScalar(f.s), c: cf[s.i % 3]!.clone(), info: null, sup: false, lift: 0 }; });
  }
  private qtmp = new Q(); private qx = new V3(1, 0, 0);
  private QZ = (a: number) => new Q().setFromAxisAngle(EZ, a);
  private colocar(o: Pose[], i: number, x: number, y: number, z: number, ang: number, sc: number, col: string, info: Info) {
    const t = o[i]; if (!t) return; t.p.set(x, y, z); t.q.copy(this.QZ(ang)).multiply(this.qtmp.setFromAxisAngle(this.qx, (this.SH[i]!.r - 0.5) * 0.7)); t.s.setScalar(sc); t.c.set(col); t.info = info; t.sup = false;
  }
  private et(html: string, x: number, y: number, z = 0, anc = "c", cls = "") { this.ET.push({ html, p: new V3(x, y, z), anc, cls }); }
  private escalaAct() { const k = this.st.var; return escala(this.D, k, this.st.yi, k === "inc" ? "#e08a4a" : this.st.colorDe(k)); }
  private pose(): Pose[] {
    const st = this.st, D = this.D, YI = D.anios.length - 1, o = this.nuevo();
    if (st.sub === "globo") {
      const es = this.escalaAct();
      for (const s of this.SH) { if (!s.sup) continue; const t = o[s.i]!, p = s.iso ? D.porIso[s.iso] : undefined, v = p ? valor(D, p, st.var, st.yi) : null, sel = s.iso === st.pais;
        t.sup = true; t.lift = sel ? 0.12 : 0; t.s.setScalar((0.15 + s.r * 0.05) * (sel ? 1.25 : 1)); t.c.set(v == null ? SIN_DATO : es.col(v)); if (sel) t.c.lerp(new C("#ffffff"), 0.3); t.info = s.iso ? { iso: s.iso } : null; }
      this.ponerGuias([]);
    } else if (st.sub === "serie") {
      const k = st.var, l = listaSerie(D, st.pais, st.comp), med = k === "inc" ? D.medAnio : D.medVarAnio[k];
      const vals = l.map((p) => D.anios.map((_, yi) => (k === "inc" ? p.s[yi] : p.a[k][yi]) ?? null));
      const todos = [...vals.flat(), ...med].filter((v): v is number => v != null), hi = Math.max(...todos, 1e-6) * 1.08;
      const x0 = -3.1, w = 6.0, y0 = -1.9, h = 3.8, X_ = (yi: number) => x0 + (yi / YI) * w, Y_ = (v: number) => y0 + (v / hi) * h;
      let idx = 0; const usar = (n: number) => { const a: number[] = []; for (let j = 0; j < n && idx < this.NT; j++) a.push(idx++); return a; };
      const trazar = (arr: (number | null)[], n: number, col: string, sc: number, z: number, info: Info) => {
        const pts: [number, number][] = []; arr.forEach((v, yi) => { if (v != null) pts.push([X_(yi), Y_(v)]); }); if (pts.length < 2) return; const ids = usar(n);
        const seg: number[] = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const L = Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]); seg.push(L); tot += L; }
        ids.forEach((id, j) => { let d = ((j + 0.5) / ids.length) * tot, i = 0; while (i < seg.length - 1 && d > seg[i]!) { d -= seg[i]!; i++; } const t = seg[i] ? d / seg[i]! : 0;
          const x = lerp(pts[i]![0], pts[i + 1]![0], t), y = lerp(pts[i]![1], pts[i + 1]![1], t), ang = Math.atan2(pts[i + 1]![1] - pts[i]![1], pts[i + 1]![0] - pts[i]![0]);
          this.colocar(o, id, x, y, z, ang + (j % 2 ? PI : 0), sc, col, info); });
      };
      trazar(med, 520, "#8f979c", 0.13, -0.05, { med: 1 });
      l.forEach((p, j) => { const sel = j === 0; const col = sel ? "#ffd7a8" : mezclar(CMP_COL[(j % 4) + 1]!, "#000000", 0.5); trazar(vals[j]!, sel ? 1100 : 420, col, sel ? 0.2 : 0.13, sel ? 0.1 : 0, { iso: p.i }); });
      vals[0]?.forEach((v, yi) => { if (v == null) return; usar(3).forEach((id, m) => this.colocar(o, id, X_(yi) + Math.cos(m * 2.1) * 0.035, Y_(v) + Math.sin(m * 2.1) * 0.035, 0.15, m * 2.1, 0.13, "#ffffff", { iso: l[0]!.i, yi })); });
      const g = [x0, y0, 0, x0 + w, y0, 0, x0, y0, 0, x0, y0 + h, 0];
      for (let q = 1; q <= 4; q++) { const v = (hi * q) / 4; g.push(x0, Y_(v), -0.1, x0 + w, Y_(v), -0.1); this.et(fmt(v, k === "inc" ? 0 : decDe(k)), x0 - 0.1, Y_(v), 0, "i", "suave"); }
      [0, 5, 10, 15, YI].forEach((yi) => this.et(String(D.anios[yi]), X_(yi), y0 - 0.22, 0, "c", "suave"));
      this.ponerGuias(g);
      const fin = (arr: (number | null)[]): [number, number] | null => { for (let yi = YI; yi >= 0; yi--) if (arr[yi] != null) return [X_(yi), Y_(arr[yi]!)]; return null; };
      // rótulos al final de cada línea, ordenados por altura y separados sin cruzarse
      const rot: { html: string; x: number; y: number; cls: string }[] = [];
      const corto = (n: string) => (this.movil && n.length > 9 ? n.slice(0, 8) + "…" : n);
      l.forEach((p, j) => { const f = fin(vals[j]!); if (f) rot.push({ html: `<b>${esc(corto(p.n))}</b>`, x: f[0], y: f[1], cls: j === 0 ? "fuerte" : "suave" }); });
      { const f = fin(med); if (f) rot.push({ html: this.movil ? "mediana" : "mediana mundial", x: f[0], y: f[1], cls: "suave" }); }
      rot.sort((a, b) => a.y - b.y);
      for (let i = 1; i < rot.length; i++) rot[i]!.y = Math.max(rot[i]!.y, rot[i - 1]!.y + 0.2);
      const exceso = rot.length ? rot[rot.length - 1]!.y - (y0 + h) : 0;
      if (exceso > 0) for (const r of rot) r.y -= exceso;
      rot.forEach((r) => this.et(r.html, r.x + 0.12, r.y, 0.2, "d", r.cls));
    } else if (st.sub === "ranking") {
      const l = listaRanking(D, st.var, st.yi, st.grupo, st.orden).slice(0, RK_N), mx = Math.max(...l.map((x) => Math.abs(x.v)), 1e-6), es = this.escalaAct(), POR = 90;
      const RK = this.slots.rk!, libres = new Set(Array.from({ length: RK_N }, (_, j) => j)), us: Record<string, number> = {};
      l.forEach((x) => { const b = RK[x.p.i]; if (b != null && libres.has(b)) { us[x.p.i] = b; libres.delete(b); } });
      l.forEach((x) => { if (us[x.p.i] == null) { const b = [...libres][0]!; us[x.p.i] = b; libres.delete(b); RK[x.p.i] = b; } });
      const paso = 4.6 / RK_N, x0 = -1.3, Lmax = 4.2, sc = 0.2;
      l.forEach((x, r) => {
        const b = us[x.p.i]!, L = Math.max(0.08, (Math.abs(x.v) / mx) * Lmax), y = 2.3 - r * paso, sel = x.p.i === st.pais, col = sel ? "#ffffff" : es.col(x.v);
        for (let m = 0; m < POR; m++) { const id = b * POR + m, f = (m % 30) / 30, fila = Math.floor(m / 30); this.colocar(o, id, x0 + f * L + 0.03, y + (fila - 1) * 0.065, 0, m % 2 ? PI / 2 : -PI / 2, sc, col, { iso: x.p.i }); }
        const nom = this.movil && x.p.n.length > 15 ? x.p.n.slice(0, 14) + "…" : x.p.n;
        this.et(`${r + 1}. ${esc(nom)}`, x0 - 0.15, y, 0, "i", sel ? "fuerte" : "");
        this.et(fmtV(st.var, x.v), x0 + L + 0.15, y, 0, "d", "suave");
      });
      this.ponerGuias([x0, 2.3 + paso / 2, 0, x0, 2.3 - RK_N * paso + paso / 2, 0]);
    } else if (st.sub === "comparar") {
      const l = st.comp.map((i) => D.porIso[i]).filter((p): p is Pais => !!p), n = l.length, POR = 520, k = st.var, es = this.escalaAct();
      const CM = this.slots.cmp!, libres = new Set([0, 1, 2, 3]), as: Record<string, number> = {};
      l.forEach((p) => { const b = CM[p.i]; if (b != null && libres.has(b)) { as[p.i] = b; libres.delete(b); } });
      l.forEach((p) => { if (as[p.i] == null) { const b = [...libres][0]!; as[p.i] = b; libres.delete(b); CM[p.i] = b; } });
      const mx = Math.max(...l.map((p) => valor(D, p, k, st.yi) || 0), 1e-6);
      l.forEach((p, j) => { const b = as[p.i]!, idx = Array.from({ length: POR }, (_, m) => b * POR + m), v = valor(D, p, k, st.yi), R = 0.28 + Math.cbrt(Math.max(0, v ?? 0) / mx) * 0.55, x = (j - (n - 1) / 2) * 1.75;
        const col = mezclar(v == null ? SIN_DATO : es.col(v), CMP_COL[b + 1]!, 0.3);
        this.bola(o, idx, x, 0.2, 0, R, col, { iso: p.i }, 0.17);
        this.et(`<b>${esc(p.n)}</b><br>${fmtV(k, v)}`, x, -1.35, 0, "c"); });
      this.ponerGuias([]);
    } else {
      const p = D.porIso[st.pais]!, ks = st.claves, n = ks.length, RAY = 34;
      ks.forEach((k, j) => {
        const a = PI / 2 - (j * 2 * PI) / n, pc = percentil(D, k, p) ?? 0, L = 0.3 + pc * 1.6, dx = Math.cos(a), dy = Math.sin(a), col = this.st.colorDe(k), v = valor(D, p, k, YI);
        for (let m = 0; m < RAY; m++) { const f = (m + 0.5) / RAY, id = j * RAY + m; this.colocar(o, id, dx * (0.62 + f * L), dy * (0.62 + f * L), (m % 2) * 0.05, a + (m % 2 ? PI : 0), 0.24 * (1 - f * 0.4), v == null ? SIN_DATO : col, { k }); }
        // en celular los rótulos de los rayos se tapan entre sí: el detalle queda en el panel y al tocar
        const lr = 0.62 + L + 0.3; if (!this.movil) this.et(`${VARS[k].label}<br><span class="suave">${fmtV(k, v)}</span>`, dx * lr, dy * lr, 0, "c", v == null ? "suave" : "");
      });
      const inc = valor(D, p, "inc", YI) ?? 0;
      this.bola(o, Array.from({ length: 360 }, (_, m) => n * RAY + m), 0, 0, 0, 0.2 + Math.cbrt(inc / 650) * 0.32, colorInc(inc), { core: 1 }, 0.16);
      const g: number[] = []; for (let j = 0; j < 60; j++) { const a0 = (j / 60) * 2 * PI, a1 = ((j + 1) / 60) * 2 * PI; for (const r of [1.72, 2.52]) g.push(Math.cos(a0) * r, Math.sin(a0) * r, 0, Math.cos(a1) * r, Math.sin(a1) * r, 0); }
      this.ponerGuias(g);
    }
    return o;
  }
  private bola(o: Pose[], idx: number[], cx: number, cy: number, cz: number, R: number, col: string, info: Info, sc: number) {
    const n = idx.length;
    idx.forEach((i, j) => { const t = o[i]; if (!t) return; const y = 1 - ((j + 0.5) / n) * 2, r = Math.sqrt(1 - y * y), th = j * 2.39996323; const d = new V3(Math.cos(th) * r, y, Math.sin(th) * r);
      t.p.set(cx + d.x * R, cy + d.y * R, cz + d.z * R); t.q.setFromUnitVectors(EZ, d).multiply(this.QZ(this.SH[i]!.r * 6)); t.s.setScalar(sc); t.c.set(col); t.info = info; t.sup = false; });
  }
  private cajaDe(): [number, number] {
    const st = this.st;
    if (st.sub === "globo") return st.modo === "3d" ? [4.7, 4.7] : [12.9, 6.1];
    // en celular las vistas dejan más margen para los rótulos (que no se encogen con la figura)
    if (this.movil) return ({ serie: [9.2, 4.6], ranking: [9.8, 5.2], comparar: [7.2, 4.2], ficha: [5.6, 5.4] } as Record<string, [number, number]>)[st.sub] ?? [6, 5];
    return ({ serie: [7.2, 4.6], ranking: [7, 5.2], comparar: [7, 4.2], ficha: [6.4, 6.2] } as Record<string, [number, number]>)[st.sub] ?? [6, 5];
  }

  // ---------- animación ----------
  private aplicar(o: Pose[], op: Op = {}) {
    const t = performance.now(), inst = this.quieto();
    for (const s of this.SH) {
      const g = o[s.i]!;
      s.fp.copy(s.p); s.fq.copy(s.q); s.fs.copy(s.s); s.fc.copy(s.c);
      s.enSup = g.sup; s.lift = g.lift;
      if (g.sup) { this.posSup(s.lon, s.lat, this.K, s.lift, s.tp); const n = s.tp.n!; s.tq.setFromUnitVectors(EZ, this.vtmp.set(n[0]!, n[1]!, n[2]!)).multiply(this.QZ(s.giro)); }
      else { s.tp.copy(g.p); s.tq.copy(g.q); }
      s.ts.copy(g.s); s.tc.copy(g.c); s.info = g.info;
      s.dur = op.dur || 1400; s.del = op.ret ? op.ret(s, g) : s.r * 450; s.t0 = t; s.amp = op.amp != null ? op.amp : 0.35 + s.r * 0.7; s.fin = false;
      if (inst) { s.t0 = -1e9; s.del = 0; }
    }
    this.animando = true;
  }
  private obj3 = new THREE.Object3D(); private vt = new V3(); private qt = new Q(); private eje = new V3(1, 1, 0).normalize();
  private paso(t: number, forzar = false) {
    const q0 = this.quieto();
    if (!this.animando && !this.morfando && !forzar && q0) return;
    let quedan = false; const flotar = !q0;
    for (const s of this.SH) {
      if (!s.fin) {
        const q = clamp((t - s.t0 - s.del) / s.dur, 0, 1);
        if (s.enSup) this.posSup(s.lon, s.lat, this.K, s.lift, s.tp);
        if (q >= 1) { s.p.copy(s.tp); s.q.copy(s.tq); s.s.copy(s.ts); s.c.copy(s.tc); s.fin = true; }
        else { quedan = true; const e = ease.inOut(q), b = Math.sin(e * PI) * s.amp; s.p.lerpVectors(s.fp, s.tp, e); this.vt.copy(s.fp).add(s.tp); if (this.vt.lengthSq() < 1e-4) this.vt.set(0, 0, 1); s.p.addScaledVector(this.vt.normalize(), b);
          s.q.copy(s.fq).slerp(s.tq, e); if (q > 0) s.q.multiply(this.qt.setFromAxisAngle(this.eje, Math.sin(e * PI) * 2.2 * (s.r - 0.5))); s.s.lerpVectors(s.fs, s.ts, e); s.c.copy(s.fc).lerp(s.tc, e); }
      } else if (s.enSup && this.morfando) { this.posSup(s.lon, s.lat, this.K, s.lift, s.p as THREE.Vector3 & { n?: number[] }); const n = (s.p as THREE.Vector3 & { n?: number[] }).n!; s.q.setFromUnitVectors(EZ, this.vt.set(n[0]!, n[1]!, n[2]!)).multiply(this.QZ(s.giro)); }
      const o = this.obj3; o.position.copy(s.p);
      if (s.fin && !s.enSup && s.info == null && flotar) { const a = t * 0.00004 * (0.5 + s.r), c = Math.cos(a), si = Math.sin(a); o.position.set(s.p.x * c - s.p.z * si, s.p.y + Math.sin(t * 0.0005 + s.i) * 0.03, s.p.x * si + s.p.z * c); }
      o.quaternion.copy(s.q); o.scale.copy(s.s); o.updateMatrix(); this.malla.setMatrixAt(s.i, o.matrix); this.malla.setColorAt(s.i, s.c);
    }
    this.malla.instanceMatrix.needsUpdate = true; this.malla.instanceColor!.needsUpdate = true;
    this.animando = quedan;
  }

  // ---------- mapa 2D táctil ----------
  private es2D() { return this.st.sub === "globo" && this.st.modo === "2d" && this.K < 0.02; }
  /** Punto de la pantalla en el plano z = 0 del mundo (donde queda el mapa plano). */
  private mundo(sx: number, sy: number) {
    const visH = 2 * Math.tan(((FOV / 2) * PI) / 180) * CAMZ, visW = (visH * innerWidth) / innerHeight;
    return { x: (sx / innerWidth - 0.5) * visW, y: (0.5 - sy / innerHeight) * visH };
  }
  private ponerPan(x: number, y: number) {
    const S = this.LT.s * this.zoom, mx = (S * this.caja[0]) / 2, my = (S * this.caja[1]) / 2;
    this.pan = this.zoom > 1.01 ? { x: clamp(x, -mx, mx), y: clamp(y, -my, my) } : { x: 0, y: 0 };
  }
  private sinZoom() { this.zoom = 1; this.pan = { x: 0, y: 0 }; this.pinza = null; }

  // ---------- disposición ----------
  private calcularLT() {
    this.zui = escalaUI();
    const z = this.zonaLibre(), visH = 2 * Math.tan(((FOV / 2) * PI) / 180) * CAMZ, visW = (visH * innerWidth) / innerHeight, ppu = innerHeight / visH;
    this.LT.x = ((z.l + z.r) / 2 / innerWidth - 0.5) * visW; this.LT.y = (0.5 - (z.t + z.b) / 2 / innerHeight) * visH;
    this.LT.s = Math.max(0.15, Math.min((z.r - z.l) / (this.caja[0] * ppu), (z.b - z.t) / (this.caja[1] * ppu)));
  }
  private faceta(iso: string) {
    const pts = this.SH.filter((s) => s.iso === iso); if (!pts.length) return null;
    let x = 0, y = 0, z = 0; pts.forEach((s) => { x += Math.cos(s.lat) * Math.sin(s.lon); y += Math.sin(s.lat); z += Math.cos(s.lat) * Math.cos(s.lon); });
    return { y: -Math.atan2(x, z), x: clamp(Math.atan2(y, Math.hypot(x, z)), -1, 1) };
  }
  private ponerEtiquetas() {
    this.etqs.innerHTML = "";
    this.etEls = this.ET.map((e) => { const el = document.createElement("div"); el.className = "et " + e.cls; el.innerHTML = e.html; this.etqs.appendChild(el); return { el, p: e.p, anc: e.anc }; });
    const els = this.etEls;
    setTimeout(() => els.forEach((e) => e.el.classList.add("ver")), this.quieto() ? 0 : 700);
  }
  private vp = new V3();
  private proyectar() {
    for (const e of this.etEls) { this.vp.copy(e.p); this.grupo.localToWorld(this.vp); this.vp.project(this.cam); const x = ((this.vp.x + 1) / 2) * innerWidth, y = ((1 - this.vp.y) / 2) * innerHeight; const tx = e.anc === "i" ? "-100%" : e.anc === "d" ? "0%" : "-50%"; e.el.style.transform = `translate(${(x / this.zui).toFixed(1)}px,${(y / this.zui).toFixed(1)}px) translate(${tx},-50%)`; }
  }

  // ---------- selección de país por coordenadas ----------
  private ray = new THREE.Raycaster(); private pt = new THREE.Vector2(); private inv = new THREE.Matrix4();
  private lonLatEn(x: number, y: number) {
    this.grupo.updateMatrixWorld(); this.pt.set((x / innerWidth) * 2 - 1, -((y / innerHeight) * 2 - 1)); this.ray.setFromCamera(this.pt, this.cam);
    this.inv.copy(this.grupo.matrixWorld).invert(); const r = this.ray.ray.clone().applyMatrix4(this.inv);
    if (this.K > 0.98) { const hit = r.intersectSphere(new THREE.Sphere(new V3(), RG), new V3()); if (!hit) return null; return { lon: (Math.atan2(hit.x, hit.z) * 180) / PI, lat: (Math.asin(clamp(hit.y / RG, -1, 1)) * 180) / PI }; }
    if (this.K < 0.02) { const hit = r.intersectPlane(new THREE.Plane(new V3(0, 0, 1), -RG), new V3()); if (!hit) return null; const lon = ((hit.x / RG) * 180) / PI, lat = (((hit.y - YOFF) / RG) * 180) / PI; if (Math.abs(lon) > 180 || Math.abs(lat) > 90) return null; return { lon, lat }; }
    return null;
  }
  private paisEn(ll: { lon: number; lat: number } | null) {
    if (!ll) return null;
    for (const F of this.FEAT) {
      const b = F.b; if (ll.lon < b[0] || ll.lon > b[2] || ll.lat < b[1] || ll.lat > b[3]) continue;
      for (const pl of F.polys) if (dentroAnillo(ll.lon, ll.lat, pl[0]!) && !pl.slice(1).some((h) => dentroAnillo(ll.lon, ll.lat, h))) return F.iso;
    }
    return null;
  }
  private bordesMapa() {
    const pts = [[-PI, -PI / 2], [PI, PI / 2]].map(([lo, la]) => { this.posSup(lo!, la!, 0, 0, this.vp as THREE.Vector3 & { n?: number[] }); this.grupo.localToWorld(this.vp); this.vp.project(this.cam); return [((this.vp.x + 1) / 2) * innerWidth, ((1 - this.vp.y) / 2) * innerHeight]; });
    return { l: pts[0]![0]!, r: pts[1]![0]!, t: pts[1]![1]!, b: pts[0]![1]! };
  }

  // ---------- puntero ----------
  private eventos() {
    const L = this.lienzo, D = this.D;
    const abajo = (e: PointerEvent) => {
      const toque = e.pointerType === "touch";
      if (toque) this.toques.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (toque && this.toques.size >= 2) {
        // segundo dedo: empieza el pellizco (solo en el mapa plano)
        if (this.arrastre) this.arrastre.mov = 99;
        if (this.es2D()) { const [a, b] = [...this.toques.values()] as [{ x: number; y: number }, { x: number; y: number }]; const w = this.mundo((a.x + b.x) / 2, (a.y + b.y) / 2), S = this.LT.s * this.zoom;
          this.pinza = { d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, z0: this.zoom, u: { x: (w.x - this.LT.x - this.pan.x) / S, y: (w.y - this.LT.y - this.pan.y) / S } }; }
        return;
      }
      this.arrastre = { x: e.clientX, y: e.clientY, ax: this.arr.x, ay: this.arr.y, mov: 0, pan: { ...this.pan }, toque };
    };
    const arriba = (e: PointerEvent) => {
      this.toques.delete(e.pointerId);
      if (this.toques.size < 2) this.pinza = null;
      if (e.pointerType === "touch") this.sobre = false;
      if (this.toques.size > 0) return;
      if (!this.arrastre || !this.activo) { this.arrastre = null; return; }
      const a = this.arrastre; this.arrastre = null;
      if (a.mov < 6 && e.target === L) {
        const st = this.st;
        if (st.sub === "globo") { const iso = this.paisEn(this.lonLatEn(e.clientX, e.clientY)); if (iso && D.porIso[iso]) { if (iso === st.pais && st.modo === "3d") this.avisos.irSub("ficha"); else this.avisos.elegirPais(iso); } }
        else if (this.hoverInfo?.iso) { this.avisos.elegirPais(this.hoverInfo.iso); if (st.sub === "ranking" || st.sub === "comparar") this.avisos.irSub("ficha"); }
      }
    };
    const fmtLL = (ll: { lon: number; lat: number }) => `${fmt(Math.abs(ll.lat), 1)}° ${ll.lat >= 0 ? "N" : "S"} · ${fmt(Math.abs(ll.lon), 1)}° ${ll.lon >= 0 ? "E" : "O"}`;
    const mover = (e: PointerEvent) => {
      if (!this.activo) return;
      const st = this.st, tip = this.tip, cruz = this.cruz;
      this.mxN = (e.clientX / innerWidth) * 2 - 1; this.myN = -((e.clientY / innerHeight) * 2 - 1); this.sobre = e.target === L;
      if (this.toques.has(e.pointerId)) this.toques.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pinza && this.toques.size >= 2 && this.es2D()) {
        const [a, b] = [...this.toques.values()] as [{ x: number; y: number }, { x: number; y: number }], p = this.pinza;
        this.zoom = clamp((p.z0 * Math.hypot(a.x - b.x, a.y - b.y)) / p.d0, 1, 6);
        const w = this.mundo((a.x + b.x) / 2, (a.y + b.y) / 2), S = this.LT.s * this.zoom;
        this.ponerPan(w.x - S * p.u.x - this.LT.x, w.y - S * p.u.y - this.LT.y);
        return;
      }
      if (this.arrastre) { const a = this.arrastre; a.mov = Math.max(a.mov, Math.hypot(e.clientX - a.x, e.clientY - a.y)); if (st.sub === "globo" && st.modo === "3d") { this.arr.y = a.ay + (e.clientX - a.x) * 0.008; this.arr.x = clamp(a.ax + (e.clientY - a.y) * 0.006, -1, 1); }
        else if (a.toque && this.es2D() && this.zoom > 1.01) { const w0 = this.mundo(a.x, a.y), w1 = this.mundo(e.clientX, e.clientY); this.ponerPan(a.pan.x + w1.x - w0.x, a.pan.y + w1.y - w0.y); } }
      if (!this.sobre) { tip.style.opacity = "0"; cruz.hidden = true; return; }
      let html: string | null = null, sobreMapa = false; this.hoverInfo = null;
      if (st.sub === "globo" && !this.morfando) {
        const ll = this.lonLatEn(e.clientX, e.clientY);
        if (ll) { sobreMapa = st.modo === "2d"; const iso = this.paisEn(ll), p = iso ? D.porIso[iso] : undefined;
          if (p) html = `<b>${esc(p.n)}</b> · ${fmtV(st.var, valor(D, p, st.var, st.yi))}${st.var === "inc" ? " por 100 000" : ""} (${D.anios[st.yi]})<small>${iso === st.pais && st.modo === "3d" ? "Clic: abrir ficha" : "Clic: elegir país"}</small>`;
          if (st.modo === "2d") { const b = this.bordesMapa(); cruz.hidden = false; for (const [k, v] of [["--x", e.clientX], ["--y", e.clientY], ["--l", b.l], ["--r", b.r], ["--t", b.t], ["--b", b.b]] as const) cruz.style.setProperty(k, v / this.zui + "px");
            const ct = cruz.querySelector("span"); if (ct) ct.textContent = fmtLL(ll) + (p ? " · " + p.n : ""); } else cruz.hidden = true;
        } else cruz.hidden = true;
      } else {
        cruz.hidden = true;
        let best: Info = null, bd = 400;
        for (const s of this.SH) { if (s.info == null || !s.fin) continue; this.vp.copy(s.p); this.grupo.localToWorld(this.vp); this.vp.project(this.cam); const x = ((this.vp.x + 1) / 2) * innerWidth, y = ((1 - this.vp.y) / 2) * innerHeight, d = (x - e.clientX) ** 2 + (y - e.clientY) ** 2; if (d < bd) { bd = d; best = s.info; } }
        this.hoverInfo = best; sobreMapa = st.sub === "serie" || st.sub === "ranking";
        if (best) {
          if (best.iso) { const p = D.porIso[best.iso]!; const v = best.yi != null ? (st.var === "inc" ? p.s[best.yi] : p.a[st.var][best.yi]) : valor(D, p, st.var, st.yi);
            html = `<b>${esc(p.n)}</b>${best.yi != null ? ` · ${D.anios[best.yi]}` : ""}: ${fmtV(st.var, v)}<small>${st.sub === "serie" ? "Clic: resaltar" : "Clic: abrir ficha"}</small>`; }
          else if (best.k) { const p = D.porIso[st.pais]!, v = valor(D, p, best.k, D.anios.length - 1), pc = percentil(D, best.k, p); html = `<b>${VARS[best.k].largo}</b><br>${fmtV(best.k, v)}${pc != null ? ` · percentil ${fmt(pc * 100)}` : " · sin dato"}`; }
          else if (best.core) html = `Incidencia ${D.anios[D.anios.length - 1]}: ${fmt(valor(D, D.porIso[st.pais]!, "inc", D.anios.length - 1))} por 100 000`;
          else if (best.med) html = "Mediana mundial";
        }
      }
      L.style.cursor = sobreMapa ? "crosshair" : st.sub === "globo" && st.modo === "3d" ? "grab" : this.hoverInfo?.iso ? "pointer" : "";
      if (html) { tip.innerHTML = html; const w = tip.offsetWidth; tip.style.left = Math.min(innerWidth - w - 8, e.clientX + 16) + "px"; tip.style.top = e.clientY + 16 + "px"; tip.style.opacity = "1"; } else tip.style.opacity = "0";
    };
    // con el dedo, el rótulo queda visible al soltar (se lee sin tapar el mapa)
    const salirL = (e: PointerEvent) => { this.sobre = false; if (e.pointerType === "touch") return; this.tip.style.opacity = "0"; this.cruz.hidden = true; };
    const hoja = () => { if (this.activo) this.calcularLT(); };
    const tam = () => { this.renderer.setSize(innerWidth, innerHeight); this.cam.aspect = innerWidth / innerHeight; this.cam.updateProjectionMatrix(); this.U.uAspect.value = this.cam.aspect; if (this.activo) this.calcularLT(); };
    L.addEventListener("pointerdown", abajo); addEventListener("pointerup", arriba); addEventListener("pointermove", mover); L.addEventListener("pointerleave", salirL); addEventListener("resize", tam);
    addEventListener("pointercancel", arriba); addEventListener("expotb:hoja", hoja);
    this.quitar.push(() => { removeEventListener("pointercancel", arriba); removeEventListener("expotb:hoja", hoja); L.removeEventListener("pointerdown", abajo); removeEventListener("pointerup", arriba); removeEventListener("pointermove", mover); L.removeEventListener("pointerleave", salirL); removeEventListener("resize", tam); });
  }

  // ---------- bucle ----------
  private bucle = (t: number) => {
    this.raf = this.activo || this.vis > 0.01 ? requestAnimationFrame(this.bucle) : 0;
    const q0 = this.quieto(), st = this.st;
    if (this.morfando) { const q = clamp((t - this.tMorf) / (q0 ? 1 : 1700), 0, 1), e = ease.inOut(q); this.K = lerp(this.Kini, this.Kobj, e); this.actualizarLineas(this.costas, this.K, 0.004); this.actualizarLineas(this.contorno, this.K, 0.13 * this.K + 0.02); this.paso(t, true); if (q >= 1) { this.morfando = false; this.K = this.Kobj; } }
    else this.paso(t);
    const enGlobo = st.sub === "globo";
    const parX = q0 || !enGlobo ? 0 : -this.myN * 0.05, parY = q0 || !enGlobo ? 0 : (this.sobre ? this.mxN : 0) * 0.08;
    const objY = this.rot.y + this.arr.y + (st.modo === "3d" ? parY : 0), objX = this.rot.x + this.arr.x + (st.modo === "3d" ? parX : 0), k = q0 ? 1 : this.morfando ? 0.09 : 0.06;
    let dy = objY - this.ry; dy = ((((dy + PI) % (2 * PI)) + 2 * PI) % (2 * PI)) - PI; this.ry += dy * k; this.rx += (objX - this.rx) * k;
    const kk = q0 ? 1 : 0.08;
    const z2 = this.es2D() ? this.zoom : 1, px = z2 > 1 ? this.pan.x : 0, py = z2 > 1 ? this.pan.y : 0, kz = this.pinza || (this.arrastre?.toque && z2 > 1) ? 0.5 : kk;
    this.gx += (this.LT.x + px - this.gx) * kz; this.gy += (this.LT.y + py - this.gy) * kz; this.gs += (this.LT.s * z2 - this.gs) * kz;
    this.grupo.rotation.set(this.rx, this.ry, 0); this.grupo.position.set(this.gx, this.gy, -RG * this.gs * (1 - this.K)); this.grupo.scale.setScalar(this.gs);
    const fade = (m: THREE.Material & { opacity: number }, obj: number, v = 0.1) => { m.opacity += (obj - m.opacity) * v; return m.opacity > 0.003; };
    this.esfera.visible = fade(this.esfera.material, enGlobo && this.K > 0.95 && !this.morfando ? 0.06 : 0, 0.15);
    this.costas.visible = fade(this.costas.material, enGlobo ? (this.K < 0.5 ? 0.32 : 0.2) : 0);
    this.contorno.visible = fade(this.contorno.material, enGlobo ? 0.95 : 0, 0.12);
    this.guias.visible = fade(this.guias.material, this.guiasObj, 0.06);
    // empuje del cursor (siempre activo, también con movimiento reducido)
    const U = this.U; U.uMouse.value.x += (this.mxN - U.uMouse.value.x) * 0.35; U.uMouse.value.y += (this.myN - U.uMouse.value.y) * 0.35; 
    // radio del empuje proporcional al tamaño en pantalla de la vista (globo, mapa o gráfico)
    const tamV = (Math.min(this.caja[0], this.caja[1]) * this.gs) / Math.tan(((FOV / 2) * PI) / 180) / CAMZ;
    U.uRadio.value = clamp(0.055 * tamV, 0.045, 0.11);
    const empuja = this.sobre && (!this.arrastre || (this.arrastre.toque && this.es2D() && this.zoom <= 1.01 && !this.pinza));
    U.uFuerza.value += ((empuja ? 1 : 0) - U.uFuerza.value) * 0.15;
    this.proyectar(); this.renderer.render(this.scene, this.cam);
  };
  private despertar() { if (!this.raf) this.raf = requestAnimationFrame(this.bucle); }

  // ---------- entrada, cambios y salida ----------
  /** Cada punto 2D de la página anterior se convierte en una esquirla en el mismo lugar de la pantalla. */
  entrar(motor: Motor) {
    this.activo = true; this.vis = 1; this.lienzo.classList.add("ver");
    const st = this.st;
    this.K = this.Kobj = st.sub === "globo" && st.modo === "2d" ? 0 : 1; this.morfando = false;
    this.caja = this.cajaDe(); this.calcularLT(); this.gx = this.LT.x; this.gy = this.LT.y; this.gs = this.LT.s;
    this.rot = st.sub === "globo" && st.modo === "3d" ? this.faceta(st.pais) ?? { x: 0.3, y: 0 } : { x: 0, y: 0 };
    if (st.sub === "globo") this.ponerContorno(st.pais);
    this.rx = this.rot.x; this.ry = this.rot.y; this.grupo.rotation.set(this.rx, this.ry, 0); this.grupo.position.set(this.gx, this.gy, -RG * this.gs * (1 - this.K)); this.grupo.scale.setScalar(this.gs); this.grupo.updateMatrixWorld(true);
    this.actualizarLineas(this.costas, this.K, 0.004);
    const MP = motor.P, NM = MP.length, plano = new THREE.Plane(new V3(0, 0, 1), 0), hit = new V3();
    for (const s of this.SH) { const p = MP[s.i % NM]!; this.pt.set((p.px / innerWidth) * 2 - 1, -((p.py / innerHeight) * 2 - 1)); this.ray.setFromCamera(this.pt, this.cam); if (this.ray.ray.intersectPlane(plano, hit)) s.p.copy(this.grupo.worldToLocal(hit.clone())); s.s.setScalar(0.06 / Math.max(0.3, this.gs)); s.c.set(p.c); s.q.setFromAxisAngle(EZ, s.giro); s.fin = true; }
    motor.visObj = 0;
    this.ET.length = 0; this.guiasObj = 0; const o = this.pose(); this.aplicar(o, { dur: 2000, ret: (s) => 120 + s.r * 700, amp: 0.25 }); this.ponerEtiquetas();
    this.paso(performance.now(), true); this.despertar();
  }
  /** Cada esquirla devuelve su posición de pantalla a un punto 2D. */
  salir(motor: Motor) {
    this.activo = false; this.cruz.hidden = true; this.tip.style.opacity = "0"; this.etqs.innerHTML = ""; this.etEls = [];
    this.grupo.updateMatrixWorld(true); const MP = motor.P, NM = MP.length;
    for (let i = 0; i < NM; i++) { const s = this.SH[Math.floor((i * this.NT) / NM)]!, p = MP[i]!; this.vp.copy(s.p); this.grupo.localToWorld(this.vp); this.vp.project(this.cam); p.x = ((this.vp.x + 1) / 2) * innerWidth; p.y = ((1 - this.vp.y) / 2) * innerHeight; p.c = "#" + s.c.getHexString(); p.llego = true; p.zt = null; p.z3 = 0; }
    motor.visObj = 1; motor.vis = 1; this.lienzo.classList.remove("ver"); this.vis = 0;
  }
  /** Aplica un nuevo estado eligiendo la transición según lo que cambió. */
  actualizar(nuevo: EstadoGlobo) {
    const ant = this.st; this.st = nuevo;
    if (!this.activo) return;
    if (nuevo.sub !== ant.sub || nuevo.modo !== ant.modo) this.sinZoom();
    if (nuevo.sub !== ant.sub) {
      if (nuevo.sub !== "globo") { this.Kobj = this.K = 1; this.morfando = false; }
      else { this.K = this.Kobj = nuevo.modo === "2d" ? 0 : 1; this.actualizarLineas(this.costas, this.K, 0.004); }
      this.caja = this.cajaDe();
      this.rot = nuevo.sub === "globo" && nuevo.modo === "3d" ? this.faceta(nuevo.pais) ?? { x: 0.3, y: 0 } : { x: 0, y: 0 };
      if (nuevo.sub === "globo") this.ponerContorno(nuevo.pais);
      this.arr = { x: 0, y: 0 };
      this.ET.length = 0; this.guiasObj = 0; const o = this.pose(); this.calcularLT(); this.aplicar(o, { dur: 1500 }); this.ponerEtiquetas();
      return;
    }
    if (nuevo.modo !== ant.modo && nuevo.sub === "globo") return this.cambiarModo();
    let op: Op = { dur: 1000 };
    if (nuevo.pais !== ant.pais) {
      if (nuevo.sub === "globo") { const f = this.faceta(nuevo.pais); if (f && nuevo.modo === "3d") { this.rot = f; this.arr = { x: 0, y: 0 }; } this.ponerContorno(nuevo.pais); }
      op = { dur: 900, amp: 0.05, ret: () => 0 };
    } else if (nuevo.var !== ant.var) op = { dur: 900, amp: 0.05, ret: (s) => (s.enSup ? ((Math.sin(s.lat) + 1) / 2) * 500 : s.r * 300) };
    else if (nuevo.yi !== ant.yi) { const sube = nuevo.yi > ant.yi; op = { dur: 650, amp: 0.02, ret: (s) => (s.enSup ? ((sube ? 1 - Math.sin(s.lat) : 1 + Math.sin(s.lat)) / 2) * 520 : s.r * 200) }; }
    else if (nuevo.orden !== ant.orden) op = { dur: 1200, ret: (s, g) => (2.4 - g.p.y) * 80 + s.r * 90 };
    else if (nuevo.grupo !== ant.grupo || nuevo.comp.join() !== ant.comp.join()) op = { dur: 1200 };
    this.ET.length = 0; this.guiasObj = 0; const o = this.pose(); this.aplicar(o, op); this.ponerEtiquetas();
  }
  private cambiarModo() {
    const m = this.st.modo;
    for (const s of this.SH) if (!s.fin) { s.fin = true; s.p.copy(s.tp); s.q.copy(s.tq); s.s.copy(s.ts); s.c.copy(s.tc); }
    this.Kini = this.K; this.Kobj = m === "3d" ? 1 : 0; this.tMorf = performance.now(); this.morfando = true;
    this.rot = m === "3d" ? this.faceta(this.st.pais) ?? { x: 0.3, y: 0 } : { x: 0, y: 0 }; this.arr = { x: 0, y: 0 };
    this.caja = this.cajaDe(); this.calcularLT();
    const t0 = performance.now(), lj = this.lejos();
    for (const s of this.SH) { if (s.enSup || s.info != null) continue; const f = this.flot(s.i, lj); s.fp.copy(s.p); s.fq.copy(s.q); s.fs.copy(s.s); s.fc.copy(s.c); s.tp.copy(f.p); s.tq.copy(s.q); s.ts.setScalar(f.s); s.tc.copy(s.c); s.t0 = this.quieto() ? -1e9 : t0; s.del = s.r * 300; s.dur = 1500; s.amp = 0.2; s.fin = false; }
    this.animando = true; this.cruz.hidden = true;
  }
  /** Para la verificación automática. */
  diagnostico() { return { sub: this.st.sub, modo: this.st.modo, K: this.K, morfando: this.morfando, animando: this.animando, arrastre: !!this.arrastre }; }
  pantallaDe(lon: number, lat: number) { const v = new V3() as THREE.Vector3 & { n?: number[] }; this.posSup((lon * PI) / 180, (lat * PI) / 180, this.K, 0, v); this.grupo.localToWorld(v); v.project(this.cam); return { x: ((v.x + 1) / 2) * innerWidth, y: ((1 - v.y) / 2) * innerHeight }; }
  destruir() {
    cancelAnimationFrame(this.raf); this.raf = 0; this.quitar.forEach((f) => f());
    this.malla.geometry.dispose(); (this.malla.material as THREE.Material).dispose(); this.esfera.geometry.dispose(); this.esfera.material.dispose();
    this.costas.geometry.dispose(); this.contorno.geometry.dispose(); this.guias.geometry.dispose();
    this.renderer.dispose();
  }
  varLabel() { return varMeta(this.st.var).label; }
}
