import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";

const URL_GLB = "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261115_071021_742152ba-5554-4270-9dc5-286bcff36a1a.glb";
const TOTAL = 66000, rand = Math.random;
type Dot = { p: T.Vector3; n: T.Vector3; part: number };

function build(mesh: T.Mesh): Dot[] {
  const g = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
  if (!g.attributes.normal) g.computeVertexNormals();
  const s = new MeshSurfaceSampler(new T.Mesh(g)).build();
  const cand: Dot[] = Array.from({ length: 330000 }, () => {
    const p = new T.Vector3(), n = new T.Vector3();
    s.sample(p, n);
    return { p, n, part: p.x > 0.13 && p.y > 0.6 && (p.x - 0.02) ** 2 + (p.z + 0.06) ** 2 > 0.035 ? 2 : 1 };
  });
  // visor
  const height = new Map<string, number>(), key = (x: number, y: number) => `${Math.round(x * 100)},${Math.round(y * 100)}`;
  for (const { p, n } of cand) if (n.z >= 0.2 && Math.abs(p.x) < 0.32 && p.y > 0.2 && p.y < 0.45) height.set(key(p.x, p.y), Math.max(height.get(key(p.x, p.y)) ?? -9, p.z));
  const face = (x: number, y: number) => { let h = -9; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) h = Math.max(h, height.get(key(x + i / 100, y + j / 100)) ?? -9); return h; };
  const W = 0.215, top = (x: number) => 0.378 - 0.022 * (x / W) ** 2, low = (x: number) => 0.282 + 0.032 * Math.exp(-((x / 0.034) ** 2)) + 0.026 * (x / W) ** 4;
  let front = -9, wrap = Infinity;
  for (let x = -0.06; x <= 0.06; x += 0.01) for (let y = 0.3; y <= 0.36; y += 0.01) front = Math.max(front, face(x, y));
  front += 0.028;
  for (let x = -W; x <= W; x += 0.01) if (Math.abs(x) >= 0.05) {
    let need = -9;
    for (let y = low(x); y <= top(x); y += 0.01) need = Math.max(need, face(x, y));
    if (need > -9) wrap = Math.min(wrap, (front - need - 0.0196) / (x * x));
  }
  if (!isFinite(wrap) || wrap <= 0) wrap = 2.4;
  const visor: Dot[] = [];
  const add = (x: number, y: number, part = 3, push = 0, back = 0) => visor.push({ part,
    p: new T.Vector3(x + (rand() - 0.5) * 0.003, y + (rand() - 0.5) * 0.003, front - wrap * x * x + push - back),
    n: new T.Vector3(2 * wrap * x, 0, 1).normalize() });
  const across = () => (rand() * 2 - 1) * W;
  for (let i = 0; i < 950; i++) { const x = across(); add(x, top(x) - rand() ** 2 * 0.016, 3, 0.004); }
  for (let i = 0; i < 380; i++) { const x = across(); add(x, low(x), 3, 0.002); }
  for (const e of [-W, W]) {
    for (let i = 0; i < 70; i++) add(e, low(e) + rand() * (top(e) - low(e)));
    for (let i = 0; i < 70; i++) { const t = rand(); add(e + Math.sign(e) * 0.03 * t, top(e) - 0.008, 3, 0, 0.15 * t); }
  }
  for (let i = 0; i < 1500; i++) { const x = across(); add(x, low(x) + rand() * (top(x) - low(x)), 4); }
  // even density
  const leaves = cand.filter((d) => d.part === 2), leaf = leaves.slice(0, Math.floor(leaves.length * 0.6));
  const need = TOTAL - visor.length - leaf.length, cells = new Map<string, Dot[]>();
  for (const d of cand) if (d.part === 1) {
    const k = d.p.toArray().map((v) => Math.floor(v / 0.022)).join();
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k)!.push(d);
  }
  let cap = 1;
  const sum = (c: number) => [...cells.values()].reduce((a, v) => a + Math.min(v.length, c), 0);
  while (sum(cap) < need * 1.8 && cap < 200) cap++;
  const pool = [...cells.values()].flatMap((v) => v.slice(0, cap));
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const dots = [...visor, ...leaf, ...pool.slice(0, need)].slice(0, TOTAL);
  // depth shading
  const R = 0.03, hash = new Map<number, T.Vector3[]>(), at = (x: number, y: number, z: number) => (x + 100) * 40000 + (y + 100) * 200 + z + 100;
  const cell = (p: T.Vector3) => p.toArray().map((v) => Math.floor(v / R)) as [number, number, number];
  for (const { p } of cand.slice(0, 165000)) { const k = at(...cell(p)); if (!hash.has(k)) hash.set(k, []); hash.get(k)!.push(p); }
  const info = dots.map(({ p, n }) => {
    const [a, b, c] = cell(p), m = new T.Vector3();
    let count = 0;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++)
      for (const q of hash.get(at(a + i, b + j, c + k)) ?? []) if (p.distanceToSquared(q) < R * R) { m.add(q); count++; }
    return { ridge: count ? -m.divideScalar(count).sub(p).dot(n) / R : 0, count };
  });
  const q = (arr: number[], f: number) => arr.sort((x, y) => x - y)[Math.floor(arr.length * f)] || 1;
  const r90 = q(info.map((i) => Math.abs(i.ridge)), 0.9), med = q(info.map((i) => i.count), 0.5);
  return dots.map((d, i) => Object.assign(d, { shade: [T.MathUtils.clamp(info[i].ridge / r90, -1, 1), T.MathUtils.clamp(1 - info[i].count / (0.55 * med), 0, 1)] }));
}

