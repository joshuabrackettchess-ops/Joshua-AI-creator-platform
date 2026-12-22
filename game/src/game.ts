import * as THREE from "three";
import { animateAthlete, createAthlete, type AthleteAction, type AthleteView } from "./athlete";
import { GameAudio } from "./audio";
import {
  AWAY,
  BALL_RADIUS,
  GAME_SECONDS,
  GRAVITY,
  HALF_LENGTH,
  HALF_SECONDS,
  HALF_WIDTH,
  HOME,
  PLAYER_RADIUS,
  RIM_HEIGHT,
  RIM_RADIUS,
  SHOT_CLOCK,
  THREE_RADIUS,
  type TeamId,
} from "./constants";

import { buildArena, createBallMesh, type Arena } from "./court";

type Phase = "menu" | "playing" | "whistle" | "halftime" | "over";
type BallMode = "held" | "pass" | "shot" | "loose";

type Player = {
  id: number;
  team: TeamId;
  number: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  facing: number;
  view: AthleteView;
  speed: number;
  action: AthleteAction;
  shootTimer: number;
};

type PassState = {
  targetId: number;
  t: number;
  duration: number;
  from: THREE.Vector3;
  to: THREE.Vector3;
};

const SKINS = [0xf1c7a1, 0xc68642, 0x8d5524, 0xe0ac69, 0x5c3a21];
const HOME_NUMBERS = [3, 8, 11, 21, 34];
const AWAY_NUMBERS = [2, 5, 10, 15, 32];

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function dist2(a: THREE.Vector3, b: THREE.Vector3): number {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  return Math.hypot(dx, dz);
}

