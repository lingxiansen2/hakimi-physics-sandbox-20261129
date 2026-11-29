import { LAB, materialFor, stressColor } from './materials.js';

function roundedRect(context, x, y, width, height, radius = 5) {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
}

function drawArrow(context, x, y, vx, vy, color = '#68d4dc') {
  const speed = Math.hypot(vx, vy);
  if (speed < 28) return;
  const scale = Math.min(0.13, 58 / speed);
  const endX = x + vx * scale;
  const endY = y + vy * scale;
  const angle = Math.atan2(endY - y, endX - x);
  context.save();
  context.strokeStyle = color;
  context.fillStyle = color;
  context.globalAlpha = 0.7;
  context.lineWidth = 1.3;
  context.setLineDash([4, 4]);
  context.beginPath();
  context.moveTo(x, y);
  context.lineTo(endX, endY);
  context.stroke();
  context.setLineDash([]);
  context.beginPath();
  context.moveTo(endX, endY);
  context.lineTo(endX - Math.cos(angle - 0.45) * 7, endY - Math.sin(angle - 0.45) * 7);
  context.lineTo(endX - Math.cos(angle + 0.45) * 7, endY - Math.sin(angle + 0.45) * 7);
  context.closePath();
  context.fill();
  context.restore();
}

function drawBackground(context, world, blueprint) {
  const gradient = context.createLinearGradient(0, 70, 0, LAB.height);
  gradient.addColorStop(0, blueprint ? '#102129' : '#111b20');
  gradient.addColorStop(0.62, blueprint ? '#0c1920' : '#0b1216');
  gradient.addColorStop(1, '#070b0d');
  context.fillStyle = gradient;
  context.fillRect(0, 0, LAB.width, LAB.height);

  context.save();
  context.strokeStyle = blueprint ? '#17404a' : '#202c31';
  context.lineWidth = 1;
  context.globalAlpha = blueprint ? 0.68 : 0.44;
  const step = blueprint ? 20 : 40;
  for (let x = 0; x <= LAB.width; x += step) {
    context.beginPath(); context.moveTo(x, 70); context.lineTo(x, 628); context.stroke();
  }
  for (let y = 70; y <= 628; y += step) {
    context.beginPath(); context.moveTo(0, y); context.lineTo(LAB.width, y); context.stroke();
  }
  context.restore();

  context.strokeStyle = blueprint ? '#2d5962' : '#29363b';
  context.lineWidth = 2;
  for (let x = 38; x < 1280; x += 204) {
    context.beginPath();
    context.moveTo(x, 70); context.lineTo(x, 585);
    context.stroke();
    context.fillStyle = '#36444a';
    context.fillRect(x - 4, 118, 8, 4);
    context.fillRect(x - 4, 338, 8, 4);
  }
  const lamp = context.createRadialGradient(640, 105, 4, 640, 105, 410);
  lamp.addColorStop(0, '#d6e7e917');
  lamp.addColorStop(0.5, '#6fa0a006');
  lamp.addColorStop(1, '#0000');
  context.fillStyle = lamp;
  context.fillRect(160, 70, 960, 520);

  context.fillStyle = '#59666b';
  context.font = '700 8px Arial';
  context.fillText('BAY 03 / CALIBRATION GRID 20mm', 300, 88);
  context.fillText('NORTH GANTRY // 18,000kg SWL', 975, 88);
  context.fillStyle = '#ffb52e44';
  context.fillRect(300, 94, 160, 2);
}

