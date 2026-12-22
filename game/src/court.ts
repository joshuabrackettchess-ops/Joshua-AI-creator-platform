import * as THREE from "three";
import {
  COURT_LENGTH,
  COURT_WIDTH,
  HALF_LENGTH,
  HALF_WIDTH,
  HOOP_INSET,
  KEY_DEPTH,
  KEY_WIDTH,
  RIM_HEIGHT,
  RIM_RADIUS,
  THREE_RADIUS,
} from "./constants";

export type Hoop = {
  team: "home" | "away";
  group: THREE.Group;
  position: THREE.Vector3;
  rim: THREE.Mesh;
  net: THREE.LineSegments;
};

export type Arena = {
  hoops: { home: Hoop; away: Hoop };
  setBoard: (home: number, away: number, clock: string, shot: number, period: string) => void;
  pulseNet: (attacking: "home" | "away") => void;
  updateNets: (dt: number) => void;
};

function courtTexture(): THREE.CanvasTexture {
  const w = 1536;
  const h = 2880;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not draw the court.");

  for (let y = 0; y < h; y += 1) {
    const plank = Math.floor(y / 18);
    const tone = 176 + (plank % 3) * 8 + Math.sin(y * 0.11) * 5;
    ctx.fillStyle = `rgb(${tone + 32}, ${tone - 8}, ${tone - 58})`;
    ctx.fillRect(0, y, w, 1);
  }
  ctx.strokeStyle = "rgba(92, 52, 22, 0.18)";
  for (let y = 0; y < h; y += 18) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  for (let x = 0; x < w; x += 96) {
    ctx.strokeStyle = "rgba(92, 52, 22, 0.08)";
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }

  const toX = (x: number) => ((x + HALF_WIDTH) / COURT_WIDTH) * w;
  const toY = (z: number) => ((HALF_LENGTH - z) / COURT_LENGTH) * h;
  const sx = w / COURT_WIDTH;
  const sy = h / COURT_LENGTH;

  ctx.strokeStyle = "#f7f1e4";
  ctx.lineWidth = 8;
  ctx.strokeRect(toX(-HALF_WIDTH) + 14, toY(HALF_LENGTH) + 14, w - 28, h - 28);

  ctx.beginPath();
  ctx.moveTo(toX(-HALF_WIDTH), toY(0));
  ctx.lineTo(toX(HALF_WIDTH), toY(0));
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(toX(0), toY(0), 1.8 * sx, 1.8 * sy, 0, 0, Math.PI * 2);
  ctx.stroke();

  const paint = (attackPositive: boolean) => {
    const hoopZ = attackPositive ? HALF_LENGTH - HOOP_INSET : -(HALF_LENGTH - HOOP_INSET);
    const baseline = attackPositive ? HALF_LENGTH : -HALF_LENGTH;
    const keyNear = hoopZ + (attackPositive ? -KEY_DEPTH : KEY_DEPTH);
    const top = Math.min(toY(baseline), toY(keyNear));
    const height = Math.abs(toY(baseline) - toY(keyNear));
    ctx.fillStyle = attackPositive ? "#1d7f7a" : "#b8432a";
    ctx.fillRect(toX(-KEY_WIDTH / 2), top, KEY_WIDTH * sx, height);
    ctx.strokeStyle = "#f7f1e4";
    ctx.lineWidth = 8;
    ctx.strokeRect(toX(-KEY_WIDTH / 2), top, KEY_WIDTH * sx, height);

    ctx.beginPath();
    ctx.ellipse(toX(0), toY(keyNear), 1.8 * sx, 1.8 * sy, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(toX(0), toY(hoopZ), 1.25 * sx, 1.25 * sy, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    const start = attackPositive ? 0 : Math.PI;
    ctx.ellipse(toX(0), toY(hoopZ), THREE_RADIUS * sx, THREE_RADIUS * sy, 0, start, start + Math.PI);
    ctx.stroke();

    const cornerX = HALF_WIDTH - 0.9;
    const cornerZ = Math.sqrt(Math.max(0, THREE_RADIUS * THREE_RADIUS - cornerX * cornerX));
    const zLine = attackPositive ? hoopZ + cornerZ : hoopZ - cornerZ;
    ctx.beginPath();
    ctx.moveTo(toX(cornerX), toY(attackPositive ? HALF_LENGTH : -HALF_LENGTH));
    ctx.lineTo(toX(cornerX), toY(zLine));
    ctx.moveTo(toX(-cornerX), toY(attackPositive ? HALF_LENGTH : -HALF_LENGTH));
    ctx.lineTo(toX(-cornerX), toY(zLine));
    ctx.stroke();
  };

  paint(true);
  paint(false);

  ctx.fillStyle = "#1a120c";
  ctx.beginPath();
  ctx.ellipse(toX(0), toY(0), 1.22 * sx, 1.22 * sy, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#e2b15a";
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.save();
  ctx.translate(toX(0), toY(0));
  ctx.scale(-1, 1);
  ctx.fillStyle = "#e2b15a";
  ctx.font = "bold 54px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("RIMLINE", 0, 0);
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function ballTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not draw the ball.");
  const gradient = ctx.createRadialGradient(180, 160, 40, 256, 256, 260);
  gradient.addColorStop(0, "#e8894a");
  gradient.addColorStop(1, "#c45324");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = "#1a120c";
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(256, 256, 240, 0, Math.PI * 2);
  ctx.moveTo(256, 16);
  ctx.bezierCurveTo(370, 140, 370, 372, 256, 496);
  ctx.moveTo(256, 16);
  ctx.bezierCurveTo(142, 140, 142, 372, 256, 496);
  ctx.moveTo(16, 256);
  ctx.quadraticCurveTo(256, 210, 496, 256);
  ctx.stroke();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function makeNet(): THREE.LineSegments {
  const points: number[] = [];
  const strands = 16;
  for (let i = 0; i < strands; i += 1) {
    const a0 = (i / strands) * Math.PI * 2;
    const a1 = ((i + 0.5) / strands) * Math.PI * 2;
    const a2 = ((i + 1) / strands) * Math.PI * 2;
    points.push(
      Math.cos(a0) * RIM_RADIUS, 0, Math.sin(a0) * RIM_RADIUS,
      Math.cos(a1) * 0.16, -0.22, Math.sin(a1) * 0.16,
      Math.cos(a1) * 0.16, -0.22, Math.sin(a1) * 0.16,
      Math.cos(a2) * 0.11, -0.46, Math.sin(a2) * 0.11,
    );
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  return new THREE.LineSegments(
    geometry,
    new THREE.LineBasicMaterial({ color: 0xf7f1e4, transparent: true, opacity: 0.92 }),
  );
}

function makeHoop(z: number, facing: 1 | -1, team: "home" | "away"): Hoop {
  const group = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0x2c3138, metalness: 0.55, roughness: 0.32 });
  const pad = new THREE.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.7 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.18, 0.9), pad);
  base.position.set(0, 0.09, facing * 1.35);
  base.castShadow = true;
  group.add(base);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.15, 12), steel);
  pole.position.set(0, 1.7, facing * 1.28);
  pole.castShadow = true;
  group.add(pole);

  const padding = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.5, 0.28), new THREE.MeshStandardMaterial({ color: 0x1f8a84, roughness: 0.6 }));
  padding.position.set(0, 0.95, facing * 1.28);
  group.add(padding);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.15), steel);
  arm.position.set(0, 3.42, facing * 0.68);
  group.add(arm);

  const board = new THREE.Mesh(
    new THREE.BoxGeometry(1.83, 1.07, 0.04),
    new THREE.MeshPhysicalMaterial({
      color: 0xeaf6ff,
      transparent: true,
      opacity: 0.55,
      roughness: 0.08,
      metalness: 0.05,
      transmission: 0.35,
      thickness: 0.04,
    }),
  );
  board.position.set(0, 3.5, facing * 0.16);
  group.add(board);

  const frameMat = new THREE.MeshStandardMaterial({ color: 0xf4f7fb, roughness: 0.35 });
  const bars = [
    [1.89, 0.05, 0.05, 0, 4.03],
    [1.89, 0.05, 0.05, 0, 2.97],
    [0.05, 1.07, 0.05, -0.94, 3.5],
    [0.05, 1.07, 0.05, 0.94, 3.5],
  ] as const;
  for (const [bw, bh, bd, bx, by] of bars) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), frameMat);
    bar.position.set(bx, by, facing * 0.16);
    group.add(bar);
  }

  const square = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(0.59, 0.45, 0.02)),
    new THREE.LineBasicMaterial({ color: 0xe25822 }),
  );
  square.position.set(0, 3.28, facing * 0.14);
  group.add(square);

  const padBottom = new THREE.Mesh(
    new THREE.BoxGeometry(1.83, 0.12, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.65 }),
  );
  padBottom.position.set(0, 2.98, facing * 0.16);
  group.add(padBottom);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(RIM_RADIUS, 0.016, 10, 28),
    new THREE.MeshStandardMaterial({ color: 0xff5a1f, metalness: 0.45, roughness: 0.28 }),
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, RIM_HEIGHT, 0);
  group.add(rim);

  const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.16), steel);
  bracket.position.set(0, RIM_HEIGHT, facing * 0.14);
  group.add(bracket);

  const net = makeNet();
  net.position.set(0, RIM_HEIGHT, 0);
  group.add(net);

  group.position.set(0, 0, z);
  return {
    team,
    group,
    position: new THREE.Vector3(0, RIM_HEIGHT, z),
    rim,
    net,
  };
}

