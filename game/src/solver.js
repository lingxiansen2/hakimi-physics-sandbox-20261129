import { LAB, materialFor } from './materials.js';
import { addImpactParticles, groundAt } from './world.js';

function integratePoint(point, dt, world) {
  if (point.anchor) return;
  point.px = point.x;
  point.py = point.y;
  point.vx += (point.ax + point.drive * world.motorPower) * dt;
  point.vy += (point.ay + LAB.gravity) * dt;
  point.vx *= 0.9985;
  point.vy *= 0.9985;
  point.x += point.vx * dt;
  point.y += point.vy * dt;
  point.ax = 0;
  point.ay = 0;
}

function solveBeam(beam, world) {
  if (beam.broken) return;
  const dx = beam.b.x - beam.a.x;
  const dy = beam.b.y - beam.a.y;
  const distance = Math.max(0.001, Math.hypot(dx, dy));
  const material = materialFor(beam.material);
  const strain = (distance - beam.length) / Math.max(beam.length, 1);
  beam.strain = strain;
  beam.stress += (Math.abs(strain) - beam.stress) * 0.22;
  const normalized = beam.stress / (beam.breakAt || material.breakStrain);
  world.peakStress = Math.max(world.peakStress, Math.min(1.4, normalized));
  const limit = beam.breakAt || material.breakStrain;
  if (Math.abs(strain) > limit && world.time > 0.08) {
    beam.broken = true;
    world.breakCount += 1;
    world.cameraShake = Math.min(15, world.cameraShake + 4 + normalized * 2);
    addImpactParticles(world, (beam.a.x + beam.b.x) / 2, (beam.a.y + beam.b.y) / 2, beam.material === 'steel' ? '#ffc55b' : '#a66a3a', 9, 0.85);
    world.eventSink?.('break', Math.min(normalized, 2));
    return;
  }
  if (beam.kind === 'cable' && strain < 0) return;
  const invA = beam.a.invMass;
  const invB = beam.b.invMass;
  const sum = invA + invB;
  if (sum === 0) return;
  const stiffness = beam.stiffness ?? material.stiffness;
  const correction = ((distance - beam.length) / distance) * stiffness;
  const cx = dx * correction;
  const cy = dy * correction;
  if (!beam.a.anchor) {
    beam.a.x += cx * (invA / sum);
    beam.a.y += cy * (invA / sum);
  }
  if (!beam.b.anchor) {
    beam.b.x -= cx * (invB / sum);
    beam.b.y -= cy * (invB / sum);
  }
}

function collideGround(point, world) {
  if (point.anchor) return;
  const radius = point.radius || 4;
  const floor = groundAt(world, point.x);
  if (point.y + radius > floor) {
    const impact = Math.max(0, point.vy);
    point.y = floor - radius;
    point.vy *= point.wheel ? -0.08 : -0.22;
    point.vx *= point.wheel ? 0.985 : 0.76;
    if (impact > 210) {
      world.impactSpeed = Math.max(world.impactSpeed, impact / 70);
      addImpactParticles(world, point.x, floor, '#7d7061', Math.min(14, Math.floor(impact / 45)), 0.45);
      world.eventSink?.('impact', Math.min(impact / 500, 1));
    }
  }
  if (point.x < radius) { point.x = radius; point.vx = Math.abs(point.vx) * 0.3; }
  if (point.x > LAB.width - radius) { point.x = LAB.width - radius; point.vx = -Math.abs(point.vx) * 0.3; }
}

function collideObstacle(point, obstacle) {
  if (point.anchor) return;
  const radius = point.radius || 4;
  const nearestX = Math.max(obstacle.x, Math.min(point.x, obstacle.x + obstacle.width));
  const nearestY = Math.max(obstacle.y, Math.min(point.y, obstacle.y + obstacle.height));
  const dx = point.x - nearestX;
  const dy = point.y - nearestY;
  const distance = Math.hypot(dx, dy);
  if (distance >= radius || distance === 0) return;
  const nx = dx / distance;
  const ny = dy / distance;
  point.x += nx * (radius - distance);
  point.y += ny * (radius - distance);
  const normalVelocity = point.vx * nx + point.vy * ny;
  if (normalVelocity < 0) {
    point.vx -= normalVelocity * nx * 1.15;
    point.vy -= normalVelocity * ny * 1.15;
  }
  point.vx *= 0.95;
}

