/* ==========================================================================
   LIENZO 2D #1: MÉTODO DEL PARALELOGRAMO
   ========================================================================== */
function renderParallelogram2D() {
  const canvas = document.getElementById('canvasParallelogram');
  if (!canvas) return;
  canvasHitboxes.canvasParallelogram = [];
  const { ctx, width: w, height: h } = setupCanvasDPI(canvas);

  const isSub = AppState.operation === 'sub';
  const A = AppState.A;
  const B = AppState.B;
  const effB = isSub ? { x: -B.x, y: -B.y } : B;
  const R = isSub ? { x: A.x - B.x, y: A.y - B.y } : { x: A.x + B.x, y: A.y + B.y };

  const pts = [
    { x: 0, y: 0 },
    { x: A.x, y: A.y },
    { x: effB.x, y: effB.y },
    { x: R.x, y: R.y }
  ];
  if (isSub) {
    pts.push({ x: B.x, y: B.y });
  }

  let minX = Math.min(...pts.map(p => p.x));
  let maxX = Math.max(...pts.map(p => p.x));
  let minY = Math.min(...pts.map(p => p.y));
  let maxY = Math.max(...pts.map(p => p.y));

  minX = Math.min(minX, -2);
  maxX = Math.max(maxX, 2);
  minY = Math.min(minY, -2);
  maxY = Math.max(maxY, 2);

  const pad = 75;
  const spanX = Math.max(maxX - minX, 2);
  const spanY = Math.max(maxY - minY, 2);
  const scale = Math.min((w - pad * 2) / spanX, (h - pad * 2) / spanY);

  const originScreen = {
    x: pad - minX * scale + (w - pad * 2 - spanX * scale) / 2,
    y: h - (pad - minY * scale + (h - pad * 2 - spanY * scale) / 2)
  };

  const toScreen = (wx, wy) => ({
    x: originScreen.x + wx * scale,
    y: originScreen.y - wy * scale
  });

  renderCartesianPlane(ctx, w, h, { minX, maxX, minY, maxY }, toScreen);

  const o = toScreen(0, 0);
  const pA = toScreen(A.x, A.y);
  const pEffB = toScreen(effB.x, effB.y);
  const pR = toScreen(R.x, R.y);

  // 2. Líneas punteadas de construcción a los ejes
  drawComponentDashes(ctx, A, toScreen, COLORS.A);
  drawComponentDashes(ctx, effB, toScreen, COLORS.B);
  drawComponentDashes(ctx, R, toScreen, COLORS.R);

  // 3. En caso de resta: Mostrar vector D = A - B directo (de la punta de B a la punta de A)
  if (isSub) {
    const pB_orig = toScreen(B.x, B.y);
    drawArrow2D(ctx, o, pB_orig, 'rgba(29, 158, 117, 0.55)', 2.6, true);
    drawAnchorPoint(ctx, pB_orig, 'rgba(29, 158, 117, 0.8)', 4.5);
    drawBadgeText(ctx, `B orig (${fmt(B.x)}, ${fmt(B.y)})`, pB_orig.x + 22, pB_orig.y - 18, {
      id: 'p_b_orig',
      canvasId: 'canvasParallelogram',
      targetX: pB_orig.x,
      targetY: pB_orig.y,
      textColor: 'rgba(29, 158, 117, 0.95)',
      borderColor: 'rgba(29, 158, 117, 0.6)',
      font: 'bold 12px monospace'
    });

    drawArrow2D(ctx, pB_orig, pA, COLORS.R, 3.4, false);
    drawAnchorPoint(ctx, pA, COLORS.R, 5.5);
    drawBadgeText(ctx, `D = A − B`, (pB_orig.x + pA.x) / 2 - 10, (pB_orig.y + pA.y) / 2 - 22, {
      id: 'p_diff_geom',
      canvasId: 'canvasParallelogram',
      targetX: (pB_orig.x + pA.x) / 2,
      targetY: (pB_orig.y + pA.y) / 2,
      textColor: COLORS.R,
      borderColor: COLORS.R,
      font: 'bold 12px monospace'
    });
  }

  // 4. Lados punteados del paralelogramo
  ctx.save();
  ctx.setLineDash([6, 5]);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.85)';
  ctx.lineWidth = 1.8;

  ctx.beginPath();
  ctx.moveTo(pA.x, pA.y);
  ctx.lineTo(pR.x, pR.y);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(pEffB.x, pEffB.y);
  ctx.lineTo(pR.x, pR.y);
  ctx.stroke();
  ctx.restore();

  // 5. Arcos angulares en el paralelogramo
  const angA = Math.atan2(A.y, A.x);
  const angB_orig = Math.atan2(B.y, B.x);
  const magA = Math.hypot(A.x, A.y);
  const magB_orig = Math.hypot(B.x, B.y);

  if (magA > 0.5 && magB_orig > 0.5) {
    const dot = A.x * B.x + A.y * B.y;
    const phiVal = radToDeg(Math.acos(Math.max(-1, Math.min(1, dot / (magA * magB_orig)))));
    let dAng = angB_orig - angA;
    while (dAng > Math.PI) dAng -= 2 * Math.PI;
    while (dAng <= -Math.PI) dAng += 2 * Math.PI;
    const startArc = dAng >= 0 ? angA : angB_orig;
    const endArc = startArc + Math.abs(dAng);
    drawAngleArc2D(ctx, o, 48, startArc, endArc, COLORS.PHI, `φ = ${fmt(phiVal)}°`, 28, 'p_phi', 'canvasParallelogram');
  }

  const magR_parcial = Math.hypot(R.x, R.y);
  if (magR_parcial > 0.5) {
    let angR_parcial = Math.atan2(R.y, R.x);
    if (angR_parcial < 0) angR_parcial += 2 * Math.PI;
    drawAngleArc2D(ctx, o, 92, 0, angR_parcial, COLORS.R, `${AppState.hasC ? 'θ_parcial' : 'θ_R'} = ${fmt(radToDeg(angR_parcial))}°`, 32, 'p_theta_r', 'canvasParallelogram');
  }

  drawArrow2D(ctx, o, pA, COLORS.A, 3.6);
  drawAnchorPoint(ctx, pA, COLORS.A, 5.5);
  drawBadgeText(ctx, `A (${fmt(A.x)}, ${fmt(A.y)})`, pA.x + 24, pA.y - 20, {
    id: 'p_vec_a',
    canvasId: 'canvasParallelogram',
    targetX: pA.x,
    targetY: pA.y,
    textColor: COLORS.A,
    borderColor: COLORS.A,
    font: 'bold 13px system-ui'
  });

  const labelB = isSub ? `−B (${fmt(effB.x)}, ${fmt(effB.y)})` : `B (${fmt(B.x)}, ${fmt(B.y)})`;
  drawArrow2D(ctx, o, pEffB, COLORS.B, 3.6);
  drawAnchorPoint(ctx, pEffB, COLORS.B, 5.5);
  drawBadgeText(ctx, labelB, pEffB.x + 24, pEffB.y - 20, {
    id: 'p_vec_b',
    canvasId: 'canvasParallelogram',
    targetX: pEffB.x,
    targetY: pEffB.y,
    textColor: COLORS.B,
    borderColor: COLORS.B,
    font: 'bold 13px system-ui'
  });

  drawArrow2D(ctx, o, pR, COLORS.R, 4.2);
  drawAnchorPoint(ctx, pR, COLORS.R, 6);
  drawBadgeText(ctx, `${AppState.hasC ? 'R_parcial = A ' + (isSub ? '−' : '+') + ' B' : 'R'} (${fmt(R.x)}, ${fmt(R.y)})`, pR.x + 26, pR.y + 24, {
    id: 'p_vec_r',
    canvasId: 'canvasParallelogram',
    targetX: pR.x,
    targetY: pR.y,
    textColor: COLORS.R,
    borderColor: COLORS.R,
    font: 'bold 14px system-ui'
  });
}