function addCrowd(scene: THREE.Scene): void {
  const body = new THREE.CapsuleGeometry(0.13, 0.28, 3, 6);
  const headGeo = new THREE.SphereGeometry(0.11, 8, 6);
  const material = new THREE.MeshStandardMaterial({ roughness: 0.75 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xc9956c, roughness: 0.7 });
  const colors = [0x1f8a84, 0xc4492c, 0xd9c7a4, 0x2c3a4a, 0x8a7048, 0xe8e0d2, 0x3d4f3a];
  const seats: THREE.Matrix4[] = [];
  const tints: THREE.Color[] = [];
  const dummy = new THREE.Object3D();

  const placeRow = (count: number, origin: THREE.Vector3, along: THREE.Vector3, up: number) => {
    for (let i = 0; i < count; i += 1) {
      dummy.position.copy(origin).addScaledVector(along, i);
      dummy.position.y = up;
      dummy.rotation.y = Math.atan2(-origin.x, -origin.z);
      dummy.updateMatrix();
      seats.push(dummy.matrix.clone());
      tints.push(new THREE.Color(colors[(i + Math.floor(up * 3)) % colors.length]));
    }
  };

  for (let row = 0; row < 8; row += 1) {
    const y = 0.85 + row * 0.38;
    placeRow(42, new THREE.Vector3(-(HALF_WIDTH + 4.6 + row * 0.75), 0, -14.2), new THREE.Vector3(0, 0, 0.7), y);
    placeRow(42, new THREE.Vector3(HALF_WIDTH + 4.6 + row * 0.75, 0, -14.2), new THREE.Vector3(0, 0, 0.7), y);
    placeRow(22, new THREE.Vector3(-7.2, 0, HALF_LENGTH + 4.8 + row * 0.7), new THREE.Vector3(0.7, 0, 0), y + 0.2);
    placeRow(22, new THREE.Vector3(-7.2, 0, -(HALF_LENGTH + 4.8 + row * 0.7)), new THREE.Vector3(0.7, 0, 0), y + 0.2);
  }

  const crowd = new THREE.InstancedMesh(body, material, seats.length);
  const heads = new THREE.InstancedMesh(headGeo, headMat, seats.length);
  const headDummy = new THREE.Object3D();
  seats.forEach((matrix, i) => {
    crowd.setMatrixAt(i, matrix);
    crowd.setColorAt(i, tints[i]);
    headDummy.position.setFromMatrixPosition(matrix);
    headDummy.position.y += 0.32;
    headDummy.updateMatrix();
    heads.setMatrixAt(i, headDummy.matrix);
  });
  crowd.instanceMatrix.needsUpdate = true;
  heads.instanceMatrix.needsUpdate = true;
  if (crowd.instanceColor) crowd.instanceColor.needsUpdate = true;
  crowd.castShadow = false;
  crowd.frustumCulled = false;
  heads.frustumCulled = false;
  scene.add(crowd);
  scene.add(heads);
}

