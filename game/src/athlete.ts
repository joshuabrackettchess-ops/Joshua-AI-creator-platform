import * as THREE from "three";

export type AthleteAction =
  | "idle"
  | "run"
  | "dribble"
  | "shoot"
  | "layup"
  | "dunk"
  | "pass"
  | "defend"
  | "contest"
  | "jump"
  | "stumble";

export type AthleteView = {
  root: THREE.Group;
  leftThigh: THREE.Group;
  rightThigh: THREE.Group;
  leftShin: THREE.Group;
  rightShin: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  phase: number;
  height: number;
};

function mat(color: number, roughness = 0.55, metalness = 0.04): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function mesh(geometry: THREE.BufferGeometry, material: THREE.Material, y = 0): THREE.Mesh {
  const item = new THREE.Mesh(geometry, material);
  item.castShadow = true;
  item.receiveShadow = true;
  item.position.y = y;
  return item;
}

function jerseyMaps(primary: string, secondary: string, number: number, team: string, last: string): {
  front: THREE.CanvasTexture;
  back: THREE.CanvasTexture;
} {
  const draw = (side: "front" | "back") => {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not draw jersey.");
    ctx.fillStyle = primary;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = secondary;
    ctx.fillRect(0, 0, 256, 28);
    ctx.fillRect(0, 228, 256, 28);
    ctx.fillRect(0, 0, 22, 256);
    ctx.fillRect(234, 0, 22, 256);
    ctx.fillStyle = secondary;
    ctx.textAlign = "center";
    if (side === "back") {
      ctx.font = "bold 28px Trebuchet MS, sans-serif";
      ctx.fillText(last, 128, 62);
      ctx.font = "bold 108px Trebuchet MS, sans-serif";
      ctx.fillText(String(number), 128, 176);
    } else {
      ctx.font = "bold 26px Trebuchet MS, sans-serif";
      ctx.fillText(team.toUpperCase(), 128, 58);
      ctx.font = "bold 112px Trebuchet MS, sans-serif";
      ctx.fillText(String(number), 128, 176);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  };
  return { front: draw("front"), back: draw("back") };
}

function faceTexture(skin: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not draw face.");
  const css = `#${skin.toString(16).padStart(6, "0")}`;
  ctx.fillStyle = css;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = "#1a120c";
  ctx.beginPath();
  ctx.ellipse(44, 58, 7, 9, 0, 0, Math.PI * 2);
  ctx.ellipse(84, 58, 7, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f4efe6";
  ctx.beginPath();
  ctx.arc(46, 56, 2.2, 0, Math.PI * 2);
  ctx.arc(86, 56, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(40, 22, 12, 0.7)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(34, 44);
  ctx.quadraticCurveTo(44, 40, 54, 44);
  ctx.moveTo(74, 44);
  ctx.quadraticCurveTo(84, 40, 94, 44);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(64, 62);
  ctx.lineTo(60, 78);
  ctx.lineTo(68, 78);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(50, 92);
  ctx.quadraticCurveTo(64, 100, 78, 92);
  ctx.stroke();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createAthlete(
  primary: number,
  secondary: number,
  number: number,
  skin: number,
  hairColor: number,
  team: string,
  last: string,
  height: number,
): AthleteView {
  const root = new THREE.Group();
  const scale = height / 1.96;
  root.scale.setScalar(scale);
  const primaryCss = `#${primary.toString(16).padStart(6, "0")}`;
  const secondaryCss = `#${secondary.toString(16).padStart(6, "0")}`;
  const maps = jerseyMaps(primaryCss, secondaryCss, number, team, last);
  const skinMat = mat(skin, 0.62);
  const jerseyMat = mat(primary, 0.48);
  const trimMat = mat(secondary, 0.5);
  const shortMat = mat(secondary, 0.58);
  const sockMat = mat(0xf3eee4, 0.7);
  const shoeMat = mat(0xf4f0e6, 0.32, 0.08);
  const soleMat = mat(0x1b1b1b, 0.7);
  const hairMat = mat(hairColor, 0.86);

  const pelvis = mesh(new THREE.SphereGeometry(0.16, 12, 10), shortMat, 0.98);
  pelvis.scale.set(1.15, 0.7, 0.85);
  root.add(pelvis);

  root.add(mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.28, 14), shortMat, 0.9));
  root.add(mesh(new THREE.CylinderGeometry(0.205, 0.225, 0.05, 14), trimMat, 0.8));

  const torso = mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.52, 16), jerseyMat, 1.3);
  torso.scale.set(1.22, 1, 0.82);
  root.add(torso);

  const chest = mesh(new THREE.SphereGeometry(0.2, 14, 12), jerseyMat, 1.4);
  chest.scale.set(1.15, 0.72, 0.7);
  root.add(chest);

  const front = mesh(new THREE.PlaneGeometry(0.28, 0.4), new THREE.MeshStandardMaterial({ map: maps.front, roughness: 0.5 }));
  front.position.set(0, 1.3, 0.155);
  root.add(front);
  const back = mesh(new THREE.PlaneGeometry(0.28, 0.4), new THREE.MeshStandardMaterial({ map: maps.back, roughness: 0.5 }));
  back.position.set(0, 1.3, -0.155);
  back.rotation.y = Math.PI;
  root.add(back);

  root.add(mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.1, 10), skinMat, 1.58));

  const head = mesh(new THREE.SphereGeometry(0.125, 16, 14), skinMat, 1.74);
  head.scale.set(0.92, 1.05, 0.95);
  root.add(head);

  const face = mesh(
    new THREE.PlaneGeometry(0.16, 0.18),
    new THREE.MeshStandardMaterial({ map: faceTexture(skin), roughness: 0.65 }),
  );
  face.position.set(0, 1.74, 0.112);
  root.add(face);

  const hair = mesh(new THREE.SphereGeometry(0.128, 14, 10, 0, Math.PI * 2, 0, Math.PI / 1.65), hairMat, 1.78);
  hair.scale.set(0.95, 0.85, 0.95);
  root.add(hair);

  const makeArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.27, 1.5, 0);
    shoulder.add(mesh(new THREE.CapsuleGeometry(0.055, 0.22, 4, 8), skinMat, -0.14));
    shoulder.add(mesh(new THREE.CylinderGeometry(0.07, 0.065, 0.12, 10), jerseyMat, -0.05));
    const forearm = new THREE.Group();
    forearm.position.y = -0.3;
    forearm.add(mesh(new THREE.CapsuleGeometry(0.045, 0.2, 4, 8), skinMat, -0.13));
    const hand = mesh(new THREE.SphereGeometry(0.048, 10, 8), skinMat, -0.28);
    hand.scale.set(0.85, 1.1, 0.7);
    forearm.add(hand);
    shoulder.add(forearm);
    root.add(shoulder);
    return { shoulder, forearm };
  };

  const makeLeg = (side: -1 | 1) => {
    const thigh = new THREE.Group();
    thigh.position.set(side * 0.09, 0.9, 0);
    thigh.add(mesh(new THREE.CapsuleGeometry(0.07, 0.28, 4, 8), skinMat, -0.2));
    const shin = new THREE.Group();
    shin.position.y = -0.4;
    shin.add(mesh(new THREE.CapsuleGeometry(0.055, 0.26, 4, 8), skinMat, -0.18));
    shin.add(mesh(new THREE.CylinderGeometry(0.058, 0.05, 0.16, 10), sockMat, -0.28));
    const shoe = mesh(new THREE.BoxGeometry(0.12, 0.075, 0.28), shoeMat, -0.4);
    shoe.position.z = 0.05;
    shin.add(shoe);
    const sole = mesh(new THREE.BoxGeometry(0.125, 0.025, 0.29), soleMat, -0.448);
    sole.position.z = 0.05;
    shin.add(sole);
    thigh.add(shin);
    root.add(thigh);
    return { thigh, shin };
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  return {
    root,
    leftThigh: leftLeg.thigh,
    rightThigh: rightLeg.thigh,
    leftShin: leftLeg.shin,
    rightShin: rightLeg.shin,
    leftArm: leftArm.shoulder,
    rightArm: rightArm.shoulder,
    leftForearm: leftArm.forearm,
    rightForearm: rightArm.forearm,
    phase: Math.random() * Math.PI * 2,
    height,
  };
}

