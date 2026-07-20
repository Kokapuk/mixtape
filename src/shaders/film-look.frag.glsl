uniform sampler2D tDiffuse;
uniform float uTime;
uniform vec2 uResolution;

varying vec2 vUv;

float hash(vec2 value) {
  return fract(sin(dot(value, vec2(127.1, 311.7))) * 43758.5453123);
}

vec3 sampleLens(vec2 uv) {
  vec2 fromCenter = uv - 0.5;
  float edge = smoothstep(0.08, 0.72, length(fromCenter));
  vec2 fringe = normalize(fromCenter + vec2(0.00001)) * (0.75 + 2.4 * edge) / uResolution;

  return vec3(
    texture2D(tDiffuse, uv + fringe).r,
    texture2D(tDiffuse, uv).g,
    texture2D(tDiffuse, uv - fringe).b
  );
}

vec3 sampleSoftFocus(vec2 uv) {
  vec2 pixel = 1.45 / uResolution;
  vec3 sharp = sampleLens(uv);
  vec3 soft = texture2D(tDiffuse, uv).rgb * 0.2;

  soft += texture2D(tDiffuse, uv + vec2(pixel.x, 0.0)).rgb * 0.12;
  soft += texture2D(tDiffuse, uv - vec2(pixel.x, 0.0)).rgb * 0.12;
  soft += texture2D(tDiffuse, uv + vec2(0.0, pixel.y)).rgb * 0.12;
  soft += texture2D(tDiffuse, uv - vec2(0.0, pixel.y)).rgb * 0.12;
  soft += texture2D(tDiffuse, uv + pixel).rgb * 0.08;
  soft += texture2D(tDiffuse, uv - pixel).rgb * 0.08;
  soft += texture2D(tDiffuse, uv + vec2(pixel.x, -pixel.y)).rgb * 0.08;
  soft += texture2D(tDiffuse, uv + vec2(-pixel.x, pixel.y)).rgb * 0.08;

  return mix(sharp, soft, 0.14);
}

vec3 sampleHalation(vec2 uv) {
  vec2 radius = 5.5 / uResolution;
  vec3 glow = vec3(0.0);

  glow += texture2D(tDiffuse, uv + vec2(radius.x, 0.0)).rgb;
  glow += texture2D(tDiffuse, uv - vec2(radius.x, 0.0)).rgb;
  glow += texture2D(tDiffuse, uv + vec2(0.0, radius.y)).rgb;
  glow += texture2D(tDiffuse, uv - vec2(0.0, radius.y)).rgb;
  glow += texture2D(tDiffuse, uv + radius * 0.72).rgb;
  glow += texture2D(tDiffuse, uv - radius * 0.72).rgb;
  glow += texture2D(tDiffuse, uv + vec2(radius.x, -radius.y) * 0.72).rgb;
  glow += texture2D(tDiffuse, uv + vec2(-radius.x, radius.y) * 0.72).rgb;
  glow *= 0.125;

  float brightness = max(max(glow.r, glow.g), glow.b);
  return glow * smoothstep(0.45, 0.92, brightness);
}

void main() {
  vec3 color = sampleSoftFocus(vUv);
  vec3 halation = sampleHalation(vUv);

  color += halation * vec3(0.18, 0.065, 0.045);

  float luminance = dot(color, vec3(0.2126, 0.7152, 0.0722));
  color = mix(vec3(luminance), color, 1.02);
  color *= mix(
    vec3(0.985, 0.995, 1.018),
    vec3(1.022, 1.0, 0.975),
    smoothstep(0.12, 0.82, luminance)
  );
  color = max(color - vec3(0.006), vec3(0.0));
  color = max((color - 0.18) * 1.1 + 0.18, vec3(0.0));

  vec2 vignettePosition = (vUv - 0.5) * vec2(1.55, 1.0);
  float vignette = 1.0 - smoothstep(0.36, 0.8, length(vignettePosition)) * 0.4;
  color *= vignette;

  vec2 leakPosition = (vUv - vec2(0.72, 1.02)) * vec2(0.72, 1.0);
  float lightLeak = exp(-dot(leakPosition, leakPosition) * 14.0);
  vec2 hotPosition = (vUv - vec2(0.78, 0.96)) * vec2(0.9, 1.35);
  float hotLeak = exp(-dot(hotPosition, hotPosition) * 60.0);
  color += vec3(1.0, 0.87, 0.91) * lightLeak * 0.065;
  color += vec3(1.0, 0.96, 0.98) * hotLeak * 0.22;

  float grain = hash(floor(gl_FragCoord.xy) + floor(uTime * 24.0) * vec2(17.0, 29.0)) - 0.5;
  float grainMask = 0.35 + 0.65 * (1.0 - abs(luminance * 2.0 - 1.0));
  color += grain * 0.018 * grainMask;

  float scanline = sin(gl_FragCoord.y * 3.14159265);
  color *= 1.0 + scanline * 0.008;

  gl_FragColor = vec4(max(color, vec3(0.0)), 1.0);
}
