import { LAB } from './materials.js';

export function createWorld(mode = 'bridge') {
  return {
    mode,
    points: [],
    beams: [],
    particles: [],
    obstacles: [],
    vectors: [],
    time: 0,
    running: false,
    completed: false,
    failed: false,
    loadLevel: 0,
    peakStress: 0,
    impactSpeed: 0,
    breakCount: 0,
    cameraShake: 0,
    motorPower: 0,
    shot: null,
    eventSink: null,
    challenge: null,
  };
}

export function addPoint(world, x, y, options = {}) {
  const point = {
    id: world.points.length,
    x, y, px: x, py: y,
    vx: options.vx || 0, vy: options.vy || 0,
    ax: 0, ay: 0,
    invMass: options.anchor ? 0 : 1 / (options.mass || 1),
    anchor: Boolean(options.anchor),
    radius: options.radius || 5,
    kind: options.kind || 'joint',
    color: options.color || null,
    wheel: Boolean(options.wheel),
    payload: Boolean(options.payload),
    drive: options.drive || 0,
    heat: 0,
  };
  world.points.push(point);
  return point;
}

export function addBeam(world, a, b, material = 'timber', options = {}) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const beam = {
    id: world.beams.length,
    a, b,
    length: options.length || Math.hypot(dx, dy),
    material,
    kind: options.kind || (material === 'cable' ? 'cable' : 'beam'),
    stiffness: options.stiffness,
    breakAt: options.breakAt,
    stress: 0,
    strain: 0,
    broken: false,
    userBuilt: Boolean(options.userBuilt),
    noCollision: Boolean(options.noCollision),
  };
  world.beams.push(beam);
  return beam;
}

export function addObstacle(world, x, y, width, height, type = 'concrete') {
  const obstacle = { x, y, width, height, type };
  world.obstacles.push(obstacle);
  return obstacle;
}

export function addImpactParticles(world, x, y, color = '#d2924c', count = 12, force = 1) {
  for (let i = 0; i < count; i += 1) {
    const angle = -Math.PI * (0.1 + Math.random() * 0.8);
    const speed = (70 + Math.random() * 180) * force;
    world.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.45 + Math.random() * 0.75,
      maxLife: 1.2,
      size: 1.5 + Math.random() * 4,
      color,
      dust: Math.random() > 0.36,
    });
  }
}

export function groundAt(world, x) {
  if (world.mode === 'bridge' && x > 330 && x < 950) return 684;
  return LAB.floor;
}

export function snapshotBlueprint(world) {
  return {
    mode: world.mode,
    points: world.points.map((p) => ({ x: p.x, y: p.y, anchor: p.anchor, radius: p.radius, kind: p.kind, color: p.color, wheel: p.wheel, payload: p.payload, drive: p.drive, mass: p.invMass ? 1 / p.invMass : 1 })),
    beams: world.beams.map((b) => ({ a: b.a.id, b: b.b.id, material: b.material, kind: b.kind, length: b.length, stiffness: b.stiffness, breakAt: b.breakAt, noCollision: b.noCollision })),
    obstacles: world.obstacles.map((o) => ({ ...o })),
  };
}

export function restoreBlueprint(world, blueprint) {
  world.points.length = 0;
  world.beams.length = 0;
  world.particles.length = 0;
  world.obstacles = blueprint.obstacles.map((o) => ({ ...o }));
  blueprint.points.forEach((p) => addPoint(world, p.x, p.y, p));
  blueprint.beams.forEach((b) => addBeam(world, world.points[b.a], world.points[b.b], b.material, b));
  world.time = 0;
  world.running = false;
  world.completed = false;
  world.failed = false;
  world.loadLevel = 0;
  world.peakStress = 0;
  world.impactSpeed = 0;
  world.breakCount = 0;
  world.cameraShake = 0;
}
