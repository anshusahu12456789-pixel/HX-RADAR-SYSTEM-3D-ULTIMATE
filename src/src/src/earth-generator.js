
import * as THREE from "three";

function createEarthTexture() {
  const width = 2048;
  const height = 1024;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");

  const oceanGradient = context.createLinearGradient(0, 0, 0, height);
  oceanGradient.addColorStop(0, "#071e45");
  oceanGradient.addColorStop(0.5, "#0878a5");
  oceanGradient.addColorStop(1, "#061c40");

  context.fillStyle = oceanGradient;
  context.fillRect(0, 0, width, height);

  const continents = [
    [
      [0.08, 0.23], [0.13, 0.15], [0.19, 0.18],
      [0.22, 0.27], [0.20, 0.38], [0.17, 0.45],
      [0.16, 0.57], [0.13, 0.65], [0.11, 0.54],
      [0.10, 0.43]
    ],
    [
      [0.20, 0.58], [0.24, 0.62], [0.25, 0.73],
      [0.23, 0.86], [0.21, 0.94], [0.19, 0.80],
      [0.18, 0.68]
    ],
    [
      [0.40, 0.20], [0.45, 0.14], [0.51, 0.18],
      [0.55, 0.24], [0.53, 0.34], [0.49, 0.40],
      [0.45, 0.37], [0.42, 0.30]
    ],
    [
      [0.47, 0.43], [0.52, 0.42], [0.55, 0.52],
      [0.53, 0.65], [0.50, 0.78], [0.47, 0.70],
      [0.45, 0.56]
    ],
    [
      [0.59, 0.24], [0.67, 0.18], [0.75, 0.22],
      [0.82, 0.30], [0.79, 0.40], [0.72, 0.43],
      [0.67, 0.36], [0.62, 0.34]
    ],
    [
      [0.77, 0.49], [0.83, 0.48], [0.86, 0.58],
      [0.82, 0.72], [0.79, 0.79], [0.76, 0.65]
    ],
    [
      [0.89, 0.17], [0.95, 0.20], [0.96, 0.27],
      [0.91, 0.31], [0.87, 0.25]
    ]
  ];

  context.fillStyle = "#438c62";
  context.strokeStyle = "#8fcf83";
  context.lineWidth = 5;

  for (const shape of continents) {
    context.beginPath();

    shape.forEach(([x, y], index) => {
      const px = x * width;
      const py = y * height;

      if (index === 0) {
        context.moveTo(px, py);
      } else {
        context.lineTo(px, py);
      }
    });

    context.closePath();
    context.fill();
    context.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  return texture;
}

function createSatellite() {
  const satellite = new THREE.Group();

  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: 0xb7c5d1,
    metalness: 0.8,
    roughness: 0.32
  });

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.65, 0.8),
    bodyMaterial
  );

  satellite.add(body);

  const goldMaterial = new THREE.MeshStandardMaterial({
    color: 0xd4a84f,
    metalness: 0.7,
    roughness: 0.45
  });

  const antenna = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.9, 16),
    goldMaterial
  );

  antenna.rotation.z = Math.PI / 2;
  antenna.position.z = -0.55;
  satellite.add(antenna);

  const panelMaterial = new THREE.MeshStandardMaterial({
    color: 0x124e8d,
    metalness: 0.45,
    roughness: 0.38,
    side: THREE.DoubleSide
  });

  for (const side of [-1, 1]) {
    const panelGroup = new THREE.Group();

    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.75, 0.035),
      panelMaterial
    );

    panel.position.x = side * 0.95;
    panelGroup.add(panel);

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, 0.8, 0.025),
      goldMaterial
    );

    frame.position.x = side * 0.95;
    frame.position.z = -0.025;
    panelGroup.add(frame);

    for (let i = 0; i < 5; i++) {
      const line = new THREE.Mesh(
        new THREE.BoxGeometry(0.018, 0.75, 0.012),
        goldMaterial
      );

      line.position.x = side * 0.95 - 0.6 + i * 0.3;
      line.position.z = 0.025;
      panelGroup.add(line);
    }

    satellite.add(panelGroup);
  }

  return satellite;
}

function createAtmosphere(radius) {
  const material = new THREE.MeshBasicMaterial({
    color: 0x39baff,
    transparent: true,
    opacity: 0.17,
    side: THREE.BackSide
  });

  const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.06, 64, 64),
    material
  );

  return atmosphere;
}

function createCloudLayer(radius) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;

  const context = canvas.getContext("2d");
  context.clearRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < 650; i++) {
    const x = Math.random() * canvas.width;
    const y = Math.random() * canvas.height;
    const width = 12 + Math.random() * 55;
    const height = 2 + Math.random() * 9;

    context.fillStyle = `rgba(235,245,255,${0.025 + Math.random() * 0.08})`;
    context.beginPath();
    context.ellipse(x, y, width, height, Math.random(), 0, Math.PI * 2);
    context.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);

  const clouds = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.012, 64, 64),
    new THREE.MeshStandardMaterial({
      map: texture,
      transparent: true,
      opacity: 0.55,
      depthWrite: false
    })
  );

  return clouds;
}

export function createEarthSystem() {
  const group = new THREE.Group();

  const radius = 3;

  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 96, 96),
    new THREE.MeshStandardMaterial({
      map: createEarthTexture(),
      roughness: 0.9,
      metalness: 0.05
    })
  );

  group.add(earth);

  const clouds = createCloudLayer(radius);
  group.add(clouds);

  const atmosphere = createAtmosphere(radius);
  group.add(atmosphere);

  return {
    group,
    earth,
    clouds,
    atmosphere,
    update(delta) {
      earth.rotation.y += delta * 0.08;
      clouds.rotation.y += delta * 0.095;
    }
  };
}

export function createSatelliteSystem() {
  const group = new THREE.Group();
  const satellite = createSatellite();

  group.add(satellite);

  return {
    group,
    satellite,
    angle: 0,
    update(delta) {
      this.angle += delta * 0.55;

      const orbitRadius = 4.4;

      satellite.position.set(
        Math.cos(this.angle) * orbitRadius,
        Math.sin(this.angle * 0.45) * 0.7,
        Math.sin(this.angle) * orbitRadius
      );

      satellite.rotation.y += delta * 0.7;
      satellite.rotation.x += delta * 0.18;
    }
  };
        }
    
