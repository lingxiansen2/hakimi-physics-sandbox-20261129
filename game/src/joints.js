import { addBeam, addPoint } from './world.js';

export function getOrCreatePoint(world, x, y, options = {}, tolerance = 11) {
  const existing = world.points.find((point) => Math.hypot(point.x - x, point.y - y) <= tolerance && point.kind !== 'debris');
  return existing || addPoint(world, x, y, options);
}

export function connect(world, x1, y1, x2, y2, material = 'timber', options = {}) {
  const a = getOrCreatePoint(world, x1, y1, options.a || {});
  const b = getOrCreatePoint(world, x2, y2, options.b || {});
  return addBeam(world, a, b, material, options);
}

export function triangulate(world, top, bottom, material = 'steel', options = {}) {
  const count = Math.min(top.length, bottom.length);
  for (let i = 0; i < count; i += 1) addBeam(world, top[i], bottom[i], material, options);
  for (let i = 0; i < count - 1; i += 1) {
    addBeam(world, top[i], bottom[i + 1], material, options);
    if (i % 2 === 1) addBeam(world, bottom[i], top[i + 1], material, options);
  }
}

export function addWheelAssembly(world, hub, radius = 25, drive = 0) {
  hub.wheel = true;
  hub.radius = radius;
  hub.kind = 'wheel';
  hub.drive = drive;
  return hub;
}

export function addSpring(world, a, b, restLength, stiffness = 0.28) {
  return addBeam(world, a, b, 'spring', { length: restLength, stiffness, breakAt: 0.7, kind: 'spring', noCollision: true });
}

export function pin(world, x, y, radius = 8) {
  return addPoint(world, x, y, { anchor: true, radius, kind: 'anchor' });
}
