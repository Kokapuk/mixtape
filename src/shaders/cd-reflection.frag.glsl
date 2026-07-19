uniform vec3 uLightDirection;
uniform float uGratingDistance;
uniform float uStrength;
uniform float uBaseReflectionStrength;
uniform float uBaseOpacity;

varying vec3 vWorldNormal;
varying vec3 vWorldPosition;
varying vec3 vWorldTangent;
varying vec2 vUv;

vec3 bump3y(vec3 x, vec3 yOffset) {
  vec3 y = 1.0 - x * x;
  return clamp(y - yOffset, 0.0, 1.0);
}

// Alan Zucconi's six-bump approximation of visible wavelengths.
vec3 spectralZucconi6(float wavelength) {
  float x = clamp((wavelength - 400.0) / 300.0, 0.0, 1.0);
  const vec3 c1 = vec3(3.54585104, 2.93225262, 2.41593945);
  const vec3 x1 = vec3(0.69549072, 0.49228336, 0.27699880);
  const vec3 y1 = vec3(0.02312639, 0.15225084, 0.52607955);
  const vec3 c2 = vec3(3.90307140, 3.21182957, 3.96587128);
  const vec3 x2 = vec3(0.11748627, 0.86755042, 0.66077860);
  const vec3 y2 = vec3(0.84897130, 0.88445281, 0.73949448);

  return bump3y(c1 * (x - x1), y1) + bump3y(c2 * (x - x2), y2);
}

void main() {
  vec3 normal = normalize(vWorldNormal);
  normal = gl_FrontFacing ? normal : -normal;

  vec3 tangent = normalize(vWorldTangent);
  vec3 lightDirection = normalize(uLightDirection);
  vec3 viewDirection = normalize(cameraPosition - vWorldPosition);

  // Diffraction grating equation from the article:
  // wavelength = abs(dot(L, T) - dot(V, T)) * distance / order.
  float gratingAngle = abs(dot(lightDirection, tangent) - dot(viewDirection, tangent));
  vec3 diffraction = vec3(0.0);

  for (int order = 1; order <= 8; order++) {
    float wavelength = gratingAngle * uGratingDistance / float(order);
    float visible = step(400.0, wavelength) * step(wavelength, 700.0);
    diffraction += spectralZucconi6(wavelength) * visible;
  }

  diffraction = clamp(diffraction, 0.0, 1.0);
  float lightFacing = max(dot(normal, lightDirection), 0.0);
  float viewFacing = abs(dot(normal, viewDirection));
  float fresnel = pow(1.0 - viewFacing, 2.0);
  float visibility = smoothstep(0.02, 0.35, lightFacing) * mix(0.4, 1.0, fresnel);

  // CD grooves stretch the reflection into a pair of radial highlights.
  vec3 halfDirection = normalize(lightDirection + viewDirection);
  float normalSpecular = pow(max(dot(normal, halfDirection), 0.0), 6.0);
  float grooveAlignment = 1.0 - abs(dot(tangent, halfDirection));
  float anisotropicHighlight = pow(max(grooveAlignment, 0.0), 6.0) * normalSpecular;

  // Fine concentric tracks keep the broad highlights from looking perfectly
  // smooth and make the silver layer read as a physical disc surface.
  float radius = length(vUv * 2.0 - 1.0);
  float grooves = 0.92 + 0.08 * sin(radius * 520.0);

  float silverAmount =
    0.035 * lightFacing +
    0.22 * fresnel +
    2.4 * anisotropicHighlight * lightFacing;
  vec3 silverReflection =
    vec3(1.0, 0.96, 0.9) * silverAmount * grooves * uBaseReflectionStrength;

  vec3 rainbowReflection = diffraction * uStrength * visibility * grooves;

  // Alpha stores transmission for the custom blend mode below. This lets the
  // layer darken/cover the print while RGB adds silver and rainbow reflections:
  // result = reflection + underlyingColor * transmission.
  float reflectionDensity = clamp(fresnel + 0.35 * anisotropicHighlight, 0.0, 1.0);
  float coverage = uBaseOpacity * mix(0.7, 1.0, reflectionDensity);
  float transmission = 1.0 - clamp(coverage, 0.0, 0.9);

  gl_FragColor = vec4(silverReflection + rainbowReflection, transmission);

  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
