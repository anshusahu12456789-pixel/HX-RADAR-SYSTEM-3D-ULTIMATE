
import * as THREE from "three";

const LIGHT_PRESETS = {
  airforce: {
    ambient: 0x8ebda0,
    directional: 0xc8ffdf,
    accent: 0x39ff88
  },

  navy: {
    ambient: 0x668dbb,
    directional: 0xb6dcff,
    accent: 0x35baff
  },

  thermal: {
    ambient: 0xb87948,
    directional: 0xffd2a0,
    accent: 0xff8a32
  },

  robotic: {
    ambient: 0x6aabb8,
    directional: 0xc0fbff,
    accent: 0x35f5ff
  }
};

export function createSceneLighting(scene) {
  const ambient = new THREE.AmbientLight(0xffffff, 1.2);

  const directional = new THREE.DirectionalLight(
    0xffffff,
    2.0
  );

  directional.position.set(5, 8, 6);

  const accent = new THREE.PointLight(
    0x39ff88,
    1.5,
    30
  );

  accent.position.set(-5, 3, -4);

  scene.add(ambient);
  scene.add(directional);
  scene.add(accent);

  function setMode(mode) {
    const preset = LIGHT_PRESETS[mode];

    if (!preset) return false;

    ambient.color.setHex(preset.ambient);
    directional.color.setHex(preset.directional);
    accent.color.setHex(preset.accent);

    return true;
  }

  function setBrightness(value) {
    const brightness = Number(value);

    if (!Number.isFinite(brightness)) return false;

    const level = THREE.MathUtils.clamp(brightness, 0, 2);

    ambient.intensity = 1.2 * level;
    directional.intensity = 2.0 * level;
    accent.intensity = 1.5 * level;

    return true;
  }

  function dispose() {
    scene.remove(ambient, directional, accent);
    ambient.dispose();
    directional.dispose();
    accent.dispose();
  }

  return {
    ambient,
    directional,
    accent,
    setMode,
    setBrightness,
    dispose
  };
}
