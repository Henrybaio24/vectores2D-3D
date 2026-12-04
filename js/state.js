/* ==========================================================================
   ESTADO DE LA APLICACIÓN Y CONSTANTES GLOBALES
   ========================================================================== */
const AppState = {
  dimension: '2D',          // '2D' | '3D'
  operation: 'add',         // 'add' | 'sub'
  calcMethod: 'components', // 'components' | 'parallelogram' | 'polygon'
  hasC: false,              // Booleano
  step3D: 0,                // Paso actual de la guía 3D (0 a maxStep)
  maxStep3D: 4,             // Dinámico según si hay C (4 o 5)
  showLabels3D: true,       // Mostrar / ocultar carteles al final en 3D

  // Vectores activos
  A: { x: 4, y: 1, z: 1 },
  B: { x: 2, y: 3, z: 4 },
  C: { x: -1, y: 2, z: 1 },

  // Resultados calculados
  R: { x: 6, y: 4, z: 5, mag: 0 },
  R_partial: { x: 6, y: 4, z: 5, mag: 0 }
};

// Almacén de desplazamientos personalizados (drag & drop) para cada cartel
const labelOffsets = {};
const autoShift = {};

const canvasHitboxes = {
  canvasParallelogram: [],
  canvasPolygon: [],
  canvas3D: []
};

let draggingBadge = null;
let rotatingView = null;

// Recuerda lo que el usuario escribió en cada dimensión para no perderlo al alternar 2D/3D
const savedInputs = { '2D': null, '3D': null };

const DEFAULTS_2D = {
  A: { x: 4, y: 1, z: 0 },
  B: { x: 2, y: 3, z: 0 },
  C: { x: -1, y: 2, z: 0 }
};

const DEFAULTS_3D = {
  A: { x: 2, y: 3, z: 1 },
  B: { x: 1, y: -1, z: 4 },
  C: { x: 1, y: -2, z: 1 }
};

const COLORS = {
  A: '#378ADD',
  B: '#1D9E75',
  C: '#BA7517',
  R: '#D85A30',
  PHI: '#7F77DD'
};

// Cámara orbital 3D: yaw (giro alrededor de Z), pitch (elevación), zoom
const VIEW3D = { yaw: 0.62, pitch: 0.5, zoom: 1 };

const VIEW_PRESETS = {
  iso:   { yaw: 0.62, pitch: 0.5 },
  front: { yaw: 0, pitch: 0 },
  side:  { yaw: -Math.PI / 2, pitch: 0 },
  top:   { yaw: 0, pitch: 1.5 }
};

function getLabelOffset(id) {
  if (!labelOffsets[id]) {
    labelOffsets[id] = { dx: 0, dy: 0 };
  }
  return labelOffsets[id];
}