export function animateAthlete(view: AthleteView, dt: number, speed: number, action: AthleteAction, lift = 0): void {
  const moving = speed > 0.35;
  view.phase += dt * (moving ? 9 + speed * 0.7 : 2.4);
  const swing = moving ? Math.sin(view.phase) * Math.min(0.85, 0.28 + speed * 0.09) : Math.sin(view.phase) * 0.04;
  const crouch = action === "defend" || action === "contest" ? 0.2 : action === "dribble" ? 0.08 : action === "stumble" ? 0.28 : 0;

  view.leftThigh.rotation.x = swing - crouch;
  view.rightThigh.rotation.x = -swing - crouch;
  view.leftShin.rotation.x = Math.max(0.05, -swing * 0.7) + crouch * 1.2;
  view.rightShin.rotation.x = Math.max(0.05, swing * 0.7) + crouch * 1.2;
  const bob = moving ? Math.abs(Math.sin(view.phase)) * 0.045 : 0;
  view.root.position.y = bob - crouch * 0.08 + lift;

  if (action === "shoot" || action === "layup") {
    const reach = action === "layup" ? -2.2 : -2.65;
    view.leftArm.rotation.set(reach, 0, 0.18);
    view.rightArm.rotation.set(reach - 0.15, 0, -0.12);
    view.leftForearm.rotation.x = -0.35;
    view.rightForearm.rotation.x = -0.15;
  } else if (action === "dunk") {
    view.leftArm.rotation.set(-2.9, 0, 0.1);
    view.rightArm.rotation.set(-3.05, 0, -0.08);
    view.leftForearm.rotation.x = -0.1;
    view.rightForearm.rotation.x = -0.05;
    view.leftThigh.rotation.x = -0.7;
    view.rightThigh.rotation.x = -0.35;
  } else if (action === "pass") {
    view.leftArm.rotation.set(-1.35, 0, 0.12);
    view.rightArm.rotation.set(-1.55, 0, -0.12);
    view.leftForearm.rotation.x = -0.4;
    view.rightForearm.rotation.x = -0.4;
  } else if (action === "dribble") {
    view.leftArm.rotation.set(swing * 0.35, 0, 0.18);
    view.rightArm.rotation.set(Math.sin(view.phase * 2.2) * 0.85 - 0.55, 0, -0.22);
    view.leftForearm.rotation.x = -0.35;
    view.rightForearm.rotation.x = -0.85 + Math.sin(view.phase * 2.2) * 0.35;
  } else if (action === "defend" || action === "contest") {
    const up = action === "contest" ? -1.7 : -0.55;
    view.leftArm.rotation.set(up, 0, 1.05);
    view.rightArm.rotation.set(up, 0, -1.05);
    view.leftForearm.rotation.x = -0.35;
    view.rightForearm.rotation.x = -0.35;
  } else if (action === "jump") {
    view.leftArm.rotation.set(-2.4, 0, 0.2);
    view.rightArm.rotation.set(-2.5, 0, -0.2);
    view.leftThigh.rotation.x = -0.4;
    view.rightThigh.rotation.x = -0.2;
  } else if (action === "stumble") {
    view.leftArm.rotation.set(-0.2, 0, 0.8);
    view.rightArm.rotation.set(0.4, 0, -0.6);
    view.root.rotation.z = 0.18;
  } else {
    view.root.rotation.z = 0;
    view.leftArm.rotation.set(-swing * 0.75, 0, 0.14);
    view.rightArm.rotation.set(swing * 0.75, 0, -0.14);
    view.leftForearm.rotation.x = -0.25;
    view.rightForearm.rotation.x = -0.25;
  }
  if (action !== "stumble") view.root.rotation.z = 0;
}
