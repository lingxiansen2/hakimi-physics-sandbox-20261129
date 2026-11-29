import { addBeam, addImpactParticles, addObstacle, addPoint, snapshotBlueprint } from './world.js';
import { addSpring, addWheelAssembly, pin, triangulate } from './joints.js';
import { applyRadialImpulse } from './solver.js';

export const CHALLENGES = {
  bridge: {
    number: 'BR-07', title: 'Span Under Pressure',
    copy: 'Build a stable crossing, then send the 4.8t crawler across the deck.',
    objective: 'Deliver crawler to extraction zone', load: '4.8t', status: 'READY FOR LOAD',
  },
  catapult: {
    number: 'CT-12', title: 'Arc & Impact',
    copy: 'Tune the release geometry and land the instrument pod inside the target cradle.',
    objective: 'Strike target beyond the blast wall', load: '1.2t', status: 'SLING ARMED',
  },
  vehicle: {
    number: 'VH-04', title: 'Ridge Runner',
    copy: 'Drive the prototype over the compression ramp without losing its reactor payload.',
    objective: 'Cross the hazard line intact', load: '3.6t', status: 'MOTOR STANDBY',
  },
  free: {
    number: 'FX-00', title: 'Open Fabrication',
    copy: 'No limits. Build, connect, propel and destroy your own crash-test machine.',
    objective: 'Create a working contraption', load: '—', status: 'FABRICATION OPEN',
  },
};

function createBridge(world, fragile = false) {
  addObstacle(world, 0, 550, 330, 150, 'concrete');
  addObstacle(world, 950, 550, 330, 150, 'concrete');
  const xs = [330, 390, 450, 510, 570, 630, 690, 750, 810, 870, 930, 950];
  const deck = xs.map((x, index) => addPoint(world, x, 446, { anchor: index === 0 || index === xs.length - 1, mass: 1.2, kind: index === 0 || index === xs.length - 1 ? 'anchor' : 'joint' }));
  const bottom = xs.slice(1, -1).map((x) => addPoint(world, x, 520 + Math.sin((x - 330) / 620 * Math.PI) * 30, { mass: 0.9 }));
  for (let i = 0; i < deck.length - 1; i += 1) {
    addBeam(world, deck[i], deck[i + 1], 'timber', { breakAt: fragile && i > 4 && i < 8 ? 0.025 : 0.105 });
  }
  for (let i = 0; i < bottom.length - 1; i += 1) addBeam(world, bottom[i], bottom[i + 1], 'steel', { breakAt: fragile && i === 5 ? 0.02 : 0.145 });
  triangulate(world, deck.slice(1, -1), bottom, 'steel', { breakAt: fragile ? 0.055 : 0.14 });
  addBeam(world, deck[0], bottom[0], 'steel');
  addBeam(world, bottom[bottom.length - 1], deck[deck.length - 1], 'steel');
  const towerLeft = pin(world, 350, 300, 8);
  const towerRight = pin(world, 930, 300, 8);
  addBeam(world, towerLeft, deck[0], 'steel');
  addBeam(world, towerRight, deck[deck.length - 2], 'steel');
  deck.slice(1, -1).forEach((point, index) => {
    const tower = index < 5 ? towerLeft : towerRight;
    addBeam(world, tower, point, 'cable', { breakAt: 0.34 });
  });

  const chassisA = addPoint(world, 382, 384, { mass: 2.4, kind: 'chassis' });
  const chassisB = addPoint(world, 462, 384, { mass: 2.4, kind: 'chassis' });
  const roofA = addPoint(world, 397, 352, { mass: 1.4, kind: 'chassis' });
  const roofB = addPoint(world, 446, 352, { mass: 1.4, kind: 'chassis' });
  addBeam(world, chassisA, chassisB, 'steel', { breakAt: 0.3 });
  addBeam(world, roofA, roofB, 'steel', { breakAt: 0.3 });
  addBeam(world, chassisA, roofA, 'steel', { breakAt: 0.3 });
  addBeam(world, chassisB, roofB, 'steel', { breakAt: 0.3 });
  addBeam(world, chassisA, roofB, 'steel', { breakAt: 0.3 });
  const wheelA = addWheelAssembly(world, addPoint(world, 395, 417, { mass: 3, radius: 22, kind: 'wheel' }), 22, 450);
  const wheelB = addWheelAssembly(world, addPoint(world, 452, 417, { mass: 3, radius: 22, kind: 'wheel' }), 22, 450);
  addSpring(world, chassisA, wheelA, 36, 0.35);
  addSpring(world, chassisB, wheelB, 36, 0.35);
  addBeam(world, wheelA, wheelB, 'steel', { breakAt: 0.4, noCollision: true });
  world.challenge = { vehicle: [chassisA, chassisB, roofA, roofB, wheelA, wheelB], payload: chassisB, releaseDone: false, blastDone: false };
}

