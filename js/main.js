/* ==========================================================================
   CONTROLADOR PRINCIPAL DE INTERFAZ, EVENTOS, VALIDACIÓN Y PORTAPAPELES
   ========================================================================== */
function resetLabelOffsets() {
  for (const key in labelOffsets) {
    delete labelOffsets[key];
  }
  renderAllCanvases();
  showToast('Posición de carteles restablecida');
}

function toggleLabels3D() {
  AppState.showLabels3D = !AppState.showLabels3D;
  renderSingleCanvas('canvas3D');
  showToast(AppState.showLabels3D ? 'Carteles 3D visibles' : 'Carteles 3D ocultos');
}

function renderSingleCanvas(canvasId) {
  if (canvasId === 'canvasParallelogram') renderParallelogram2D();
  else if (canvasId === 'canvasPolygon') renderPolygon2D();
  else if (canvasId === 'canvas3D') renderGuide3D();
}

function renderAllCanvases() {
  if (AppState.dimension === '2D') {
    renderParallelogram2D();
    renderPolygon2D();
  } else {
    renderGuide3D();
  }
}

/* ==========================================================================
   SISTEMA DE ARRASTRE DE CARTELES Y ROTACIÓN 3D
   ========================================================================== */
function setupCanvasDragging(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  function getCoords(e) {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches && e.touches.length > 0 ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches && e.touches.length > 0 ? e.touches[0].clientY : e.clientY;
    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  }

  function onPointerDown(e) {
    const { x, y } = getCoords(e);
    const boxes = canvasHitboxes[canvasId] || [];

    for (let i = boxes.length - 1; i >= 0; i--) {
      const b = boxes[i];
      if (x >= b.bx && x <= b.bx + b.bw && y >= b.by && y <= b.by + b.bh) {
        const off = getLabelOffset(b.id);
        const sh = autoShift[b.id];
        if (sh && Math.hypot(off.dx, off.dy) <= 3) { off.dx = sh.dx; off.dy = sh.dy; }
        draggingBadge = {
          canvasId,
          id: b.id,
          startX: x,
          startY: y,
          origDx: off.dx,
          origDy: off.dy
        };
        canvas.style.cursor = 'grabbing';
        e.preventDefault();
        e.stopPropagation();
        return;
      }
    }
    if (canvasId === 'canvas3D') {
      rotatingView = { startX: x, startY: y, yaw: VIEW3D.yaw, pitch: VIEW3D.pitch };
      canvas.style.cursor = 'grabbing';
      e.preventDefault();
    }
  }

  function onPointerMove(e) {
    if (rotatingView && canvasId === 'canvas3D') {
      const c = getCoords(e);
      VIEW3D.yaw = rotatingView.yaw + (c.x - rotatingView.startX) * 0.01;
      VIEW3D.pitch = Math.max(-1.5, Math.min(1.5, rotatingView.pitch + (c.y - rotatingView.startY) * 0.01));
      renderSingleCanvas('canvas3D');
      if (e.cancelable) e.preventDefault();
      return;
    }
    if (draggingBadge) {
      if (draggingBadge.canvasId === canvasId) {
        const { x, y } = getCoords(e);
        const deltaX = x - draggingBadge.startX;
        const deltaY = y - draggingBadge.startY;
        const off = getLabelOffset(draggingBadge.id);

        const rect = canvas.getBoundingClientRect();
        off.dx = Math.max(-rect.width * 0.45, Math.min(rect.width * 0.45, draggingBadge.origDx + deltaX));
        off.dy = Math.max(-rect.height * 0.45, Math.min(rect.height * 0.45, draggingBadge.origDy + deltaY));

        renderSingleCanvas(canvasId);
        if (e.cancelable) e.preventDefault();
      }
      return;
    }

    const { x, y } = getCoords(e);
    const boxes = canvasHitboxes[canvasId] || [];
    let isHover = false;
    for (let i = boxes.length - 1; i >= 0; i--) {
      const b = boxes[i];
      if (x >= b.bx && x <= b.bx + b.bw && y >= b.by && y <= b.by + b.bh) {
        isHover = true;
        break;
      }
    }
    canvas.style.cursor = isHover ? 'grab' : (canvasId === 'canvas3D' ? 'move' : 'default');
  }

  function onPointerUp(e) {
    if (rotatingView) { rotatingView = null; canvas.style.cursor = 'move'; }
    if (draggingBadge && draggingBadge.canvasId === canvasId) {
      draggingBadge = null;
      canvas.style.cursor = 'grab';
      if (e.cancelable) e.preventDefault();
    }
  }

  canvas.addEventListener('mousedown', onPointerDown);
  canvas.addEventListener('mousemove', onPointerMove);
  window.addEventListener('mouseup', onPointerUp);

  canvas.addEventListener('touchstart', onPointerDown, { passive: false });
  canvas.addEventListener('touchmove', onPointerMove, { passive: false });
  window.addEventListener('touchend', onPointerUp, { passive: false });
  window.addEventListener('touchcancel', onPointerUp, { passive: false });
  if (canvasId === 'canvas3D') {
    canvas.addEventListener('wheel', e => {
      e.preventDefault();
      VIEW3D.zoom = Math.max(0.4, Math.min(3, VIEW3D.zoom * (e.deltaY < 0 ? 1.1 : 0.9)));
      renderSingleCanvas('canvas3D');
    }, { passive: false });
  }
}

