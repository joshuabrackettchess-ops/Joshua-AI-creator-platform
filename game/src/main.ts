import "./style.css";
import { RimlineGame } from "./game";

const canvas = document.querySelector<HTMLCanvasElement>("#court");
const hud = document.querySelector<HTMLElement>("#hud");

if (!canvas || !hud) {
  throw new Error("Rimline failed to find the court canvas or HUD.");
}

try {
  const game = new RimlineGame(canvas, hud);
  game.startLoop();
  window.__rimline = game;
} catch (error) {
  hud.innerHTML = `<div class="overlay"><div class="panel"><p class="kicker">Rimline</p><h1>WebGL needed</h1><p>This laptop browser could not start the 3D court. Try a current Chrome, Edge, or Firefox window with hardware acceleration on.</p></div></div>`;
  throw error;
}

declare global {
  interface Window {
    __rimline?: RimlineGame;
  }
}
