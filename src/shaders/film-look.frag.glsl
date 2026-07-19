uniform sampler2D tDiffuse;
uniform float uTime;
uniform vec2 uTexelSize;
uniform float uSoftness;
uniform float uSoftMix;

varying vec2 vUv;

float random(vec2 coordinate) {
  return fract(sin(dot(coordinate, vec2(12.9898, 78.233))) * 43758.5453);
}

vec3 sampleChromaticAberration(vec2 uv) {
  vec2 fromCenter = uv - 0.5;
  float edge = smoothstep(0.05, 0.72, length(fromCenter));
  vec2 fringe = fromCenter * edge * 0.0042;

  return vec3(
    texture2D(tDiffuse, uv + fringe).r,
    texture2D(tDiffuse, uv).g,
    texture2D(tDiffuse, uv - fringe).b
  );
}

vec3 sampleSoftFocus(vec2 uv) {
  vec2 radius = uTexelSize * uSoftness;
  vec3 sharp = sampleChromaticAberration(uv);
  vec3 softened = texture2D(tDiffuse, uv).rgb * 0.2;

  softened += texture2D(tDiffuse, uv + vec2(radius.x, 0.0)).rgb * 0.12;
  softened += texture2D(tDiffuse, uv - vec2(radius.x, 0.0)).rgb * 0.12;
  softened += texture2D(tDiffuse, uv + vec2(0.0, radius.y)).rgb * 0.12;
  softened += texture2D(tDiffuse, uv - vec2(0.0, radius.y)).rgb * 0.12;
  softened += texture2D(tDiffuse, uv + radius).rgb * 0.08;
  softened += texture2D(tDiffuse, uv - radius).rgb * 0.08;
  softened += texture2D(tDiffuse, uv + vec2(radius.x, -radius.y)).rgb * 0.08;
  softened += texture2D(tDiffuse, uv + vec2(-radius.x, radius.y)).rgb * 0.08;

  float highlights = smoothstep(0.55, 1.0, dot(sharp, vec3(0.2126, 0.7152, 0.0722)));
  return mix(sharp, softened, min(uSoftMix + highlights * 0.16, 1.0));
}

vec3 applyLevelsAndContrast(vec3 color) {
  color = clamp((color - 0.018) / (0.975 - 0.018), 0.0, 1.0);
  color = smoothstep(vec3(0.0), vec3(1.0), color);
  return clamp((color - 0.5) * 1.11 + 0.5, 0.0, 1.0);
}

vec3 applySplitToning(vec3 color, float luminance) {
  float highlight = smoothstep(0.42, 1.0, luminance);
  float shadow = 1.0 - smoothstep(0.0, 0.46, luminance);

  color *= mix(vec3(1.0), vec3(1.055, 0.99, 0.91), highlight);
  return color + shadow * vec3(0.009, 0.001, 0.006);
}

vec3 addLensFlare(vec3 color, vec2 uv) {
  vec2 flareOffset = (uv - vec2(0.7, 0.76)) * vec2(0.78, 1.0);
  float flare = exp(-dot(flareOffset, flareOffset) * 13.0);
  float flareCore = exp(-dot(flareOffset, flareOffset) * 58.0);
  return color + vec3(1.0, 0.84, 0.77) * (flare * 0.1 + flareCore * 0.12);
}

vec3 applyFilmTexture(vec3 color, vec2 fromCenter, float luminance) {
  float vignette = 1.0 - smoothstep(0.3, 0.76, length(fromCenter)) * 0.55;
  color *= vignette;

  float grain = random(gl_FragCoord.xy + vec2(uTime * 83.17, -uTime * 47.31)) - 0.5;
  float grainMask = 0.3 + 0.7 * (1.0 - abs(luminance * 2.0 - 1.0));
  color += grain * 0.032 * grainMask;

  float scanline = sin(gl_FragCoord.y * 1.55) * 0.5 + 0.5;
  return color * (0.988 + scanline * 0.012);
}

void main() {
  vec2 fromCenter = vUv - 0.5;
  vec3 color = sampleSoftFocus(vUv);

  color = applyLevelsAndContrast(color);

  float luminance = dot(color, vec3(0.2126, 0.7152, 0.0722));
  color = mix(vec3(luminance), color, 0.9);
  color = applySplitToning(color, luminance);
  color = addLensFlare(color, vUv);
  color = applyFilmTexture(color, fromCenter, luminance);

  gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}