function drawFloor(context, world) {
  context.fillStyle = '#151b1e';
  if (world.mode === 'bridge') {
    context.fillRect(0, 590, 330, 138);
    context.fillRect(950, 590, 330, 138);
    const pit = context.createLinearGradient(0, 585, 0, 720);
    pit.addColorStop(0, '#050708'); pit.addColorStop(1, '#111619');
    context.fillStyle = pit;
    context.fillRect(330, 590, 620, 138);
    context.strokeStyle = '#ffb52e88';
    context.lineWidth = 3;
    context.setLineDash([18, 12]);
    context.beginPath(); context.moveTo(330, 589); context.lineTo(950, 589); context.stroke();
    context.setLineDash([]);
    context.fillStyle = '#7e6925';
    context.font = '700 9px Arial';
    context.fillText('DROP ZONE // 6.4m', 586, 675);
  } else {
    context.fillRect(0, 590, 1280, 138);
  }
  context.fillStyle = '#252d30';
  context.fillRect(0, 584, 1280, 7);
  context.strokeStyle = '#566065';
  context.lineWidth = 1;
  for (let x = -40; x < 1320; x += 50) {
    context.beginPath(); context.moveTo(x, 628); context.lineTo(x + 38, 590); context.stroke();
  }
}

function drawObstacle(context, obstacle) {
  context.save();
  if (obstacle.type === 'target') {
    context.fillStyle = '#192125';
    context.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
    context.strokeStyle = '#f0b636';
    context.lineWidth = 4;
    context.strokeRect(obstacle.x + 8, obstacle.y + 8, obstacle.width - 16, obstacle.height - 16);
    context.strokeStyle = '#f0b63688';
    context.beginPath();
    context.moveTo(obstacle.x + obstacle.width / 2, obstacle.y + 12);
    context.lineTo(obstacle.x + obstacle.width / 2, obstacle.y + obstacle.height - 12);
    context.moveTo(obstacle.x + 12, obstacle.y + obstacle.height / 2);
    context.lineTo(obstacle.x + obstacle.width - 12, obstacle.y + obstacle.height / 2);
    context.stroke();
    context.fillStyle = '#f0b636';
    context.font = '700 8px Arial';
    context.fillText('IMPACT CRADLE', obstacle.x + 25, obstacle.y - 8);
  } else {
    const gradient = context.createLinearGradient(obstacle.x, obstacle.y, obstacle.x, obstacle.y + obstacle.height);
    gradient.addColorStop(0, obstacle.type === 'ramp' ? '#394449' : '#333b3e');
    gradient.addColorStop(1, '#171c1f');
    context.fillStyle = gradient;
    context.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
    context.strokeStyle = '#515c60';
    context.strokeRect(obstacle.x + 0.5, obstacle.y + 0.5, obstacle.width - 1, obstacle.height - 1);
    context.strokeStyle = '#ffffff0d';
    for (let y = obstacle.y + 13; y < obstacle.y + obstacle.height; y += 18) {
      context.beginPath(); context.moveTo(obstacle.x, y); context.lineTo(obstacle.x + obstacle.width, y - 7); context.stroke();
    }
  }
  context.restore();
}

function drawTimberBeam(context, beam, material, stressed) {
  const { a, b } = beam;
  context.lineCap = 'round';
  context.strokeStyle = material.edge;
  context.lineWidth = material.width + 4;
  context.beginPath(); context.moveTo(a.x, a.y); context.lineTo(b.x, b.y); context.stroke();
  const wood = context.createLinearGradient(a.x, a.y, b.x, b.y);
  wood.addColorStop(0, '#694021'); wood.addColorStop(0.3, material.color); wood.addColorStop(0.68, '#b07942'); wood.addColorStop(1, '#5c361e');
  context.strokeStyle = wood;
  context.lineWidth = material.width;
  context.beginPath(); context.moveTo(a.x, a.y); context.lineTo(b.x, b.y); context.stroke();
  context.strokeStyle = '#d79a5b66';
  context.lineWidth = 1;
  context.beginPath(); context.moveTo(a.x, a.y - 2); context.lineTo(b.x, b.y - 2); context.stroke();
  if (stressed) {
    context.strokeStyle = stressColor(beam.stress / (beam.breakAt || material.breakStrain));
    context.lineWidth = 2;
    context.globalAlpha = 0.85;
    context.beginPath(); context.moveTo(a.x, a.y); context.lineTo(b.x, b.y); context.stroke();
  }
}

