
import * as THREE from "three";

import {
  createEarthSystem,
  createSatelliteSystem
} from "./earth-generator.js";

import {
  createFighterJetSystem
} from "./fighter-jet.js";

import {
  createRadarScene
} from "./radar-scene.js";

export function initializeScenes({ logEvent, getElement }) {
  const views = {};
  const systems = {};

  const displayColors = {
    airforce: 0x00ff99,
    navy: 0x00cfff,
    thermal: 0xff7733,
    robotic: 0xb58cff
  };

  function createView(id, cameraPosition) {
    const container = getElement(id);

    if (!container) {
      logEvent?.(`3D panel not found: ${id}`);
      return null;
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x020b10);

    const camera = new THREE.PerspectiveCamera(
      45,
      1,
      0.1,
      1000
    );

    camera.position.copy(cameraPosition);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true
    });

    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, 2)
    );

    renderer.setSize(
      container.clientWidth || 320,
      container.clientHeight || 240
    );

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    container.appendChild(renderer.domElement);

    scene.add(
      new THREE.AmbientLight(0xffffff, 1.5)
    );

    const keyLight = new THREE.DirectionalLight(
      0xffffff,
      2.5
    );

    keyLight.position.set(5, 8, 10);
    scene.add(keyLight);

    const fillLight = new THREE.PointLight(
      0x00aaff,
      1.5,
      50
    );

    fillLight.position.set(-6, -2, 5);
    scene.add(fillLight);

    const view = {
      container,
      scene,
      camera,
      renderer,
      controlsTarget: new THREE.Vector3(0, 0, 0)
    };

    views[id] = view;

    return view;
  }

  const earthView = createView(
    "earthScene",
    new THREE.Vector3(0, 0, 9)
  );

  if (earthView) {
    systems.earth = createEarthSystem();
    earthView.scene.add(systems.earth.group);
  }

  const satelliteView = createView(
    "satelliteScene",
    new THREE.Vector3(0, 4, 10)
  );

  if (satelliteView) {
    const satelliteEarth = createEarthSystem();
    const satellite = createSatelliteSystem();

    satelliteView.scene.add(satelliteEarth.group);
    satelliteView.scene.add(satellite.group);

    systems.satelliteEarth = satelliteEarth;
    systems.satellite = satellite;
  }

  const radarView = createView(
    "radarScene",
    new THREE.Vector3(0, 10, 0.01)
  );

  if (radarView) {
    systems.radar = createRadarScene();
    radarView.scene.add(systems.radar.group);
  }

  const aircraftView = createView(
    "aircraftScene",
    new THREE.Vector3(0, 3, 9)
  );

  if (aircraftView) {
    systems.aircraft = createFighterJetSystem();
    aircraftView.scene.add(systems.aircraft.group);
  }

  const cameraPositions = {
    left: new THREE.Vector3(-8, 3, 7),
    right: new THREE.Vector3(8, 3, 7),
    center: new THREE.Vector3(0, 3, 9)
  };

  function setCamera(target, position) {
    const view = views[`${target}Scene`];

    if (!view || !cameraPositions[position]) {
      return;
    }

    view.camera.position.copy(cameraPositions[position]);
    view.camera.lookAt(view.controlsTarget);

    logEvent?.(`${target.toUpperCase()} camera: ${position}`);
  }

  function zoom(target, direction) {
    const view = views[`${target}Scene`];

    if (!view) {
      return;
    }

    const factor = direction === "in" ? 0.85 : 1.18;

    view.camera.position.multiplyScalar(factor);

    const minimumDistance = target === "radar" ? 6 : 3;
    const maximumDistance = 35;

    const distance = view.camera.position.length();

    if (distance < minimumDistance) {
      view.camera.position.setLength(minimumDistance);
    }

    if (distance > maximumDistance) {
      view.camera.position.setLength(maximumDistance);
    }

    view.camera.lookAt(view.controlsTarget);
  }

  function setDisplayMode(mode) {
    const color = displayColors[mode];

    if (!color) {
      return;
    }

    for (const view of Object.values(views)) {
      view.scene.fog = new THREE.FogExp2(
        0x020b10,
        0.012
      );
    }

    logEvent?.(`Display mode changed: ${mode.toUpperCase()}`);
  }

  function resizeViews() {
    for (const view of Object.values(views)) {
      const width = view.container.clientWidth;
      const height = view.container.clientHeight;

      if (!width || !height) {
        continue;
      }

      view.camera.aspect = width / height;
      view.camera.updateProjectionMatrix();

      view.renderer.setSize(width, height);
    }
  }

  const resizeObserver = new ResizeObserver(resizeViews);

  for (const view of Object.values(views)) {
    resizeObserver.observe(view.container);
  }

  let previousTime = 0;

  function animate(time) {
    const delta = previousTime
      ? Math.min((time - previousTime) / 1000, 0.05)
      : 0;

    previousTime = time;

    systems.earth?.update(delta);
    systems.satelliteEarth?.update(delta);
    systems.satellite?.update(delta);
    systems.radar?.update(delta);
    systems.aircraft?.update(delta);

    for (const view of Object.values(views)) {
      view.renderer.render(view.scene, view.camera);
    }

    requestAnimationFrame(animate);
  }

  requestAnimationFrame(animate);

  logEvent?.("3D scene systems initialized");

  return {
    setCamera,
    zoom,
    setDisplayMode
  };
}
