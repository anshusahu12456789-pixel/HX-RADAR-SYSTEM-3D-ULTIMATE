
import * as THREE from "three";

export function createCameraController(camera, target = new THREE.Vector3()) {
  const state = {
    currentPosition: camera.position.clone(),
    targetPosition: camera.position.clone(),
    currentLookAt: target.clone(),
    targetLookAt: target.clone(),
    zoom: 1
  };

  const directions = {
    left: -1,
    right: 1,
    center: 0
  };

  function setView(direction) {
    if (!(direction in directions)) return;

    const horizontal = directions[direction];
    const distance = 9;

    state.targetPosition.set(
      horizontal * distance * 0.65,
      direction === "center" ? 3 : 3.5,
      Math.sqrt(distance * distance -
        Math.pow(horizontal * distance * 0.65, 2))
    );

    state.targetLookAt.set(0, 0, 0);
  }

  function zoomIn() {
    state.zoom = THREE.MathUtils.clamp(
      state.zoom * 1.15,
      0.5,
      3
    );

    state.targetPosition.copy(
      state.targetPosition.clone().normalize().multiplyScalar(
        9 / state.zoom
      )
    );
  }

  function zoomOut() {
    state.zoom = THREE.MathUtils.clamp(
      state.zoom / 1.15,
      0.5,
      3
    );

    state.targetPosition.copy(
      state.targetPosition.clone().normalize().multiplyScalar(
        9 / state.zoom
      )
    );
  }

  function update(delta) {
    const smoothing = 1 - Math.exp(-5 * delta);

    state.currentPosition.lerp(
      state.targetPosition,
      smoothing
    );

    state.currentLookAt.lerp(
      state.targetLookAt,
      smoothing
    );

    camera.position.copy(state.currentPosition);
    camera.lookAt(state.currentLookAt);
  }

  return {
    setView,
    zoomIn,
    zoomOut,
    update
  };
}