function drawSteelBeam(context, beam, material, stressed) {
  const { a, b } = beam;
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  context.lineCap = 'butt';
  context.strokeStyle = '#1d272b';
  context.lineWidth = material.width + 5;
  context.beginPath(); context.moveTo(a.x, a.y); context.lineTo(b.x, b.y); context.stroke();
  const steel = context.createLinearGradient(a.x, a.y, a.x - Math.sin(angle) * 12, a.y + Math.cos(angle) * 12);
  steel.addColorStop(0, '#273237'); steel.addColorStop(0.25, '#75848a'); steel.addColorStop(0.5, '#3b484e'); steel.addColorStop(0.75, '#8e9ba0'); steel.addColorStop(1, '#273237');
  context.strokeStyle = steel;
  context.lineWidth = material.width;
  context.beginPath(); context.moveTo(a.x, a.y); context.lineTo(b.x, b.y); context.stroke();
  context.fillStyle = '#d5dcde';
  for (const t of [0.12, 0.88]) {
    context.beginPath(); context.arc(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, 1.8, 0, Math.PI * 2); context.fill();
  }
  if (stressed) {
    context.strokeStyle = stressColor(beam.stress / (beam.breakAt || material.breakStrain));
    context.lineWidth = 2;
    context.shadowColor = context.strokeStyle;
    context.shadowBlur = 7;
    context.beginPath(); context.moveTo(a.x, a.y); context.lineTo(b.x, b.y); context.stroke();
    context.shadowBlur = 0;
  }
}

function drawCable(context, beam, material) {
  context.strokeStyle = material.color;
  context.lineWidth = material.width;
  context.setLineDash(beam.kind === 'spring' ? [3, 4] : [7, 4]);
  context.beginPath(); context.moveTo(beam.a.x, beam.a.y); context.lineTo(beam.b.x, beam.b.y); context.stroke();
  context.setLineDash([]);
}

function drawBeam(context, beam, showStress) {
  if (beam.broken) return;
  const material = materialFor(beam.material);
  context.save();
  if (beam.material === 'timber') drawTimberBeam(context, beam, material, showStress && beam.stress > 0.015);
  else if (beam.material === 'steel') drawSteelBeam(context, beam, material, showStress && beam.stress > 0.012);
  else drawCable(context, beam, material);
  context.restore();
}

function drawWheel(context, point, time) {
  context.save();
  context.translate(point.x, point.y);
  context.rotate(time * point.drive * 0.004 + point.x * 0.02);
  context.fillStyle = '#111617';
  context.strokeStyle = '#3c4649';
  context.lineWidth = 7;
  context.beginPath(); context.arc(0, 0, point.radius, 0, Math.PI * 2); context.fill(); context.stroke();
  context.strokeStyle = '#171d1f';
  context.lineWidth = 3;
  for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 6) {
    context.beginPath(); context.moveTo(Math.cos(angle) * (point.radius - 5), Math.sin(angle) * (point.radius - 5)); context.lineTo(Math.cos(angle) * point.radius, Math.sin(angle) * point.radius); context.stroke();
  }
  context.fillStyle = '#89969a';
  context.beginPath(); context.arc(0, 0, point.radius * 0.4, 0, Math.PI * 2); context.fill();
  context.fillStyle = '#273136';
  context.beginPath(); context.arc(0, 0, point.radius * 0.16, 0, Math.PI * 2); context.fill();
  context.restore();
}

