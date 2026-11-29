import { LAB } from './materials.js';
import { addBeam, addPoint } from './world.js';
import { addWheelAssembly, getOrCreatePoint } from './joints.js';

function snap(value) {
  return Math.round(value / LAB.snap) * LAB.snap;
}

function canvasPoint(canvas, event) {
  const bounds = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - bounds.left) / bounds.width * canvas.width,
    y: (event.clientY - bounds.top) / bounds.height * canvas.height,
  };
}

function distanceToSegment(x, y, beam) {
  const dx = beam.b.x - beam.a.x;
  const dy = beam.b.y - beam.a.y;
  const lengthSq = dx * dx + dy * dy;
  const t = lengthSq ? Math.max(0, Math.min(1, ((x - beam.a.x) * dx + (y - beam.a.y) * dy) / lengthSq)) : 0;
  return Math.hypot(x - (beam.a.x + dx * t), y - (beam.a.y + dy * t));
}

export function createToolController(canvas, getWorld, onBuild) {
  const state = {
    tool: 'timber',
    dragging: false,
    moving: null,
    start: null,
    ghost: { active: false, valid: true, x1: 0, y1: 0, x2: 0, y2: 0, tool: 'timber' },
  };

  function setTool(tool) {
    state.tool = tool;
    state.ghost.tool = tool;
    document.querySelectorAll('[data-tool]').forEach((button) => button.classList.toggle('active', button.dataset.tool === tool));
  }

  function nearestPoint(world, x, y, maxDistance = 18) {
    return world.points.reduce((closest, point) => {
      const distance = Math.hypot(point.x - x, point.y - y);
      return distance < closest.distance ? { point, distance } : closest;
    }, { point: null, distance: maxDistance }).point;
  }

  function pointerDown(event) {
    const world = getWorld();
    const raw = canvasPoint(canvas, event);
    if (raw.y < 74 || raw.y > 625) return;
    const point = { x: snap(raw.x), y: snap(raw.y) };
    if (state.tool === 'delete') {
      const beam = world.beams.filter((item) => !item.broken).sort((a, b) => distanceToSegment(raw.x, raw.y, a) - distanceToSegment(raw.x, raw.y, b))[0];
      if (beam && distanceToSegment(raw.x, raw.y, beam) < 18) {
        beam.broken = true;
        world.breakCount += 1;
        onBuild?.('cut');
      }
      return;
    }
    if (state.tool === 'joint') {
      addPoint(world, point.x, point.y, { anchor: true, radius: 8, kind: 'anchor' });
      onBuild?.('place');
      return;
    }
    if (state.tool === 'wheel') {
      addWheelAssembly(world, addPoint(world, point.x, point.y, { mass: 2.6, radius: 26, kind: 'wheel' }), 26, 360);
      onBuild?.('place');
      return;
    }
    if (state.tool === 'thruster') {
      const thruster = addPoint(world, point.x, point.y, { mass: 1, radius: 8, kind: 'thruster', drive: 520, color: '#ff8a34' });
      const attach = nearestPoint(world, point.x + 20, point.y, 60);
      if (attach && attach !== thruster) addBeam(world, thruster, attach, 'steel', { length: Math.hypot(attach.x - thruster.x, attach.y - thruster.y), breakAt: 0.4, userBuilt: true });
      onBuild?.('place');
      return;
    }
    if (state.tool === 'select') {
      state.moving = nearestPoint(world, raw.x, raw.y, 22);
      state.dragging = Boolean(state.moving && !state.moving.anchor);
      return;
    }
    state.start = point;
    state.dragging = true;
    state.ghost = { active: true, valid: true, x1: point.x, y1: point.y, x2: point.x, y2: point.y, tool: state.tool };
    canvas.setPointerCapture?.(event.pointerId);
  }

  function pointerMove(event) {
    if (!state.dragging) return;
    const raw = canvasPoint(canvas, event);
    if (state.moving) {
      state.moving.x = snap(raw.x);
      state.moving.y = snap(raw.y);
      state.moving.vx = 0;
      state.moving.vy = 0;
      return;
    }
    const x = snap(raw.x);
    const y = snap(raw.y);
    const length = Math.hypot(x - state.start.x, y - state.start.y);
    Object.assign(state.ghost, { x2: x, y2: y, valid: length >= 35 && length <= 260 });
  }

  function pointerUp() {
    if (!state.dragging) return;
    const world = getWorld();
    if (state.start && state.ghost.valid) {
      const a = getOrCreatePoint(world, state.ghost.x1, state.ghost.y1, { mass: 1 });
      const b = getOrCreatePoint(world, state.ghost.x2, state.ghost.y2, { mass: 1 });
      addBeam(world, a, b, state.tool, { userBuilt: true });
      onBuild?.('place');
    }
    state.dragging = false;
    state.moving = null;
    state.start = null;
    state.ghost.active = false;
  }

  canvas.addEventListener('pointerdown', pointerDown);
  canvas.addEventListener('pointermove', pointerMove);
  canvas.addEventListener('pointerup', pointerUp);
  canvas.addEventListener('pointercancel', pointerUp);
  document.querySelectorAll('[data-tool]').forEach((button) => button.addEventListener('click', () => setTool(button.dataset.tool)));
  window.addEventListener('keydown', (event) => {
    const tools = ['select', 'timber', 'steel', 'cable', 'joint', 'wheel', 'thruster', 'delete'];
    const index = Number(event.key) - 1;
    if (index >= 0 && index < tools.length) setTool(tools[index]);
  });

  return { state, setTool };
}