function createCatapult(world) {
  addObstacle(world, 0, 560, 610, 90, 'concrete');
  addObstacle(world, 970, 545, 145, 105, 'target');
  const baseA = pin(world, 270, 535);
  const baseB = pin(world, 510, 535);
  const hinge = pin(world, 390, 430, 11);
  addBeam(world, baseA, hinge, 'steel');
  addBeam(world, hinge, baseB, 'steel');
  addBeam(world, baseA, baseB, 'steel');
  const armRear = addPoint(world, 315, 470, { mass: 2.2, kind: 'arm' });
  const armTip = addPoint(world, 590, 360, { mass: 1.2, kind: 'arm' });
  addBeam(world, hinge, armRear, 'timber', { breakAt: 0.28 });
  addBeam(world, hinge, armTip, 'timber', { breakAt: 0.28 });
  addBeam(world, armRear, armTip, 'timber', { breakAt: 0.28 });
  const counterweight = addPoint(world, 302, 492, { mass: 8, radius: 25, kind: 'weight', color: '#b74f35' });
  addBeam(world, armRear, counterweight, 'cable', { length: 26, breakAt: 0.8, noCollision: true });
  const payload = addPoint(world, 624, 385, { mass: 2, radius: 16, kind: 'payload', payload: true, color: '#e9b440' });
  const sling = addBeam(world, armTip, payload, 'cable', { length: 44, breakAt: 0.8, noCollision: true });
  const tension = addBeam(world, baseA, armTip, 'spring', { length: 225, stiffness: 0.26, breakAt: 0.8, noCollision: true });
  world.challenge = { payload, armTip, armRear, sling, tension, releaseDone: false, launchDone: false, blastDone: false };
}

function createVehicle(world) {
  addObstacle(world, 0, 580, 1280, 100, 'concrete');
  addObstacle(world, 650, 520, 150, 60, 'ramp');
  addObstacle(world, 990, 490, 175, 90, 'platform');
  const body = [
    addPoint(world, 300, 474, { mass: 2.2, kind: 'chassis' }),
    addPoint(world, 465, 474, { mass: 2.2, kind: 'chassis' }),
    addPoint(world, 330, 425, { mass: 1.6, kind: 'chassis' }),
    addPoint(world, 430, 425, { mass: 1.6, kind: 'chassis' }),
  ];
  addBeam(world, body[0], body[1], 'steel', { breakAt: 0.32 });
  addBeam(world, body[2], body[3], 'steel', { breakAt: 0.32 });
  addBeam(world, body[0], body[2], 'steel', { breakAt: 0.32 });
  addBeam(world, body[1], body[3], 'steel', { breakAt: 0.32 });
  addBeam(world, body[0], body[3], 'steel', { breakAt: 0.32 });
  const wheelA = addWheelAssembly(world, addPoint(world, 330, 535, { mass: 3.2, radius: 33, kind: 'wheel' }), 33, 520);
  const wheelB = addWheelAssembly(world, addPoint(world, 440, 535, { mass: 3.2, radius: 33, kind: 'wheel' }), 33, 520);
  addSpring(world, body[0], wheelA, 65, 0.28);
  addSpring(world, body[1], wheelB, 65, 0.28);
  addBeam(world, wheelA, wheelB, 'steel', { breakAt: 0.5, noCollision: true });
  const payload = addPoint(world, 380, 397, { mass: 2.7, radius: 18, kind: 'payload', payload: true, color: '#f0a530' });
  addBeam(world, body[2], payload, 'cable', { length: 55, breakAt: 0.22, noCollision: true });
  addBeam(world, payload, body[3], 'cable', { length: 55, breakAt: 0.22, noCollision: true });
  const thruster = addPoint(world, 283, 466, { mass: 1, radius: 8, kind: 'thruster', color: '#ff8a34' });
  addBeam(world, body[0], thruster, 'steel', { length: 18, breakAt: 0.4, noCollision: true });
  world.challenge = { vehicle: [...body, wheelA, wheelB, payload, thruster], payload, thruster, releaseDone: false, blastDone: false };
}