let resizeTimeout = null;
function handleResize() {
  if (resizeTimeout) cancelAnimationFrame(resizeTimeout);
  resizeTimeout = requestAnimationFrame(() => {
    renderAllCanvases();
  });
}

/* ==========================================================================
   CAMBIO DE MODOS Y PARÁMETROS
   ========================================================================== */
function setDimension(dim) {
  if (AppState.dimension === dim) return;
  saveInputs(AppState.dimension);
  AppState.dimension = dim;

  document.getElementById('btnDim2D').classList.toggle('active', dim === '2D');
  document.getElementById('btnDim3D').classList.toggle('active', dim === '3D');
  document.getElementById('btnDim2D').setAttribute('aria-pressed', dim === '2D');
  document.getElementById('btnDim3D').setAttribute('aria-pressed', dim === '3D');

  document.getElementById('section2D').classList.toggle('hidden', dim !== '2D');
  document.getElementById('section3D').classList.toggle('hidden', dim !== '3D');

  const zBoxes = [document.getElementById('boxAz'), document.getElementById('boxBz'), document.getElementById('boxCz')];
  zBoxes.forEach(b => b.classList.toggle('hidden', dim !== '3D'));

  const grids = [document.getElementById('gridA'), document.getElementById('gridB'), document.getElementById('gridC')];
  grids.forEach(g => {
    g.classList.toggle('dim-2d', dim === '2D');
  });

  loadDimensionDefaults(dim);

  update3DStepLimits();
  AppState.step3D = Math.min(AppState.step3D, AppState.maxStep3D);

  recompute();
}

function saveInputs(dim) {
  const def = dim === '2D' ? DEFAULTS_2D : DEFAULTS_3D;
  const rd = (id, d) => { const v = parseFloat(document.getElementById(id).value); return isNaN(v) ? d : v; };
  savedInputs[dim] = {};
  ['A', 'B', 'C'].forEach(k => {
    savedInputs[dim][k] = { x: rd('in' + k + 'x', def[k].x), y: rd('in' + k + 'y', def[k].y), z: rd('in' + k + 'z', def[k].z) };
  });
}

function loadDimensionDefaults(dim) {
  const src = savedInputs[dim] || ((dim === '2D') ? DEFAULTS_2D : DEFAULTS_3D);
  document.getElementById('inAx').value = src.A.x;
  document.getElementById('inAy').value = src.A.y;
  document.getElementById('inAz').value = src.A.z;

  document.getElementById('inBx').value = src.B.x;
  document.getElementById('inBy').value = src.B.y;
  document.getElementById('inBz').value = src.B.z;

  document.getElementById('inCx').value = src.C.x;
  document.getElementById('inCy').value = src.C.y;
  document.getElementById('inCz').value = src.C.z;
}

function setOperation(op) {
  if (AppState.operation === op) return;
  AppState.operation = op;
  document.getElementById('btnOpAdd').classList.toggle('active', op === 'add');
  document.getElementById('btnOpSub').classList.toggle('active', op === 'sub');
  document.getElementById('btnOpAdd').setAttribute('aria-pressed', op === 'add');
  document.getElementById('btnOpSub').setAttribute('aria-pressed', op === 'sub');

  document.getElementById('legendSubB').classList.toggle('hidden', op !== 'sub');

  recompute();
}

function toggleVectorC() {
  AppState.hasC = document.getElementById('chkVectorC').checked;
  document.getElementById('containerVectorC').classList.toggle('hidden', !AppState.hasC);
  document.getElementById('legendC').classList.toggle('hidden', !AppState.hasC);
  document.getElementById('parallelogramNote').classList.toggle('hidden', !AppState.hasC);

  update3DStepLimits();
  recompute();
}

function update3DStepLimits() {
  AppState.maxStep3D = AppState.hasC ? 8 : 7;
  if (AppState.step3D > AppState.maxStep3D) {
    AppState.step3D = AppState.maxStep3D;
  }
}

/* ==========================================================================
   LECTURA, VALIDACIÓN Y RECÁLCULO GENERAL
   ========================================================================== */
