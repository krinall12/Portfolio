/* Krinal Khakharia portfolio: a daylight Kamloops valley in WebGL, flown by scroll. */
(function () {
  "use strict";
  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (id) { return document.getElementById(id); };
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function ease(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }

  root.classList.add("anim");

  /* ---------- chapters, dots, nav ---------- */
  var chaps = Array.prototype.slice.call(document.querySelectorAll(".chap"));
  var dotsEl = $("dots"), navLinks = Array.prototype.slice.call(document.querySelectorAll(".nav nav a"));
  chaps.forEach(function (c, i) {
    var li = document.createElement("li"); li.textContent = c.dataset.name;
    li.addEventListener("click", function () { c.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); });
    dotsEl.appendChild(li);
  });
  var tops = [];
  function measure() { tops = chaps.map(function (c) { return c.offsetTop + c.offsetHeight / 2; }); }
  measure(); window.addEventListener("resize", measure); window.addEventListener("load", measure);
  function chapterPos() { // fractional chapter index from scroll
    var y = window.scrollY + window.innerHeight * .5, n = tops.length;
    if (y <= tops[0]) return 0;
    for (var i = 0; i < n - 1; i++) if (y < tops[i + 1]) return i + (y - tops[i]) / (tops[i + 1] - tops[i]);
    return n - 1;
  }
  var revealIO = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); revealIO.unobserve(e.target); } }); }, { threshold: .15 });
  Array.prototype.forEach.call(document.querySelectorAll(".reveal"), function (el) { revealIO.observe(el); });
  var lastOn = -1;
  function paintNav(pos) {
    var on = Math.round(pos);
    $("bar").firstElementChild.style.width = (pos / (chaps.length - 1) * 100) + "%";
    if (on === lastOn) return; lastOn = on;
    Array.prototype.forEach.call(dotsEl.children, function (li, i) { li.classList.toggle("on", i === on); });
    navLinks.forEach(function (a) { a.classList.toggle("on", a.getAttribute("href") === "#" + chaps[on].id); });
  }

  /* ---------- WebGL scene ---------- */
  function webglOK() { try { var c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl") || c.getContext("experimental-webgl"))); } catch (e) { return false; } }
  var glReady = !!window.THREE && webglOK();
  if (!glReady) root.classList.add("no-gl");

  var API = { pos: 0, introT: 1, mouse: { x: 0, y: 0 } };

  function valley(z) { return Math.sin(z * .018) * 12 + Math.sin(z * .041 + 1.3) * 5 + Math.sin(z * .009 + 2) * 7; }
  function hash(x, y) { var s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
  function vnoise(x, y) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return lerp(lerp(hash(xi, yi), hash(xi + 1, yi), u), lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v);
  }
  function fbm(x, y) { var a = .5, f = 1, s = 0; for (var i = 0; i < 4; i++) { s += a * vnoise(x * f, y * f); f *= 2; a *= .5; } return s; }
  function height(x, z) {
    var ax = Math.abs(x - valley(z)), wall = smooth((ax - 3) / 70);
    var h = wall * wall * 52 + fbm(x * .028 + 3, z * .028) * wall * 40 + fbm(x * .13, z * .13) * 2.4 * smooth(ax / 12) + fbm(x * .35, z * .35) * .5 * smooth(ax / 8);
    var bank = smooth((ax - 2.2) / 3.2);
    return lerp(-.9, h + .1, bank);
  }

  function initScene() {
    var T = THREE, canvas = $("scene");
    var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setClearColor(0xb8d9e5);
    var scene = new T.Scene();
    scene.fog = new T.FogExp2(0xbfd8d3, .009);
    var camera = new T.PerspectiveCamera(62, 1, .5, 2400);
    var sunDir = new T.Vector3(.35, .72, -.9).normalize();

    /* sky */
    var skyMat = new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false,
      uniforms: { uSun: { value: sunDir } },
      vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: "varying vec3 vP; uniform vec3 uSun; void main(){ vec3 d=normalize(vP); float h=d.y;" +
        "vec3 top=vec3(.35,.67,.83); vec3 mid=vec3(.55,.76,.84); vec3 hor=vec3(.84,.90,.85);" +
        "vec3 c=mix(hor,mid,smoothstep(0.,.28,h)); c=mix(c,top,smoothstep(.18,.9,h));" +
        "float sun=max(dot(d,normalize(uSun)),0.); c+=vec3(1.,.82,.52)*pow(sun,48.)*.7+vec3(.65,.78,.85)*pow(sun,6.)*.16;" +
        "gl_FragColor=vec4(c,1.); }"
    });
    scene.add(new T.Mesh(new T.SphereGeometry(1800, 32, 20), skyMat));

    var i;

    /* sun disc + soft daylight glow */
    function sunTex() {
      var c = document.createElement("canvas"); c.width = c.height = 256; var g = c.getContext("2d");
      var gr = g.createRadialGradient(118, 112, 10, 128, 128, 126); gr.addColorStop(0, "#fffdf2"); gr.addColorStop(.7, "#ffe3a1"); gr.addColorStop(1, "#f2bd64");
      g.fillStyle = gr; g.beginPath(); g.arc(128, 128, 124, 0, 6.283); g.fill();
      var t = new T.CanvasTexture(c); return t;
    }
    function glowTex() {
      var c = document.createElement("canvas"); c.width = c.height = 256; var g = c.getContext("2d");
      var gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,243,200,.60)"); gr.addColorStop(.25, "rgba(255,216,137,.24)"); gr.addColorStop(1, "rgba(255,216,137,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return new T.CanvasTexture(c);
    }
    var sun = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: sunTex(), transparent: true, fog: false, depthWrite: false }));
    sun.scale.set(150, 150, 1); scene.add(sun);
    var sunGlow = new T.Sprite(new T.SpriteMaterial({ map: glowTex(), transparent: true, blending: T.AdditiveBlending, fog: false, depthWrite: false }));
    sunGlow.scale.set(900, 900, 1); scene.add(sunGlow);

    /* terrain */
    var geo = new T.PlaneGeometry(420, 520, 150, 190); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, -200);
    var pos = geo.attributes.position, col = new Float32Array(pos.count * 3), c1 = new T.Color(0x526b55), c2 = new T.Color(0x7d8063), c3 = new T.Color(0xb08a61), tmp = new T.Color();
    for (i = 0; i < pos.count; i++) {
      var x = pos.getX(i), z = pos.getZ(i), h = height(x, z); pos.setY(i, h);
      var k = clamp(h / 70, 0, 1); tmp.copy(c1).lerp(c2, smooth(k * 1.6)).lerp(c3, smooth((k - .45) * 2.2)); tmp.multiplyScalar(.85 + hash(x, z) * .3);
      col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
    }
    geo.setAttribute("color", new T.BufferAttribute(col, 3)); geo.computeVertexNormals();
    var terrain = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .95, metalness: 0 })); scene.add(terrain);

    /* river */
    var wGeo = new T.PlaneGeometry(420, 520, 1, 1); wGeo.rotateX(-Math.PI / 2); wGeo.translate(0, 0, -200);
    var water = new T.Mesh(wGeo, new T.ShaderMaterial({
      transparent: true, fog: true,
      uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { uTime: { value: 0 }, uSun: { value: sunDir } }]),
      vertexShader: "#include <fog_pars_vertex>\nvarying vec3 vW; void main(){ vec4 mvPosition = modelViewMatrix*vec4(position,1.); vW = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*mvPosition;\n#include <fog_vertex>\n}",
      fragmentShader: "uniform float uTime; uniform vec3 uSun; varying vec3 vW;\n#include <fog_pars_fragment>\nvoid main(){ vec3 V = normalize(vW-cameraPosition); float f = pow(1.-abs(V.y),3.);" +
        "float w = sin(vW.z*2.3+uTime*1.5+sin(vW.x*2.7+uTime*.7)*2.)*.5+.5; float w2 = sin(vW.z*5.1-uTime*1.1+vW.x*3.3)*.5+.5; float g = pow(w*w2,5.);" +
        "float facing = smoothstep(.55,.98,dot(V, normalize(vec3(uSun.x,0.,uSun.z))));" +
        "vec3 col = vec3(.08,.37,.48) + vec3(.22,.55,.62)*f + vec3(1.,.94,.72)*g*facing*1.1 + vec3(.28,.68,.73)*g*.18; gl_FragColor = vec4(col,.94);\n#include <fog_fragment>\n}"
    }));
    water.position.y = 0; scene.add(water);

    /* Kamloops city: low-rise buildings gathered along the riverbank */
    var city = new T.Group(), cityMaterial = new T.MeshStandardMaterial({ color: 0xd1c9b6, roughness: .82, metalness: .04 });
    var cityGlass = new T.MeshStandardMaterial({ color: 0x82aeb5, roughness: .35, metalness: .18 });
    var cityWarm = new T.MeshStandardMaterial({ color: 0xb27d58, roughness: .88, metalness: .02 });
    for (i = 0; i < 72; i++) {
      var cz = -108 + hash(i, 17) * 78, side = hash(i, 29) > .5 ? 1 : -1;
      var cx = valley(cz) + side * (18 + hash(i, 41) * 58);
      var bw = 3 + hash(i, 53) * 7, bh = 4 + hash(i, 67) * 13, bd = 3 + hash(i, 89) * 7;
      var building = new T.Mesh(new T.BoxGeometry(bw, bh, bd), i % 7 === 0 ? cityGlass : (i % 5 === 0 ? cityWarm : cityMaterial));
      building.position.set(cx, height(cx, cz) + bh * .5, cz); building.rotation.y = (hash(i, 101) - .5) * .24;
      city.add(building);
    }
    scene.add(city);

    /* TRU campus: a larger, terraced hilltop complex with glass atrium */
    var campus = new T.Group(), campusBaseZ = -68, campusBaseX = valley(campusBaseZ) + 54;
    var campusMaterial = new T.MeshStandardMaterial({ color: 0xa8a48f, roughness: .84, metalness: .05 });
    var campusGlass = new T.MeshStandardMaterial({ color: 0x6e9ba3, roughness: .28, metalness: .22 });
    var campusAccent = new T.MeshStandardMaterial({ color: 0xb86143, roughness: .72, metalness: .04 });
    for (i = 0; i < 15; i++) {
      var bx = campusBaseX + (i % 5) * 9 + (i > 9 ? 4 : 0), bz = campusBaseZ + Math.floor(i / 5) * 12;
      var bw = 7 + hash(i, 103) * 6, bh = 5 + hash(i, 107) * 11, bd = 8 + hash(i, 109) * 5;
      var building = new T.Mesh(new T.BoxGeometry(bw, bh, bd), i === 7 ? campusGlass : (i % 6 === 0 ? campusAccent : campusMaterial));
      building.position.set(bx, height(bx, bz) + bh * .5, bz); building.rotation.y = (hash(i, 113) - .5) * .12;
      campus.add(building);
    }
    var atrium = new T.Mesh(new T.CylinderGeometry(8, 10, 12, 8), campusGlass);
    atrium.position.set(campusBaseX + 18, height(campusBaseX + 18, campusBaseZ + 12) + 6, campusBaseZ + 12);
    campus.add(atrium);
    scene.add(campus);

    /* Forested riverbanks: natural scale, not an interface diagram */
    var treeCount = 260, treeGeo = new T.ConeGeometry(1.8, 5.8, 7), treeMat = new T.MeshStandardMaterial({ color: 0x31584a, roughness: .92, metalness: 0 });
    var trees = new T.InstancedMesh(treeGeo, treeMat, treeCount), dummy = new T.Object3D();
    for (i = 0; i < treeCount; i++) {
      var tz = -145 + hash(i, 211) * 190, side = hash(i, 223) > .5 ? 1 : -1;
      var tx = valley(tz) + side * (22 + hash(i, 227) * 86), scale = .65 + hash(i, 229) * 1.35;
      dummy.position.set(tx, height(tx, tz) + 2.5 * scale, tz); dummy.scale.set(scale, scale, scale);
      dummy.rotation.y = hash(i, 233) * 6.28; dummy.updateMatrix(); trees.setMatrixAt(i, dummy.matrix);
    }
    trees.instanceMatrix.needsUpdate = true; scene.add(trees);

    /* clouds (seen from above during the intro) */
    function cloudTex() {
      var c = document.createElement("canvas"); c.width = c.height = 256; var g = c.getContext("2d");
      for (var n = 0; n < 12; n++) { var cx = 60 + Math.random() * 136, cy = 90 + Math.random() * 76, r = 40 + Math.random() * 50, gr = g.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, "rgba(255,255,255,.68)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
      return new T.CanvasTexture(c);
    }
    var clouds = [], ct = [cloudTex(), cloudTex(), cloudTex()];
    for (i = 0; i < 26; i++) {
      var sm = new T.SpriteMaterial({ map: ct[i % 3], transparent: true, depthWrite: false, opacity: .8, fog: false, color: 0xffffff });
      var sprite = new T.Sprite(sm); var cz = lerp(40, -150, Math.random()); sprite.position.set(valley(cz) + (Math.random() - .5) * 240, 40 + Math.random() * 8, cz);
      var sc = 90 + Math.random() * 120; sprite.scale.set(sc * 1.6, sc, 1); sprite.userData = { sp: .6 + Math.random() * .8 }; scene.add(sprite); clouds.push(sprite);
    }

    /* birds crossing the valley */
    var FN = 300, fp = new Float32Array(FN * 3), fph = new Float32Array(FN), fsz = new Float32Array(FN);
    for (i = 0; i < FN; i++) { var fz = lerp(40, -150, Math.random()); fp[i * 3] = valley(fz) + (Math.random() - .5) * 46; fp[i * 3 + 1] = 1 + Math.random() * 11; fp[i * 3 + 2] = fz; fph[i] = Math.random(); fsz[i] = 2 + Math.random() * 3; }
    var fg = new T.BufferGeometry(); fg.setAttribute("position", new T.BufferAttribute(fp, 3)); fg.setAttribute("aPhase", new T.BufferAttribute(fph, 1)); fg.setAttribute("aSize", new T.BufferAttribute(fsz, 1));
    var flyMat = new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uMouse: { value: new T.Vector2(9, 9) }, uAsp: { value: 1 }, uPx: { value: renderer.getPixelRatio() } },
      vertexShader: "attribute float aPhase; attribute float aSize; uniform float uTime; uniform vec2 uMouse; uniform float uAsp; uniform float uPx; varying float vA;" +
        "void main(){ vec3 p = position; p.x += sin(uTime*.35*(.5+aPhase)+aPhase*20.)*1.8; p.y += sin(uTime*.5+aPhase*40.)*.9; p.z += cos(uTime*.3*(.5+aPhase)+aPhase*11.)*1.8;" +
        "vec4 mv = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*mv; vec2 n = gl_Position.xy/gl_Position.w;" +
        "float near = smoothstep(.5,0., distance(vec2(n.x*uAsp,n.y), vec2(uMouse.x*uAsp,uMouse.y)));" +
        "vA = (.4+.6*sin(uTime*(.8+aPhase)+aPhase*30.)*.5+.3)*(.6+near*1.3); gl_PointSize = aSize*uPx*(1.+near*1.6)*(70./max(1.,-mv.z)); }",
      fragmentShader: "varying float vA; void main(){ float d = length(gl_PointCoord-.5); float a = smoothstep(.5,0.,d); gl_FragColor = vec4(vec3(.18,.24,.22)*(1.+vA), a*a*clamp(vA,0.,1.)); }"
    });
    var flies = new T.Points(fg, flyMat); flies.frustumCulled = false; scene.add(flies);

    /* lights */
    scene.add(new T.HemisphereLight(0xc8e8ef, 0x77624c, 1.25));
    var sunLight = new T.DirectionalLight(0xffe6b3, 1.45); sunLight.position.copy(sunDir).multiplyScalar(100); scene.add(sunLight);
    scene.add(new T.AmbientLight(0x8fb5b5, .8));

    function resize() {
      var w = window.innerWidth, h = window.innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h;
      camera.fov = w < h ? 78 : 62; camera.updateProjectionMatrix(); flyMat.uniforms.uAsp.value = w / h;
    }
    resize(); window.addEventListener("resize", resize);

    /* camera path: one keyframe per chapter */
    var K = [
      { z: 30, y: 6.5, xo: 0, yaw: 0, pit: .06 },
      { z: 6, y: 8, xo: 7, yaw: -.10, pit: .02 },
      { z: -18, y: 15, xo: -8, yaw: .12, pit: -.05 },
      { z: -42, y: 6, xo: 6, yaw: -.12, pit: .06 },
      { z: -66, y: 10, xo: -7, yaw: .1, pit: .0 },
      { z: -92, y: 5, xo: 4, yaw: -.05, pit: .05 },
      { z: -112, y: 3.4, xo: 0, yaw: 0, pit: .09 }
    ];
    function rig(p, out) {
      p = clamp(p, 0, K.length - 1); var i0 = Math.min(Math.floor(p), K.length - 2), f = smooth(p - i0), a = K[i0], b = K[i0 + 1];
      out.z = lerp(a.z, b.z, f); out.y = lerp(a.y, b.y, f); out.xo = lerp(a.xo, b.xo, f); out.yaw = lerp(a.yaw, b.yaw, f); out.pit = lerp(a.pit, b.pit, f);
    }
    var R = {}, camPos = new T.Vector3(), look = new T.Vector3(), smoothPos = 0, mx = 0, my = 0, last = performance.now() / 1000, t0 = last;

    function frame() {
      var now = performance.now() / 1000, dt = Math.min(.1, now - last); last = now; var t = now - t0;
      smoothPos += (API.pos - smoothPos) * (1 - Math.exp(-dt * 4.2));
      mx += (API.mouse.x - mx) * (1 - Math.exp(-dt * 3)); my += (API.mouse.y - my) * (1 - Math.exp(-dt * 3));
      rig(smoothPos, R);
      var z = R.z + Math.sin(t * .35) * .4, x = valley(z) + R.xo + Math.sin(t * .27) * .5, y = R.y + Math.sin(t * .5) * .25;
      var ahead = z - 40, lx = valley(ahead) + R.yaw * 90 + mx * 10, ly = y * .35 + 4 + R.pit * 110 + my * 5;
      // intro: descend from above the clouds
      var it = API.introT, ie = ease(it);
      camPos.set(lerp(valley(60) + 10, x, ie), lerp(78, y, ie), lerp(56, z, ie));
      look.set(lerp(valley(-40) - 6, lx, ie), lerp(36, ly, ie), lerp(-60, ahead, ie));
      camera.position.copy(camPos); camera.lookAt(look);
      sun.position.copy(camera.position).addScaledVector(sunDir, 1500); sun.lookAt(camera.position);
      sunGlow.position.copy(camera.position).addScaledVector(sunDir, 1450);
      sunGlow.material.opacity = (.8 + Math.sin(t * .7) * .08) * lerp(.3, 1, ie);
      var cf = 1 - smooth((it - .22) / .34);
      clouds.forEach(function (c) { c.position.x += c.userData.sp * dt * 1.6; if (c.position.x > 190) c.position.x = -190; c.material.opacity = .5 * clamp(cf + .0, 0, 1) * (camera.position.y > 30 ? 1 : cf); c.visible = c.material.opacity > .01; });
      flyMat.uniforms.uTime.value = t; water.material.uniforms.uTime.value = t; flyMat.uniforms.uMouse.value.set(mx * .0 + API.mouse.x, API.mouse.y);
      renderer.render(scene, camera);
      requestAnimationFrame(frame);
    }
    frame();
  }

  /* ---------- input ---------- */
  window.addEventListener("pointermove", function (e) { API.mouse.x = (e.clientX / window.innerWidth) * 2 - 1; API.mouse.y = -((e.clientY / window.innerHeight) * 2 - 1); });
  function onScroll() { API.pos = chapterPos(); paintNav(API.pos); }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  /* ---------- intro ---------- */
  var intro = $("intro"), skipped = false, done = false, T_TOTAL = 9;
  document.body.classList.add("lock");
  if (glReady) initScene();
  function finishIntro() {
    if (done) return; done = true; API.introT = 1; root.classList.add("ready"); intro.classList.add("fade");
    document.body.classList.remove("lock"); setTimeout(function () { intro.classList.add("gone"); }, 1800); measure(); onScroll();
  }
  $("skip").addEventListener("click", function () { skipped = true; });
  function runIntro() {
    if (reduce || !glReady) { API.introT = 1; if (reduce) { var ts = document.querySelector(".i-name text"); if (ts) ts.style.strokeDashoffset = 0; } return setTimeout(finishIntro, reduce ? 0 : 1200); }
    var start = performance.now(), faded = false;
    (function tick() {
      var t = (performance.now() - start) / 1000;
      if (skipped) { t = Math.max(t, T_TOTAL - .6); start = performance.now() - t * 1000; skipped = false; }
      API.introT = clamp((t - 3.6) / (T_TOTAL - 3.6), 0, 1);
      if (t > 3.4 && !faded) { faded = true; intro.classList.add("fade"); }
      if (t >= T_TOTAL) return finishIntro();
      requestAnimationFrame(tick);
    })();
    setTimeout(finishIntro, 16000); // failsafe
  }
  runIntro();
  if (!glReady) API.introT = 1;

})();