function collideWithBeam(point, beam) {
  if (point.anchor || beam.broken || beam.noCollision || point === beam.a || point === beam.b) return;
  if (!point.wheel && !point.payload && point.radius < 9) return;
  const ax = beam.a.x;
  const ay = beam.a.y;
  const dx = beam.b.x - ax;
  const dy = beam.b.y - ay;
  const lengthSq = dx * dx + dy * dy;
  if (lengthSq < 1) return;
  const t = Math.max(0, Math.min(1, ((point.x - ax) * dx + (point.y - ay) * dy) / lengthSq));
  const cx = ax + dx * t;
  const cy = ay + dy * t;
  let nx = point.x - cx;
  let ny = point.y - cy;
  const distance = Math.hypot(nx, ny);
  const clearance = point.radius + (materialFor(beam.material).width || 5) * 0.45;
  if (distance >= clearance || distance < 0.001) return;
  nx /= distance;
  ny /= distance;
  if (ny > 0.45 && point.vy <= 0) return;
  const penetration = clearance - distance;
  point.x += nx * penetration;
  point.y += ny * penetration;
  const normalVelocity = point.vx * nx + point.vy * ny;
  if (normalVelocity < 0) {
    point.vx -= normalVelocity * nx * 1.08;
    point.vy -= normalVelocity * ny * 1.08;
  }
  const load = penetration * (point.invMass ? 1 / point.invMass : 1) * 0.0008;
  beam.stress = Math.min(1, beam.stress + load);
}

function updateVelocities(world, dt) {
  for (const point of world.points) {
    if (point.anchor) continue;
    const solvedVx = (point.x - point.px) / dt;
    const solvedVy = (point.y - point.py) / dt;
    point.vx = point.vx * 0.55 + solvedVx * 0.45;
    point.vy = point.vy * 0.55 + solvedVy * 0.45;
    const speed = Math.hypot(point.vx, point.vy);
    if (speed > 1500) {
      point.vx *= 1500 / speed;
      point.vy *= 1500 / speed;
    }
  }
}

function updateParticles(world, dt) {
  for (const particle of world.particles) {
    particle.vy += 520 * dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= 0.985;
    particle.life -= dt;
  }
  world.particles = world.particles.filter((particle) => particle.life > 0);
}

export function stepWorld(world, frameDt = 1 / 60) {
  const dt = Math.min(frameDt, 1 / 30) / LAB.substeps;
  for (let substep = 0; substep < LAB.substeps; substep += 1) {
    for (const point of world.points) integratePoint(point, dt, world);
    for (let iteration = 0; iteration < LAB.iterations; iteration += 1) {
      for (const beam of world.beams) solveBeam(beam, world);
      for (const point of world.points) {
        collideGround(point, world);
        for (const obstacle of world.obstacles) collideObstacle(point, obstacle);
        for (const beam of world.beams) collideWithBeam(point, beam);
      }
    }
    updateVelocities(world, dt);
    world.time += dt;
  }
  updateParticles(world, frameDt);
  world.cameraShake *= 0.88;
}

export function applyRadialImpulse(world, x, y, strength = 650) {
  for (const point of world.points) {
    if (point.anchor) continue;
    const dx = point.x - x;
    const dy = point.y - y;
    const distance = Math.max(30, Math.hypot(dx, dy));
    if (distance > 220) continue;
    const impulse = strength * (1 - distance / 220);
    point.vx += (dx / distance) * impulse;
    point.vy += (dy / distance) * impulse;
  }
  addImpactParticles(world, x, y, '#ff963b', 34, 1.8);
  world.cameraShake = 13;
  world.eventSink?.('blast', 1);
}
