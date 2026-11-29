import { createWorld } from './world.js';
import { stepWorld } from './solver.js';
import { addTestLoad, buildChallenge, CHALLENGES, prepareCollapse, updateChallenge } from './challenges.js';
import { createToolController } from './tools.js';
import { renderTelemetryGraph, renderWorld } from './renderer.js';
import { createLabAudio } from './audio.js';
import { LAB } from './materials.js';

const canvas = document.querySelector('#lab');
const context = canvas.getContext('2d');
const graph = document.querySelector('#graph');
const graphContext = graph.getContext('2d');
const audio = createLabAudio();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

let world = createWorld('bridge');
let mode = 'bridge';
let frozenShot = false;
let successPlayed = false;
let lastTime = performance.now();
let telemetryHistory = new Array(60).fill(0.05);

const elements = {
  number: document.querySelector('#test-number'),
  title: document.querySelector('#challenge-title'),
  copy: document.querySelector('#challenge-copy'),
  objective: document.querySelector('#objective'),
  load: document.querySelector('#load-stat'),
  stress: document.querySelector('#stress-stat'),
  step: document.querySelector('#step-stat'),
  simState: document.querySelector('#sim-state'),
  loadMeter: document.querySelector('#load-meter'),
  speedMeter: document.querySelector('#speed-meter'),
  loadValue: document.querySelector('#load-value'),
  speedValue: document.querySelector('#speed-value'),
  statusText: document.querySelector('#status-text'),
  statusIcon: document.querySelector('#status-icon'),
  goal: document.querySelector('#goal-banner'),
  run: document.querySelector('#run'),
  runLabel: document.querySelector('#run-label'),
  runIcon: document.querySelector('#run-icon'),
  clock: document.querySelector('#clock'),
};

function applyBriefing(challenge) {
  elements.number.textContent = challenge.number;
  elements.title.textContent = challenge.title;
  elements.copy.textContent = challenge.copy;
  elements.objective.textContent = challenge.objective;
  elements.load.textContent = challenge.load;
  elements.statusText.textContent = challenge.status;
  elements.goal.querySelector('small').textContent = `TEST ${challenge.number} COMPLETE`;
  document.querySelectorAll('[data-mode]').forEach((button) => button.classList.toggle('active', button.dataset.mode === mode));
}

function rebuild(selectedMode = mode, options = {}) {
  mode = selectedMode;
  world = createWorld(mode);
  world.eventSink = (name, strength) => audio.event(name, strength);
  const challenge = buildChallenge(world, mode, options);
  telemetryHistory = new Array(60).fill(0.03);
  successPlayed = false;
  elements.goal.classList.remove('show');
  applyBriefing(challenge);
  updateUi();
}

function runToggle(force) {
  world.running = typeof force === 'boolean' ? force : !world.running;
  if (world.running) audio.event('run');
  updateUi();
}

function advanceSimulation(frames) {
  for (let frame = 0; frame < frames; frame += 1) {
    updateChallenge(world, 1 / 60);
    stepWorld(world, 1 / 60);
  }
}

function setupShot() {
  if (!shot) { rebuild('bridge'); return; }
  if (shot === 'blueprint') {
    rebuild('bridge');
    controller.setTool('steel');
    Object.assign(controller.state.ghost, { active: true, valid: true, x1: 510, y1: 350, x2: 690, y2: 410, tool: 'steel' });
    elements.statusText.textContent = 'SNAP PREVIEW / VALID';
  }
  if (shot === 'collapse') {
    rebuild('bridge', { fragile: true });
    prepareCollapse(world);
    advanceSimulation(24);
    elements.statusText.textContent = 'CASCADE FAILURE';
    elements.statusIcon.textContent = '⚠';
  }
  if (shot === 'contraption') {
    rebuild('vehicle');
    world.running = true;
    advanceSimulation(34);
    elements.statusText.textContent = 'DYNAMIC RUN / LIVE';
  }
  if (shot === 'goal') {
    rebuild('catapult');
    world.running = true;
    advanceSimulation(35);
    addTestLoad(world);
    addTestLoad(world);
    let replayFrame = 35;
    while (!world.completed && replayFrame < 240) {
      advanceSimulation(1);
      replayFrame += 1;
    }
    if (!world.completed) throw new Error('Catapult goal replay did not complete');
    window.__NIGHTSHIFT_GOAL_FRAME__ = replayFrame;
    elements.goal.style.animation = 'none';
    elements.statusText.textContent = 'TARGET CONFIRMED';
  }
  frozenShot = true;
  updateUi();
  renderWorld(context, world, { ghost: controller.state.ghost, blueprint: shot === 'blueprint' });
  document.body.dataset.ready = 'true';
  window.__NIGHTSHIFT_READY__ = true;
}