/* ==========================================================================
   LIENZO 2D #2: MÉTODO DEL POLÍGONO (CABEZA CON COLA)
   ========================================================================== */
function renderPolygon2D() {
  const canvas = document.getElementById('canvasPolygon');
  if (!canvas) return;
  canvasHitboxes.canvasPolygon = [];
  const { ctx, width: w, height: h } = setupCanvasDPI(canvas);

  const isSub = AppState.operation === 'sub';
  const hasC = AppState.hasC;

  const A = AppState.A;
  const B = isSub ? { x: -AppState.B.x, y: -AppState.B.y } : AppState.B;
  const C = hasC ? (isSub ? { x: -AppState.C.x, y: -AppState.C.y } : AppState.C) : null;
  const R = AppState.R;

  const p0_w = { x: 0, y: 0 };
  const p1_w = { x: A.x, y: A.y };
  const p2_w = { x: p1_w.x + B.x, y: p1_w.y + B.y };
  const p3_w = C ? { x: p2_w.x + C.x, y: p2_w.y + C.y } : null;

  const pts = [p0_w, p1_w, p2_w];
  if (p3_w) pts.push(p3_w);
  pts.push({ x: R.x, y: R.y });

  let minX = Math.min(...pts.map(p => p.x));
  let maxX = Math.max(...pts.map(p => p.x));
  let minY = Math.min(...pts.map(p => p.y));
  let maxY = Math.max(...pts.map(p => p.y));

  minX = Math.min(minX, -2);
  maxX = Math.max(maxX, 2);
  minY = Math.min(minY, -2);
  maxY = Math.max(maxY, 2);

  const pad = 75;
  const spanX = Math.max(maxX - minX, 2);
  const spanY = Math.max(maxY - minY, 2);
  const scale = Math.min((w - pad * 2) / spanX, (h - pad * 2) / spanY);

  const originScreen = {
    x: pad - minX * scale + (w - pad * 2 - spanX * scale) / 2,
    y: h - (pad - minY * scale + (h - pad * 2 - spanY * scale) / 2)
  };

  const toScreen = (wx, wy) => ({
    x: originScreen.x + wx * scale,
    y: originScreen.y - wy * scale
  });

  renderCartesianPlane(ctx, w, h, { minX, maxX, minY, maxY }, toScreen);

  const s0 = toScreen(p0_w.x, p0_w.y);
  const s1 = toScreen(p1_w.x, p1_w.y);
  const s2 = toScreen(p2_w.x, p2_w.y);
  const s3 = p3_w ? toScreen(p3_w.x, p3_w.y) : null;

  drawComponentDashes(ctx, A, toScreen, COLORS.A);
  drawComponentDashes(ctx, R, toScreen, COLORS.R);

  if (isSub) {
    const pB_orig = toScreen(AppState.B.x, AppState.B.y);
    drawArrow2D(ctx, s0, pB_orig, 'rgba(29, 158, 117, 0.45)', 2.4, true);
    drawAnchorPoint(ctx, pB_orig, 'rgba(29, 158, 117, 0.6)', 4);
    drawBadgeText(ctx, `B orig (${fmt(AppState.B.x)}, ${fmt(AppState.B.y)})`, pB_orig.x + 18, pB_orig.y - 14, {
      id: 'poly_b_orig',
      canvasId: 'canvasPolygon',
      targetX: pB_orig.x,
      targetY: pB_orig.y,
      textColor: 'rgba(29, 158, 117, 0.85)',
      borderColor: 'rgba(29, 158, 117, 0.5)',
      font: 'bold 11px monospace'
    });
  }

  const drawLocalHorizRef = (screenPt, len = 44) => {
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.85)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(screenPt.x, screenPt.y);
    ctx.lineTo(screenPt.x + len, screenPt.y);
    ctx.stroke();
    ctx.restore();
  };

  drawArrow2D(ctx, s0, s1, COLORS.A, 3.6);
  drawAnchorPoint(ctx, s1, COLORS.A, 5.5);
  drawBadgeText(ctx, `A (${fmt(A.x)}, ${fmt(A.y)})`, (s0.x + s1.x) / 2 - 20, (s0.y + s1.y) / 2 - 24, {
    id: 'poly_vec_a',
    canvasId: 'canvasPolygon',
    targetX: s1.x,
    targetY: s1.y,
    textColor: COLORS.A,
    borderColor: COLORS.A,
    font: 'bold 13px system-ui'
  });
  let angA = Math.atan2(A.y, A.x);
  if (angA < 0) angA += 2 * Math.PI;
  drawAngleArc2D(ctx, s0, 42, 0, angA, COLORS.A, `θ_A = ${fmt(radToDeg(angA))}°`, 28, 'poly_theta_a', 'canvasPolygon');

  drawLocalHorizRef(s1, 52);
  const labelB = isSub ? `−B (${fmt(B.x)}, ${fmt(B.y)})` : `B (${fmt(B.x)}, ${fmt(B.y)})`;
  drawArrow2D(ctx, s1, s2, COLORS.B, 3.6);
  drawAnchorPoint(ctx, s2, COLORS.B, 5.5);
  drawBadgeText(ctx, labelB, (s1.x + s2.x) / 2 + 22, (s1.y + s2.y) / 2 - 24, {
    id: 'poly_vec_b',
    canvasId: 'canvasPolygon',
    targetX: s2.x,
    targetY: s2.y,
    textColor: COLORS.B,
    borderColor: COLORS.B,
    font: 'bold 13px system-ui'
  });
  let angB = Math.atan2(B.y, B.x);
  if (angB < 0) angB += 2 * Math.PI;
  drawAngleArc2D(ctx, s1, 42, 0, angB, COLORS.B, `${isSub ? 'θ_−B' : 'θ_B'} = ${fmt(radToDeg(angB))}°`, 28, 'poly_theta_b', 'canvasPolygon');

  if (p3_w) {
    drawLocalHorizRef(s2, 52);
    const labelC = isSub ? `−C (${fmt(C.x)}, ${fmt(C.y)})` : `C (${fmt(C.x)}, ${fmt(C.y)})`;
    drawArrow2D(ctx, s2, s3, COLORS.C, 3.6);
    drawAnchorPoint(ctx, s3, COLORS.C, 5.5);
    drawBadgeText(ctx, labelC, (s2.x + s3.x) / 2 + 22, (s2.y + s3.y) / 2 - 24, {
      id: 'poly_vec_c',
      canvasId: 'canvasPolygon',
      targetX: s3.x,
      targetY: s3.y,
      textColor: COLORS.C,
      borderColor: COLORS.C,
      font: 'bold 13px system-ui'
    });
    let angC = Math.atan2(C.y, C.x);
    if (angC < 0) angC += 2 * Math.PI;
    drawAngleArc2D(ctx, s2, 42, 0, angC, COLORS.C, `θ_C = ${fmt(radToDeg(angC))}°`, 28, 'poly_theta_c', 'canvasPolygon');
  }

  const lastScreen = p3_w ? s3 : s2;
  drawArrow2D(ctx, s0, lastScreen, COLORS.R, 4.2);
  drawAnchorPoint(ctx, lastScreen, COLORS.R, 6);
  drawBadgeText(ctx, `R (${fmt(R.x)}, ${fmt(R.y)})`, (s0.x + lastScreen.x) / 2 - 24, (s0.y + lastScreen.y) / 2 + 26, {
    id: 'poly_vec_r',
    canvasId: 'canvasPolygon',
    targetX: lastScreen.x,
    targetY: lastScreen.y,
    textColor: COLORS.R,
    borderColor: COLORS.R,
    font: 'bold 14px system-ui'
  });
  let angR = Math.atan2(R.y, R.x);
  if (angR < 0) angR += 2 * Math.PI;
  drawAngleArc2D(ctx, s0, 92, 0, angR, COLORS.R, `θ_R = ${fmt(radToDeg(angR))}°`, 32, 'poly_theta_r', 'canvasPolygon');
}