function addStands(scene: THREE.Scene): void {
  const concrete = new THREE.MeshStandardMaterial({ color: 0x2a313a, roughness: 0.88 });
  const rail = new THREE.MeshStandardMaterial({ color: 0x8b939c, metalness: 0.4, roughness: 0.35 });
  const makeStand = (x: number, z: number, rotY: number, length: number) => {
    const stand = new THREE.Group();
    for (let row = 0; row < 8; row += 1) {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(length, 0.28, 0.68), concrete);
      bench.position.set(0, 0.28 + row * 0.38, row * 0.7);
      bench.receiveShadow = true;
      stand.add(bench);
    }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(length, 0.06, 0.06), rail);
    bar.position.set(0, 1.15, -0.2);
    stand.add(bar);
    stand.position.set(x, 0, z);
    stand.rotation.y = rotY;
    scene.add(stand);
  };

  makeStand(-(HALF_WIDTH + 4.6), 0, Math.PI / 2, COURT_LENGTH + 4);
  makeStand(HALF_WIDTH + 4.6, 0, -Math.PI / 2, COURT_LENGTH + 4);
  makeStand(0, HALF_LENGTH + 4.4, Math.PI, COURT_WIDTH + 3);
  makeStand(0, -(HALF_LENGTH + 4.4), 0, COURT_WIDTH + 3);
}