function updateUi() {
  const stress = Math.min(1, world.peakStress || 0);
  const speed = Math.min(1, world.impactSpeed / 14);
  elements.stress.textContent = `${Math.round(stress * 100)}%`;
  elements.step.textContent = `${LAB.substeps}×`;
  elements.simState.textContent = world.completed ? 'COMPLETE' : world.failed ? 'FAILED' : world.running ? 'LIVE / RUN' : 'BLUEPRINT';
  elements.simState.style.color = world.completed ? '#9bd86d' : world.failed ? '#ef4b42' : world.running ? '#ffb52e' : '#69d6df';
  elements.loadMeter.style.width = `${Math.max(5, stress * 100)}%`;
  elements.loadMeter.style.background = stress > 0.8 ? '#ef4b42' : stress > 0.55 ? '#ffb52e' : '#69d6df';
  elements.speedMeter.style.width = `${Math.max(2, speed * 100)}%`;
  elements.loadValue.textContent = `${(stress * 82 + world.loadLevel * 9.4).toFixed(1)} kN`;
  elements.speedValue.textContent = `${Math.max(world.impactSpeed, maxPointSpeed() / 70).toFixed(1)} m/s`;
  elements.runLabel.textContent = world.running ? 'PAUSE TEST' : 'RUN TEST';
  elements.runIcon.textContent = world.running ? 'Ⅱ' : '▶';
  if (world.completed) {
    elements.goal.classList.add('show');
    elements.statusText.textContent = 'OBJECTIVE COMPLETE';
    elements.statusIcon.textContent = '◆';
    if (!successPlayed && !shot) { audio.event('success'); successPlayed = true; }
  } else if (world.failed) {
    elements.statusText.textContent = 'TEST FAILED / REBUILD';
    elements.statusIcon.textContent = '⚠';
  } else if (world.running && world.breakCount) {
    elements.statusText.textContent = 'STRUCTURAL FAILURE';
    elements.statusIcon.textContent = '⚠';
  }
}

function maxPointSpeed() {
  return world.points.reduce((max, point) => Math.max(max, Math.hypot(point.vx || 0, point.vy || 0)), 0);
}

function updateClock() {
  const elapsed = Math.floor(world.time);
  const seconds = String((47 + elapsed) % 60).padStart(2, '0');
  const minutes = String((13 + Math.floor((47 + elapsed) / 60)) % 60).padStart(2, '0');
  elements.clock.textContent = `02:${minutes}:${seconds}`;
}

function frame(now) {
  const dt = Math.min((now - lastTime) / 1000, 1 / 30);
  lastTime = now;
  if (world.running && !frozenShot) {
    updateChallenge(world, dt);
    stepWorld(world, dt);
  }
  renderWorld(context, world, { ghost: controller.state.ghost, blueprint: shot === 'blueprint' });
  if (!frozenShot || now % 200 < 17) {
    telemetryHistory.push(Math.min(1, world.peakStress + Math.sin(world.time * 5) * 0.018));
    if (telemetryHistory.length > 60) telemetryHistory.shift();
    renderTelemetryGraph(graphContext, telemetryHistory, world.peakStress > 0.75 ? '#ef4b42' : '#69d6df');
    updateUi();
    updateClock();
  }
  requestAnimationFrame(frame);
}

const controller = createToolController(canvas, () => world, (event) => audio.event(event));

document.querySelectorAll('[data-mode]').forEach((button) => button.addEventListener('click', () => {
  frozenShot = false;
  rebuild(button.dataset.mode);
}));
elements.run.addEventListener('click', () => runToggle());
document.querySelector('#rewind').addEventListener('click', () => rebuild(mode));
document.querySelector('#load-test').addEventListener('click', () => {
  addTestLoad(world);
  if (!world.running) runToggle(true);
  audio.event('impact', 0.45);
});
window.addEventListener('keydown', (event) => {
  if (event.code === 'Space') { event.preventDefault(); runToggle(); }
  if (event.key.toLowerCase() === 'r') rebuild(mode);
});

setupShot();
requestAnimationFrame(frame);
