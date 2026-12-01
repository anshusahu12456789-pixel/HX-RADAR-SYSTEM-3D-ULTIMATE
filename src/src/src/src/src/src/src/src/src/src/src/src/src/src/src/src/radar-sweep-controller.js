
import * as THREE from "three";

export function createRadarSweepController(sweepObject) {
  let angle = 0;
  let speed = 1.2;
  let direction = 1;
  let scanning = true;

  function update(delta) {
    if (!scanning) return;

    angle += speed * direction * delta;

    if (angle >= Math.PI * 2) {
      angle -= Math.PI * 2;
    }

    if (angle < 0) {
      angle += Math.PI * 2;
    }

    sweepObject.rotation.z = angle;
  }

  function setSpeed(value) {
    const nextSpeed = Number(value);

    if (!Number.isFinite(nextSpeed)) return false;

    speed = THREE.MathUtils.clamp(nextSpeed, 0, 5);
    return true;
  }

  function reverse() {
    direction *= -1;
  }

  function start() {
    scanning = true;
  }

  function stop() {
    scanning = false;
  }

  function getAngleDegrees() {
    return THREE.MathUtils.radToDeg(angle);
  }

  return {
    update,
    setSpeed,
    reverse,
    start,
    stop,
    getAngleDegrees
  };
}
