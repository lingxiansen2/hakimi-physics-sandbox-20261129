export const MATERIALS = {
  timber: {
    label: 'Laminated timber', color: '#9a6337', edge: '#4a2a18', accent: '#c98a4d',
    stiffness: 0.86, breakStrain: 0.115, density: 0.8, width: 10,
  },
  steel: {
    label: 'Riveted steel', color: '#66757b', edge: '#263238', accent: '#b8c2c5',
    stiffness: 0.96, breakStrain: 0.16, density: 1.8, width: 12,
  },
  cable: {
    label: 'Tension cable', color: '#aeb8bb', edge: '#303b40', accent: '#e1e6e7',
    stiffness: 0.72, breakStrain: 0.28, density: 0.2, width: 3,
  },
  spring: {
    label: 'Coil spring', color: '#d19a43', edge: '#493719', accent: '#ffd071',
    stiffness: 0.32, breakStrain: 0.45, density: 0.2, width: 5,
  },
};

export const LAB = {
  width: 1280,
  height: 720,
  floor: 590,
  gravity: 1450,
  substeps: 6,
  iterations: 5,
  snap: 20,
};

export function materialFor(name) {
  return MATERIALS[name] || MATERIALS.timber;
}

export function stressColor(stress) {
  if (stress > 0.82) return '#ef4b42';
  if (stress > 0.55) return '#ffb52e';
  return '#68d4dc';
}