function addArchitecture(scene: THREE.Scene): void {
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x1c2733, roughness: 0.82 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1f8a84, roughness: 0.5 });
  const wallH = 9;
  const walls = [
    { pos: [0, wallH / 2, HALF_WIDTH + 9.2] as const, size: [48, wallH, 0.4] as const },
    { pos: [0, wallH / 2, -(HALF_WIDTH + 9.2)] as const, size: [48, wallH, 0.4] as const },
    { pos: [HALF_LENGTH + 9.4, wallH / 2, 0] as const, size: [0.4, wallH, 32] as const },
    { pos: [-(HALF_LENGTH + 9.4), wallH / 2, 0] as const, size: [0.4, wallH, 32] as const },
  ];
  for (const wall of walls) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(wall.size[0], wall.size[1], wall.size[2]), wallMat);
    mesh.position.set(wall.pos[0], wall.pos[1], wall.pos[2]);
    scene.add(mesh);
    const band = new THREE.Mesh(new THREE.BoxGeometry(wall.size[0] * 0.98, 0.28, wall.size[2] * 0.98), trimMat);
    band.position.set(wall.pos[0], 6.4, wall.pos[2]);
    scene.add(band);
  }

  const ceiling = new THREE.Mesh(
    new THREE.BoxGeometry(50, 0.3, 34),
    new THREE.MeshStandardMaterial({ color: 0x151c24, roughness: 0.9 }),
  );
  ceiling.position.y = 11.2;
  scene.add(ceiling);

  const lightMat = new THREE.MeshStandardMaterial({ color: 0xfff4d8, emissive: 0xffe6b0, emissiveIntensity: 1.4 });
  for (const x of [-10, 0, 10]) {
    for (const z of [-6, 0, 6]) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 0.7), lightMat);
      lamp.position.set(x, 10.95, z);
      scene.add(lamp);
    }
  }

  const bannerCanvas = document.createElement("canvas");
  bannerCanvas.width = 512;
  bannerCanvas.height = 128;
  const ctx = bannerCanvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#12202b";
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = "#e2b15a";
    ctx.font = "bold 54px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("RIMLINE ARENA", 256, 80);
  }
  const bannerTex = new THREE.CanvasTexture(bannerCanvas);
  bannerTex.colorSpace = THREE.SRGBColorSpace;
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 2),
    new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.6 }),
  );
  banner.position.set(0, 7.4, HALF_WIDTH + 8.95);
  banner.rotation.y = Math.PI;
  scene.add(banner);
}

export function createBallMesh(): THREE.Mesh {
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.121, 28, 20),
    new THREE.MeshStandardMaterial({ map: ballTexture(), roughness: 0.42, metalness: 0.04 }),
  );
  ball.castShadow = true;
  return ball;
}

