
import * as THREE from "three";

export function createSatelliteOrbitController(satelliteGroup) {
  let angle = 0;
  let orbitSpeed = 0.35;
  let orbitRadius = 4.5;
  let orbitHeight = 1.2;
  let paused = false;

  function update(delta) {
    if (paused) return;

    angle += orbitSpeed * delta;

    satelliteGroup.position.set(
      Math.cos(angle) * orbitRadius,
      Math.sin(angle * 0.5) * orbitHeight,
      Math.sin(angle) * orbitRadius
    );

    satelliteGroup.rotation.y = -angle;
    satelliteGroup.rotation.z = Math.sin(angle) * 0.08;
  }

  function setSpeed(speed) {
    const value = Number(speed);

    if (!Number.isFinite(value)) return false;

    orbitSpeed = THREE.MathUtils.clamp(value, 0, 2);
    return true;
  }

  function setOrbitRadius(radius) {
    const value = Number(radius);

    if (!Number.isFinite(value)) return false;

    orbitRadius = THREE.MathUtils.clamp(value, 2, 10);
    return true;
  }

  function pause() {
    paused = true;
  }

  function resume() {
    paused = false;
  }

  return {
    update,
    setSpeed,
    setOrbitRadius,
    pause,
    resume
  };
}
  
