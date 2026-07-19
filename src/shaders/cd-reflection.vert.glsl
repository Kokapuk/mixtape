varying vec3 vWorldNormal;
varying vec3 vWorldPosition;
varying vec3 vWorldTangent;
varying vec2 vUv;

void main() {
  vec2 radial = uv * 2.0 - 1.0;
  radial /= max(length(radial), 0.0001);

  // The mesh lies in local XZ. Rotating the radial UV direction by 90 degrees
  // gives the tangent of the CD's concentric tracks.
  vec3 localTangent = vec3(-radial.y, 0.0, radial.x);
  vec4 worldPosition = modelMatrix * vec4(position, 1.0);

  vWorldPosition = worldPosition.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  vWorldTangent = normalize(mat3(modelMatrix) * localTangent);
  vUv = uv;

  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