function recompute() {
  const errBanner = document.getElementById('errorBanner');
  const is3D = AppState.dimension === '3D';

  const ax = parseFloat(document.getElementById('inAx').value);
  const ay = parseFloat(document.getElementById('inAy').value);
  const az = is3D ? parseFloat(document.getElementById('inAz').value) : 0;

  const bx = parseFloat(document.getElementById('inBx').value);
  const by = parseFloat(document.getElementById('inBy').value);
  const bz = is3D ? parseFloat(document.getElementById('inBz').value) : 0;

  const cx = parseFloat(document.getElementById('inCx').value);
  const cy = parseFloat(document.getElementById('inCy').value);
  const cz = is3D ? parseFloat(document.getElementById('inCz').value) : 0;

  const validA = !isNaN(ax) && !isNaN(ay) && (!is3D || !isNaN(az));
  const validB = !isNaN(bx) && !isNaN(by) && (!is3D || !isNaN(bz));
  const validC = !AppState.hasC || (!isNaN(cx) && !isNaN(cy) && (!is3D || !isNaN(cz)));

  const activeIds = ['inAx', 'inAy', 'inBx', 'inBy'];
  if (is3D) activeIds.push('inAz', 'inBz');
  if (AppState.hasC) activeIds.push('inCx', 'inCy');
  if (AppState.hasC && is3D) activeIds.push('inCz');
  ['inAx','inAy','inAz','inBx','inBy','inBz','inCx','inCy','inCz'].forEach(id => {
    const el = document.getElementById(id);
    const bad = activeIds.includes(id) && isNaN(parseFloat(el.value));
    el.classList.toggle('invalid', bad);
    el.setAttribute('aria-invalid', bad);
  });

  if (!validA || !validB || !validC) {
    errBanner.style.display = 'block';
    return;
  }
  errBanner.style.display = 'none';

  AppState.A = { x: ax, y: ay, z: az };
  AppState.B = { x: bx, y: by, z: bz };
  AppState.C = { x: cx, y: cy, z: cz };

  const isSub = AppState.operation === 'sub';
  const signB = isSub ? -1 : 1;
  const signC = isSub ? -1 : 1;

  AppState.R_partial = {
    x: AppState.A.x + signB * AppState.B.x,
    y: AppState.A.y + signB * AppState.B.y,
    z: AppState.A.z + signB * AppState.B.z
  };
  AppState.R_partial.mag = vectorMag(AppState.R_partial);

  if (AppState.hasC) {
    AppState.R = {
      x: AppState.R_partial.x + signC * AppState.C.x,
      y: AppState.R_partial.y + signC * AppState.C.y,
      z: AppState.R_partial.z + signC * AppState.C.z
    };
  } else {
    AppState.R = { ...AppState.R_partial };
  }
  AppState.R.mag = vectorMag(AppState.R);

  renderAnalyticalText();
  renderAllCanvases();
}

/* ==========================================================================
   PORTAPAPELES Y NOTIFICACIONES
   ========================================================================== */
function copyAnalyticalPart(mode, leadId = 'analyticalLead', secId = 'analyticalSections') {
  let textToCopy = '';
  if (mode === 'lead') {
    textToCopy = document.getElementById(leadId).innerText;
  } else {
    const lead = document.getElementById(leadId).innerText;
    const sections = document.getElementById(secId).innerText;
    textToCopy = `${lead}\n\n==============================\nDESARROLLO DETALLADO\n==============================\n\n${sections}`;
  }

  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(textToCopy).then(() => {
      showToast('Texto copiado al portapapeles');
    }).catch(() => {
      fallbackExecCommand(textToCopy);
    });
  } else {
    fallbackExecCommand(textToCopy);
  }
}

function fallbackExecCommand(text) {
  const area = document.getElementById('hiddenCopyArea');
  area.value = text;
  area.select();
  area.setSelectionRange(0, 99999);
  try {
    const success = document.execCommand('copy');
    if (success) {
      showToast('Texto copiado con éxito');
    } else {
      showToast('Selecciona el texto y usa Ctrl+C');
    }
  } catch (e) {
    showToast('Selecciona el texto y usa Ctrl+C');
  }
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.innerText = msg;
  t.classList.add('show');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => {
    t.classList.remove('show');
  }, 2800);
}

/* ==========================================================================
   INICIALIZACIÓN DE LA APLICACIÓN
   ========================================================================== */
window.addEventListener('DOMContentLoaded', () => {
  window.addEventListener('resize', handleResize);

  if (window.matchMedia) {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    if (mq.addEventListener) mq.addEventListener('change', renderAllCanvases);
    else if (mq.addListener) mq.addListener(renderAllCanvases);
  }

  document.querySelectorAll('.input-field').forEach(f => {
    const l = f.querySelector('label'), i = f.querySelector('input');
    if (l && i) l.htmlFor = i.id;
  });

  setupCanvasDragging('canvasParallelogram');
  setupCanvasDragging('canvasPolygon');
  setupCanvasDragging('canvas3D');

  loadDimensionDefaults('2D');
  recompute();
});