function drawPoint(context, point, world) {
  if (point.wheel) { drawWheel(context, point, world.time); return; }
  if (point.kind === 'payload' || point.kind === 'weight') {
    context.save();
    context.translate(point.x, point.y);
    context.fillStyle = point.color || '#d79834';
    context.strokeStyle = '#35261b';
    context.lineWidth = 4;
    roundedRect(context, -point.radius, -point.radius, point.radius * 2, point.radius * 2, 3);
    context.fill(); context.stroke();
    context.fillStyle = '#2c2620';
    context.font = '900 10px Arial';
    context.textAlign = 'center';
    context.fillText(point.kind === 'weight' ? 't' : '◈', 0, 4);
    context.restore();
    return;
  }
  if (point.kind === 'thruster') {
    context.save();
    context.translate(point.x, point.y);
    context.fillStyle = '#67767b';
    context.beginPath(); context.moveTo(8, 0); context.lineTo(-8, -7); context.lineTo(-8, 7); context.closePath(); context.fill();
    if (world.running || point.heat) {
      const flame = context.createLinearGradient(-8, 0, -40, 0);
      flame.addColorStop(0, '#fff09a'); flame.addColorStop(0.35, '#ff8b25'); flame.addColorStop(1, '#ff3d1600');
      context.fillStyle = flame;
      context.beginPath(); context.moveTo(-7, -5); context.lineTo(-39 - Math.sin(world.time * 37) * 6, 0); context.lineTo(-7, 5); context.closePath(); context.fill();
    }
    context.restore();
    return;
  }
  context.fillStyle = point.anchor ? '#e4ad38' : '#aeb9bd';
  context.strokeStyle = point.anchor ? '#4b3817' : '#273136';
  context.lineWidth = 3;
  context.beginPath(); context.arc(point.x, point.y, point.anchor ? 7 : 5, 0, Math.PI * 2); context.fill(); context.stroke();
  if (point.anchor) {
    context.strokeStyle = '#e4ad3877';
    context.beginPath(); context.arc(point.x, point.y, 11, 0, Math.PI * 2); context.stroke();
  }
}

function drawParticles(context, world) {
  for (const particle of world.particles) {
    context.save();
    context.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    context.fillStyle = particle.color;
    context.shadowColor = particle.dust ? 'transparent' : particle.color;
    context.shadowBlur = particle.dust ? 0 : 8;
    context.beginPath(); context.arc(particle.x, particle.y, particle.size * (particle.dust ? 1.6 : 0.7), 0, Math.PI * 2); context.fill();
    context.restore();
  }
}

function drawStressLabels(context, world) {
  const candidates = world.beams.filter((beam) => !beam.broken && beam.stress > 0.018).sort((a, b) => b.stress - a.stress).slice(0, 4);
  context.font = '700 8px Arial';
  for (const beam of candidates) {
    const ratio = Math.min(1.2, beam.stress / (beam.breakAt || materialFor(beam.material).breakStrain));
    const x = (beam.a.x + beam.b.x) / 2;
    const y = (beam.a.y + beam.b.y) / 2;
    context.fillStyle = '#091014dd';
    context.fillRect(x - 21, y - 24, 42, 14);
    context.fillStyle = stressColor(ratio);
    context.textAlign = 'center';
    context.fillText(`${Math.round(ratio * 100)}%`, x, y - 14);
  }
  context.textAlign = 'left';
}

function drawGhost(context, ghost) {
  if (!ghost?.active) return;
  context.save();
  context.globalAlpha = 0.8;
  context.strokeStyle = ghost.valid ? '#ffbd3f' : '#ef4b42';
  context.lineWidth = ghost.tool === 'cable' ? 3 : 10;
  context.setLineDash([8, 6]);
  context.beginPath(); context.moveTo(ghost.x1, ghost.y1); context.lineTo(ghost.x2, ghost.y2); context.stroke();
  context.setLineDash([]);
  for (const [x, y] of [[ghost.x1, ghost.y1], [ghost.x2, ghost.y2]]) {
    context.beginPath(); context.arc(x, y, 8, 0, Math.PI * 2); context.stroke();
    context.fillStyle = '#ffbd3f'; context.fillRect(x - 1, y - 11, 2, 22); context.fillRect(x - 11, y - 1, 22, 2);
  }
  const length = Math.round(Math.hypot(ghost.x2 - ghost.x1, ghost.y2 - ghost.y1));
  context.fillStyle = '#0b1216dd'; context.fillRect((ghost.x1 + ghost.x2) / 2 - 30, (ghost.y1 + ghost.y2) / 2 - 27, 60, 16);
  context.fillStyle = '#ffbd3f'; context.font = '700 8px Arial'; context.textAlign = 'center';
  context.fillText(`${length} mm`, (ghost.x1 + ghost.x2) / 2, (ghost.y1 + ghost.y2) / 2 - 16);
  context.restore();
}

