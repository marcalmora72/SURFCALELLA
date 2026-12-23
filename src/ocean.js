// Mar, cel, estela i esquitxos.
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = t => t * t * (3 - 2 * t);

const sea = { amp: 1.55, time: 0 };

// Alçada de l'onada en un punt. La física i el dibuix fan servir la mateixa fórmula.
function swell(x, z, t = sea.time) {
  const a = sea.amp * (0.72 + 0.28 * Math.sin(x * 0.045 + z * 0.011));
  const s = 0.5 + 0.5 * Math.sin(z * WAVE.k + 0.9 * Math.sin(x * 0.03 + 1.3) - t * WAVE.w);
  return a * s * s + sea.amp * 0.16 * Math.sin(x * 0.11 - z * 0.07 + t * 0.9);
}
function crestness(x, z, t = sea.time) {
  return 0.5 + 0.5 * Math.sin(z * WAVE.k + 0.9 * Math.sin(x * 0.03 + 1.3) - t * WAVE.w);
}

const env = {
  uTime: { value: 0 }, uAmp: { value: 1.5 }, uGlow: { value: 0 }, uStars: { value: 0 }, uFlash: { value: 0 },
  uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uDeep: { value: new THREE.Color() },
  uMid: { value: new THREE.Color() }, uCrest: { value: new THREE.Color() }, uFoam: { value: new THREE.Color() },
  uOrb: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3(0.35, 0.34, -1).normalize() },
  uEye: { value: new THREE.Vector3() }
};
const FOG_NEAR = 90, FOG_FAR = 330;