function createFreeLab(world) {
  addObstacle(world, 0, 580, 1280, 100, 'concrete');
  const left = pin(world, 480, 550);
  const right = pin(world, 700, 550);
  const levels = [];
  for (let row = 0; row < 4; row += 1) {
    const y = 510 - row * 65;
    levels.push([
      addPoint(world, 500 + row * 17, y, { anchor: row === 0 && false }),
      addPoint(world, 680 - row * 17, y),
    ]);
  }
  addBeam(world, left, levels[0][0], 'steel');
  addBeam(world, right, levels[0][1], 'steel');
  levels.forEach((level, index) => {
    addBeam(world, level[0], level[1], index % 2 ? 'timber' : 'steel');
    if (index > 0) {
      addBeam(world, levels[index - 1][0], level[0], 'steel');
      addBeam(world, levels[index - 1][1], level[1], 'steel');
      addBeam(world, levels[index - 1][0], level[1], 'timber');
    }
  });
  const top = addPoint(world, 590, 210, { mass: 1.4, kind: 'thruster', color: '#ff8a34' });
  addBeam(world, levels[3][0], top, 'cable');
  addBeam(world, levels[3][1], top, 'cable');
  world.challenge = { payload: top, blastDone: false };
}

export function buildChallenge(world, mode, options = {}) {
  world.mode = mode;
  if (mode === 'bridge') createBridge(world, Boolean(options.fragile));
  else if (mode === 'catapult') createCatapult(world);
  else if (mode === 'vehicle') createVehicle(world);
  else createFreeLab(world);
  world.blueprint = snapshotBlueprint(world);
  return CHALLENGES[mode];
}

export function addTestLoad(world) {
  world.loadLevel += 1;
  if (world.mode === 'bridge') {
    const x = 560 + world.loadLevel * 42;
    const load = addPoint(world, x, 402, { mass: 5 + world.loadLevel * 2, radius: 19, kind: 'weight', payload: true, color: '#c9563f' });
    load.vy = 65;
  } else if (world.mode === 'free') {
    applyRadialImpulse(world, 590, 350, 500 + world.loadLevel * 90);
  } else if (world.challenge?.payload) {
    world.challenge.payload.vy -= 180;
    world.challenge.payload.vx += 120;
  }
}

export function updateChallenge(world, dt) {
  const challenge = world.challenge;
  if (!challenge) return;
  if (world.mode === 'bridge') {
    world.motorPower = world.running ? 1 : 0;
    if (challenge.payload?.x > 900 && challenge.payload.y < 540) world.completed = true;
    if (challenge.payload?.y > 625) world.failed = true;
  }
  if (world.mode === 'vehicle') {
    world.motorPower = world.running ? 1 : 0;
    if (world.running && challenge.thruster) {
      challenge.thruster.heat = 1;
      challenge.vehicle.forEach((point) => { if (!point.anchor) point.vx += 14 * dt * 60; });
    }
    if (challenge.payload?.x > 1010 && challenge.payload.y < 550) world.completed = true;
  }
  if (world.mode === 'catapult' && world.running) {
    if (!challenge.launchDone && world.time > 0.18) {
      challenge.armTip.vx += 420;
      challenge.armTip.vy -= 790;
      challenge.payload.vx += 570;
      challenge.payload.vy -= 710;
      challenge.launchDone = true;
    }
    if (!challenge.releaseDone && world.time > 0.46) {
      challenge.sling.broken = true;
      challenge.tension.broken = true;
      challenge.releaseDone = true;
    }
    if (challenge.payload.x > 970 && challenge.payload.x < 1140 && challenge.payload.y > 455) world.completed = true;
  }
}

export function prepareCollapse(world) {
  world.running = true;
  world.motorPower = 0.55;
  const centralBeams = world.beams.filter((beam) => {
    const centerX = (beam.a.x + beam.b.x) / 2;
    const centerY = (beam.a.y + beam.b.y) / 2;
    return centerX > 545 && centerX < 755 && centerY > 420;
  });
  centralBeams.forEach((beam, index) => {
    if (index % 2 === 0 || beam.material === 'timber') beam.broken = true;
  });
  world.breakCount = centralBeams.filter((beam) => beam.broken).length;
  world.points.filter((point) => !point.anchor && point.x > 540 && point.x < 770 && point.y > 420).forEach((point, index) => {
    point.vx += index % 2 ? 145 : -110;
    point.vy += 380 + index * 12;
  });
  addImpactParticles(world, 625, 458, '#ffc45a', 28, 1.4);
  addImpactParticles(world, 690, 492, '#87644a', 24, 1.1);
  world.cameraShake = 9;
  for (let index = 0; index < 4; index += 1) {
    const load = addPoint(world, 575 + index * 35, 355 - index * 8, { mass: 13, radius: 23, kind: 'weight', payload: true, color: '#c34d3c' });
    load.vy = 130 + index * 18;
  }
}