function drawTestAnnotations(context, world) {
  context.save();
  context.font = '700 8px Arial';
  if (world.mode === 'bridge') {
    context.fillStyle = '#6e7c81';
    context.fillText('ANCHOR A', 303, 284); context.fillText('ANCHOR B', 905, 284);
    context.strokeStyle = '#ffb52e99'; context.setLineDash([5, 6]);
    context.beginPath(); context.moveTo(900, 320); context.lineTo(900, 565); context.stroke();
    context.fillStyle = '#ffb52e'; context.fillText('EXTRACTION', 906, 335);
  } else if (world.mode === 'catapult') {
    context.strokeStyle = '#ffb52e66'; context.setLineDash([5, 5]);
    context.beginPath(); context.arc(390, 430, 36, 0, Math.PI * 2); context.stroke();
    context.fillStyle = '#ffb52e'; context.fillText('PIVOT 02', 350, 389);
    context.strokeStyle = '#69d6df55'; context.beginPath(); context.arc(1040, 510, 120, Math.PI, Math.PI * 2); context.stroke();
  } else if (world.mode === 'vehicle') {
    context.strokeStyle = '#ffb52e88'; context.setLineDash([9, 7]);
    context.beginPath(); context.moveTo(950, 300); context.lineTo(950, 580); context.stroke();
    context.fillStyle = '#ffb52e'; context.fillText('HAZARD LINE', 958, 318);
  }
  context.restore();
}

export function renderWorld(context, world, ui = {}) {
  const blueprint = !world.running || ui.blueprint;
  drawBackground(context, world, blueprint);
  context.save();
  const shakeX = world.cameraShake ? Math.sin(world.time * 91) * world.cameraShake : 0;
  const shakeY = world.cameraShake ? Math.cos(world.time * 77) * world.cameraShake * 0.5 : 0;
  context.translate(shakeX, shakeY);
  drawFloor(context, world);
  world.obstacles.forEach((obstacle) => drawObstacle(context, obstacle));
  drawTestAnnotations(context, world);
  world.beams.filter((beam) => beam.material === 'cable' || beam.material === 'spring').forEach((beam) => drawBeam(context, beam, true));
  world.beams.filter((beam) => beam.material !== 'cable' && beam.material !== 'spring').forEach((beam) => drawBeam(context, beam, true));
  world.points.forEach((point) => drawPoint(context, point, world));
  if (world.running) world.points.forEach((point) => drawArrow(context, point.x, point.y, point.vx, point.vy, point.drive ? '#ffb52e' : '#68d4dc'));
  drawStressLabels(context, world);
  drawParticles(context, world);
  drawGhost(context, ui.ghost);
  context.restore();

  if (world.breakCount > 0) {
    context.fillStyle = '#ef4b42';
    context.font = '900 9px Arial';
    context.fillText(`⚠ ${world.breakCount} JOINT${world.breakCount === 1 ? '' : 'S'} FAILED`, 1040, 555);
  }
}

export function renderTelemetryGraph(context, history, color = '#69d6df') {
  context.clearRect(0, 0, context.canvas.width, context.canvas.height);
  context.strokeStyle = '#233139';
  context.lineWidth = 1;
  for (let y = 12; y < 58; y += 15) { context.beginPath(); context.moveTo(0, y); context.lineTo(226, y); context.stroke(); }
  if (history.length < 2) return;
  context.strokeStyle = color;
  context.shadowColor = color;
  context.shadowBlur = 5;
  context.lineWidth = 1.5;
  context.beginPath();
  history.forEach((value, index) => {
    const x = index / Math.max(1, history.length - 1) * 226;
    const y = 54 - Math.min(1, value) * 48;
    if (index === 0) context.moveTo(x, y); else context.lineTo(x, y);
  });
  context.stroke();
  context.shadowBlur = 0;
}
