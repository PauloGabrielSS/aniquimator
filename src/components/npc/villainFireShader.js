// Fogo em volta de um retângulo de cantos redondos. Medidas em px de tela, com o y para cima.
// R: tamanho do desenho; C e B: centro e metade do card; T: tempo; H e W: altura das chamas no
// topo e nos lados; S: px do desenho por px de tela.
export const VERTEX = "attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }";

export const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 R, C, B;
uniform float T, H, W, S;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float a = 0.5, v = 0.0;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; }
  return v;
}
float box(vec2 p) {
  vec2 q = abs(p) - B + 15.0;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 15.0;
}
vec3 ramp(float x) {
  vec3 k = mix(vec3(0.09, 0.02, 0.17), vec3(0.32, 0.06, 0.55), smoothstep(0.05, 0.45, x));
  k = mix(k, vec3(0.66, 0.22, 0.92), smoothstep(0.42, 0.8, x));
  return mix(k, vec3(0.95, 0.68, 1.0), smoothstep(0.84, 1.06, x));
}

void main() {
  vec2 p = gl_FragCoord.xy / S - C;
  // O miolo do card não tem fogo: nem calcula.
  if (box(p) < -40.0) { gl_FragColor = vec4(0.0); return; }
  float above = p.y - B.y;             // acima da borda de cima
  float out_ = abs(p.x) - B.x;         // fora da borda do lado
  float z = clamp(56.0 / H, 1.0, 2.4); // chama baixa, línguas mais finas
  float up = clamp(p.y / B.y * 0.5 + 0.5, 0.0, 1.0);
  float w = fbm(vec2(p.x * 0.018, p.y * 0.014 - T * 0.9) * z);
  vec2 q = p;
  q.x += (w - 0.5) * H * 0.45 * smoothstep(-20.0, H, above);
  float d = box(q);
  float tongues = fbm(vec2(q.x * 0.045 * z + w * 1.4, q.y * 0.017 * z - T * 1.55));
  float fine = fbm(vec2(q.x * 0.10, q.y * 0.05) * z - vec2(0.0, T * 2.6));
  float reach = mix(mix(W * 0.7, W * 1.3, up), H * 1.2, smoothstep(-min(70.0, B.y), 8.0, above));
  // Grandes ondas de fogo mais alto e mais baixo ao longo da borda.
  float swell = 0.45 + 1.0 * noise(vec2(p.x * 0.013 * z + 4.0, p.y * 0.012 * z - T * 0.7));
  float tall = reach * swell * pow(clamp(tongues * 1.75 + fine * 0.45 - 0.32, 0.0, 1.3), 1.9);
  float x = clamp(1.0 - max(d, 0.0) / max(tall, 1.2), 0.0, 1.0);
  if (d < 0.0) x *= exp(d * 0.42);
  x *= 0.62 + 0.62 * fine;
  // Some antes do fim do desenho, para não aparecer um corte reto.
  float edge = (1.0 - smoothstep(W * 0.45, W, out_)) * (1.0 - smoothstep(H * 0.7, H, above));
  float a = smoothstep(0.02, 0.30, x) * edge;
  vec3 c = ramp(x) * a;
  if (d > 0.0) {
    float glow = exp(-d / (W * 1.2)) * 0.22 * edge;
    c += ramp(0.32) * glow * (1.0 - a);
    a += glow * (1.0 - a);
  }
  // Fagulhas, só onde há altura para elas subirem.
  if (H > 30.0 && above > -4.0) {
    for (int i = 0; i < 12; i++) {
      float k = float(i), s = hash(vec2(k, 3.7)), t = T * (0.22 + 0.25 * s) + s * 7.0, life = fract(t);
      vec2 o = vec2((hash(vec2(k, mod(floor(t), 97.0))) * 2.0 - 1.0) * B.x + sin(life * 9.0 + k) * 7.0, B.y + life * H * 0.95);
      float e = smoothstep(1.9, 0.2, length(p - o)) * (1.0 - life);
      c = mix(c, ramp(0.85), e);
      a = max(a, e);
    }
  }
  gl_FragColor = vec4(min(c, vec3(a)), a);
}`;
