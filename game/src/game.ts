import * as THREE from "three";
import { animateAthlete, createAthlete, type AthleteAction, type AthleteView } from "./athlete";
import { GameAudio } from "./audio";
import {
  AWAY,
  BALL_RADIUS,
  CORNER_THREE_X,
  COURT_LENGTH,
  COURT_WIDTH,
  GRAVITY,
  HALF_LENGTH,
  HALF_WIDTH,
  HOME,
  KEY_DEPTH,
  PLAYER_RADIUS,
  QUARTER_SECONDS,
  QUARTERS,
  RIM_HEIGHT,
  RIM_RADIUS,
  SHOT_CLOCK,
  THREE_RADIUS,
  type TeamId,
} from "./constants";
import { buildArena, createBallMesh, type Arena } from "./court";
import { emptyLine, ROSTERS, type BoxLine, type Position, type Ratings } from "./roster";

type Phase = "menu" | "tipoff" | "playing" | "whistle" | "dead" | "freethrow" | "quarter" | "halftime" | "over";
type BallMode = "held" | "pass" | "shot" | "loose";
type CameraMode = "broadcast" | "follow";
type ShotKind = "jumper" | "layup" | "dunk" | "free";

type Player = {
  id: number;
  team: TeamId;
  name: string;
  last: string;
  number: number;
  posLabel: Position;
  height: number;
  ratings: Ratings;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  facing: number;
  view: AthleteView;
  speed: number;
  action: AthleteAction;
  shootTimer: number;
  stamina: number;
  hand: 1 | -1;
  moveTimer: number;
  stumble: number;
  lift: number;
  contesting: boolean;
  stats: BoxLine;
};

