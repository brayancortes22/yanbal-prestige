export const GOLD_DUST_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uScroll;
  uniform vec2 uMouse;
  uniform float uReducedMotion;
  uniform float uPixelRatio;
  uniform float uPointCap;

  attribute float aScale;
  attribute float aSeed;

  varying float vAlpha;
  varying float vWarmth;

  void main() {
    vec3 pos = position;
    float t = uTime * (1.0 - uReducedMotion * 0.85);

    // Flotación orgánica continua + deriva suave al scroll
    pos.y += sin(t * 0.45 + aSeed * 6.2831) * 0.24 - uScroll * (0.28 + aSeed * 0.35);
    pos.y = mod(pos.y + 4.0, 8.0) - 4.0;
    pos.x += cos(t * 0.32 + aSeed * 9.1) * 0.18 + uMouse.x * (0.22 * aSeed);
    pos.y += uMouse.y * (-0.18 * aSeed);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float depthFade = clamp(1.0 / max(-mvPosition.z * 0.22, 0.75), 0.35, 1.25);
    gl_PointSize = clamp(aScale * 20.0 * uPixelRatio * depthFade, 2.0, uPointCap);

    float twinkle = 0.68 + 0.32 * sin(t * 1.4 + aSeed * 18.0);
    vAlpha = twinkle * (0.35 + aSeed * 0.55);
    vWarmth = aSeed;
  }
`;

export const GOLD_DUST_FRAGMENT = /* glsl */ `
  uniform float uDarkFactor;

  varying float vAlpha;
  varying float vWarmth;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float dist = length(uv);
    if (dist > 0.5) discard;

    float soft = pow(1.0 - dist * 2.0, 2.2);

    // En modo claro: oro champán y durazno luminoso; en banda oscura: polvo áureo intenso
    vec3 apricot = vec3(0.91, 0.365, 0.212);   // #E85D36
    vec3 gold = vec3(0.84, 0.66, 0.28);        // #D6A847
    vec3 champagne = vec3(0.98, 0.90, 0.70);   // #FAE6B3

    vec3 tint = mix(apricot, gold, smoothstep(0.2, 0.8, vWarmth));
    vec3 finalCol = mix(tint, champagne, uDarkFactor * 0.55);

    float intensity = mix(0.45, 0.85, uDarkFactor);
    gl_FragColor = vec4(finalCol, soft * vAlpha * intensity);
  }
`;
