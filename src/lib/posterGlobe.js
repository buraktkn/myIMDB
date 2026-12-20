// Afişlerden oluşan 3B küre. Kütüphanesiz WebGL: bütün afişler tek dokuda (atlas),
// her karede tek çizim çağrısıyla gösterilir.
const CELL_W = 185;
const CELL_H = 278;
const COLS = 8;
const FLOATS = 10; // konum (4), doku (2), ışık, saydamlık, afiş içi konum (2)
const FOCAL = 1.75;

const VERTEX = `
attribute vec4 p; attribute vec2 uv; attribute vec4 s;
varying vec2 vUv; varying vec4 vS;
void main() { gl_Position = p; vUv = uv; vS = s; }`;

// s.x ışık, s.y saydamlık, s.zw afişin içindeki konum (yuvarlak köşe için)
const FRAGMENT = `
precision mediump float;
uniform sampler2D atlas; varying vec2 vUv; varying vec4 vS;
void main() {
  vec2 q = abs(vS.zw - 0.5) * vec2(1.0, 1.5) - vec2(0.44, 0.69);
  float d = length(max(q, 0.0)) - 0.06;
  float a = (1.0 - smoothstep(-0.012, 0.0, d)) * vS.y;
  vec3 c = texture2D(atlas, vUv).rgb;
  c = mix(vec3(0.07, 0.047, 0.063), c, min(vS.x, 1.0)) + max(vS.x - 1.0, 0.0) * vec3(0.96, 0.73, 0.1);
  gl_FragColor = vec4(c * a, a);
}`;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const easeOut = (x) => 1 - (1 - clamp(x)) ** 4;

const compile = (gl, type, source) => {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
};

const loadImage = (src) =>
  new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

// Altın açıyla küreye eşit dağılan kartlar
const layout = (count, textures) =>
  Array.from({ length: count }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / count;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.399963;
    return {
      dir: [Math.cos(a) * r, y, Math.sin(a) * r],
      // Açılışta geldiği yer: kameranın çevresindeki geniş bir sarmal
      from: [Math.cos(a * 1.7) * (2.2 + (i % 5)), Math.sin(a * 1.7) * (2.2 + (i % 5)), 4 - (i % 13) * 1.1],
      delay: (i % 29) * 0.035,
      texture: (i * 7) % textures,
      lift: 0,
    };
  });

/**
 * @param canvas hedef tuval
 * @param posters afiş adresleri
 * @param delay toplanma en erken kaç saniye sonra başlasın
 * @returns {{ready: Promise<boolean>, setProgress, setPointer, drag, pick, start, stop, destroy} | null}
 */