type PassState = {
  targetId: number;
  passerId: number;
  t: number;
  duration: number;
  from: THREE.Vector3;
  arc: number;
  lead: THREE.Vector3;
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function dist2(a: THREE.Vector3, b: THREE.Vector3): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

function formatClock(seconds: number): string {
  const safe = Math.max(0, seconds);
  if (safe < 10) return safe.toFixed(1);
  const s = Math.ceil(safe);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, "0")}`;
}

function isThreePoint(pos: THREE.Vector3, hoop: THREE.Vector3): boolean {
  if (Math.abs(pos.x) >= CORNER_THREE_X) return true;
  return dist2(pos, hoop) >= THREE_RADIUS - 0.05;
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
  private readonly camPos = new THREE.Vector3(-15.2, 9.4, 0);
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
  private shooterId = 0;
  private shotKind: ShotKind = "jumper";
  private shotThree = false;
  private scoredThisFlight = false;
  private shotAge = 0;
  private assistId: number | null = null;
  private assistTimer = 0;
  private homeScore = 0;
  private awayScore = 0;
  private quarterClock = QUARTER_SECONDS;
  private shotClock = SHOT_CLOCK;
  private quarter = 1;
  private whistleTimer = 0;
  private banner = "Tip-off";
  private feed: string[] = ["Northline hosts Redstone."];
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
  private cameraMode: CameraMode = "follow";
  private shootLocked = false;
  private deadBallTimer = 0;
  private inboundAfter: TeamId | null = null;
  private looseAge = 0;
  private reboundHold = 0;
  private missNoted = false;
  private pendingEnd = false;
  private tipTimer = 0;
  private tipHome = 0;
  private tipAway = 0;
  private ftLeft = 0;
  private ftTeam: TeamId = "home";
  private ftShooter = 0;
  private ftAndOne = false;
  private ftDelay = 0;
  private scorebugHome!: HTMLElement;
  private scorebugAway!: HTMLElement;
  private scorebugClock!: HTMLElement;
  private scorebugMeta!: HTMLElement;
  private bannerEl!: HTMLElement;
  private meterEl!: HTMLElement;
  private meterFill!: HTMLElement;
  private meterSweet!: HTMLElement;
  private overlayEl!: HTMLElement;
  private cardEl!: HTMLElement;
  private feedEl!: HTMLElement;
  private radar!: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement, hud: HTMLElement) {
    this.hud = hud;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.camera = new THREE.PerspectiveCamera(46, 1, 0.1, 160);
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
      const rawDt = Math.min(0.25, Math.max(0, (now - this.lastFrame) / 1000));
      this.lastFrame = now;
      let remaining = rawDt;
      let inputFrame = true;
      while (remaining > 0) {
        const step = Math.min(0.033, remaining);
        this.update(step, step);
        if (inputFrame) {
          this.pressed.clear();
          inputFrame = false;
        }
        remaining -= step;
      }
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
      gameClock: this.quarterClock,
      quarter: this.quarter,
      shotClock: this.shotClock,
      possession: this.possession,
      holderId: this.holderId,
      ballMode: this.ballMode,
      userId: this.userId,
      banner: this.banner,
      cameraMode: this.cameraMode,
      ball: { x: this.ballPos.x, y: this.ballPos.y, z: this.ballPos.z },
    };
  }

  startMatch(): void {
    this.audio.unlock();
    this.homeScore = 0;
    this.awayScore = 0;
    this.quarter = 1;
    this.quarterClock = QUARTER_SECONDS;
    this.shotClock = SHOT_CLOCK;
    this.pendingEnd = false;
    for (const p of this.players) {
      p.stats = emptyLine();
      p.stamina = 100;
    }
    this.feed = ["Tip-off at Rimline Arena."];
    this.beginTipoff();
    this.renderHud();
  }

  private spawnTeams(): void {
    (["home", "away"] as const).forEach((team) => {
      const colors = team === "home" ? HOME : AWAY;
      ROSTERS[team].forEach((spot, i) => {
        const view = createAthlete(colors.primary, colors.secondary, spot.number, spot.skin, spot.hair, colors.short, spot.last, spot.height);
        this.scene.add(view.root);
        this.players.push({
          id: (team === "home" ? 0 : 5) + i,
          team,
          name: spot.name,
          last: spot.last,
          number: spot.number,
          posLabel: spot.pos,
          height: spot.height,
          ratings: spot.ratings,
          pos: new THREE.Vector3(),
          vel: new THREE.Vector3(),
          facing: team === "home" ? 0 : Math.PI,
          view,
          speed: 0,
          action: "idle",
          shootTimer: 0,
          stamina: 100,
          hand: 1,
          moveTimer: 0,
          stumble: 0,
          lift: 0,
          contesting: false,
          stats: emptyLine(),
        });
      });
    });
  }

  private bindInput(): void {
    window.addEventListener("keydown", (event) => {
      const key = event.key.toLowerCase();
      if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) event.preventDefault();
      if (!this.keys.has(key)) this.pressed.add(key);
      this.keys.add(key);
      if (key === "enter" && (this.phase === "menu" || this.phase === "over")) this.startMatch();
      if (key === "c" && this.phase !== "menu") this.cameraMode = this.cameraMode === "broadcast" ? "follow" : "broadcast";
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

  private note(line: string): void {
    this.banner = line;
    this.feed.unshift(line);
    if (this.feed.length > 5) this.feed.pop();
  }

  private beginTipoff(): void {
    this.phase = "tipoff";
    this.tipTimer = 1.6;
    this.tipHome = 0;
    this.tipAway = 0;
    this.ballMode = "loose";
    this.holderId = null;
    this.charging = false;
    this.charge = 0;
    this.note(this.quarter === 3 ? "Second-half tip" : "Jump ball");
    for (const p of this.players) {
      p.vel.set(0, 0, 0);
      p.lift = 0;
      p.stumble = 0;
    }
    const homeC = this.players[4];
    const awayC = this.players[9];
    homeC.pos.set(0, 0, -0.7);
    awayC.pos.set(0, 0, 0.7);
    homeC.facing = 0;
    awayC.facing = Math.PI;
    this.teamPlayers("home").forEach((p, i) => {
      if (p.id === homeC.id) return;
      p.pos.set(-4 + i * 2.2, 0, -4.5);
    });
    this.teamPlayers("away").forEach((p, i) => {
      if (p.id === awayC.id) return;
      p.pos.set(-4 + i * 2.2, 0, 4.5);
    });
    this.userId = homeC.id;
    this.ballPos.set(0, 2.4, 0);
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
    this.assistId = null;
    const dir = this.attackDir(team);
    const spots = [
      new THREE.Vector3(0, 0, tipoff ? -dir * 1.2 : -dir * 7.2),
      new THREE.Vector3(-5.4, 0, -dir * 2.2),
      new THREE.Vector3(5.4, 0, -dir * 2.2),
      new THREE.Vector3(-3.2, 0, dir * 3.4),
      new THREE.Vector3(2.4, 0, dir * 4.6),
    ];
    const offense = this.teamPlayers(team);
    const defense = this.teamPlayers(team === "home" ? "away" : "home");
    offense.forEach((p, i) => {
      p.pos.copy(spots[i]);
      p.vel.set(0, 0, 0);
      p.facing = dir > 0 ? 0 : Math.PI;
      p.lift = 0;
      p.stumble = 0;
    });
    defense.forEach((p, i) => {
      p.pos.set(spots[i].x * 0.82, 0, spots[i].z + dir * 1.45);
      p.vel.set(0, 0, 0);
      p.facing = dir > 0 ? Math.PI : 0;
      p.lift = 0;
    });
    this.holderId = offense[0].id;
    this.userId = team === "home" ? offense[0].id : defense[0].id;
    this.ballPos.set(offense[0].pos.x + 0.28, 1.05, offense[0].pos.z);
  }

  private update(dt: number, rawDt = dt): void {
    this.elapsed += dt;
    this.assistTimer = Math.max(0, this.assistTimer - dt);
    this.arena.updateNets(dt);
    if (this.phase === "tipoff") this.updateTipoff(dt);
    else if (this.phase === "playing") this.updateClockedPlay(dt, rawDt);
    else if (this.phase === "dead") this.updateDeadBall(dt);
    else if (this.phase === "freethrow") this.updateFreeThrow(dt);
    else if (this.phase === "whistle" || this.phase === "quarter" || this.phase === "halftime") {
      this.whistleTimer -= dt;
      this.updateCamera(dt);
      this.syncViews(dt);
      if (this.whistleTimer <= 0) this.resumeAfterStoppage();
    } else {
      this.idleCamera(dt);
      this.syncViews(dt);
    }

    this.ballMesh.position.copy(this.ballPos);
    this.ballMesh.rotation.x += this.ballVel.z * dt * 0.8 + dt * 1.5;
    this.ballMesh.rotation.z += this.ballVel.x * dt * 0.8;
    this.arena.setBoard(this.homeScore, this.awayScore, formatClock(this.quarterClock), Math.ceil(Math.max(0, this.shotClock)), `Q${this.quarter}`);
    this.renderHud();
  }

  private updateTipoff(dt: number): void {
    this.tipTimer -= dt;
    this.ballPos.y = 2.2 + Math.sin((1.6 - this.tipTimer) * 3.2) * 0.8;
    if (this.pressed.has(" ")) this.tipHome = Math.max(this.tipHome, 1 - Math.abs(this.tipTimer - 0.55));
    this.players[4].lift = this.tipHome * 0.55;
    this.players[9].lift = Math.max(0, 0.7 - Math.abs(this.tipTimer - 0.5)) * 0.7;
    this.tipAway = this.players[9].lift;
    this.updateCamera(dt);
    this.syncViews(dt);
    if (this.tipTimer > 0) return;
    const homeWins = this.tipHome + this.players[4].ratings.vertical / 200 >= this.tipAway + 0.15;
    const winner = homeWins ? this.players[0] : this.players[5];
    this.phase = "playing";
    this.resetPossession(winner.team, true);
    this.gainPossession(winner);
    this.shootLocked = true;
    this.charging = false;
    this.charge = 0;
    this.note(homeWins ? "Northline wins the tip" : "Redstone wins the tip");
  }

  private updateClockedPlay(dt: number, rawDt: number): void {
    if (!this.pendingEnd) {
      this.quarterClock -= rawDt;
      this.shotClock -= rawDt;
    }
    if (this.quarterClock <= 0) {
      this.quarterClock = 0;
      this.pendingEnd = true;
    }
    if (this.pendingEnd && this.ballMode === "held") {
      this.endPeriod();
      return;
    }
    if (this.shotClock <= 0 && this.ballMode === "held") {
      this.note("Shot clock");
      this.beginWhistle(this.possession === "home" ? "away" : "home");
      return;
    }
    this.updatePlay(dt);
  }

  private endPeriod(): void {
    this.pendingEnd = false;
    this.audio.buzzer();
    if (this.quarter >= QUARTERS) {
      this.phase = "over";
      this.note(this.homeScore === this.awayScore ? "Tie game" : this.homeScore > this.awayScore ? "Northline wins" : "Redstone wins");
      return;
    }
    this.quarter += 1;
    this.quarterClock = QUARTER_SECONDS;
    if (this.quarter === 3) {
      this.phase = "halftime";
      this.whistleTimer = 2.4;
      this.note("Halftime");
    } else {
      this.phase = "quarter";
      this.whistleTimer = 1.6;
      this.note(`End of Q${this.quarter - 1}`);
    }
  }

  private resumeAfterStoppage(): void {
    if (this.phase === "halftime") {
      this.beginTipoff();
      return;
    }
    if (this.phase === "quarter") {
      this.phase = "playing";
      this.resetPossession(this.quarter % 2 === 0 ? "away" : "home", false);
      this.note(`Q${this.quarter}`);
      return;
    }
    this.phase = "playing";
  }

  private beginWhistle(next: TeamId): void {
    this.phase = "whistle";
    this.whistleTimer = 1.25;
    this.deadBallTimer = 0;
    this.inboundAfter = null;
    this.audio.whistle();
    this.resetPossession(next, false);
  }

  private holdDeadBall(next: TeamId, seconds: number): void {
    this.phase = "dead";
    this.deadBallTimer = seconds;
    this.inboundAfter = next;
    this.holderId = null;
    this.ballMode = "loose";
  }

  private updateDeadBall(dt: number): void {
    this.deadBallTimer -= dt;
    this.ballVel.y += GRAVITY * dt;
    this.ballPos.addScaledVector(this.ballVel, dt);
    if (this.ballPos.y < BALL_RADIUS) {
      this.ballPos.y = BALL_RADIUS;
      if (this.ballVel.y < 0) this.ballVel.y *= -0.42;
      this.ballVel.x *= 0.8;
      this.ballVel.z *= 0.8;
    }
    this.updateCamera(dt);
    this.syncViews(dt);
    if (this.deadBallTimer > 0) return;
    const next = this.inboundAfter ?? (this.shotTeam === "home" ? "away" : "home");
    this.inboundAfter = null;
    if (this.pendingEnd) {
      this.endPeriod();
      return;
    }
    this.beginWhistle(next);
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
    if (user.stumble > 0) {
      user.vel.multiplyScalar(0.8);
      return;
    }
    const input = this.moveInput();
    const sprint = this.keys.has("shift") && user.stamina > 8;
    const holding = this.holderId === user.id;
    const ratingSpeed = 4.3 + user.ratings.speed / 38;
    const staminaFactor = 0.74 + 0.26 * (user.stamina / 100);
    const maxSpeed = ratingSpeed * (holding ? 0.92 : 1) * (sprint ? 1.22 : 1) * staminaFactor * (user.contesting ? 0.55 : 1);
    if (input.lengthSq() > 0) {
      input.normalize();
      user.vel.x += (input.x * maxSpeed - user.vel.x) * Math.min(1, dt * 10);
      user.vel.z += (input.z * maxSpeed - user.vel.z) * Math.min(1, dt * 10);
      if (!this.charging) user.facing = Math.atan2(input.x, input.z);
      if (sprint) user.stamina = Math.max(0, user.stamina - dt * 16);
    } else {
      user.vel.x *= Math.pow(0.02, dt);
      user.vel.z *= Math.pow(0.02, dt);
    }
    if (!sprint) user.stamina = Math.min(100, user.stamina + dt * 11);

    if (this.pressed.has("q")) this.cycleUser();
    for (let n = 1; n <= 5; n += 1) {
      if (!this.pressed.has(String(n))) continue;
      const mate = this.players[n - 1];
      if (holding) this.throwPass(user, mate, "chest");
      else {
        this.userId = mate.id;
        this.switchedManually = true;
      }
    }

    user.contesting = false;
    if (this.shootLocked && !this.keys.has(" ") && !this.keys.has("spacebar")) this.shootLocked = false;
    if (holding) {
      if (this.pressed.has("e")) this.throwPass(user, this.bestMate(user), "chest");
      if (this.pressed.has("f")) this.throwPass(user, this.bestMate(user), "bounce");
      if (this.pressed.has("r")) this.throwPass(user, this.bestMate(user), "lob");
      if (this.pressed.has("x")) this.dribbleMove(user, "cross");
      if (this.pressed.has("z")) this.dribbleMove(user, "between");
      if (this.pressed.has("b")) this.dribbleMove(user, "behind");
      if (!this.shootLocked && (this.keys.has(" ") || this.keys.has("spacebar"))) {
        this.charging = true;
        this.charge = clamp(this.charge + dt / 0.92, 0, 1.2);
        user.vel.multiplyScalar(0.42);
        const hoop = this.hoopFor(user.team);
        user.facing = Math.atan2(hoop.x - user.pos.x, hoop.z - user.pos.z);
      } else if (this.charging) {
        this.releaseShot(user, this.charge);
      }
    } else if (!this.shootLocked) {
      if (this.keys.has(" ") || this.keys.has("spacebar")) {
        user.contesting = true;
        user.action = "contest";
        this.tryBlock(user);
      }
      if (this.pressed.has("e")) this.trySteal(user);
    }
  }

  private moveInput(): THREE.Vector3 {
    const x = (this.keys.has("d") || this.keys.has("arrowright") ? 1 : 0) - (this.keys.has("a") || this.keys.has("arrowleft") ? 1 : 0);
    const z = (this.keys.has("w") || this.keys.has("arrowup") ? 1 : 0) - (this.keys.has("s") || this.keys.has("arrowdown") ? 1 : 0);
    if (this.cameraMode === "broadcast") return new THREE.Vector3(z, 0, x);
    const forward = this.tmp.set(0, 0, 0);
    this.camera.getWorldDirection(forward);
    forward.y = 0;
    if (forward.lengthSq() < 0.001) forward.set(0, 0, 1);
    forward.normalize();
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
    return new THREE.Vector3().addScaledVector(right, x).addScaledVector(forward, z);
  }

  private cycleUser(): void {
    const mates = this.teamPlayers(this.player(this.userId).team);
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
      p.stamina = Math.min(100, p.stamina + dt * 6);
      if (p.stumble > 0) p.stumble -= dt;
      if (p.moveTimer > 0) p.moveTimer -= dt;
      if (p.id === this.userId) continue;
      if (p.stumble > 0) {
        p.vel.multiplyScalar(0.7);
        continue;
      }
      const target = this.aiTarget(p, holder);
      const to = target.sub(p.pos);
      to.y = 0;
      const dist = to.length();
      const max = 3.8 + p.ratings.speed / 42;
      if (dist > 0.2) {
        to.normalize();
        p.vel.x = to.x * max;
        p.vel.z = to.z * max;
        p.facing = Math.atan2(to.x, to.z);
      } else p.vel.multiplyScalar(0.72);
      p.contesting = p.team !== this.possession && holder !== null && dist2(p.pos, holder.pos) < 1.7;
    }

    if (this.reboundHold <= 0 && holder && holder.id !== this.userId && holder.team === this.possession && this.ballMode === "held" && this.aiThink <= 0) {
      this.aiThink = 0.28 + Math.random() * 0.22;
      this.aiDecide(holder);
    }
  }

  private aiTarget(p: Player, holder: Player | null): THREE.Vector3 {
    if (this.ballMode === "shot" || this.ballMode === "loose" || this.ballMode === "pass") {
      if (dist2(p.pos, this.ballPos) < 4.5 || p.posLabel === "C" || p.posLabel === "PF") {
        return new THREE.Vector3(this.ballPos.x, 0, this.ballPos.z);
      }
    }
    const hoop = this.hoopFor(this.possession);
    const dir = this.attackDir(this.possession);
    if (p.team === this.possession) {
      if (holder && holder.id === p.id) {
        const laneOpen = this.nearestOpponent(holder) > 1.8;
        const driveZ = laneOpen ? hoop.z - dir * 3.4 : hoop.z - dir * 6.4;
        return new THREE.Vector3(clamp(holder.pos.x * 0.35, -2.4, 2.4), 0, driveZ);
      }
      const slot = p.id % 5;
      const spots = [
        [0, -6.6],
        [-6.1, -1.2],
        [6.1, -1.2],
        [-2.6, 3.6],
        [2.2, 4.5],
      ][slot];
      return new THREE.Vector3(spots[0], 0, hoop.z + dir * spots[1]);
    }
    const mark = this.teamPlayers(this.possession)[p.id % 5];
    const basket = this.hoopFor(this.possession);
    const help = holder && dist2(holder.pos, basket) < 5.5 && p.posLabel === "C";
    if (help && holder) {
      return new THREE.Vector3(holder.pos.x * 0.4 + basket.x * 0.6, 0, holder.pos.z * 0.45 + basket.z * 0.55);
    }
    return new THREE.Vector3(mark.pos.x * 0.72 + basket.x * 0.28, 0, mark.pos.z * 0.68 + basket.z * 0.32);
  }

  private aiDecide(holder: Player): void {
    const hoop = this.hoopFor(holder.team);
    const d = dist2(holder.pos, hoop);
    const pressure = this.nearestOpponent(holder);
    const openMate = this.teamPlayers(holder.team).find((m) => m.id !== holder.id && this.nearestOpponent(m) > 2.3 && dist2(m.pos, hoop) < 8.5);
    if (pressure < 1.35 && Math.random() < 0.45) this.dribbleMove(holder, Math.random() < 0.5 ? "cross" : "between");
    if (d < 2.5 && holder.ratings.finish > 80 && pressure > 1.1) {
      this.releaseShot(holder, 0.78);
      return;
    }
    if (d < 7.2 && pressure > 1.5 && Math.random() < 0.5 + holder.ratings.shoot / 400) {
      this.releaseShot(holder, 0.7 + Math.random() * 0.1);
      return;
    }
    if (openMate && (pressure < 1.6 || Math.random() < 0.4)) {
      this.throwPass(holder, openMate, pressure < 1.2 ? "lob" : "chest");
      return;
    }
    if ((pressure < 1.45 || Math.random() < 0.25) && this.throwPass(holder, this.bestMate(holder), "chest")) return;
    if (d < 9.2 && holder.ratings.shoot > 74 && Math.random() < 0.2) this.releaseShot(holder, 0.74);
  }

  private nearestOpponent(p: Player): number {
    let best = Infinity;
    for (const o of this.players) {
      if (o.team === p.team) continue;
      best = Math.min(best, dist2(p.pos, o.pos));
    }
    return best;
  }

  private nearestOpponentPlayer(p: Player): Player | null {
    let best: Player | null = null;
    let bestD = Infinity;
    for (const o of this.players) {
      if (o.team === p.team) continue;
      const d = dist2(p.pos, o.pos);
      if (d < bestD) {
        bestD = d;
        best = o;
      }
    }
    return best;
  }

  private integratePlayers(dt: number): void {
    for (const p of this.players) {
      p.pos.x = clamp(p.pos.x + p.vel.x * dt, -HALF_WIDTH + 0.4, HALF_WIDTH - 0.4);
      p.pos.z = clamp(p.pos.z + p.vel.z * dt, -HALF_LENGTH + 0.4, HALF_LENGTH - 0.4);
      p.speed = Math.hypot(p.vel.x, p.vel.z);
      if (p.lift > 0 && p.action !== "dunk") p.lift = Math.max(0, p.lift - dt * 1.8);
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
          a.pos.x -= (dx / d) * push;
          a.pos.z -= (dz / d) * push;
          b.pos.x += (dx / d) * push;
          b.pos.z += (dz / d) * push;
        }
      }
    }
  }

  private bestMate(from: Player): Player {
    const mates = this.teamPlayers(from.team).filter((p) => p.id !== from.id);
    const facing = new THREE.Vector3(Math.sin(from.facing), 0, Math.cos(from.facing));
    let best = mates[0];
    let bestScore = -Infinity;
    for (const mate of mates) {
      const to = mate.pos.clone().sub(from.pos);
      const dist = to.length();
      to.normalize();
      const score = to.dot(facing) * 2 + (9 - dist) * 0.08 + (this.nearestOpponent(mate) > 1.8 ? 0.5 : 0);
      if (score > bestScore) {
        bestScore = score;
        best = mate;
      }
    }
    return best;
  }

  private throwPass(from: Player, target: Player, kind: "chest" | "bounce" | "lob"): boolean {
    if (this.ballMode !== "held" || this.holderId !== from.id || target.team !== from.team || target.id === from.id) return false;
    this.ballMode = "pass";
    this.holderId = null;
    this.charging = false;
    this.charge = 0;
    from.action = "pass";
    from.shootTimer = 0.28;
    const dist = dist2(from.pos, target.pos);
    const speed = kind === "lob" ? 11 : kind === "bounce" ? 13 : 16;
    const duration = clamp(dist / speed, 0.26, 0.85);
    this.pass = {
      targetId: target.id,
      passerId: from.id,
      t: 0,
      duration,
      from: this.ballPos.clone(),
      arc: kind === "lob" ? 2.1 : kind === "bounce" ? 0.15 : 0.65,
      lead: target.vel.clone().multiplyScalar(duration * 0.7),
    };
    this.lastTouch = from.team;
    this.audio.pass();
    return true;
  }

  private dribbleMove(holder: Player, kind: "cross" | "between" | "behind"): void {
    if (holder.moveTimer > 0 || this.holderId !== holder.id) return;
    holder.moveTimer = 0.42;
    holder.hand = holder.hand === 1 ? -1 : 1;
    const side = new THREE.Vector3(Math.cos(holder.facing), 0, -Math.sin(holder.facing)).multiplyScalar(holder.hand * (kind === "cross" ? 1.7 : 1.15));
    holder.pos.add(side.multiplyScalar(0.35));
    holder.vel.add(side.multiplyScalar(4.5));
    const defender = this.nearestOpponentPlayer(holder);
    const beat = defender ? (holder.ratings.handle - defender.ratings.defense) / 100 + (kind === "behind" ? 0.08 : 0.16) : 0;
    if (defender && dist2(defender.pos, holder.pos) < 1.7 && Math.random() < clamp(0.28 + beat, 0.12, 0.72)) {
      defender.stumble = 0.55;
      defender.vel.set(0, 0, 0);
      this.note(`${holder.last} shakes free`);
    }
    this.audio.squeak();
  }

  private trySteal(defender: Player): void {
    if (this.holderId === null) {
      if (dist2(defender.pos, this.ballPos) < 1.15 && this.ballPos.y < 1.7) this.gainPossession(defender, true);
      return;
    }
    const holder = this.player(this.holderId);
    if (holder.team === defender.team) return;
    const gap = dist2(defender.pos, holder.pos);
    if (gap > 1.45) return;
    const chance = clamp(0.18 + (defender.ratings.defense - holder.ratings.handle) / 180 + (holder.moveTimer > 0 ? -0.12 : 0.08), 0.08, 0.55);
    if (Math.random() < chance) {
      defender.stats.stl += 1;
      this.note(`${defender.last} steal`);
      this.gainPossession(defender, true);
      return;
    }
    if (Math.random() < 0.34) this.callFoul(defender, holder, false);
  }

  private tryBlock(defender: Player): void {
    if (this.ballMode !== "shot" || this.scoredThisFlight || this.shotAge > 0.42) return;
    const shooter = this.player(this.shooterId);
    if (shooter.team === defender.team) return;
    if (dist2(defender.pos, shooter.pos) > 1.55 && dist2(defender.pos, this.ballPos) > 1.2) return;
    const chance = clamp(0.12 + (defender.ratings.vertical + defender.height * 20 - shooter.ratings.finish) / 220, 0.05, 0.48);
    if (Math.random() > chance) return;
    defender.stats.blk += 1;
    this.ballMode = "loose";
    this.ballVel.set((Math.random() - 0.5) * 4, 3.2, (Math.random() - 0.5) * 4);
    this.note(`${defender.last} block`);
    this.audio.clank();
  }

  private callFoul(fouler: Player, victim: Player, shooting: boolean): void {
    fouler.stats.fouls += 1;
    this.audio.whistle();
    const hoop = this.hoopFor(victim.team);
    const three = shooting && isThreePoint(victim.pos, hoop);
    if (shooting && this.scoredThisFlight) {
      this.ftAndOne = true;
      this.startFreeThrows(victim, 1);
      this.note(`And-one, ${fouler.last}`);
      return;
    }
    if (shooting) {
      this.startFreeThrows(victim, three ? 3 : 2);
      this.note(`Shooting foul on ${fouler.last}`);
      return;
    }
    this.note(`Foul on ${fouler.last}`);
    this.shotClock = Math.max(this.shotClock, 14);
    this.beginWhistle(victim.team);
  }

  private startFreeThrows(shooter: Player, count: number): void {
    this.phase = "freethrow";
    this.ftLeft = count;
    this.ftTeam = shooter.team;
    this.ftShooter = shooter.id;
    this.ftDelay = 0.8;
    this.charging = false;
    this.charge = 0;
    this.ballMode = "held";
    this.holderId = shooter.id;
    this.possession = shooter.team;
    if (shooter.team === "home") this.userId = shooter.id;
    this.placeFreeThrows(shooter);
  }

  private placeFreeThrows(shooter: Player): void {
    const dir = this.attackDir(shooter.team);
    const hoop = this.hoopFor(shooter.team);
    const lineZ = hoop.z - dir * (KEY_DEPTH - 1.575);
    shooter.pos.set(0, 0, lineZ);
    shooter.vel.set(0, 0, 0);
    shooter.facing = dir > 0 ? 0 : Math.PI;
    let lane = 0;
    for (const p of this.players) {
      if (p.id === shooter.id) continue;
      const side = lane % 2 === 0 ? -1 : 1;
      const row = Math.floor(lane / 2);
      p.pos.set(side * 2.7, 0, hoop.z - dir * (2.2 + row * 0.9));
      p.vel.set(0, 0, 0);
      lane += 1;
    }
    this.ballPos.set(shooter.pos.x, 1.3, shooter.pos.z + dir * 0.3);
  }

  private updateFreeThrow(dt: number): void {
    const shooter = this.player(this.ftShooter);
    this.ftDelay -= dt;
    this.ballPos.set(shooter.pos.x + 0.2, 1.25, shooter.pos.z);
    if (shooter.id === this.userId && this.ftDelay <= 0) {
      if (this.keys.has(" ") || this.keys.has("spacebar")) {
        this.charging = true;
        this.charge = clamp(this.charge + dt / 0.9, 0, 1.15);
      } else if (this.charging) {
        this.shootFreeThrow(shooter, this.charge);
      }
    } else if (shooter.id !== this.userId && this.ftDelay <= 0) {
      this.shootFreeThrow(shooter, 0.72 + (shooter.ratings.shoot - 70) / 400);
    }
    this.updateCamera(dt);
    this.syncViews(dt);
    if (this.ballMode === "shot") {
      this.shotAge += dt;
      this.updateBall(dt);
    }
  }

  private shootFreeThrow(shooter: Player, charge: number): void {
    shooter.stats.fta += 1;
    this.charging = false;
    this.shotKind = "free";
    this.releaseShot(shooter, charge, true);
  }

  private gainPossession(p: Player, steal = false): void {
    const changed = this.possession !== p.team;
    const looseBoard = this.ballMode === "loose" || this.ballMode === "shot";
    this.holderId = p.id;
    this.possession = p.team;
    this.lastTouch = p.team;
    this.ballMode = "held";
    this.pass = null;
    if (changed) this.shotClock = SHOT_CLOCK;
    if (looseBoard && !steal) {
      p.stats.reb += 1;
      const kind = p.team === this.shotTeam ? "offensive rebound" : "defensive rebound";
      this.note(`${p.last} ${kind}`);
      this.reboundHold = 2.3;
      p.vel.set(0, 0, 0);
    }
    this.switchedManually = false;
    if (p.team === "home") this.userId = p.id;
  }

  private releaseShot(shooter: Player, charge: number, free = false): void {
    this.charging = false;
    this.charge = 0;
    const hoop = this.hoopFor(shooter.team);
    const distance = dist2(shooter.pos, hoop);
    const contest = free ? 0 : clamp((2.1 - this.nearestOpponent(shooter)) / 2.1, 0, 1);
    const defender = this.nearestOpponentPlayer(shooter);
    const dunk = !free && distance < 2.35 && shooter.ratings.finish >= 78 && shooter.speed > 2.4 && contest < 0.55;
    const layup = !free && !dunk && distance < 3.3;
    this.shotKind = free ? "free" : dunk ? "dunk" : layup ? "layup" : "jumper";
    this.shotThree = !free && !dunk && !layup && isThreePoint(shooter.pos, hoop);
    const window = clamp(0.16 + shooter.ratings.shoot / 700 - contest * 0.07 - Math.max(0, distance - 4) * 0.008, 0.06, 0.22);
    const delta = charge - 0.76;
    const sweet = Math.abs(delta) <= window;
    const grade = sweet ? (Math.abs(delta) < window * 0.35 ? "Excellent" : "Good") : delta < 0 ? "Early" : "Late";
    if (!free) this.note(`${shooter.last} ${grade}${contest > 0.45 ? " contested" : ""}`);
    const rating = layup || dunk ? shooter.ratings.finish : shooter.ratings.shoot;
    let error = (sweet ? 0.05 : 0.16 + Math.abs(delta) * 0.7) * (1.15 - rating / 140);
    error += contest * 0.22;
    if (dunk) error *= 0.35;
    if (free) error = Math.abs(charge - 0.76) * 0.8 + (100 - shooter.ratings.shoot) * 0.004;
    const target = hoop.clone();
    target.y = RIM_HEIGHT + (dunk ? 0.05 : 0.28);
    target.x += (Math.random() - 0.5) * error * 2.2;
    target.z += (Math.random() - 0.5) * error * 2.2;
    const start = new THREE.Vector3(shooter.pos.x, dunk ? shooter.height * 0.92 : shooter.height * 0.78, shooter.pos.z);
    const flight = dunk ? 0.42 : clamp(0.7 + distance * 0.055, 0.72, 1.25);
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
    this.shooterId = shooter.id;
    this.scoredThisFlight = false;
    this.shotAge = 0;
    this.looseAge = 0;
    this.missNoted = false;
    this.lastTouch = shooter.team;
    shooter.action = dunk ? "dunk" : layup ? "layup" : "shoot";
    shooter.shootTimer = dunk ? 0.55 : 0.42;
    shooter.lift = dunk ? 0.85 : layup ? 0.35 : 0.22;
    if (!free) {
      shooter.stats.fga += 1;
      if (this.shotThree) shooter.stats.tpa += 1;
    }
    if (dunk) this.audio.dunk();
    else this.audio.bounce();

    if (!free && defender && contest > 0.62 && Math.random() < 0.2) {
      this.callFoul(defender, shooter, true);
    }
  }

  private updateBall(dt: number): void {
    if (this.ballMode === "held" && this.holderId !== null) {
      const holder = this.player(this.holderId);
      this.dribblePhase += dt * (8 + holder.speed);
      const bounce = Math.abs(Math.sin(this.dribblePhase * 2.2));
      const side = new THREE.Vector3(Math.cos(holder.facing) * 0.34 * holder.hand, 0, -Math.sin(holder.facing) * 0.34 * holder.hand);
      this.ballPos.set(holder.pos.x + side.x, 0.18 + bounce * 0.82, holder.pos.z + side.z);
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
      const dest = target.pos.clone().add(this.pass.lead).add(new THREE.Vector3(0, 1.2, 0));
      this.ballPos.lerpVectors(this.pass.from, dest, u);
      this.ballPos.y += Math.sin(u * Math.PI) * this.pass.arc;
      if (this.pass.arc < 0.3 && u > 0.35 && u < 0.7) this.ballPos.y = Math.min(this.ballPos.y, 0.45);
      for (const defender of this.players) {
        if (defender.team === target.team) continue;
        if (dist2(defender.pos, this.ballPos) < 0.72 && this.ballPos.y < 2.3 && Math.random() < (0.18 + defender.ratings.defense / 400) * dt) {
          defender.stats.stl += 1;
          this.note(`${defender.last} tips the pass`);
          this.gainPossession(defender, true);
          return;
        }
      }
      if (u >= 1) {
        this.assistId = this.pass.passerId;
        this.assistTimer = 2.4;
        this.gainPossession(target);
      }
      return;
    }

    if (this.ballMode === "shot") this.shotAge += dt;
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
          this.looseAge = 0;
          if (!this.missNoted) {
            this.missNoted = true;
            this.note("Miss");
          }
        }
      }
      if (this.collideHoops()) return;
    }

    const oob =
      this.ballPos.y < 1.35 &&
      (Math.abs(this.ballPos.x) > HALF_WIDTH + 0.15 || Math.abs(this.ballPos.z) > HALF_LENGTH + 0.15);
    if (oob) {
      this.note("Out of bounds");
      if (this.phase === "freethrow") this.finishFreeThrow(false);
      else this.beginWhistle(this.lastTouch === "home" ? "away" : "home");
      return;
    }

    if (this.ballMode === "loose") this.looseAge += dt;
    if (this.ballMode === "loose" || (this.ballMode === "shot" && this.ballPos.y < 1.4 && this.ballVel.y < 0)) {
      let nearest: Player | null = null;
      let best = 1.15;
      for (const p of this.players) {
        const d = dist2(p.pos, this.ballPos);
        if (d < best) {
          best = d;
          nearest = p;
        }
      }
      const canRebound = this.ballMode !== "loose" || this.looseAge > 0.45;
      if (nearest && canRebound && this.ballPos.y < 1.7) {
        if (this.phase === "freethrow") {
          this.finishFreeThrow(false);
          return;
        }
        if (this.ballMode === "shot") {
          this.ballMode = "loose";
          if (!this.missNoted) {
            this.missNoted = true;
            this.note("Miss");
          }
        }
        this.gainPossession(nearest);
      } else if (this.phase === "freethrow" && this.shotAge > 2.4) {
        this.finishFreeThrow(false);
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
        const droppingIn = this.ballPos.y < RIM_HEIGHT + 0.06 && this.ballPos.y > RIM_HEIGHT - 0.16 && radial < RIM_RADIUS - 0.04;
        if ((crossed && radial < RIM_RADIUS - 0.02) || droppingIn) {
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
      if (Math.abs(this.ballPos.x) < 0.95 && this.ballPos.y > 2.95 && this.ballPos.y < 4.05 && Math.abs(this.ballPos.z - boardZ) < 0.12) {
        this.ballVel.z *= -0.55;
        this.ballPos.z = boardZ + Math.sign(this.ballPos.z - boardZ || 1) * 0.13;
      }
    }
    return false;
  }

  private registerScore(): void {
    const shooter = this.player(this.shooterId);
    const pts = this.shotKind === "free" ? 1 : this.shotThree ? 3 : 2;
    if (this.shotTeam === "home") this.homeScore += pts;
    else this.awayScore += pts;
    shooter.stats.pts += pts;
    if (this.shotKind === "free") shooter.stats.ftm += 1;
    else {
      shooter.stats.fgm += 1;
      if (this.shotThree) shooter.stats.tpm += 1;
    }
    if (this.assistId !== null && this.assistTimer > 0 && this.shotKind !== "free") {
      this.player(this.assistId).stats.ast += 1;
    }
    this.assistId = null;
    const label = this.shotKind === "dunk" ? "dunk" : this.shotKind === "layup" ? "layup" : this.shotThree ? "three" : this.shotKind === "free" ? "free throw" : "jumper";
    this.note(`${this.shotTeam === "home" ? HOME.name : AWAY.name} ${shooter.last} ${label} +${pts}`);
    this.audio.swish();
    this.audio.cheer();
    this.arena.pulseNet(this.shotTeam);
    this.ballVel.set(0, -1.6, 0);
    this.ballPos.y = Math.min(this.ballPos.y, RIM_HEIGHT - 0.02);
    if (this.phase === "freethrow") {
      this.finishFreeThrow(true);
      return;
    }
    const defender = this.nearestOpponentPlayer(shooter);
    if (defender && defender.contesting && dist2(defender.pos, shooter.pos) < 1.25 && Math.random() < 0.16) {
      this.scoredThisFlight = true;
      this.callFoul(defender, shooter, true);
      return;
    }
    this.holdDeadBall(this.shotTeam === "home" ? "away" : "home", 1.55);
  }

  private finishFreeThrow(made: boolean): void {
    this.ftLeft -= 1;
    this.ballMode = "held";
    if (this.ftLeft > 0) {
      this.note(made ? "Free throw good" : "Free throw missed");
      this.placeFreeThrows(this.player(this.ftShooter));
      this.holderId = this.ftShooter;
      this.ftDelay = 0.7;
      this.charging = false;
      this.charge = 0;
      return;
    }
    const next = this.ftAndOne || made ? (this.ftTeam === "home" ? "away" : "home") : this.ftTeam === "home" ? "away" : "home";
    this.ftAndOne = false;
    this.note(made ? "Free throw good" : "Rebound the miss");
    this.beginWhistle(next);
  }

  private updateCamera(dt: number): void {
    this.reboundHold = Math.max(0, this.reboundHold - dt);
    const watchingFinish = this.ballMode === "shot" || this.ballMode === "loose" || this.phase === "dead" || this.reboundHold > 0;
    const focus = this.holderId !== null ? this.player(this.holderId).pos : this.ballPos;
    const user = this.player(this.userId);
    const watchTeam = this.reboundHold > 0 || this.ballMode !== "held" || this.phase === "dead" ? this.shotTeam : this.possession;
    const dir = this.attackDir(watchTeam);
    const hoop = this.hoopFor(watchTeam);
    let desired: THREE.Vector3;
    let lookTarget: THREE.Vector3;
    if (this.reboundHold > 0 && this.holderId !== null) {
      const rebounder = this.player(this.holderId);
      rebounder.vel.set(0, 0, 0);
      desired = new THREE.Vector3(rebounder.pos.x + 3.1, 2.8, rebounder.pos.z - dir * 3.8);
      lookTarget = new THREE.Vector3(rebounder.pos.x, 1.25, rebounder.pos.z);
    } else if (watchingFinish) {
      const loose = this.ballMode === "loose" && this.phase !== "dead";
      desired = new THREE.Vector3(
        clamp(this.ballPos.x * 0.4, -4.2, 4.2),
        loose ? 3.5 : 4.4,
        hoop.z - dir * (loose ? 6.2 : 7.6),
      );
      lookTarget = new THREE.Vector3(this.ballPos.x, Math.max(1.35, this.ballPos.y), this.ballPos.z);
    } else if (this.cameraMode === "broadcast") {
      desired = new THREE.Vector3(-16.6, 10.2, clamp(focus.z * 0.4, -6.5, 6.5));
      lookTarget = new THREE.Vector3(focus.x * 0.2, 1.5, focus.z);
    } else {
      const nearBaseline = Math.abs(focus.z) > HALF_LENGTH - 4.5;
      desired = nearBaseline
        ? new THREE.Vector3(focus.x * 0.25, 5.6, hoop.z - dir * 8.8)
        : new THREE.Vector3(user.pos.x * 0.45 + focus.x * 0.2, 4.35, user.pos.z - dir * 6.6);
      desired.x = clamp(desired.x, -HALF_WIDTH + 1.2, HALF_WIDTH - 1.2);
      desired.z = clamp(desired.z, -HALF_LENGTH + 1.6, HALF_LENGTH - 1.6);
      lookTarget = nearBaseline
        ? new THREE.Vector3(hoop.x, 2.4, hoop.z)
        : new THREE.Vector3(focus.x * 0.7, 1.55, clamp(focus.z + dir * 3.2, -HALF_LENGTH + 0.4, HALF_LENGTH - 0.4));
    }
    const snap = this.reboundHold > 0 ? 0.0000001 : watchingFinish ? 0.00002 : 0.0002;
    this.camPos.lerp(desired, 1 - Math.pow(snap, dt));
    this.look.lerp(lookTarget, 1 - Math.pow(snap, dt));
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.look);
  }

  private idleCamera(dt: number): void {
    const t = this.elapsed * 0.12;
    this.camPos.lerp(new THREE.Vector3(Math.sin(t) * 10, 7.4, Math.cos(t) * 14), 1 - Math.pow(0.01, dt));
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(0, 1.2, 0);
  }

  private syncViews(dt: number): void {
    const ringExists = this.scene.getObjectByName("user-ring");
    let ring = ringExists as THREE.Mesh | undefined;
    if (!ring) {
      ring = new THREE.Mesh(
        new THREE.RingGeometry(0.42, 0.54, 24),
        new THREE.MeshBasicMaterial({ color: 0xe2b15a, side: THREE.DoubleSide }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.name = "user-ring";
      this.scene.add(ring);
    }
    const marked = this.reboundHold > 0 && this.holderId !== null ? this.player(this.holderId) : this.player(this.userId);
    ring.position.set(marked.pos.x, 0.03, marked.pos.z);
    (ring.material as THREE.MeshBasicMaterial).color.set(this.reboundHold > 0 ? 0xf0c14a : 0xe2b15a);

    for (const p of this.players) {
      p.view.root.position.set(p.pos.x, 0, p.pos.z);
      p.view.root.rotation.y = p.facing;
      if (p.shootTimer > 0) p.shootTimer -= dt;
      let action: AthleteAction = p.speed > 0.5 ? "run" : "idle";
      if (p.stumble > 0) action = "stumble";
      else if (p.shootTimer > 0) action = p.action;
      else if (this.phase === "tipoff" && (p.id === 4 || p.id === 9) && p.lift > 0.1) action = "jump";
      else if (this.holderId === p.id && this.phase !== "freethrow") action = "dribble";
      else if (p.contesting) action = "contest";
      else if (p.team !== this.possession) action = "defend";
      animateAthlete(p.view, dt, p.speed, action, p.lift);
    }
  }

  private mountHud(): void {
    this.hud.innerHTML = `
      <div class="scorebug">
        <div class="team home">
          <span class="swatch" style="background:${HOME.css}"></span>
          <div>
            <h2>${HOME.short} · ${HOME.name}</h2>
            <div class="pts" data-home-score>0</div>
          </div>
        </div>
        <div class="clockbox">
          <div class="clock" data-clock>1:00</div>
          <div class="meta" data-meta>Q1 · 24</div>
        </div>
        <div class="team away">
          <div>
            <h2>${AWAY.name} · ${AWAY.short}</h2>
            <div class="pts" data-away-score>0</div>
          </div>
          <span class="swatch" style="background:${AWAY.css}"></span>
        </div>
      </div>
      <div class="banner" data-banner>Tip-off</div>
      <div class="card" data-card></div>
      <div class="feed" data-feed></div>
      <canvas class="radar" data-radar width="180" height="340"></canvas>
      <div class="help">
        Move WASD · Sprint Shift · Camera C<br />
        Shoot Space · Pass E · Bounce F · Lob R<br />
        Crossover X · Between Z · Behind back B<br />
        Steal E · Contest Space · Switch Q or 1-5
      </div>
      <div class="meter" data-meter>
        <div class="sweet" data-sweet></div>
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
    this.meterSweet = this.hud.querySelector("[data-sweet]") as HTMLElement;
    this.overlayEl = this.hud.querySelector("[data-overlay]") as HTMLElement;
    this.cardEl = this.hud.querySelector("[data-card]") as HTMLElement;
    this.feedEl = this.hud.querySelector("[data-feed]") as HTMLElement;
    this.radar = this.hud.querySelector("[data-radar]") as HTMLCanvasElement;
  }

  private renderHud(): void {
    this.scorebugHome.textContent = String(this.homeScore);
    this.scorebugAway.textContent = String(this.awayScore);
    this.scorebugClock.textContent = formatClock(this.quarterClock);
    const poss = this.possession === "home" ? HOME.short : AWAY.short;
    this.scorebugMeta.textContent = `Q${this.quarter} · ${Math.ceil(Math.max(0, this.shotClock))} · ${poss}`;
    this.bannerEl.textContent = this.banner;
    const user = this.player(this.userId);
    this.cardEl.innerHTML = `
      <strong>${user.number} ${user.name}</strong>
      <span>${user.posLabel} · ${user.height.toFixed(2)} m</span>
      <span>SPD ${user.ratings.speed} · SHT ${user.ratings.shoot} · FIN ${user.ratings.finish} · DEF ${user.ratings.defense}</span>
      <i style="width:${user.stamina}%"></i>
    `;
    this.feedEl.innerHTML = this.feed.map((line) => `<div>${line}</div>`).join("");
    this.drawRadar();
    const showMeter = this.charging && (this.phase === "playing" || this.phase === "freethrow");
    this.meterEl.classList.toggle("show", showMeter);
    this.meterFill.style.height = `${Math.min(100, this.charge * 100)}%`;
    const hoop = this.hoopFor(user.team);
    const distance = dist2(user.pos, hoop);
    const window = clamp(0.16 + user.ratings.shoot / 700 - Math.max(0, distance - 4) * 0.008, 0.06, 0.22);
    this.meterSweet.style.bottom = `${(0.76 - window) * 100}%`;
    this.meterSweet.style.height = `${window * 200}%`;
    if (this.hudPhase !== this.phase) {
      this.hudPhase = this.phase;
      this.overlayEl.innerHTML = this.overlayHtml();
      this.overlayEl.querySelectorAll("button[data-start]").forEach((button) => {
        button.addEventListener("click", () => this.startMatch());
      });
    }
  }

  private drawRadar(): void {
    const ctx = this.radar.getContext("2d");
    if (!ctx) return;
    const w = this.radar.width;
    const h = this.radar.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "rgba(12, 16, 20, 0.72)";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(244, 239, 230, 0.45)";
    ctx.strokeRect(8, 8, w - 16, h - 16);
    const px = (x: number) => 8 + ((x + HALF_WIDTH) / COURT_WIDTH) * (w - 16);
    const py = (z: number) => 8 + ((HALF_LENGTH - z) / COURT_LENGTH) * (h - 16);
    ctx.beginPath();
    ctx.moveTo(8, py(0));
    ctx.lineTo(w - 8, py(0));
    ctx.stroke();
    for (const p of this.players) {
      ctx.fillStyle = p.team === "home" ? HOME.css : AWAY.css;
      ctx.beginPath();
      ctx.arc(px(p.pos.x), py(p.pos.z), p.id === this.userId ? 5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#e8894a";
    ctx.beginPath();
    ctx.arc(px(this.ballPos.x), py(this.ballPos.z), 3, 0, Math.PI * 2);
    ctx.fill();
  }

  private overlayHtml(): string {
    if (this.phase === "menu") {
      return `
        <div class="overlay">
          <div class="panel">
            <p class="kicker">Rimline Arena</p>
            <h1>RIMLINE</h1>
            <p>Northline hosts Redstone. Four short quarters, a jump ball, live ratings, and a full possession game.</p>
            <ul>
              <li>Space times the shot. The green window moves with the shooter.</li>
              <li>X, Z, and B are dribble moves. F and R change the pass.</li>
              <li>On defense, hold Space to contest and press E to reach.</li>
              <li>C switches broadcast and follow cameras. 1-5 picks a teammate.</li>
            </ul>
            <button data-start="1">Start game</button>
          </div>
        </div>
      `;
    }
    if (this.phase === "over") {
      const rows = this.players
        .map((p) => `<tr><td>${p.team === "home" ? HOME.short : AWAY.short}</td><td>${p.last}</td><td>${p.stats.pts}</td><td>${p.stats.reb}</td><td>${p.stats.ast}</td><td>${p.stats.stl}</td><td>${p.stats.blk}</td><td>${p.stats.fgm}-${p.stats.fga}</td></tr>`)
        .join("");
      return `
        <div class="overlay">
          <div class="panel wide">
            <p class="kicker">Final</p>
            <h1>RIMLINE</h1>
            <div class="final-score">
              <span>${HOME.name} ${this.homeScore}</span>
              <span>${AWAY.name} ${this.awayScore}</span>
            </div>
            <table class="box">
              <thead><tr><th></th><th>Player</th><th>PTS</th><th>REB</th><th>AST</th><th>STL</th><th>BLK</th><th>FG</th></tr></thead>
              <tbody>${rows}</tbody>
            </table>
            <button data-start="1">Play again</button>
          </div>
        </div>
      `;
    }
    if (this.phase === "tipoff") {
      return `<div class="tipcue">Press Space as the ball peaks</div>`;
    }
    return "";
  }
}