const VS = `uniform float uTime,uAssemble,uSize,uGlint,uShine,uRingRadius; uniform vec2 uHead; uniform vec3 uLight,uRingCenter,uInk,uBlue,uCream;
attribute float aRand,aPart; attribute vec2 aShade; varying vec3 vCol; varying float vA;
mat3 rx(float a){return mat3(1.,0.,0.,0.,cos(a),sin(a),0.,-sin(a),cos(a));} mat3 ry(float a){return mat3(cos(a),0.,-sin(a),0.,1.,0.,sin(a),0.,cos(a));}
void main(){ vec3 c=vec3(0.,-1.,0.); float head=smoothstep(-1.3,-.6,position.y);
 mat3 R=ry(uHead.x*(.25+.75*head))*rx(uHead.y*head); vec3 home=R*(position-c)+c, n=R*normal;
 vec3 p=home+n*sin(uTime*1.4+aRand*60.)*.006; float r2=fract(sin(aRand*91.7)*43758.5453);
 float t=clamp((uAssemble-aRand*.45)/.55,0.,1.), e=t<.5?4.*t*t*t:1.-pow(-2.*t+2.,3.)/2.;
 float a=aRand*6.28318, rr=uRingRadius*(1.+(r2-.5)*.06);
 p=mix(uRingCenter+vec3(cos(a)*rr,sin(a)*rr,0.),p,e)+vec3(sin(aRand*40.+uTime*.3),cos(aRand*31.),.9+r2*1.4)*sin(e*3.14159)*.45;
 vec3 L=uLight-p; float lit=max(dot(n,normalize(L)),0.)/(1.+dot(L,L)*.32), key=max(dot(n,normalize(vec3(-.5,.6,.7))),0.);
 float f=normalize(normalMatrix*n).z, rim=pow(1.-abs(f),3.);
 float b=(.3+key*.22+lit*1.5+rim*.14)*mix(.55,1.,smoothstep(-.3,.25,f));
 b*=1.+aShade.x*(aShade.x>0.?.7:.5); b+=aShade.y*(.26+key*.3);
 if(aPart==2.)b*=.9; if(aPart>2.)b*=.78; if(aPart==4.)b*=.7; b*=.7+r2*.5;
 float glint=aPart>1.?1.-smoothstep(0.,.09,abs(position.x-uGlint)):0.; b+=glint*1.2;
 float band=home.y-home.x*.5-uShine, shine=exp(-band*band*4.); b+=shine*1.3;
 vec3 ink=mix(uInk,uCream,shine*.6); if(aPart==4.)ink=mix(ink,uBlue,.6); ink=mix(ink,uBlue,glint*.7);
 vCol=ink*b; vA=mix(.75,1.,e); vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;
 gl_PointSize=uSize*(.45+r2*r2*1.3)*(1.+shine*.6)/-mv.z; }`;
const FS = `varying vec3 vCol; varying float vA; void main(){ float r=length(gl_PointCoord-.5); if(r>.5) discard; gl_FragColor=vec4(vCol*exp(-16.*r*r)*vA,1.); }`;

