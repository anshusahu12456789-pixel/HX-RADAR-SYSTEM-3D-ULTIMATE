
import * as THREE from "three";

export function createAircraftController(aircraftGroup) {
  const state = {
    targetHeading: 0,
    currentHeading: 0,
    rotationSpeed: 0.35,
    turnLimit: THREE.MathUtils.degToRad(35)
  };

  function turnLeft() {
    state.targetHeading = state.turnLimit;
  }

  function turnRight() {
    state.targetHeading = -state.turnLimit;
  }

  function center() {
    state.targetHeading = 0;
  }

  function update(delta) {
    const smoothing = 1 - Math.exp(-4 * delta);

    state.currentHeading = THREE.MathUtils.lerp(
      state.currentHeading,
      state.targetHeading,
      smoothing
    );

    aircraftGroup.rotation.y = state.currentHeading;

    // Continuous animation around the aircraft's vertical axis.
    aircraftGroup.rotation.y += state.rotationSpeed * delta;
  }

  return {
    turnLeft,
    turnRight,
    center,
    update
  };
}
