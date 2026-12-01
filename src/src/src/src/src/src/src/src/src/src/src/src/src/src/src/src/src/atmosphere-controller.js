
import * as THREE from "three";

export function createAtmosphereController(
  atmosphere,
  clouds = null
) {
  let targetIntensity = 1;
  let currentIntensity = 1;
  let cloudOpacity = 0.65;
  let cloudSpeed = 0.025;

  function update(delta) {
    const smoothing = 1 - Math.exp(-3 * delta);

    currentIntensity = THREE.MathUtils.lerp(
      currentIntensity,
      targetIntensity,
      smoothing
    );

    if (atmosphere.material) {
      atmosphere.material.opacity = currentIntensity;
    }

    if (clouds) {
      clouds.rotation.y += cloudSpeed * delta;

      if (clouds.material) {
        clouds.material.opacity = cloudOpacity;
      }
    }
  }

  function setIntensity(value) {
    const intensity = Number(value);

    if (!Number.isFinite(intensity)) return false;

    targetIntensity = THREE.MathUtils.clamp(
      intensity,
      0,
      2
    );

    return true;
  }

  function setCloudOpacity(value) {
    const opacity = Number(value);

    if (!Number.isFinite(opacity)) return false;

    cloudOpacity = THREE.MathUtils.clamp(opacity, 0, 1);
    return true;
  }

  function setCloudSpeed(value) {
    const speed = Number(value);

    if (!Number.isFinite(speed)) return false;

    cloudSpeed = THREE.MathUtils.clamp(speed, 0, 0.2);
    return true;
  }

  return {
    update,
    setIntensity,
    setCloudOpacity,
    setCloudSpeed
  };
}