export default function Bust() {
  const ref = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");

  useEffect(() => {
    let dead = false, raf = 0, cleanup = () => {};
    (async () => {
      const res = await fetch(URL_GLB);
      if (!res.ok || !res.body) throw new Error("download");
      const total = Number(res.headers.get("content-length")), parts: Uint8Array<ArrayBuffer>[] = [], reader = res.body.getReader();
      for (let got = 0; ;) {
        const { done, value } = await reader.read();
        if (done) break;
        parts.push(value); got += value.length;
        setProgress(total ? got / total : Math.min(0.95, got / 1.5e6));
      }
      const gltf = await new GLTFLoader().parseAsync(await new Blob(parts).arrayBuffer(), "");
      gltf.scene.updateMatrixWorld(true);
      let mesh: T.Mesh | undefined;
      gltf.scene.traverse((o) => { if (!mesh && (o as T.Mesh).isMesh) mesh = o as T.Mesh; });
      const dots = build(mesh!);
      setProgress(1);
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      await new Promise((r) => setTimeout(r, still ? 0 : 380));
      if (dead) return;

      const gl = new T.WebGLRenderer({ antialias: false }), dpr = Math.min(devicePixelRatio, 2);
      gl.setPixelRatio(dpr); gl.setClearColor("#000000"); gl.outputColorSpace = T.LinearSRGBColorSpace;
      ref.current!.append(gl.domElement);
      T.ColorManagement.enabled = false;
      const u = { uTime: { value: 0 }, uAssemble: { value: still ? 1 : 0 }, uSize: { value: 26 * dpr }, uGlint: { value: -9 }, uShine: { value: 99 },
        uHead: { value: new T.Vector2() }, uLight: { value: new T.Vector3(-1.4, 1.2, 1.6) }, uRingCenter: { value: new T.Vector3(0, -0.15, 0) }, uRingRadius: { value: 1 },
        uInk: { value: new T.Color("#c9d4b8") }, uBlue: { value: new T.Color("#7fa8a3") }, uCream: { value: new T.Color("#f0e5c8") }, uOn: { value: 0 }, uDust: { value: 0 }, uDpr: { value: dpr } };
      const points = (attrs: Record<string, [number[], number]>, vertexShader: string, fragmentShader: string) => {
        const g = new T.BufferGeometry();
        for (const [k, [a, n]] of Object.entries(attrs)) g.setAttribute(k, new T.Float32BufferAttribute(a, n));
        const o = new T.Points(g, new T.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
        o.frustumCulled = false;
        return o;
      };
      const scene = new T.Scene();
      scene.add(points({
        position: [dots.flatMap(({ p }) => [p.x * 2.8, p.y * 2.8 - 0.68, p.z * 2.8]), 3],
        normal: [dots.flatMap((d) => d.n.toArray()), 3], aRand: [dots.map(rand), 1], aPart: [dots.map((d) => d.part), 1],
        aShade: [dots.flatMap((d) => (d as Dot & { shade: number[] }).shade), 2],
      }, VS, FS));
      const lamp = points({ position: [[0, 0, 0], 3] },
        "uniform vec3 uLight; uniform float uOn,uDpr; void main(){ vec4 m=viewMatrix*vec4(uLight,1.); gl_Position=projectionMatrix*m; gl_PointSize=240.*uDpr*uOn/-m.z; }",
        "void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vec3(1.-smoothstep(.08,.14,r)+exp(-4.*r)*.45+exp(-12.*r)*.7),1.); }");
      scene.add(lamp);
      scene.add(points({ position: [Array.from({ length: 900 }, () => [rand() * 18 - 9, rand() * 12 - 6, rand() * 8 - 6]).flat(), 3], aRand: [Array.from({ length: 900 }, rand), 1] },
        "uniform float uTime,uDpr,uDust; uniform vec3 uInk; attribute float aRand; varying vec3 c; void main(){ vec3 p=position; p.y=mod(p.y+uTime*(.03+aRand*.05)+6.,12.)-6.; p.x+=sin(uTime*.2+aRand*40.)*.15; vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=22.*uDpr*(.5+aRand)/-m.z; c=uInk*(.1+aRand*.18)*uDust; }",
        "varying vec3 c; void main(){ float r=length(gl_PointCoord-.5); gl_FragColor=vec4(c*exp(-16.*r*r),1.); }"));

      const cam = new T.PerspectiveCamera(30, 1, 0.1, 100), tan = Math.tan(Math.PI / 12);
      const resize = () => {
        const w = innerWidth, h = innerHeight, d = Math.max(2.35 / tan, 1.7 / (tan * (w / h)));
        gl.setSize(w, h); cam.aspect = w / h; cam.position.set(0, -0.15, d); cam.lookAt(0, -0.15, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
        u.uRingRadius.value = (92 * 2 * d * tan) / h;
      };
      resize();
      const ndc = new T.Vector2(), ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 0, 1), -2.6), goal = new T.Vector3(), head = new T.Vector2();
      let pointer = false;
      const move = (e: PointerEvent) => { pointer = true; ndc.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2); };
      const leave = () => { pointer = false; };
      addEventListener("pointermove", move); addEventListener("pointerdown", move); addEventListener("resize", resize);
      document.addEventListener("pointerleave", leave);
      const xs = dots.filter((d) => d.part > 1).map((d) => d.p.x * 2.8), min = Math.min(...xs) - 0.15, max = Math.max(...xs) + 0.15;
      const start = performance.now();
      let prev = start, ready = false;
      const frame = (now: number) => {
        const t = (now - start) / 1000, dt = Math.min((now - prev) / 1000, 0.05), ease = (rate: number) => 1 - Math.exp(-dt * rate);
        prev = now;
        if (!still) {
          u.uTime.value = t; u.uAssemble.value = Math.min(1, t / 2.6);
          const s = (t - 2.34) / 2.2;
          u.uShine.value = s >= 0 && s <= 1 ? 2.8 - (1 - (1 - s) ** 2) * 7.4 : 99;
          const g = (t - 4.6) % 4.2;
          u.uGlint.value = t > 4.6 && g < 0.9 ? min + (max - min) * (g / 0.9) : -9;
        }
        if (!ready && u.uAssemble.value > 0.55) { ready = true; setState("ready"); }
        u.uOn.value = still ? 1 : u.uOn.value + (Math.min(1, 1.6 * u.uAssemble.value) - u.uOn.value) * ease(4);
        u.uDust.value = still ? 1 : u.uDust.value + (1 - u.uDust.value) * ease(0.8);
        if (pointer) { ray.setFromCamera(ndc, cam); ray.ray.intersectPlane(plane, goal); }
        else goal.set(1.9 * Math.sin(0.45 * t), 0.5 + 0.8 * Math.cos(0.33 * t), 2.6);
        u.uLight.value.lerp(goal, still ? 1 : ease(5));
        if (!still) {
          head.x += ((pointer ? 0.5 * ndc.x : 0.35 * Math.sin(0.45 * t)) - head.x) * ease(pointer ? 3 : 1.5);
          head.y += ((pointer ? 0.18 * ndc.y : 0.12 * Math.cos(0.33 * t)) - head.y) * ease(pointer ? 3 : 1.5);
          u.uHead.value.set(head.x, -head.y);
        }
        gl.render(scene, cam);
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
      cleanup = () => {
        removeEventListener("pointermove", move); removeEventListener("pointerdown", move); removeEventListener("resize", resize);
        document.removeEventListener("pointerleave", leave); gl.dispose(); gl.domElement.remove();
      };
    })().catch(() => setState("failed"));
    return () => { dead = true; cancelAnimationFrame(raf); cleanup(); };
  }, []);

  return (
    <>
      <div id="stage" ref={ref} aria-hidden="true" />
      <div className={`loader ${state}`} role="progressbar" aria-label="Loading the dots" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
        <svg viewBox="-110 -110 220 220" width="220" height="220">
          {Array.from({ length: 96 }, (_, i) => { const a = (i / 96) * 2 * Math.PI - Math.PI / 2; return <circle key={i} cx={(92 * Math.cos(a)).toFixed(2)} cy={(92 * Math.sin(a)).toFixed(2)} r="1.6" data-on={i / 96 < progress ? "" : undefined} />; })}
        </svg>
        <span className="num">{state === "failed" ? "Could not load" : String(Math.round(progress * 100)).padStart(3, "0")}</span>
        <span className="cap">{state === "failed" ? "Refresh to try again" : "66,000 dots"}</span>
      </div>
    </>
  );
}