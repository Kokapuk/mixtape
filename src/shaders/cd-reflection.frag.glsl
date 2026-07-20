uniform vec3 uDiffractionDirection;
uniform vec3 uKeyPosition;
uniform vec3 uKeyColor;
uniform vec3 uFillPosition;
uniform vec3 uFillColor;
uniform vec3 uRimPosition;
uniform vec3 uRimColor;
uniform float uGratingDistance;
uniform float uStrength;
uniform float uBaseReflectionStrength;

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

float reflectedLight(
  vec3 normal,
  vec3 tangent,
  vec3 worldPosition,
  vec3 viewDirection,
  vec3 lightPosition,
  float normalPower,
  float groovePower
) {
  vec3 lightDirection = normalize(lightPosition - worldPosition);
  float lightFacing = max(dot(normal, lightDirection), 0.0);
  vec3 halfDirection = normalize(lightDirection + viewDirection);
  float broadHighlight = pow(max(dot(normal, halfDirection), 0.0), normalPower);
  float grooveAlignment = 1.0 - abs(dot(tangent, halfDirection));
  float radialHighlight =
    pow(max(grooveAlignment, 0.0), groovePower) *
    pow(max(dot(normal, halfDirection), 0.0), 7.0);

  return (0.34 * broadHighlight + 1.9 * radialHighlight) * lightFacing;
}

void main() {
  vec3 normal = normalize(vWorldNormal);
  normal = gl_FrontFacing ? normal : -normal;

  vec3 tangent = normalize(vWorldTangent);
  vec3 diffractionDirection = normalize(uDiffractionDirection);
  vec3 viewDirection = normalize(cameraPosition - vWorldPosition);

  // Diffraction grating equation from the article:
  // wavelength = abs(dot(L, T) - dot(V, T)) * distance / order.
  // The diffraction direction is deliberately independent from the scene
  // lights, so the rainbow remains art-directable as those lights move.
  float gratingAngle =
    abs(dot(diffractionDirection, tangent) - dot(viewDirection, tangent));
  vec3 diffraction = vec3(0.0);

  for (int order = 1; order <= 6; order++) {
    float wavelength = gratingAngle * uGratingDistance / float(order);
    float visible = step(400.0, wavelength) * step(wavelength, 700.0);
    float orderStrength = 1.0 / pow(float(order), 0.55);
    diffraction = max(
      diffraction,
      spectralZucconi6(wavelength) * visible * orderStrength
    );
  }

  diffraction = pow(clamp(diffraction, 0.0, 1.0), vec3(1.28));
  float diffractionWhite = min(diffraction.r, min(diffraction.g, diffraction.b));
  diffraction = max(diffraction - vec3(diffractionWhite * 0.5), vec3(0.0));
  float viewFacing = abs(dot(normal, viewDirection));
  float fresnel = pow(1.0 - viewFacing, 2.0);
  vec3 diffractionHalfDirection = normalize(diffractionDirection + viewDirection);
  float diffractionLobe =
    pow(1.0 - abs(dot(tangent, diffractionHalfDirection)), 5.0);
  float visibility =
    mix(0.68, 1.0, pow(fresnel, 0.65)) * mix(0.75, 1.35, diffractionLobe);

  // Fine concentric tracks keep the broad highlights from looking perfectly
  // smooth and make the silver layer read as a physical disc surface.
  float radius = length(vUv * 2.0 - 1.0);
  float grooves = 0.88 + 0.12 * sin(radius * 520.0);

  float keyReflection = reflectedLight(
    normal,
    tangent,
    vWorldPosition,
    viewDirection,
    uKeyPosition,
    22.0,
    10.0
  );
  float fillReflection = reflectedLight(
    normal,
    tangent,
    vWorldPosition,
    viewDirection,
    uFillPosition,
    17.0,
    9.0
  );
  float rimReflection = reflectedLight(
    normal,
    tangent,
    vWorldPosition,
    viewDirection,
    uRimPosition,
    26.0,
    12.0
  );

  vec3 silverReflection = (
    uKeyColor * keyReflection * 1.35 +
    uFillColor * fillReflection * 0.5 +
    uRimColor * rimReflection * 0.42 +
    vec3(0.82, 0.9, 1.0) * fresnel * 0.1
  ) * grooves * uBaseReflectionStrength;

  vec3 rainbowReflection = diffraction * uStrength * visibility * grooves;

  // This mesh is an additive reflection layer. It must never cover or darken
  // the printed metallic disc below it.
  gl_FragColor = vec4(silverReflection + rainbowReflection, 1.0);

  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
