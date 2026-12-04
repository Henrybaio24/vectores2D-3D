/* ==========================================================================
   LIENZO 3D: GUÍA PASO A PASO PARA DIBUJAR A MANO
   ========================================================================== */
function setView3D(name) {
  Object.assign(VIEW3D, VIEW_PRESETS[name], { zoom: 1 });
  renderSingleCanvas('canvas3D');
}

function project3D(x, y, z, originScreen, scale) {
  const ca = Math.cos(VIEW3D.yaw), sa = Math.sin(VIEW3D.yaw);
  const cp = Math.cos(VIEW3D.pitch), sp = Math.sin(VIEW3D.pitch);
  const right = y * ca - x * sa;
  const depth = x * ca + y * sa;
  return { x: originScreen.x + right * scale, y: originScreen.y - (z * cp - depth * sp) * scale };
}

function step3DNav(dir) {
  update3DStepLimits();
  AppState.step3D = Math.max(0, Math.min(AppState.maxStep3D, AppState.step3D + dir));
  renderAllCanvases();
}

function step3DSetAll() {
  update3DStepLimits();
  AppState.step3D = AppState.maxStep3D;
  renderAllCanvases();
}

function renderGuide3D() {
  const canvas = document.getElementById('canvas3D');
  if (!canvas || AppState.dimension !== '3D') return;
  canvasHitboxes.canvas3D = [];
  const { ctx, width: w, height: h } = setupCanvasDPI(canvas);

  const theme = getThemeColors();
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, w, h);

  const step = AppState.step3D;
  const isSub = AppState.operation === 'sub';
  const hasC = AppState.hasC;
  const allowLabels = AppState.showLabels3D;

  const A = AppState.A;
  const B = isSub ? { x: -AppState.B.x, y: -AppState.B.y, z: -AppState.B.z } : AppState.B;
  const B_orig = AppState.B;
  const C = hasC ? (isSub ? { x: -AppState.C.x, y: -AppState.C.y, z: -AppState.C.z } : AppState.C) : null;
  const R_p = AppState.R_partial;
  const R_tot = AppState.R;

  document.getElementById('stepBadge3D').innerText = `Paso ${step} de ${AppState.maxStep3D}`;

  const vecsAll = [A, B, R_p, R_tot];
  if (isSub) vecsAll.push(B_orig);
  if (C) vecsAll.push(C);
  const worldPts = [];
  let ext = 6;
  vecsAll.forEach(v => {
    worldPts.push([v.x, 0, 0], [v.x, v.y, 0], [v.x, v.y, v.z], [0, v.y, v.z], [v.x, 0, v.z]);
    ext = Math.max(ext, Math.abs(v.x), Math.abs(v.y), Math.abs(v.z));
  });
  const rawStep = ext / 4;
  const pow10 = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const axisStep = [1, 2, 5, 10].map(m => m * pow10).find(v => v >= rawStep);
  const axisLen = Math.ceil((ext + 0.5) / axisStep) * axisStep;
  const floorRange = Math.max(axisLen, 4);

  const unitO = { x: 0, y: 0 };
  const fitPts = [[0, 0, 0], [axisLen, 0, 0], [0, axisLen, 0], [0, 0, axisLen],
                  [-axisLen * 0.6, 0, 0], [0, -axisLen * 0.6, 0], [0, 0, -axisLen * 0.6], ...worldPts]
    .map(p => project3D(p[0], p[1], p[2], unitO, 1));
  const fMinX = Math.min(...fitPts.map(p => p.x)), fMaxX = Math.max(...fitPts.map(p => p.x));
  const fMinY = Math.min(...fitPts.map(p => p.y)), fMaxY = Math.max(...fitPts.map(p => p.y));
  const mL = 45, mR = 45, mT = 55, mB = 60;
  const availW = w - mL - mR, availH = h - mT - mB;
  const bW = Math.max(fMaxX - fMinX, 1), bH = Math.max(fMaxY - fMinY, 1);
  const scale = Math.max(3, Math.min(availW / bW, availH / bH, Math.min(w, h) / 10)) * VIEW3D.zoom;
  const originScreen = {
    x: mL + (availW - bW * scale) / 2 - fMinX * scale,
    y: mT + (availH - bH * scale) / 2 - fMinY * scale
  };
  const toS = (x, y, z) => project3D(x, y, z, originScreen, scale);

  // 0. PISO SOMBREADO CON CUADRÍCULA EN Z = 0
  ctx.save();
  const pCorner1 = toS(-floorRange, -floorRange, 0);
  const pCorner2 = toS(floorRange, -floorRange, 0);
  const pCorner3 = toS(floorRange, floorRange, 0);
  const pCorner4 = toS(-floorRange, floorRange, 0);

  ctx.beginPath();
  ctx.moveTo(pCorner1.x, pCorner1.y);
  ctx.lineTo(pCorner2.x, pCorner2.y);
  ctx.lineTo(pCorner3.x, pCorner3.y);
  ctx.lineTo(pCorner4.x, pCorner4.y);
  ctx.closePath();
  ctx.fillStyle = theme.bg === '#ffffff' ? 'rgba(241, 245, 249, 0.6)' : 'rgba(30, 41, 59, 0.4)';
  ctx.fill();

  ctx.strokeStyle = theme.grid;
  ctx.lineWidth = 1;

  for (let x = -floorRange; x <= floorRange; x += axisStep) {
    const pStart = toS(x, -floorRange, 0);
    const pEnd = toS(x, floorRange, 0);
    ctx.beginPath();
    ctx.moveTo(pStart.x, pStart.y);
    ctx.lineTo(pEnd.x, pEnd.y);
    ctx.stroke();
  }
  for (let y = -floorRange; y <= floorRange; y += axisStep) {
    const pStart = toS(-floorRange, y, 0);
    const pEnd = toS(floorRange, y, 0);
    ctx.beginPath();
    ctx.moveTo(pStart.x, pStart.y);
    ctx.lineTo(pEnd.x, pEnd.y);
    ctx.stroke();
  }
  ctx.restore();

  // EJES COORDENADOS PRINCIPALES
  const o = toS(0, 0, 0);
  const pX = toS(axisLen, 0, 0);
  const pY = toS(0, axisLen, 0);
  const pZ = toS(0, 0, axisLen);

  // Ejes negativos tenues
  ctx.save();
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = theme.axisFaint;
  ctx.lineWidth = 1;
  const pNegX = toS(-axisLen * 0.6, 0, 0);
  const pNegY = toS(0, -axisLen * 0.6, 0);
  const pNegZ = toS(0, 0, -axisLen * 0.6);
  ctx.beginPath();
  ctx.moveTo(o.x, o.y); ctx.lineTo(pNegX.x, pNegX.y);
  ctx.moveTo(o.x, o.y); ctx.lineTo(pNegY.x, pNegY.y);
  ctx.moveTo(o.x, o.y); ctx.lineTo(pNegZ.x, pNegZ.y);
  ctx.stroke();
  ctx.restore();

  // Ejes positivos sólidos
  drawArrow2D(ctx, o, pX, '#ef4444', 2.8);
  drawArrow2D(ctx, o, pY, '#10b981', 2.8);
  drawArrow2D(ctx, o, pZ, '#3b82f6', 2.8);

  drawHaloText(ctx, '+X (hacia ti)', pX.x + 8, pX.y + 20, { fillStyle: '#ef4444', font: 'bold 13px system-ui', clamp: true });
  drawHaloText(ctx, '+Y (horizontal)', pY.x, pY.y - 18, { fillStyle: '#10b981', font: 'bold 13px system-ui', clamp: true });
  drawHaloText(ctx, '+Z (vertical)', pZ.x, pZ.y - 18, { fillStyle: '#3b82f6', font: 'bold 13px system-ui', clamp: true });

  // Marcas numéricas
  for (let u = axisStep; u <= axisLen; u += axisStep) {
    const mX = toS(u, 0, 0);
    drawHaloText(ctx, u.toString(), mX.x - 9, mX.y + 9, { font: 'bold 12px monospace', fillStyle: theme.text });
    const mY = toS(0, u, 0);
    drawHaloText(ctx, u.toString(), mY.x, mY.y + 15, { font: 'bold 12px monospace', fillStyle: theme.text });
    const mZ = toS(0, 0, u);
    drawHaloText(ctx, u.toString(), mZ.x - 14, mZ.y, { font: 'bold 12px monospace', fillStyle: theme.text, align: 'right' });
  }

  function draw3DDecompositionPaths(vec, color, name, isFaint = false) {
    if (Math.hypot(vec.x, vec.y, vec.z) < 1e-4) return;

    const p000 = o;
    const px00 = toS(vec.x, 0, 0);
    const p0y0 = toS(0, vec.y, 0);
    const p00z = toS(0, 0, vec.z);

    const pxy0 = toS(vec.x, vec.y, 0);
    const px0z = toS(vec.x, 0, vec.z);
    const p0yz = toS(0, vec.y, vec.z);
    const pxyz = toS(vec.x, vec.y, vec.z);

    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = color;
    ctx.lineWidth = isFaint ? 1.2 : 1.7;
    ctx.globalAlpha = isFaint ? 0.35 : 0.85;

    ctx.beginPath();
    ctx.moveTo(p000.x, p000.y);
    ctx.lineTo(px00.x, px00.y);
    ctx.lineTo(pxy0.x, pxy0.y);
    ctx.lineTo(p0y0.x, p0y0.y);
    ctx.lineTo(p000.x, p000.y);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(pxy0.x, pxy0.y);
    ctx.lineTo(pxyz.x, pxyz.y);
    ctx.stroke();

    if (Math.abs(vec.x) > 1e-4) {
      ctx.beginPath();
      ctx.moveTo(px00.x, px00.y);
      ctx.lineTo(px0z.x, px0z.y);
      ctx.stroke();
    }

    if (Math.abs(vec.y) > 1e-4) {
      ctx.beginPath();
      ctx.moveTo(p0y0.x, p0y0.y);
      ctx.lineTo(p0yz.x, p0yz.y);
      ctx.stroke();
    }

    if (Math.abs(vec.z) > 1e-4) {
      ctx.beginPath();
      ctx.moveTo(p00z.x, p00z.y);
      ctx.lineTo(px0z.x, px0z.y);
      ctx.lineTo(pxyz.x, pxyz.y);
      ctx.lineTo(p0yz.x, p0yz.y);
      ctx.lineTo(p00z.x, p00z.y);
      ctx.stroke();
    }

    drawAnchorPoint(ctx, px00, color, isFaint ? 2.5 : 3.5);
    drawAnchorPoint(ctx, p0y0, color, isFaint ? 2.5 : 3.5);
    drawAnchorPoint(ctx, p00z, color, isFaint ? 2.5 : 3.5);
    drawAnchorPoint(ctx, pxy0, color, isFaint ? 3.0 : 4.0);
    drawAnchorPoint(ctx, pxyz, color, isFaint ? 4.5 : 5.5);

    ctx.restore();
  }

  function drawArcBetweenUnits(center, u1, u2, r, col, label, labelExtraDist = 20, badgeId = null) {
    const a1 = Math.atan2(u1.y, u1.x);
    const a2 = Math.atan2(u2.y, u2.x);
    let diff = a2 - a1;
    while (diff < -Math.PI) diff += 2 * Math.PI;
    while (diff > Math.PI) diff -= 2 * Math.PI;

    if (Math.abs(diff) < 0.04) return;

    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(center.x, center.y, r, a1, a1 + diff, diff < 0);
    ctx.stroke();

    if (label) {
      const midA = a1 + diff / 2;
      const curveX = center.x + r * Math.cos(midA);
      const curveY = center.y + r * Math.sin(midA);

      const tx = center.x + (r + labelExtraDist) * Math.cos(midA);
      const ty = center.y + (r + labelExtraDist) * Math.sin(midA);
      drawBadgeText(ctx, label, tx, ty, {
        id: badgeId,
        canvasId: 'canvas3D',
        targetX: curveX,
        targetY: curveY,
        font: 'bold 12px monospace',
        textColor: col,
        borderColor: col,
        paddingX: 5,
        paddingY: 2
      });
    }
    ctx.restore();
  }

  // PASOS DE CONSTRUCCIÓN (didácticos)
  const sg = isSub ? '−' : '+';
  const nB = isSub ? '−B' : 'B', nC = isSub ? '−C' : 'C';
  const Co = AppState.C;
  const tip = v => toS(v.x, v.y, v.z);
  const V = v => `(${fmt(v.x)}, ${fmt(v.y)}, ${fmt(v.z)})`;
  const lab = (id, text, p, color, dx, dy, font) => {
    if (!allowLabels) return;
    drawBadgeText(ctx, text, p.x + dx, p.y + dy, { id, canvasId: 'canvas3D', targetX: p.x, targetY: p.y,
      textColor: color, borderColor: color, font: font || 'bold 13px system-ui' });
  };
  const D = (t, goal, how, why) => `<strong>${t}</strong><br>🎯 <strong>Qué hacemos:</strong> ${goal}<br>✏️ <strong>En tu cuaderno:</strong> ${how}<br>💡 <strong>Por qué:</strong> ${why}`;

  function route(vec, color, k, name, from) {
    const f = from || { x: 0, y: 0, z: 0 };
    const pts = [[f.x, f.y, f.z], [f.x + vec.x, f.y, f.z], [f.x + vec.x, f.y + vec.y, f.z], [f.x + vec.x, f.y + vec.y, f.z + vec.z]]
      .map(q => toS(q[0], q[1], q[2]));
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = 3.2; ctx.setLineDash([7, 5]);
    for (let i = 0; i < k; i++) { ctx.beginPath(); ctx.moveTo(pts[i].x, pts[i].y); ctx.lineTo(pts[i + 1].x, pts[i + 1].y); ctx.stroke(); }
    ctx.restore();
    for (let i = 0; i < k; i++) drawAnchorPoint(ctx, pts[i + 1], color, 4.5);
    const i = k - 1, comp = ['x', 'y', 'z'][i], val = [vec.x, vec.y, vec.z][i];
    lab(`3d_route_${name}_${i}`, `${name}: ${comp} = ${fmt(val)}`, { x: (pts[i].x + pts[i + 1].x) / 2, y: (pts[i].y + pts[i + 1].y) / 2 }, color, 18, 18, 'bold 12px monospace');
  }

  const mAv = vectorMag(A), mBv = vectorMag(B);
  const phiV = (mAv > 1e-7 && mBv > 1e-7) ? radToDeg(Math.acos(Math.max(-1, Math.min(1, dotProduct(A, B) / (mAv * mBv))))) : 0;
  const finalStep = AppState.maxStep3D;
  const pct = Math.round(step / finalStep * 100);
  let descHtml = `<div style="height:6px;background:var(--border-color);border-radius:3px;margin-bottom:8px"><div style="height:100%;width:${pct}%;background:#3b82f6;border-radius:3px"></div></div>`;
  let body = '';

  // Paso 0: ejes
  body = D('Paso 0 · Prepara los ejes', 'dibujar el sistema de referencia.',
    'Z vertical hacia arriba (azul), Y horizontal a la derecha (verde) y X oblicuo hacia abajo-izquierda (rojo), a ~45° y acortado (~0,6). Marca unidades iguales en cada eje y la cuadrícula del piso (z = 0).',
    'el eje X apunta hacia ti; se dibuja acortado para sugerir profundidad. Gira la vista con el mouse para entenderlo.');

  // Vector A: x → y → z
  if (step >= 1 && step <= 3) route(A, COLORS.A, step, 'A');
  if (step >= 3) {
    draw3DDecompositionPaths(A, COLORS.A, 'A', step > 3);
    const pA = tip(A);
    drawArrow2D(ctx, o, pA, COLORS.A, 4.0); drawAnchorPoint(ctx, pA, COLORS.A, 6);
    lab('3d_vec_a', `A ${V(A)}`, pA, COLORS.A, 22, -18);
  }
  if (step === 1) body = D(`Paso 1 · Vector A: avanza x = ${fmt(A.x)}`, 'partir del origen y recorrer la componente x de A.',
    `desde O mueve ${fmt(A.x)} unidades sobre el eje X${A.x < 0 ? ' (es negativo: ve en sentido contrario a la flecha del eje)' : ''}. Marca el punto.`,
    'todo vector 3D se construye con tres movimientos perpendiculares: primero x, luego y, luego z.');
  if (step === 2) body = D(`Paso 2 · Vector A: avanza y = ${fmt(A.y)}`, 'desde el punto anterior, moverse paralelo al eje Y.',
    `traza una línea paralela al eje Y de longitud ${fmt(A.y)}${A.y < 0 ? ' (hacia la izquierda, por ser negativa)' : ''}. Ya estás sobre el piso, en (${fmt(A.x)}, ${fmt(A.y)}, 0).`,
    'así ubicas la "sombra" del vector sobre el plano horizontal XY.');
  if (step === 3) body = D(`Paso 3 · Vector A: sube z = ${fmt(A.z)} y traza la flecha`, 'subir en vertical y unir el origen con el punto final.',
    `levanta una línea paralela a Z de longitud ${fmt(A.z)} y dibuja la flecha desde O hasta ese vértice: A = ${V(A)}. Completa la caja con líneas punteadas.`,
    'la caja (paralelepípedo) muestra las tres componentes; A es su diagonal.');

  // Vector B
  if (step >= 4) {
    if (isSub) {
      const pBo = tip(B_orig);
      drawArrow2D(ctx, o, pBo, 'rgba(29, 158, 117, 0.4)', 2.5, true);
      drawAnchorPoint(ctx, pBo, 'rgba(29, 158, 117, 0.6)', 4.5);
      lab('3d_vec_b_orig', `B original ${V(B_orig)}`, pBo, 'rgba(29, 158, 117, 0.9)', 16, -14, 'bold 11px monospace');
    }
    draw3DDecompositionPaths(B, COLORS.B, nB, step > 4);
    const pB = tip(B);
    drawArrow2D(ctx, o, pB, COLORS.B, 4.0); drawAnchorPoint(ctx, pB, COLORS.B, 6);
    lab('3d_vec_b', `${nB} ${V(B)}`, pB, COLORS.B, 22, -18);
  }
  if (step === 4) body = D(`Paso 4 · Vector ${nB} ${V(B)}`, `trazar ${nB} desde el mismo origen, repitiendo x → y → z.`,
    `${isSub ? `como es una resta, cambia el signo de cada componente de B ${V(B_orig)} y obtén −B ${V(B)}; B queda tenue como referencia. ` : ''}Recorre x = ${fmt(B.x)}, y = ${fmt(B.y)}, z = ${fmt(B.z)} y une O con el vértice final.`,
    `${isSub ? 'restar B equivale a sumar su opuesto: A − B = A + (−B).' : 'para sumar con el método del paralelogramo, ambos vectores salen del mismo origen.'}`);

  // Paralelogramo
  if (step >= 5) {
    const pA = tip(A), pB = tip(B), pS = tip(R_p);
    ctx.save();
    ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(pA.x, pA.y); ctx.lineTo(pS.x, pS.y); ctx.lineTo(pB.x, pB.y); ctx.closePath();
    ctx.fillStyle = theme.bg === '#ffffff' ? 'rgba(127, 119, 221, 0.12)' : 'rgba(127, 119, 221, 0.22)';
    ctx.fill();
    ctx.setLineDash([6, 5]); ctx.strokeStyle = COLORS.PHI; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(pA.x, pA.y); ctx.lineTo(pS.x, pS.y); ctx.moveTo(pB.x, pB.y); ctx.lineTo(pS.x, pS.y); ctx.stroke();
    ctx.restore();
    drawAnchorPoint(ctx, pS, COLORS.PHI, 4.5);
    const d1 = { x: pA.x - o.x, y: pA.y - o.y }, d2 = { x: pB.x - o.x, y: pB.y - o.y };
    const l1 = Math.hypot(d1.x, d1.y), l2 = Math.hypot(d2.x, d2.y);
    if (l1 > 2 && l2 > 2 && phiV > 0.5 && phiV < 179.5)
      drawArcBetweenUnits(o, { x: d1.x / l1, y: d1.y / l1 }, { x: d2.x / l2, y: d2.y / l2 }, 60, COLORS.PHI,
        allowLabels ? `${isSub ? "φ'" : 'φ'} = ${fmt(phiV, 1)}°` : null, 28, '3d_arc_phi');
  }
  if (step === 5) body = D(`Paso 5 · Cierra el paralelogramo (${isSub ? "φ' entre A y −B" : 'φ entre A y B'})`, `completar el paralelogramo que forman A y ${nB}.`,
    `desde la punta de A traza una línea paralela a ${nB}; desde la punta de ${nB}, otra paralela a A. Se cortan en el cuarto vértice. Marca el ángulo ${isSub ? "φ'" : 'φ'} = ${fmt(phiV, 1)}° entre ambos vectores.`,
    'el paralelogramo vive en un plano inclinado del espacio; su diagonal desde O es la suma de los dos vectores.');

  // Resultante
  const pPart = tip(R_p), pFin = tip(R_tot);
  if (!hasC) {
    if (step >= 6) {
      draw3DDecompositionPaths(R_tot, COLORS.R, 'R', false);
      drawArrow2D(ctx, o, pFin, COLORS.R, 4.6); drawAnchorPoint(ctx, pFin, COLORS.R, 6.5);
      lab('3d_vec_r', `R = A ${sg} B ${V(R_tot)}`, pFin, COLORS.R, 28, 20, 'bold 14px system-ui');
    }
    if (step === 6) body = D('Paso 6 · Resultante R = diagonal', 'trazar la diagonal desde el origen hasta el cuarto vértice.',
      `dibuja la flecha coral de O a ${V(R_tot)}. Esa flecha es R = A ${sg} B.`,
      'R es el único vector que produce el mismo efecto que A y B juntos.');
    if (step === 7) body = D('Paso 7 · Comprobación por componentes', 'verificar que lo dibujado coincide con el cálculo.',
      `Rx = ${fmt(A.x)} ${sg} ${parenNeg(AppState.B.x)} = ${fmt(R_tot.x)} · Ry = ${fmt(A.y)} ${sg} ${parenNeg(AppState.B.y)} = ${fmt(R_tot.y)} · Rz = ${fmt(A.z)} ${sg} ${parenNeg(AppState.B.z)} = ${fmt(R_tot.z)}. Magnitud |R| = ${fmt(R_tot.mag)}.`,
      'si las coordenadas de la punta de R coinciden con la suma de componentes, la construcción es correcta. ¡Gira la vista para verificarlo desde otros ángulos!');
  } else {
    if (step >= 6) {
      drawArrow2D(ctx, o, pPart, 'rgba(216, 90, 48, 0.85)', 3.6, true); drawAnchorPoint(ctx, pPart, COLORS.R, 5);
      lab('3d_vec_r_partial', `R parcial = A ${sg} B ${V(R_p)}`, pPart, COLORS.R, 20, 16, 'bold 12px system-ui');
    }
    if (step === 6) body = D('Paso 6 · Resultante parcial A ' + sg + ' B', 'trazar la diagonal del paralelogramo.',
      `flecha punteada de O a ${V(R_p)}. Aún falta sumar C.`, 'con tres vectores se suman de dos en dos: primero A y B, luego el resultado con C.');
    if (step >= 7) {
      if (step === 7) route(C, COLORS.C, 3, nC, R_p);
      drawArrow2D(ctx, pPart, pFin, COLORS.C, 3.8); drawAnchorPoint(ctx, pFin, COLORS.C, 5.5);
      lab('3d_vec_c', `${nC} ${V(C)}`, { x: (pPart.x + pFin.x) / 2, y: (pPart.y + pFin.y) / 2 }, COLORS.C, 24, -20);
    }
    if (step === 7) body = D(`Paso 7 · Encadena ${nC} (cabeza con cola)`, `colocar ${nC} empezando en la punta de R parcial.`,
      `desde ${V(R_p)} avanza Δx = ${fmt(C.x)}, Δy = ${fmt(C.y)}, Δz = ${fmt(C.z)}. Llegas a ${V(R_tot)}.`,
      'método del polígono: la cola de cada vector se apoya en la cabeza del anterior.');
    if (step >= 8) {
      draw3DDecompositionPaths(R_tot, COLORS.R, 'R', false);
      drawArrow2D(ctx, o, pFin, COLORS.R, 4.6); drawAnchorPoint(ctx, pFin, COLORS.R, 6.5);
      lab('3d_vec_r_final', `R = A ${sg} B ${sg} C ${V(R_tot)}`, pFin, COLORS.R, 28, 24, 'bold 14px system-ui');
    }
    if (step === 8) body = D('Paso 8 · Resultante final y comprobación', 'unir el origen con la punta del último vector.',
      `Rx = ${fmt(A.x)} ${sg} ${parenNeg(AppState.B.x)} ${sg} ${parenNeg(Co.x)} = ${fmt(R_tot.x)} · Ry = ${fmt(R_tot.y)} · Rz = ${fmt(R_tot.z)}. |R| = ${fmt(R_tot.mag)}.`,
      'la flecha de O a la última punta cierra el polígono y coincide con la suma por componentes.');
  }
  descHtml += `<div style="line-height:1.7">${body}</div>`;

  if (!allowLabels) {
    canvasHitboxes.canvas3D = [];
  }

  document.getElementById('stepDescriptionBox').innerHTML = descHtml;
}