export function createPosterGlobe(canvas, posters, delay = 0) {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return null;

  const small = window.matchMedia("(max-width: 767px)").matches;
  const cards = layout(small ? 130 : 190, posters.length);
  // Afişler kürenin yüzeyinin yaklaşık dörtte üçünü kaplar
  const cardW = Math.sqrt((4 * Math.PI * 0.78) / cards.length / 1.5);
  const cardH = cardW * 1.5;
  const rows = Math.ceil(posters.length / COLS);
  const vertices = new Float32Array(cards.length * 6 * FLOATS);
  const stride = FLOATS * 4;

  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, vertices.byteLength, gl.DYNAMIC_DRAW);
  [["p", 4, 0], ["uv", 2, 16], ["s", 4, 24]].forEach(([name, size, offset]) => {
    const location = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride, offset);
  });
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let frame = 0;
  let last = 0;
  let age = 0; // toplanmanın başından beri geçen süre
  const created = performance.now();
  let destroyed = false;
  let progress = 0;
  let target = 0;
  let yaw = 0;
  let spin = 0; // sürüklemeden kalan hız
  let hovered = null;
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  let projected = [];

  const ready = Promise.all(posters.map(loadImage)).then((images) => {
    if (destroyed || images.filter(Boolean).length < posters.length / 2) return false;
    const atlas = document.createElement("canvas");
    atlas.width = COLS * CELL_W;
    atlas.height = rows * CELL_H;
    const ctx = atlas.getContext("2d");
    ctx.fillStyle = "#1f161b";
    ctx.fillRect(0, 0, atlas.width, atlas.height);
    images.forEach((img, i) => {
      if (img) ctx.drawImage(img, (i % COLS) * CELL_W, Math.floor(i / COLS) * CELL_H, CELL_W, CELL_H);
    });
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, atlas);
    age = Math.min(0, (performance.now() - created) / 1000 - delay);
    return true;
  });

  const resize = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, small ? 1.75 : 1.5);
    const w = Math.round(canvas.clientWidth * ratio);
    const h = Math.round(canvas.clientHeight * ratio);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
  };

  const draw = (now) => {
    frame = requestAnimationFrame(draw);
    const dt = Math.min((now - last) / 1000 || 0.016, 0.05);
    last = now;
    age += dt;
    resize();

    progress += (target - progress) * (1 - Math.exp(-dt * 9));
    pointer.sx += (pointer.x - pointer.sx) * (1 - Math.exp(-dt * 4));
    pointer.sy += (pointer.y - pointer.sy) * (1 - Math.exp(-dt * 4));
    spin *= Math.exp(-dt * 2.2);
    const gather = easeOut((age - 0.3) / 2.6);
    // Bir afişin üzerindeyken küre neredeyse durur ki tıklanabilsin
    yaw += dt * ((hovered ? 0.015 : 0.13) + (1 - gather) * 2.4 + progress * 0.9) + spin * dt;

    const aspect = canvas.width / canvas.height;
    const wide = smooth(0.8, 1.5, aspect);
    const dive = progress * progress * (3 - 2 * progress);
    const distance = (wide ? 2.75 : 3.5) * (1 - dive) + 0.02;
    const radius = 1 + 1.1 * dive * dive;
    // Geniş ekranda küre sağda, telefonda yukarıda durur; dalışta ortalanır
    const shiftX = wide * 0.4 * (1 - smooth(0, 0.35, progress));
    const shiftY = (1 - wide) * 0.3 * (1 - dive);
    const a = yaw + pointer.sx * 0.5;
    const b = -0.28 * (1 - dive) + pointer.sy * 0.35;
    const [ca, sa, cb, sb] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)];
    const rotate = ([x, y, z]) => {
      const x1 = x * ca + z * sa;
      const z1 = -x * sa + z * ca;
      return [x1, y * cb - z1 * sb, y * sb + z1 * cb];
    };

    const visible = [];
    cards.forEach((card) => {
      const e = easeOut((age - 0.3 - card.delay) / 1.7);
      if (e <= 0) return;
      card.lift += ((card === hovered ? 1 : 0) - card.lift) * (1 - Math.exp(-dt * 10));
      const n = rotate(card.dir);
      const reach = radius + card.lift * 0.14;
      const c = n.map((v, i) => v * reach * e + card.from[i] * (1 - e));
      const depth = distance - c[2];
      if (depth < 0.06) return;
      const right = rotate([card.dir[2], 0, -card.dir[0]]);
      const length = Math.hypot(...right) || 1;
      const r = right.map((v) => v / length);
      const u = [n[1] * r[2] - n[2] * r[1], n[2] * r[0] - n[0] * r[2], n[0] * r[1] - n[1] * r[0]];
      const facing = n[0] * -c[0] + n[1] * -c[1] + n[2] * depth > 0;
      visible.push({ card, c, r, u, depth, facing, e });
    });
    visible.sort((x, y) => y.depth - x.depth);

    let o = 0;
    projected = [];
    visible.forEach(({ card, c, r, u, depth, facing, e }) => {
      const size = 1 + card.lift * 0.35 + dive * 0.5;
      const light = facing
        ? clamp(1.12 - (depth - distance + 1) * 0.4, 0.25, 1) + card.lift * 0.06
        : 0.16 + dive * 0.8;
      const alpha = e * smooth(0.06, 0.45, depth) * (1 - smooth(0.64, 0.9, progress));
      const column = card.texture % COLS;
      const row = Math.floor(card.texture / COLS);
      const corner = (i, j) => {
        const x = c[0] + r[0] * i * cardW * size + u[0] * j * cardH * size;
        const y = c[1] + r[1] * i * cardW * size + u[1] * j * cardH * size;
        const w = Math.max(distance - (c[2] + r[2] * i * cardW * size + u[2] * j * cardH * size), 0.02);
        const lens = FOCAL * (aspect < 1 ? aspect * 1.45 : 1);
        return [((x * lens) / aspect) + shiftX * w, y * lens + shiftY * w, 0, w];
      };
      const quad = [corner(-0.5, -0.5), corner(0.5, -0.5), corner(0.5, 0.5), corner(-0.5, 0.5)];
      if (facing) projected.push({ card, quad });
      [0, 1, 2, 0, 2, 3].forEach((k) => {
        const i = k === 1 || k === 2 ? 1 : 0;
        const j = k > 1 ? 1 : 0;
        const s = facing ? i : 1 - i; // arkadan bakınca afiş ters dönmesin
        vertices.set(quad[k], o);
        vertices[o + 4] = (column + 0.006 + s * 0.988) / COLS;
        vertices[o + 5] = (row + 0.004 + (1 - j) * 0.992) / rows;
        vertices[o + 6] = light;
        vertices[o + 7] = alpha;
        vertices[o + 8] = i;
        vertices[o + 9] = j;
        o += FLOATS;
      });
    });

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, vertices.subarray(0, o));
    gl.drawArrays(gl.TRIANGLES, 0, o / FLOATS);
  };

  return {
    ready,
    setProgress: (value) => (target = clamp(value)),
    setPointer: (x, y) => Object.assign(pointer, { x, y }),
    drag: (dx) => (spin = clamp(spin + dx * 0.025, -5, 5)),
    // Ekran noktasındaki en öndeki (aralığa denk geldiyse en yakın) afişin sırası; yoksa -1
    pick(x, y) {
      const inside = ({ quad }) => {
        const points = quad.map(([px, py, , w]) => [px / w, py / w]);
        const sides = points.map(([x1, y1], i) => {
          const [x2, y2] = points[(i + 1) % 4];
          return (x2 - x1) * (y - y1) - (y2 - y1) * (x - x1) > 0;
        });
        return sides.every((side) => side === sides[0]);
      };
      const aspect = canvas.width / canvas.height;
      const nearest = () => {
        let best = null;
        let limit = 0.12;
        projected.forEach((entry) => {
          const [cx, cy] = [0, 1].map((k) => entry.quad.reduce((sum, p) => sum + p[k] / p[3], 0) / 4);
          const d = Math.hypot((cx - x) * Math.min(aspect, 1), cy - y);
          if (d < limit) [best, limit] = [entry, d];
        });
        return best;
      };
      hovered = target < 0.1 ? ((projected.findLast(inside) ?? nearest())?.card ?? null) : null;
      return hovered ? hovered.texture : -1;
    },
    start() {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(draw);
    },
    stop() {
      cancelAnimationFrame(frame);
      frame = 0;
    },
    destroy() {
      destroyed = true;
      cancelAnimationFrame(frame);
      frame = 0;
    },
  };
}