function formatClock(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, "0")}`;
}

export class RimlineGame {
  private readonly hud: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.PerspectiveCamera;
  private readonly arena: Arena;
  private readonly ballMesh: THREE.Mesh;
  private readonly audio = new GameAudio();
  private readonly keys = new Set<string>();
  private readonly pressed = new Set<string>();
  private readonly players: Player[] = [];
  private lastFrame = performance.now();
  private readonly camPos = new THREE.Vector3(0, 9, -16);
  private readonly look = new THREE.Vector3();
  private readonly tmp = new THREE.Vector3();

  private phase: Phase = "menu";
  private ballMode: BallMode = "held";
  private ballPos = new THREE.Vector3(0, 1.1, 0);
  private ballPrev = new THREE.Vector3(0, 1.1, 0);
  private ballVel = new THREE.Vector3();
  private holderId: number | null = 0;
  private lastTouch: TeamId = "home";
  private pass: PassState | null = null;
  private shotFrom = new THREE.Vector3();
  private shotTeam: TeamId = "home";
  private scoredThisFlight = false;
  private homeScore = 0;
  private awayScore = 0;
  private gameClock = GAME_SECONDS;
  private shotClock = SHOT_CLOCK;
  private half: 1 | 2 = 1;
  private whistleTimer = 0;
  private banner = "Tip-off";
  private charge = 0;
  private charging = false;
  private userId = 0;
  private dribblePhase = 0;
  private possession: TeamId = "home";
  private aiThink = 0;
  private switchedManually = false;
  private elapsed = 0;
  private hudPhase: Phase | "boot" = "boot";
  private lastBounceSound = 0;
  private scorebugHome!: HTMLElement;
  private scorebugAway!: HTMLElement;
  private scorebugClock!: HTMLElement;
  private scorebugMeta!: HTMLElement;
  private bannerEl!: HTMLElement;
  private meterEl!: HTMLElement;
  private meterFill!: HTMLElement;
  private overlayEl!: HTMLElement;

  constructor(canvas: HTMLCanvasElement, hud: HTMLElement) {
    this.hud = hud;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.camera = new THREE.PerspectiveCamera(52, 1, 0.1, 140);
    this.arena = buildArena(this.scene);
    this.ballMesh = createBallMesh();
    this.scene.add(this.ballMesh);
    this.spawnTeams();
    this.bindInput();
    this.resize();
    window.addEventListener("resize", () => this.resize());
    this.mountHud();
    this.renderHud();
  }

  startLoop(): void {
    const tick = () => {
      const now = performance.now();
      const rawDt = Math.max(0, (now - this.lastFrame) / 1000);
      const dt = Math.min(0.1, rawDt);
      this.lastFrame = now;
      this.update(dt, rawDt);
      this.renderer.render(this.scene, this.camera);
      this.pressed.clear();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  snapshot() {
    return {
      phase: this.phase,
      homeScore: this.homeScore,
      awayScore: this.awayScore,
      gameClock: this.gameClock,
      shotClock: this.shotClock,
      possession: this.possession,
      holderId: this.holderId,
      ballMode: this.ballMode,
      userId: this.userId,
      banner: this.banner,
      ball: { x: this.ballPos.x, y: this.ballPos.y, z: this.ballPos.z },
    };
  }

  startMatch(): void {
    this.audio.unlock();
    this.homeScore = 0;
    this.awayScore = 0;
    this.gameClock = GAME_SECONDS;
    this.shotClock = SHOT_CLOCK;
    this.half = 1;
    this.phase = "playing";
    this.banner = "Northline ball";
    this.resetPossession("home", true);
    this.renderHud();
  }

  private spawnTeams(): void {
    const make = (team: TeamId, numbers: number[], startId: number) => {
      const colors = team === "home" ? HOME : AWAY;
      numbers.forEach((number, i) => {
        const view = createAthlete(colors.primary, colors.secondary, number, SKINS[i], colors.short);
        this.scene.add(view.root);
        this.players.push({
          id: startId + i,
          team,
          number,
          pos: new THREE.Vector3(),
          vel: new THREE.Vector3(),
          facing: team === "home" ? 0 : Math.PI,
          view,
          speed: 0,
          action: "idle",
          shootTimer: 0,
        });
      });
    };
    make("home", HOME_NUMBERS, 0);
    make("away", AWAY_NUMBERS, 5);
  }

  private bindInput(): void {
    window.addEventListener("keydown", (event) => {
      const key = event.key.toLowerCase();
      if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key) || key === " ") {
        event.preventDefault();
      }
      if (!this.keys.has(key)) this.pressed.add(key);
      this.keys.add(key);
      if (key === "enter" && this.phase !== "playing") {
        if (this.phase === "menu" || this.phase === "over") this.startMatch();
      }
    });
    window.addEventListener("keyup", (event) => {
      this.keys.delete(event.key.toLowerCase());
    });
  }

  private resize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  private hoopFor(team: TeamId): THREE.Vector3 {
    return team === "home" ? this.arena.hoops.away.position : this.arena.hoops.home.position;
  }

  private attackDir(team: TeamId): number {
    return team === "home" ? 1 : -1;
  }

  private player(id: number): Player {
    const found = this.players[id];
    if (!found) throw new Error(`Missing player ${id}`);
    return found;
  }

  private teamPlayers(team: TeamId): Player[] {
    return this.players.filter((p) => p.team === team);
  }

  private resetPossession(team: TeamId, tipoff: boolean): void {
    this.possession = team;
    this.lastTouch = team;
    this.shotClock = SHOT_CLOCK;
    this.ballMode = "held";
    this.pass = null;
    this.scoredThisFlight = false;
    this.charging = false;
    this.charge = 0;
    this.switchedManually = false;
    const dir = this.attackDir(team);
    const spots = [
      new THREE.Vector3(0, 0, tipoff ? -dir * 1.2 : -dir * 6.4),
      new THREE.Vector3(-5.2, 0, -dir * 2.4),
      new THREE.Vector3(5.2, 0, -dir * 2.4),
      new THREE.Vector3(-3.1, 0, dir * 3.6),
      new THREE.Vector3(2.6, 0, dir * 4.4),
    ];
    const offense = this.teamPlayers(team);
    const defense = this.teamPlayers(team === "home" ? "away" : "home");
    offense.forEach((p, i) => {
      p.pos.copy(spots[i]);
      p.vel.set(0, 0, 0);
      p.facing = dir > 0 ? 0 : Math.PI;
    });
    defense.forEach((p, i) => {
      p.pos.set(spots[i].x * 0.82, 0, spots[i].z + dir * 1.5);
      p.vel.set(0, 0, 0);
      p.facing = dir > 0 ? Math.PI : 0;
    });
    this.holderId = offense[0].id;
    this.userId = team === "home" ? offense[0].id : defense[0].id;
    this.ballPos.set(offense[0].pos.x + 0.28, 1.05, offense[0].pos.z);
  }

  private update(dt: number, rawDt = dt): void {
    this.elapsed += dt;
    if (this.phase === "playing") {
      this.gameClock -= rawDt;
      this.shotClock -= rawDt;
      if (this.gameClock <= HALF_SECONDS && this.half === 1) {
        this.half = 2;
        this.phase = "halftime";
        this.whistleTimer = 2.2;
        this.banner = "Halftime";
        this.audio.buzzer();
      } else if (this.gameClock <= 0) {
        this.gameClock = 0;
        this.phase = "over";
        this.banner = this.homeScore === this.awayScore ? "Tie game" : this.homeScore > this.awayScore ? "Northline wins" : "Redstone wins";
        this.audio.buzzer();
      } else if (this.shotClock <= 0) {
        this.banner = "Shot clock";
        this.beginWhistle(this.possession === "home" ? "away" : "home");
      } else {
        this.updatePlay(dt);
      }
    } else if (this.phase === "whistle" || this.phase === "halftime") {
      this.whistleTimer -= dt;
      this.updateCamera(dt);
      this.syncViews(dt);
      if (this.whistleTimer <= 0) {
        if (this.phase === "halftime") {
          this.resetPossession("away", true);
          this.banner = "Second half";
        }
        this.phase = "playing";
      }
    } else {
      this.idleCamera(dt);
      this.syncViews(dt);
    }

    this.ballMesh.position.copy(this.ballPos);
    this.ballMesh.rotation.x += dt * 4;
    this.ballMesh.rotation.z += dt * 2.2;
    this.renderHud();
  }

  private beginWhistle(next: TeamId): void {
    this.phase = "whistle";
    this.whistleTimer = 1.35;
    this.resetPossession(next, false);
  }

  private updatePlay(dt: number): void {
    this.handleUser(dt);
    this.handleAi(dt);
    this.integratePlayers(dt);
    this.updateBall(dt);
    this.maybeAutoSwitch();
    this.updateCamera(dt);
    this.syncViews(dt);
  }

  private handleUser(dt: number): void {
    const user = this.player(this.userId);
    const input = this.moveInput();
    const sprint = this.keys.has("shift") ? 1.28 : 1;
    const holding = this.holderId === user.id;
    const maxSpeed = (holding ? 5.3 : 5.8) * sprint;
    if (input.lengthSq() > 0) {
      input.normalize();
      user.vel.x = input.x * maxSpeed;
      user.vel.z = input.z * maxSpeed;
      user.facing = Math.atan2(input.x, input.z);
    } else {
      user.vel.x *= 0.78;
      user.vel.z *= 0.78;
    }

    if (this.pressed.has("q")) {
      this.cycleUser();
    }

    if (holding) {
      if (this.pressed.has("e")) this.tryPass(user);
      if (this.keys.has(" ") || this.keys.has("spacebar")) {
        this.charging = true;
        this.charge = clamp(this.charge + dt / 0.85, 0, 1.15);
        user.vel.multiplyScalar(0.35);
      } else if (this.charging) {
        this.releaseShot(user, this.charge);
      }
    } else if (this.pressed.has("e") || this.pressed.has(" ")) {
      this.trySteal(user);
    }
  }

  private moveInput(): THREE.Vector3 {
    const x = (this.keys.has("d") || this.keys.has("arrowright") ? 1 : 0) - (this.keys.has("a") || this.keys.has("arrowleft") ? 1 : 0);
    const z = (this.keys.has("w") || this.keys.has("arrowup") ? 1 : 0) - (this.keys.has("s") || this.keys.has("arrowdown") ? 1 : 0);
    const forward = this.tmp.set(0, 0, 0);
    this.camera.getWorldDirection(forward);
    forward.y = 0;
    if (forward.lengthSq() < 0.001) forward.set(0, 0, 1);
    forward.normalize();
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
    return new THREE.Vector3().addScaledVector(right, x).addScaledVector(forward, z);
  }

  private cycleUser(): void {
    const team = this.player(this.userId).team;
    const mates = this.teamPlayers(team);
    const idx = mates.findIndex((p) => p.id === this.userId);
    this.userId = mates[(idx + 1) % mates.length].id;
    this.switchedManually = true;
  }

  private maybeAutoSwitch(): void {
    if (this.switchedManually) return;
    if (this.possession === "home") {
      if (this.holderId !== null) this.userId = this.holderId;
    } else {
      const ball = this.holderId !== null ? this.player(this.holderId).pos : this.ballPos;
      let best = this.teamPlayers("home")[0];
      let bestD = Infinity;
      for (const p of this.teamPlayers("home")) {
        const d = dist2(p.pos, ball);
        if (d < bestD) {
          bestD = d;
          best = p;
        }
      }
      this.userId = best.id;
    }
  }

  private handleAi(dt: number): void {
    this.aiThink -= dt;
    const holder = this.holderId !== null ? this.player(this.holderId) : null;
    for (const p of this.players) {
      if (p.id === this.userId) continue;
      const target = this.aiTarget(p, holder);
      const to = target.sub(p.pos);
      to.y = 0;
      const dist = to.length();
      const max = p.team === this.possession ? 4.7 : 4.9;
      if (dist > 0.15) {
        to.normalize();
        p.vel.x = to.x * max;
        p.vel.z = to.z * max;
        p.facing = Math.atan2(to.x, to.z);
      } else {
        p.vel.multiplyScalar(0.7);
      }
    }

    if (holder && holder.id !== this.userId && holder.team === this.possession && this.ballMode === "held" && this.aiThink <= 0) {
      this.aiThink = 0.35 + Math.random() * 0.25;
      this.aiDecide(holder);
    }
  }

  private aiTarget(p: Player, holder: Player | null): THREE.Vector3 {
    const hoop = this.hoopFor(p.team === this.possession ? p.team : this.possession);
    const dir = this.attackDir(this.possession);
    if (p.team === this.possession) {
      if (holder && holder.id === p.id) {
        return new THREE.Vector3(clamp(p.pos.x * 0.4, -3, 3), 0, hoop.z - dir * 6.2);
      }
      const slot = p.id % 5;
      const spots = [
        [0, -dir * 6.5],
        [-5.4, -dir * 1.6],
        [5.4, -dir * 1.6],
        [-2.8, dir * 3.8],
        [2.8, dir * 4.2],
      ][slot];
      return new THREE.Vector3(spots[0], 0, hoop.z + spots[1] - dir * 0);
    }
    const mark = this.players.find((o) => o.team === this.possession && o.number === p.number) ?? this.teamPlayers(this.possession)[p.id % 5];
    const basket = this.hoopFor(this.possession);
    return new THREE.Vector3(
      mark.pos.x * 0.75 + basket.x * 0.25,
      0,
      mark.pos.z * 0.7 + basket.z * 0.3,
    );
  }

  private aiDecide(holder: Player): void {
    const hoop = this.hoopFor(holder.team);
    const d = dist2(holder.pos, hoop);
    const pressure = this.nearestOpponent(holder);
    if (d < 7.4 && pressure > 1.3 && Math.random() < 0.55) {
      this.releaseShot(holder, 0.72 + Math.random() * 0.12);
      return;
    }
    if ((pressure < 1.4 || Math.random() < 0.28) && this.tryPass(holder)) {
      return;
    }
    if (d < 9.5 && Math.random() < 0.22) {
      this.releaseShot(holder, 0.7);
    }
  }

  private nearestOpponent(p: Player): number {
    let best = Infinity;
    for (const o of this.players) {
      if (o.team === p.team) continue;
      best = Math.min(best, dist2(p.pos, o.pos));
    }
    return best;
  }

  private integratePlayers(dt: number): void {
    for (const p of this.players) {
      p.pos.x = clamp(p.pos.x + p.vel.x * dt, -HALF_WIDTH + 0.4, HALF_WIDTH - 0.4);
      p.pos.z = clamp(p.pos.z + p.vel.z * dt, -HALF_LENGTH + 0.4, HALF_LENGTH - 0.4);
      p.speed = Math.hypot(p.vel.x, p.vel.z);
    }
    for (let i = 0; i < this.players.length; i += 1) {
      for (let j = i + 1; j < this.players.length; j += 1) {
        const a = this.players[i];
        const b = this.players[j];
        const dx = b.pos.x - a.pos.x;
        const dz = b.pos.z - a.pos.z;
        const d = Math.hypot(dx, dz) || 0.0001;
        const min = PLAYER_RADIUS * 2;
        if (d < min) {
          const push = (min - d) / 2;
          const nx = dx / d;
          const nz = dz / d;
          a.pos.x -= nx * push;
          a.pos.z -= nz * push;
          b.pos.x += nx * push;
          b.pos.z += nz * push;
        }
      }
    }
  }

  private tryPass(from: Player): boolean {
    const mates = this.teamPlayers(from.team).filter((p) => p.id !== from.id);
    const facing = new THREE.Vector3(Math.sin(from.facing), 0, Math.cos(from.facing));
    let best: Player | null = null;
    let bestScore = -Infinity;
    for (const mate of mates) {
      const to = mate.pos.clone().sub(from.pos);
      const dist = to.length();
      to.normalize();
      const score = to.dot(facing) * 2 + (8 - dist) * 0.08 + (this.nearestOpponent(mate) > 1.6 ? 0.4 : 0);
      if (score > bestScore) {
        bestScore = score;
        best = mate;
      }
    }
    if (!best) return false;
    this.ballMode = "pass";
    this.holderId = null;
    this.charging = false;
    this.charge = 0;
    from.action = "pass";
    from.shootTimer = 0.25;
    const duration = clamp(dist2(from.pos, best.pos) / 16, 0.28, 0.7);
    this.pass = {
      targetId: best.id,
      t: 0,
      duration,
      from: this.ballPos.clone(),
      to: best.pos.clone().add(new THREE.Vector3(0, 1.2, 0)),
    };
    this.lastTouch = from.team;
    this.audio.pass();
    return true;
  }

  private trySteal(defender: Player): void {
    if (this.holderId === null) {
      if (dist2(defender.pos, this.ballPos) < 1.1 && this.ballPos.y < 1.6) {
        this.gainPossession(defender);
      }
      return;
    }
    const holder = this.player(this.holderId);
    if (holder.team === defender.team) return;
    if (dist2(defender.pos, holder.pos) < 1.25 && Math.random() < 0.42) {
      this.banner = "Stolen";
      this.gainPossession(defender);
    }
  }

  private gainPossession(p: Player): void {
    const changed = this.possession !== p.team;
    this.holderId = p.id;
    this.possession = p.team;
    this.lastTouch = p.team;
    this.ballMode = "held";
    this.pass = null;
    if (changed) this.shotClock = SHOT_CLOCK;
    this.switchedManually = false;
    if (p.team === "home") this.userId = p.id;
  }

  private releaseShot(shooter: Player, charge: number): void {
    this.charging = false;
    this.charge = 0;
    const hoop = this.hoopFor(shooter.team);
    const distance = dist2(shooter.pos, hoop);
    const sweet = 1 - Math.min(1, Math.abs(charge - 0.76) / 0.34);
    const contest = clamp((1.8 - this.nearestOpponent(shooter)) / 1.8, 0, 1);
    const layup = distance < 2.4;
    const error = (layup ? 0.08 : 0.12 + distance * 0.028) * (1.2 - sweet) + contest * 0.28 + (charge > 1.02 ? 0.4 : 0);
    const target = hoop.clone();
    target.y = RIM_HEIGHT + 0.34;
    target.x += (Math.random() - 0.5) * error * 2.1;
    target.z += (Math.random() - 0.5) * error * 2.1;
    const start = new THREE.Vector3(shooter.pos.x, layup ? 2.15 : 2.05, shooter.pos.z);
    const flight = clamp(0.72 + distance * 0.062, 0.78, 1.28);
    this.ballVel.set(
      (target.x - start.x) / flight,
      (target.y - start.y - 0.5 * GRAVITY * flight * flight) / flight,
      (target.z - start.z) / flight,
    );
    this.ballPos.copy(start);
    this.ballMode = "shot";
    this.holderId = null;
    this.shotFrom.copy(shooter.pos);
    this.shotTeam = shooter.team;
    this.scoredThisFlight = false;
    this.lastTouch = shooter.team;
    shooter.action = "shoot";
    shooter.shootTimer = 0.4;
    this.audio.bounce();
  }

  private updateBall(dt: number): void {
    if (this.ballMode === "held" && this.holderId !== null) {
      const holder = this.player(this.holderId);
      this.dribblePhase += dt * (8 + holder.speed);
      const bounce = Math.abs(Math.sin(this.dribblePhase * 2.2));
      const side = new THREE.Vector3(Math.cos(holder.facing) * 0.32, 0, -Math.sin(holder.facing) * 0.32);
      this.ballPos.set(holder.pos.x + side.x, 0.18 + bounce * 0.85, holder.pos.z + side.z);
      if (bounce < 0.08 && holder.speed > 0.4 && this.elapsed - this.lastBounceSound > 0.18) {
        this.lastBounceSound = this.elapsed;
        this.audio.bounce();
      }
      holder.action = "dribble";
      return;
    }

    if (this.ballMode === "pass" && this.pass) {
      this.pass.t += dt;
      const u = clamp(this.pass.t / this.pass.duration, 0, 1);
      const target = this.player(this.pass.targetId);
      this.pass.to.set(target.pos.x, 1.2, target.pos.z);
      this.ballPos.lerpVectors(this.pass.from, this.pass.to, u);
      this.ballPos.y += Math.sin(u * Math.PI) * 0.7;
      if (u >= 1) {
        this.gainPossession(target);
      }
      return;
    }

    const steps = 3;
    const step = dt / steps;
    for (let i = 0; i < steps; i += 1) {
      this.ballPrev.copy(this.ballPos);
      this.ballVel.y += GRAVITY * step;
      this.ballPos.addScaledVector(this.ballVel, step);

      if (this.ballPos.y < BALL_RADIUS) {
        this.ballPos.y = BALL_RADIUS;
        if (this.ballVel.y < 0) this.ballVel.y *= -0.58;
        this.ballVel.x *= 0.82;
        this.ballVel.z *= 0.82;
        if (this.elapsed - this.lastBounceSound > 0.12) {
          this.lastBounceSound = this.elapsed;
          this.audio.bounce();
        }
        if (this.ballMode === "shot" && Math.abs(this.ballVel.y) < 2.2) {
          this.ballMode = "loose";
        }
      }

      if (this.collideHoops()) return;
    }

    const oob =
      this.ballPos.y < 1.35 &&
      (Math.abs(this.ballPos.x) > HALF_WIDTH + 0.15 || Math.abs(this.ballPos.z) > HALF_LENGTH + 0.15);
    if (oob) {
      this.banner = "Out of bounds";
      this.beginWhistle(this.lastTouch === "home" ? "away" : "home");
      return;
    }

    if (this.ballMode === "loose" || (this.ballMode === "shot" && this.ballPos.y < 1.4 && this.ballVel.y < 0)) {
      let nearest: Player | null = null;
      let best = 0.85;
      for (const p of this.players) {
        const d = dist2(p.pos, this.ballPos);
        if (d < best) {
          best = d;
          nearest = p;
        }
      }
      if (nearest && this.ballPos.y < 1.5) {
        this.gainPossession(nearest);
      }
    }
  }

  private collideHoops(): boolean {
    for (const hoop of [this.arena.hoops.home, this.arena.hoops.away]) {
      const dx = this.ballPos.x - hoop.position.x;
      const dz = this.ballPos.z - hoop.position.z;
      const radial = Math.hypot(dx, dz);
      if (this.ballMode === "shot" && !this.scoredThisFlight && this.ballVel.y < 0) {
        const crossed = this.ballPrev.y >= RIM_HEIGHT - 0.04 && this.ballPos.y <= RIM_HEIGHT + 0.08;
        const droppingIn = this.ballPos.y < RIM_HEIGHT + 0.12 && this.ballPos.y > RIM_HEIGHT - 0.22 && radial < RIM_RADIUS + 0.03;
        if ((crossed && radial < RIM_RADIUS + 0.05) || droppingIn) {
          this.scoredThisFlight = true;
          this.registerScore();
          return true;
        }
      }
      if (radial > RIM_RADIUS - 0.02 && Math.abs(this.ballPos.y - RIM_HEIGHT) < 0.16 && radial < RIM_RADIUS + BALL_RADIUS && radial > RIM_RADIUS - BALL_RADIUS) {
        const nx = dx / (radial || 1);
        const nz = dz / (radial || 1);
        this.ballVel.x += nx * 2.4;
        this.ballVel.z += nz * 2.4;
        this.ballVel.y = Math.abs(this.ballVel.y) * 0.35;
        this.audio.clank();
      }
      const boardZ = hoop.position.z + (hoop.team === "home" ? -0.18 : 0.18);
      if (
        Math.abs(this.ballPos.x) < 0.95 &&
        this.ballPos.y > 2.95 &&
        this.ballPos.y < 4.05 &&
        Math.abs(this.ballPos.z - boardZ) < 0.12
      ) {
        this.ballVel.z *= -0.55;
        this.ballPos.z = boardZ + Math.sign(this.ballPos.z - boardZ || 1) * 0.13;
      }
    }
    return false;
  }

  private registerScore(): void {
    const three = dist2(this.shotFrom, this.hoopFor(this.shotTeam)) >= THREE_RADIUS - 0.2;
    const pts = three ? 3 : 2;
    if (this.shotTeam === "home") this.homeScore += pts;
    else this.awayScore += pts;
    this.banner = `${this.shotTeam === "home" ? HOME.name : AWAY.name} +${pts}`;
    this.audio.swish();
    this.ballMode = "loose";
    this.beginWhistle(this.shotTeam === "home" ? "away" : "home");
  }

  private updateCamera(dt: number): void {
    const focus = this.holderId !== null ? this.player(this.holderId).pos : this.ballPos;
    const user = this.player(this.userId);
    const dir = this.attackDir(this.possession);
    const hoop = this.hoopFor(this.possession);
    const nearBaseline = Math.abs(focus.z) > HALF_LENGTH - 4.5;
    const desired = nearBaseline
      ? new THREE.Vector3(focus.x * 0.25, 5.6, hoop.z - dir * 8.8)
      : new THREE.Vector3(user.pos.x * 0.45 + focus.x * 0.2, 4.35, user.pos.z - dir * 6.6);
    desired.x = clamp(desired.x, -HALF_WIDTH + 1.2, HALF_WIDTH - 1.2);
    desired.z = clamp(desired.z, -HALF_LENGTH + 1.6, HALF_LENGTH - 1.6);
    this.camPos.lerp(desired, 1 - Math.pow(0.00015, dt));
    this.camPos.x = clamp(this.camPos.x, -HALF_WIDTH + 0.9, HALF_WIDTH - 0.9);
    this.camPos.z = clamp(this.camPos.z, -HALF_LENGTH + 1.2, HALF_LENGTH - 1.2);
    const lookTarget = nearBaseline
      ? new THREE.Vector3(hoop.x, 2.4, hoop.z)
      : new THREE.Vector3(focus.x * 0.7, 1.55, clamp(focus.z + dir * 3.2, -HALF_LENGTH + 0.4, HALF_LENGTH - 0.4));
    this.look.lerp(lookTarget, 1 - Math.pow(0.00015, dt));
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.look);
  }

  private idleCamera(dt: number): void {
    const t = this.elapsed * 0.15;
    this.camPos.lerp(new THREE.Vector3(Math.sin(t) * 8.5, 7.2, Math.cos(t) * 13.5), 1 - Math.pow(0.01, dt));
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(0, 1.1, 0);
  }

  private syncViews(dt: number): void {
    const ringExists = this.scene.getObjectByName("user-ring");
    let ring = ringExists as THREE.Mesh | undefined;
    if (!ring) {
      ring = new THREE.Mesh(
        new THREE.RingGeometry(0.42, 0.52, 24),
        new THREE.MeshBasicMaterial({ color: 0xe2b15a, side: THREE.DoubleSide }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.name = "user-ring";
      this.scene.add(ring);
    }
    const user = this.player(this.userId);
    ring.position.set(user.pos.x, 0.03, user.pos.z);

    for (const p of this.players) {
      p.view.root.position.set(p.pos.x, 0, p.pos.z);
      p.view.root.rotation.y = p.facing;
      if (p.shootTimer > 0) p.shootTimer -= dt;
      let action: AthleteAction = p.speed > 0.5 ? "run" : "idle";
      if (p.shootTimer > 0) action = p.action;
      else if (this.holderId === p.id) action = "dribble";
      else if (p.team !== this.possession) action = p.speed > 0.5 ? "defend" : "defend";
      animateAthlete(p.view, dt, p.speed, action);
    }
  }

  private mountHud(): void {
    this.hud.innerHTML = `
      <div class="scorebug">
        <div class="team home">
          <span class="swatch" style="background:${HOME.css}"></span>
          <div>
            <h2>${HOME.name}</h2>
            <div class="pts" data-home-score>0</div>
          </div>
        </div>
        <div class="clockbox">
          <div class="clock" data-clock>2:00</div>
          <div class="meta" data-meta>H1 · 24</div>
        </div>
        <div class="team away">
          <div>
            <h2>${AWAY.name}</h2>
            <div class="pts" data-away-score>0</div>
          </div>
          <span class="swatch" style="background:${AWAY.css}"></span>
        </div>
      </div>
      <div class="banner" data-banner>Tip-off</div>
      <div class="help">
        Move WASD / arrows · Sprint Shift<br />
        Shoot hold Space · Pass E · Steal E / Space<br />
        Switch player Q · Start Enter
      </div>
      <div class="meter" data-meter>
        <div class="sweet"></div>
        <div class="fill" data-meter-fill></div>
      </div>
      <div data-overlay></div>
    `;
    this.scorebugHome = this.hud.querySelector("[data-home-score]") as HTMLElement;
    this.scorebugAway = this.hud.querySelector("[data-away-score]") as HTMLElement;
    this.scorebugClock = this.hud.querySelector("[data-clock]") as HTMLElement;
    this.scorebugMeta = this.hud.querySelector("[data-meta]") as HTMLElement;
    this.bannerEl = this.hud.querySelector("[data-banner]") as HTMLElement;
    this.meterEl = this.hud.querySelector("[data-meter]") as HTMLElement;
    this.meterFill = this.hud.querySelector("[data-meter-fill]") as HTMLElement;
    this.overlayEl = this.hud.querySelector("[data-overlay]") as HTMLElement;
  }

  private renderHud(): void {
    this.scorebugHome.textContent = String(this.homeScore);
    this.scorebugAway.textContent = String(this.awayScore);
    this.scorebugClock.textContent = formatClock(this.gameClock);
    this.scorebugMeta.textContent = `H${this.half} · ${Math.ceil(Math.max(0, this.shotClock))}`;
    this.bannerEl.textContent = this.banner;
    const showMeter = this.charging && this.phase === "playing";
    this.meterEl.classList.toggle("show", showMeter);
    this.meterFill.style.height = `${Math.min(100, this.charge * 100)}%`;
    if (this.hudPhase !== this.phase) {
      this.hudPhase = this.phase;
      this.overlayEl.innerHTML = this.overlayHtml();
      this.overlayEl.querySelectorAll("button[data-start]").forEach((button) => {
        button.addEventListener("click", () => this.startMatch());
      });
    } else if (this.phase === "over") {
      const line = this.overlayEl.querySelector("[data-final]");
      if (line) {
        line.textContent = `${this.banner}. Play another short game whenever you want.`;
      }
    }
  }

  private overlayHtml(): string {
    if (this.phase === "menu") {
      return `
        <div class="overlay">
          <div class="panel">
            <p class="kicker">Exhibition court</p>
            <h1>RIMLINE</h1>
            <p>Northline hosts Redstone in a short 5-on-5. Take the ball up the floor, swing it, and beat the buzzer.</p>
            <ul>
              <li>WASD or arrows to move, Shift to sprint</li>
              <li>Hold Space to load a shot, release in the gold window</li>
              <li>E to pass on offense, E or Space to steal on defense</li>
              <li>Q switches players; the camera follows the ball</li>
            </ul>
            <button data-start="1">Start game</button>
          </div>
        </div>
      `;
    }
    if (this.phase === "over") {
      return `
        <div class="overlay">
          <div class="panel">
            <p class="kicker">Final</p>
            <h1>RIMLINE</h1>
            <div class="final-score">
              <span>${HOME.name} ${this.homeScore}</span>
              <span>${AWAY.name} ${this.awayScore}</span>
            </div>
            <p data-final>${this.banner}. Play another short game whenever you want.</p>
            <button data-start="1">Play again</button>
          </div>
        </div>
      `;
    }
    return "";
  }
}