export function buildArena(scene: THREE.Scene): Arena {
  scene.background = new THREE.Color(0x101820);
  scene.fog = new THREE.Fog(0x101820, 36, 78);

  const hemi = new THREE.HemisphereLight(0xfff3dc, 0x3a3028, 1.05);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1d2, 1.55);
  sun.position.set(6, 16, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -22;
  sun.shadow.camera.right = 22;
  sun.shadow.camera.top = 22;
  sun.shadow.camera.bottom = -22;
  sun.shadow.bias = -0.0002;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xb9d4ff, 0.35);
  fill.position.set(-8, 10, -6);
  scene.add(fill);
  const rimLight = new THREE.SpotLight(0xffe2b0, 18, 28, 0.7, 0.4);
  rimLight.position.set(0, 10, 0);
  rimLight.target.position.set(0, 0, 0);
  scene.add(rimLight);
  scene.add(rimLight.target);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(COURT_WIDTH, COURT_LENGTH),
    new THREE.MeshStandardMaterial({ map: courtTexture(), roughness: 0.22, metalness: 0.14 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const apron = new THREE.Mesh(
    new THREE.PlaneGeometry(54, 38),
    new THREE.MeshStandardMaterial({ color: 0x1a222b, roughness: 0.9 }),
  );
  apron.rotation.x = -Math.PI / 2;
  apron.position.y = -0.015;
  apron.receiveShadow = true;
  scene.add(apron);

  addStands(scene);
  addCrowd(scene);
  addArchitecture(scene);

  const homeHoop = makeHoop(-(HALF_LENGTH - HOOP_INSET), -1, "home");
  const awayHoop = makeHoop(HALF_LENGTH - HOOP_INSET, 1, "away");
  scene.add(homeHoop.group);
  scene.add(awayHoop.group);

  addBenches(scene);
  const board = addJumbotron(scene);
  const clocks = [addShotClock(homeHoop, -1), addShotClock(awayHoop, 1)];
  const pulses = { home: 0, away: 0 };

  return {
    hoops: { home: homeHoop, away: awayHoop },
    setBoard: (home, away, clock, shot, period) => {
      board(home, away, clock, shot, period);
      clocks[0](shot);
      clocks[1](shot);
    },
    pulseNet: (attacking) => {
      pulses[attacking] = 0.45;
    },
    updateNets: (dt) => {
      for (const team of ["home", "away"] as const) {
        if (pulses[team] <= 0) continue;
        pulses[team] -= dt;
        const hoop = team === "home" ? awayHoop : homeHoop;
        const wave = 1 + Math.sin(pulses[team] * 28) * 0.08;
        hoop.net.scale.set(wave, 1 + Math.max(0, pulses[team]) * 0.35, wave);
        if (pulses[team] <= 0) hoop.net.scale.set(1, 1, 1);
      }
    },
  };
}

function addBenches(scene: THREE.Scene): void {
  const seat = new THREE.MeshStandardMaterial({ color: 0x243140, roughness: 0.7 });
  const pad = new THREE.MeshStandardMaterial({ color: 0x1f8a84, roughness: 0.55 });
  for (const side of [-1, 1]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 4.6), seat);
    bench.position.set(side * 8.7, 0.28, 0);
    bench.castShadow = true;
    scene.add(bench);
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 4.4), pad);
    cushion.position.set(side * 8.7, 0.52, 0);
    scene.add(cushion);
  }
  const table = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.72, 3.2),
    new THREE.MeshStandardMaterial({ color: 0x1a222b, roughness: 0.6 }),
  );
  table.position.set(-8.7, 0.36, 6.4);
  scene.add(table);
}

function addJumbotron(scene: THREE.Scene): (home: number, away: number, clock: string, shot: number, period: string) => void {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(
    new THREE.BoxGeometry(5.4, 2.6, 0.2),
    new THREE.MeshStandardMaterial({ map: texture, roughness: 0.35, emissive: 0x111820, emissiveIntensity: 0.4 }),
  );
  screen.rotation.y = Math.PI / 2;
  screen.position.set(0, 7.15, 0);
  scene.add(screen);
  const cable = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 2.6, 8),
    new THREE.MeshStandardMaterial({ color: 0x8b939c, metalness: 0.5, roughness: 0.3 }),
  );
  cable.position.set(0, 9.3, 0);
  scene.add(cable);

  let last = "";
  return (home, away, clock, shot, period) => {
    const key = `${home}-${away}-${clock}-${shot}-${period}`;
    if (!ctx || key === last) return;
    last = key;
    ctx.fillStyle = "#0c1218";
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = "#e2b15a";
    ctx.font = "bold 28px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("RIMLINE", 256, 42);
    ctx.fillStyle = "#f4efe6";
    ctx.font = "bold 64px Trebuchet MS, sans-serif";
    ctx.fillText(`${home}   ${away}`, 256, 128);
    ctx.font = "bold 32px Trebuchet MS, sans-serif";
    ctx.fillStyle = "#cbbba6";
    ctx.fillText(`${period}   ${clock}   ${shot}`, 256, 196);
    ctx.fillStyle = "#1f8a84";
    ctx.fillRect(36, 78, 18, 70);
    ctx.fillStyle = "#c4492c";
    ctx.fillRect(458, 78, 18, 70);
    texture.needsUpdate = true;
  };
}

function addShotClock(hoop: Hoop, facing: 1 | -1): (shot: number) => void {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const panel = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.46),
    new THREE.MeshStandardMaterial({ map: texture, roughness: 0.4, emissive: 0x220000, emissiveIntensity: 0.5 }),
  );
  panel.position.set(0, 4.22, facing * -0.08);
  if (facing > 0) panel.rotation.y = Math.PI;
  hoop.group.add(panel);
  let last = -1;
  return (shot) => {
    const value = Math.max(0, Math.ceil(shot));
    if (!ctx || value === last) return;
    last = value;
    ctx.fillStyle = "#140808";
    ctx.fillRect(0, 0, 128, 64);
    ctx.fillStyle = value <= 5 ? "#ff5a3a" : "#ffd27a";
    ctx.font = "bold 44px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(value), 64, 34);
    texture.needsUpdate = true;
  };
}
