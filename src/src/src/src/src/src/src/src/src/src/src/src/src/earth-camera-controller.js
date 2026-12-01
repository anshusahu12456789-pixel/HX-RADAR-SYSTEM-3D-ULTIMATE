
import * as THREE from "three";

export function createEarthCameraController(camera) {
  const state = {
    currentPosition: camera.position.clone(),
    targetPosition: camera.position.clone(),
    currentLookAt: new THREE.Vector3(),
    targetLookAt: new THREE.Vector3(),
    zoom: 1
  };

  const baseDistance = 9;

  function setView(direction) {
    const views = {
      left: [-3.5, 1.5, 7],
      right: [3.5, 1.5, 7],
      center: [0, 1.5, 9]
    };

    const position = views[direction];

    if (!position) return false;

    state.targetPosition.set(...position);
    state.targetLookAt.set(
      direction === "left" ? -1.2 :
      direction === "right" ? 1.2 : 0,
      0,
      0
    );

    return true;
  }

  function zoomIn() {
    state.zoom = THREE.MathUtils.clamp(
      state.zoom * 1.15,
      0.6,
      2.5
    );

    state.targetPosition
      .copy(state.targetPosition)
      .normalize()
      .multiplyScalar(baseDistance / state.zoom);
  }

  function zoomOut() {
    state.zoom = THREE.MathUtils.clamp(
      state.zoom / 1.15,
      0.6,
      2.5
    );

    state.targetPosition
      .copy(state.targetPosition)
      .normalize()
      .multiplyScalar(baseDistance / state.zoom);
  }

  function update(delta) {
    const smoothing = 1 - Math.exp(-4 * delta);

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
