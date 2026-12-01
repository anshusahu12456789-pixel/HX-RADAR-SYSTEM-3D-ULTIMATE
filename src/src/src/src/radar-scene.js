
import * as THREE from "three";

export function createRadarScene() {
  const group = new THREE.Group();

  const radius = 5;
  const observations = [];

  const backgroundMaterial = new THREE.MeshBasicMaterial({
    color: 0x03130f,
    side: THREE.DoubleSide
  });

  const background = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 96),
    backgroundMaterial
  );

  background.rotation.x = -Math.PI / 2;
  group.add(background);

  const ringMaterial = new THREE.MeshBasicMaterial({
    color: 0x087f52,
    transparent: true,
    opacity: 0.75
  });

  for (let i = 1; i <= 5; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(
        radius * i / 5,
        0.018,
        8,
        120
      ),
      ringMaterial
    );

    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.025 + i * 0.002;

    group.add(ring);
  }

  // Outer radar boundary.
  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius, 0.055, 10, 128),
    new THREE.MeshBasicMaterial({
      color: 0x00ff99
    })
  );

  outerRing.rotation.x = Math.PI / 2;
  outerRing.position.y = 0.04;
  group.add(outerRing);

  // Radar grid lines.
  const gridMaterial = new THREE.LineBasicMaterial({
    color: 0x087f52,
    transparent: true,
    opacity: 0.65
  });

  for (let angle = 0; angle < 360; angle += 15) {
    const radians = THREE.MathUtils.degToRad(angle);

    const points = [
      new THREE.Vector3(0, 0.035, 0),
      new THREE.Vector3(
        Math.sin(radians) * radius,
        0.035,
        Math.cos(radians) * radius
      )
    ];

    const geometry = new THREE.BufferGeometry()
      .setFromPoints(points);

    group.add(new THREE.Line(geometry, gridMaterial));
  }

  // Rotating radar sweep.
  const sweepGroup = new THREE.Group();

  const sweepShape = new THREE.Shape();

  sweepShape.moveTo(0, 0);
  sweepShape.lineTo(0, radius);
  sweepShape.absarc(
    0,
    0,
    radius,
    Math.PI / 2,
    Math.PI / 2 - Math.PI / 3,
    true
  );
  sweepShape.lineTo(0, 0);

  const sweepGeometry = new THREE.ShapeGeometry(
    sweepShape,
    48
  );

  const sweep = new THREE.Mesh(
    sweepGeometry,
    new THREE.MeshBasicMaterial({
      color: 0x00ff77,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );

  sweep.rotation.x = -Math.PI / 2;
  sweepGroup.add(sweep);

  const beamGeometry = new THREE.BufferGeometry()
    .setFromPoints([
      new THREE.Vector3(0, 0.07, 0),
      new THREE.Vector3(0, 0.07, radius)
    ]);

  const beam = new THREE.Line(
    beamGeometry,
    new THREE.LineBasicMaterial({
      color: 0x62ffb0,
      transparent: true,
      opacity: 0.95
    })
  );

  sweepGroup.add(beam);
  group.add(sweepGroup);

  // Centre marker.
  const center = new THREE.Mesh(
    new THREE.CircleGeometry(0.12, 24),
    new THREE.MeshBasicMaterial({
      color: 0x00ff99
    })
  );

  center.rotation.x = -Math.PI / 2;
  center.position.y = 0.08;
  group.add(center);

  // Add an observation from a real sensor reading.
  function addObservation(angleDegrees, distance) {
    if (
      !Number.isFinite(angleDegrees) ||
      !Number.isFinite(distance) ||
      distance < 0 ||
      distance > radius
    ) {
      return;
    }

    const angle = THREE.MathUtils.degToRad(angleDegrees);

    const marker = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 12, 12),
      new THREE.MeshBasicMaterial({
        color: 0x65ffb0
      })
    );

    marker.position.set(
      Math.sin(angle) * distance,
      0.12,
      Math.cos(angle) * distance
    );

    group.add(marker);
    observations.push(marker);

    if (observations.length > 50) {
      const oldest = observations.shift();
      group.remove(oldest);
      oldest.geometry.dispose();
      oldest.material.dispose();
    }
  }

  function clearObservations() {
    for (const marker of observations) {
      group.remove(marker);
      marker.geometry.dispose();
      marker.material.dispose();
    }

    observations.length = 0;
  }

  function update(delta) {
    sweepGroup.rotation.y -= delta * 0.8;
  }

  return {
    group,
    sweepGroup,
    update,
    addObservation,
    clearObservations
  };
    }
