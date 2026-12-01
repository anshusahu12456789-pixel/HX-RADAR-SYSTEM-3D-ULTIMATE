
import * as THREE from "three";

function createMaterial(color, metalness = 0.5, roughness = 0.4) {
  return new THREE.MeshStandardMaterial({
    color,
    metalness,
    roughness
  });
}

function createAircraftWing(points, material) {
  const shape = new THREE.Shape();

  shape.moveTo(points[0][0], points[0][1]);

  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i][0], points[i][1]);
  }

  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.025,
    bevelThickness: 0.025
  });

  geometry.rotateX(-Math.PI / 2);

  return new THREE.Mesh(geometry, material);
}

export function createFighterJetSystem() {
  const group = new THREE.Group();
  const aircraft = new THREE.Group();

  const bodyMaterial = createMaterial(0x687783, 0.75, 0.3);
  const darkMaterial = createMaterial(0x202d38, 0.65, 0.35);
  const canopyMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x164e70,
    metalness: 0.65,
    roughness: 0.12,
    transparent: true,
    opacity: 0.88,
    clearcoat: 1
  });
  const engineMaterial = createMaterial(0x151b22, 0.85, 0.25);
  const detailMaterial = createMaterial(0xaebbc4, 0.7, 0.3);

  // Main aircraft fuselage.
  const fuselageGeometry = new THREE.CylinderGeometry(
    0.27,
    0.39,
    3.5,
    20
  );

  fuselageGeometry.rotateX(Math.PI / 2);

  const fuselage = new THREE.Mesh(
    fuselageGeometry,
    bodyMaterial
  );

  aircraft.add(fuselage);

  // Pointed front nose.
  const noseGeometry = new THREE.ConeGeometry(
    0.27,
    1.15,
    20
  );

  noseGeometry.rotateX(-Math.PI / 2);

  const nose = new THREE.Mesh(
    noseGeometry,
    bodyMaterial
  );

  nose.position.z = 2.28;
  aircraft.add(nose);

  // Cockpit canopy.
  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 24, 16),
    canopyMaterial
  );

  canopy.scale.set(0.78, 0.52, 1.35);
  canopy.position.set(0, 0.31, 0.85);
  aircraft.add(canopy);

  // Canopy frame.
  const canopyFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.035, 0.035, 0.78),
    darkMaterial
  );

  canopyFrame.position.set(0, 0.48, 0.83);
  aircraft.add(canopyFrame);

  // Swept left and right wings.
  const wingPoints = [
    [0.28, 0.55],
    [2.65, -0.65],
    [2.95, -1.25],
    [1.05, -0.95],
    [0.28, -0.35]
  ];

  const leftWing = createAircraftWing(
    wingPoints,
    bodyMaterial
  );

  leftWing.position.y = -0.08;
  aircraft.add(leftWing);

  const rightWing = createAircraftWing(
    wingPoints.map(([x, z]) => [-x, z]),
    bodyMaterial
  );

  rightWing.position.y = -0.08;
  aircraft.add(rightWing);

  // Rear horizontal stabilizers.
  const stabilizerPoints = [
    [0.2, 0.1],
    [1.15, -0.35],
    [1.35, -0.72],
    [0.3, -0.52]
  ];

  const leftStabilizer = createAircraftWing(
    stabilizerPoints,
    darkMaterial
  );

  leftStabilizer.position.set(0, 0.02, -1.25);
  aircraft.add(leftStabilizer);

  const rightStabilizer = createAircraftWing(
    stabilizerPoints.map(([x, z]) => [-x, z]),
    darkMaterial
  );

  rightStabilizer.position.set(0, 0.02, -1.25);
  aircraft.add(rightStabilizer);

  // Twin vertical tail fins.
  for (const side of [-1, 1]) {
    const fin = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.78, 0.72),
      bodyMaterial
    );

    fin.position.set(side * 0.34, 0.43, -1.28);
    fin.rotation.z = side * -0.12;
    fin.rotation.x = -0.12;

    aircraft.add(fin);
  }

  // Twin engine exhausts.
  for (const side of [-1, 1]) {
    const exhaust = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.23, 0.7, 20),
      engineMaterial
    );

    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(side * 0.22, -0.04, -1.85);
    aircraft.add(exhaust);

    const exhaustRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.19, 0.035, 8, 24),
      detailMaterial
    );

    exhaustRing.position.set(
      side * 0.22,
      -0.04,
      -2.21
    );

    aircraft.add(exhaustRing);
  }

  // Small surface details.
  const centerLine = new THREE.Mesh(
    new THREE.BoxGeometry(0.025, 0.025, 2.2),
    detailMaterial
  );

  centerLine.position.set(0, 0.28, -0.15);
  aircraft.add(centerLine);

  group.add(aircraft);

  // Position the model for a clear 3D viewing angle.
  aircraft.rotation.y = Math.PI / 5;
  aircraft.rotation.x = -0.08;
  aircraft.scale.setScalar(1);

  function update(delta) {
    aircraft.rotation.y += delta * 0.35;
  }

  return {
    group,
    aircraft,
    update
  };
}