function makeOcean() {
  // Columnes fines al centre i cada cop més amples cap enfora.
  const xs = []; let x = 0, step = 2.4;
  while (x < 560) { xs.push(x); x += step; if (x > 34) step *= 1.24; }
  xs.push(620);
  const cols = [...xs.slice(1).map(v => -v).reverse(), ...xs];
  const rows = 142, cell = 3, pos = [], idx = [];
  for (let r = 0; r <= rows; r++) for (const c of cols) pos.push(c, 0, 36 - r * cell);
  const n = cols.length;
  for (let r = 0; r < rows; r++) for (let c = 0; c < n - 1; c++) {
    const a = r * n + c, b = a + 1, d = a + n, e = d + 1;
    (r + c) % 2 ? idx.push(a, b, d, b, e, d) : idx.push(a, b, e, a, e, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  const m = new THREE.ShaderMaterial({
    uniforms: env, side: THREE.DoubleSide,
    vertexShader: `
      uniform float uTime, uAmp; varying vec3 vW; varying float vS, vH;
      void main(){
        vec3 p = (modelMatrix * vec4(position,1.)).xyz;
        float a = uAmp*(.72+.28*sin(p.x*.045+p.z*.011));
        float s = .5+.5*sin(p.z*${WAVE.k}+.9*sin(p.x*.03+1.3)-uTime*${WAVE.w});
        float h = a*s*s + uAmp*.16*sin(p.x*.11-p.z*.07+uTime*.9);
        // Rissaga petita, només visual
        h += .13*sin(p.x*.9+uTime*1.7+p.z*.35) + .1*sin(p.z*1.25-uTime*2.1+p.x*.5);
        p.y = h; vW = p; vS = s; vH = h;
        gl_Position = projectionMatrix * viewMatrix * vec4(p,1.);
      }`,
    fragmentShader: `
      uniform vec3 uDeep,uMid,uCrest,uFoam,uHor,uSun,uEye,uOrb; uniform float uTime,uGlow,uFlash,uAmp;
      varying vec3 vW; varying float vS, vH;
      float hash(vec2 p){ p=mod(p,289.); return fract(sin(dot(p,vec2(12.98,78.23)))*43758.54); }
      float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
      void main(){
        vec3 n = normalize(cross(dFdx(vW),dFdy(vW))); if(n.y<0.) n=-n;
        vec3 v = normalize(uEye-vW); float d = length(uEye-vW);
        float k = clamp(vH/(uAmp*1.05),0.,1.);
        vec3 c = mix(uDeep,uMid,smoothstep(0.,.55,k)); c = mix(c,uCrest,smoothstep(.5,1.,k)*.62);
        float lit = dot(n,uSun)*.5+.5; c *= .62+.62*lit;
        float fr = pow(1.-max(dot(n,v),0.),4.); c = mix(c,uHor,fr*.38);
        vec2 q = vW.xz;
        // Escuma trencada a la cresta i vetes a la cara de l'onada
        float nz = noise(q*vec2(.55,.9))*.65+noise(q*vec2(1.7,2.3))*.35;
        float foam = smoothstep(.93,.99,vS+nz*.13-.045);
        foam = max(foam, .4*smoothstep(.5,.95,vS)*smoothstep(.72,.8,noise(q*vec2(.35,1.4))));
        foam *= 1.-smoothstep(120.,260.,d);
        c = mix(c,uFoam,foam*(.9-.25*uGlow));
        c += uCrest*uGlow*smoothstep(.72,1.,vS)*.35;
        float sp = pow(max(dot(reflect(-uSun,n),v),0.),70.); c += uOrb*sp*.42;
        c += uFlash*.35;
        gl_FragColor = vec4(mix(c,uHor+uFlash*.4,smoothstep(${FOG_NEAR}.,${FOG_FAR}.,d)),1.);
      }`
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false; mesh.userData.cell = cell * 2;
  return mesh;
}

function makeSky() {
  const m = new THREE.ShaderMaterial({
    uniforms: env, side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); }`,
    fragmentShader: `
      uniform vec3 uTop,uHor,uSun,uOrb; uniform float uStars,uFlash,uTime; varying vec3 vD;
      float hash(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5); }
      void main(){
        vec3 d=normalize(vD); float h=max(d.y,0.);
        vec3 c=mix(uHor,uTop,pow(smoothstep(0.,.62,h),.72));
        float a=dot(d,uSun);
        c=mix(c,uOrb,smoothstep(.9972,.9976,a));
        c+=uOrb*(.16*smoothstep(.93,1.,a)+.1*smoothstep(.985,1.,a));
        vec2 g=vec2(atan(d.x,-d.z)*42.,d.y*60.); vec2 i=floor(g),f=fract(g)-.5; float r=hash(i);
        c+=uStars*step(.93,r)*smoothstep(.16,.02,length(f+vec2(hash(i+3.)-.5,hash(i+7.)-.5)*.6))*smoothstep(.06,.3,h)*(.65+.35*sin(uTime*2.+r*90.));
        gl_FragColor=vec4(c+uFlash*vec3(.5,.55,.6),1.);
      }`
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 16), m);
  mesh.frustumCulled = false; mesh.renderOrder = -10;
  return mesh;
}

// Estela: una cinta que segueix el recorregut de la taula sobre l'aigua.
function makeWake() {
  const N = 46, g = new THREE.BufferGeometry(), pos = new Float32Array(N * 6), al = new Float32Array(N * 2), idx = [];
  for (let i = 0; i < N - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('al', new THREE.BufferAttribute(al, 1)); g.setIndex(idx);
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: env, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `attribute float al; varying float vA; varying vec3 vP; void main(){ vA=al; vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 uFoam; varying float vA; varying vec3 vP;
      void main(){ float b=step(.35,fract(sin(dot(floor(mod(vP.xz,256.)*2.4),vec2(12.9,78.2)))*4375.)); gl_FragColor=vec4(uFoam,vA*(.55+.45*b)); }`
  }));
  mesh.frustumCulled = false;
  const pts = [];
  return {
    mesh, reset() { pts.length = 0; },
    update(x, z, grounded) {
      const last = pts[0];
      if (!last || last.z - z > 0.9) { pts.unshift({ x, z, on: grounded }); if (pts.length > N) pts.pop(); }
      for (let i = 0; i < N; i++) {
        const p = pts[Math.min(i, pts.length - 1)] || { x, z, on: false }, first = i === 0;
        const px = first ? x : p.x, pz = first ? z : p.z, w = 0.22 + i * 0.045;
        for (let s = 0; s < 2; s++) {
          const j = (i * 2 + s) * 3, xx = px + (s ? w : -w);
          pos[j] = xx; pos[j + 1] = swell(xx, pz) + 0.17; pos[j + 2] = pz;
          al[i * 2 + s] = (first ? grounded : p.on) ? 0.85 * (1 - i / (N - 1)) : 0;
        }
      }
      g.attributes.position.needsUpdate = g.attributes.al.needsUpdate = true;
    }
  };
}

function makeSpray() {
  const N = 260, g = new THREE.BufferGeometry(), pos = new Float32Array(N * 3).fill(-999), size = new Float32Array(N), col = new Float32Array(N * 3);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('size', new THREE.BufferAttribute(size, 1));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mesh = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uScale: { value: 600 } },
    vertexShader: `attribute float size; attribute vec3 color; varying vec3 vC; uniform float uScale;
      void main(){ vC=color; vec4 p=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=size*uScale/max(-p.z,.1); }`,
    fragmentShader: `varying vec3 vC; void main(){ if(length(gl_PointCoord-.5)>.5) discard; gl_FragColor=vec4(vC,.9); }`
  }));
  mesh.frustumCulled = false;
  const ps = Array.from({ length: N }, () => ({ life: 0 })); let head = 0; const c = new THREE.Color();
  return {
    mesh,
    emit(x, y, z, vx, vy, vz, s, life, color) {
      const p = ps[head]; Object.assign(p, { x, y, z, vx, vy, vz, s, life, max: life });
      c.set(color); c.toArray(col, head * 3); head = (head + 1) % N;
    },
    burst(n, x, y, z, vz, power, color, s = 0.3) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.28, r = Math.random() * power;
        this.emit(x, y, z, Math.cos(a) * r, (0.35 + Math.random()) * power * 0.85, vz + Math.sin(a) * r, s * (0.5 + Math.random()), 0.5 + Math.random() * 0.5, color);
      }
    },
    update(dt) {
      ps.forEach((p, i) => {
        if (p.life <= 0) { size[i] = 0; return; }
        p.life -= dt; p.vy -= 16 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z; size[i] = p.s * clamp(p.life / p.max * 1.6, 0, 1);
      });
      for (const k of ['position', 'size', 'color']) g.attributes[k].needsUpdate = true;
    }
  };
}

function makeRain() {
  const N = 420, p = new Float32Array(N * 6);
  for (let i = 0; i < N; i++) {
    const x = (Math.random() - 0.5) * 60, y = Math.random() * 30, z = -Math.random() * 60 + 8;
    p.set([x, y, z, x + 0.12, y + 1.3, z - 0.75], i * 6);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const mesh = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#dfeceb', transparent: true, opacity: 0, fog: false }));
  mesh.frustumCulled = false;
  return {
    mesh, update(dt, cam, amount, speed) {
      mesh.visible = amount > 0.02; if (!mesh.visible) return;
      mesh.material.opacity = amount * 0.42; mesh.position.set(cam.x, cam.y - 14, cam.z);
      for (let i = 0; i < N; i++) {
        const j = i * 6, dy = -34 * dt, dz = speed * 0.55 * dt;
        p[j + 1] += dy; p[j + 4] += dy; p[j + 2] += dz; p[j + 5] += dz;
        if (p[j + 1] < 0) { p[j + 1] += 30; p[j + 4] += 30; }
        if (p[j + 2] > 8) { p[j + 2] -= 60; p[j + 5] -= 60; }
      }
      g.attributes.position.needsUpdate = true;
    }
  };
}
