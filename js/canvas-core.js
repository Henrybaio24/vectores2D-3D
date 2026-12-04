/* ==========================================================================
   PRIMITIVAS DE DIBUJO EN CANVAS Y PLANO CARTESIANO
   ========================================================================== */
// Polyfill de roundRect para navegadores antiguos (Safari < 16)
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    this.moveTo(x + r, y);
    this.arcTo(x + w, y, x + w, y + h, r);
    this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r);
    this.arcTo(x, y, x + w, y, r);
    this.closePath();
  };
}

function getThemeColors() {
  const isDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  return {
    bg: isDark ? '#0e1524' : '#ffffff',
    grid: isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(148, 163, 184, 0.22)',
    axis: isDark ? '#94a3b8' : '#334155',
    axisFaint: isDark ? 'rgba(148, 163, 184, 0.25)' : 'rgba(51, 65, 85, 0.25)',
    text: isDark ? '#f1f5f9' : '#1e293b',
    halo: isDark ? '#0e1524' : '#ffffff'
  };
}

function setupCanvasDPI(canvas) {
  const dpr = window.devicePixelRatio || 1;
  const w = Math.floor(canvas.parentElement.clientWidth) || 500;
  const h = Math.floor(canvas.parentElement.clientHeight) || 520;
  const pw = Math.round(w * dpr), ph = Math.round(h * dpr);

  if (canvas.width !== pw || canvas.height !== ph) {
    canvas.width = pw;
    canvas.height = ph;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
  }

  const ctx = canvas.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.scale(dpr, dpr);
  return { ctx, width: w, height: h };
}

function drawHaloText(ctx, text, x, y, options = {}) {
  const {
    font = 'bold 14px system-ui, sans-serif',
    fillStyle = '#1e293b',
    haloColor = getThemeColors().halo,
    haloWidth = 5,
    align = 'center',
    baseline = 'middle',
    clamp = false
  } = options;

  ctx.save();
  ctx.font = font;
  if (clamp) {
    const cw = parseFloat(ctx.canvas.style.width) || ctx.canvas.clientWidth;
    const ch = parseFloat(ctx.canvas.style.height) || ctx.canvas.clientHeight;
    const tw = ctx.measureText(text).width;
    const left = align === 'center' ? x - tw / 2 : (align === 'right' ? x - tw : x);
    const shiftX = Math.max(4 - left, Math.min(0, cw - 4 - (left + tw)));
    x += shiftX;
    y = Math.max(10, Math.min(ch - 10, y));
  }
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.strokeStyle = haloColor;
  ctx.lineWidth = haloWidth;
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fillStyle;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function drawBadgeText(ctx, text, x, y, options = {}) {
  const {
    id = null,
    canvasId = null,
    targetX = null,
    targetY = null,
    font = 'bold 13px system-ui, sans-serif',
    textColor = '#ffffff',
    bgColor = getThemeColors().bg,
    borderColor = '#3b82f6',
    borderWidth = 1.8,
    paddingX = 8,
    paddingY = 4,
    align = 'center'
  } = options;

  const anchorX = targetX !== null ? targetX : x;
  const anchorY = targetY !== null ? targetY : y;
  const cw = parseFloat(ctx.canvas.style.width) || ctx.canvas.clientWidth;
  const ch = parseFloat(ctx.canvas.style.height) || ctx.canvas.clientHeight;

  ctx.save();
  ctx.font = font;
  const textW = ctx.measureText(text).width;
  ctx.restore();

  const textH = 14;
  const padL = id ? paddingX + 6 : paddingX;
  const bw = textW + padL + paddingX;
  const bh = textH + paddingY * 2;
  const r = 6;

  let baseX = x - bw / 2;
  if (align === 'left') baseX = x;
  else if (align === 'right') baseX = x - bw;
  const baseY = y - bh / 2;

  const off = id ? getLabelOffset(id) : { dx: 0, dy: 0 };
  const isMoved = !!id && Math.hypot(off.dx, off.dy) > 3;
  const margin = 4;
  const clampX = v => Math.max(margin, Math.min(cw - bw - margin, v));
  const clampY = v => Math.max(margin, Math.min(ch - bh - margin, v));

  let bx = clampX(baseX + off.dx);
  let by = clampY(baseY + off.dy);

  if (!isMoved && canvasId && canvasHitboxes[canvasId]) {
    const boxes = canvasHitboxes[canvasId];
    const gap = 3;
    const overlaps = (X, Y) => boxes.some(b =>
      X < b.bx + b.bw + gap && X + bw + gap > b.bx && Y < b.by + b.bh + gap && Y + bh + gap > b.by);
    if (overlaps(bx, by)) {
      const cands = [];
      for (let k = 1; k <= 7; k++) {
        const dy = k * (bh + 4);
        for (const dx of [0, bw * 0.55, -bw * 0.55, bw * 1.1, -bw * 1.1]) {
          cands.push([dx, -dy], [dx, dy]);
        }
      }
      for (const dx of [bw * 0.6, -bw * 0.6, bw * 1.2, -bw * 1.2]) cands.push([dx, 0]);
      cands.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]));
      for (const [dx, dy] of cands) {
        const X = clampX(bx + dx);
        const Y = clampY(by + dy);
        if (!overlaps(X, Y)) { bx = X; by = Y; break; }
      }
    }
  }

  if (id) autoShift[id] = { dx: bx - baseX, dy: by - baseY };

  const cxBox = bx + bw / 2;
  const cyBox = by + bh / 2;
  const dist = Math.hypot(cxBox - anchorX, cyBox - anchorY);
  const farFromAnchor = dist > 46;
  if (isMoved || farFromAnchor) {
    ctx.save();
    ctx.strokeStyle = borderColor;
    ctx.fillStyle = borderColor;
    ctx.lineWidth = isMoved ? 1.8 : 1.2;
    ctx.globalAlpha = isMoved ? 1 : 0.7;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(cxBox, cyBox);
    ctx.lineTo(anchorX, anchorY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(anchorX, anchorY, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (canvasId && id && canvasHitboxes[canvasId]) {
    canvasHitboxes[canvasId].push({ id, bx, by, bw, bh });
  }

  ctx.save();
  ctx.font = font;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, r);
  ctx.fillStyle = bgColor;
  ctx.fill();
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = borderWidth;
  ctx.stroke();

  if (id) {
    ctx.fillStyle = borderColor;
    ctx.beginPath();
    ctx.arc(bx + 7, by + bh / 2, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = textColor;
  ctx.fillText(text, bx + padL, by + bh / 2);
  ctx.restore();
}

function drawAnchorPoint(ctx, pt, color, radius = 5) {
  ctx.save();
  ctx.fillStyle = getThemeColors().halo;
  ctx.beginPath();
  ctx.arc(pt.x, pt.y, radius + 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = color;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawArrow2D(ctx, p0, p1, color, width = 3.2, dashed = false) {
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const len = Math.hypot(dx, dy);
  if (len < 2) {
    drawAnchorPoint(ctx, p0, color, 4.5);
    return;
  }

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  if (dashed) ctx.setLineDash([5, 5]);

  const angle = Math.atan2(dy, dx);
  const headLen = Math.min(18, Math.max(11, len * 0.22));

  const shaftEndX = p1.x - (headLen * 0.75) * Math.cos(angle);
  const shaftEndY = p1.y - (headLen * 0.75) * Math.sin(angle);

  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  ctx.lineTo(shaftEndX, shaftEndY);
  ctx.stroke();

  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p1.x - headLen * Math.cos(angle - Math.PI / 6), p1.y - headLen * Math.sin(angle - Math.PI / 6));
  ctx.lineTo(p1.x - headLen * Math.cos(angle + Math.PI / 6), p1.y - headLen * Math.sin(angle + Math.PI / 6));
  ctx.closePath();
  ctx.fill();

  drawAnchorPoint(ctx, p0, color, 3.5);
  ctx.restore();
}

function drawAngleArc2D(ctx, center, radius, startAngle, endAngle, color, label, labelOffsetRadius = 24, badgeId = null, canvasId = null) {
  if (radius <= 0) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;

  let diff = endAngle - startAngle;
  while (diff < 0) diff += 2 * Math.PI;
  while (diff >= 2 * Math.PI) diff -= 2 * Math.PI;

  if (diff < 0.04) {
    ctx.restore();
    return;
  }

  ctx.beginPath();
  ctx.arc(center.x, center.y, radius, -startAngle, -(startAngle + diff), true);
  ctx.stroke();

  if (label) {
    const midAngle = startAngle + diff / 2;
    const curveX = center.x + radius * Math.cos(-midAngle);
    const curveY = center.y + radius * Math.sin(-midAngle);

    const dist = radius + labelOffsetRadius;
    const tx = center.x + dist * Math.cos(-midAngle);
    const ty = center.y + dist * Math.sin(-midAngle);

    drawBadgeText(ctx, label, tx, ty, {
      id: badgeId,
      canvasId: canvasId,
      targetX: curveX,
      targetY: curveY,
      textColor: color,
      borderColor: color,
      font: 'bold 12px monospace'
    });
  }
  ctx.restore();
}

function renderCartesianPlane(ctx, w, h, box, toScreen) {
  const theme = getThemeColors();
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, w, h);

  const o0 = toScreen(0, 0);
  const unit = toScreen(1, 0).x - o0.x;
  const vMinX = (0 - o0.x) / unit, vMaxX = (w - o0.x) / unit;
  const vMinY = (o0.y - h) / unit, vMaxY = o0.y / unit;

  const spanMax = Math.max(vMaxX - vMinX, vMaxY - vMinY);
  let step = 1;
  if (spanMax > 15) {
    const raw = spanMax / 15;
    const pow = Math.pow(10, Math.floor(Math.log10(raw)));
    step = [1, 2, 5, 10].map(m => m * pow).find(v => v >= raw);
  }

  const startX = Math.floor(vMinX / step) * step;
  const endX = Math.ceil(vMaxX / step) * step;
  const startY = Math.floor(vMinY / step) * step;
  const endY = Math.ceil(vMaxY / step) * step;

  ctx.save();
  ctx.strokeStyle = theme.grid;
  ctx.lineWidth = 1;
  for (let x = startX; x <= endX; x += step) {
    const p1 = toScreen(x, startY);
    const p2 = toScreen(x, endY);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
  }
  for (let y = startY; y <= endY; y += step) {
    const p1 = toScreen(startX, y);
    const p2 = toScreen(endX, y);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
  }

  const o = toScreen(0, 0);
  ctx.strokeStyle = theme.axis;
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.moveTo(0, o.y);
  ctx.lineTo(w, o.y);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(o.x, 0);
  ctx.lineTo(o.x, h);
  ctx.stroke();

  for (let x = startX; x <= endX; x += step) {
    if (Math.abs(x) < 1e-6) continue;
    const sp = toScreen(x, 0);
    drawHaloText(ctx, x.toString(), sp.x, Math.min(Math.max(o.y + 14, 14), h - 14), {
      font: 'bold 12px monospace',
      fillStyle: theme.text,
      align: 'center'
    });
  }
  for (let y = startY; y <= endY; y += step) {
    if (Math.abs(y) < 1e-6) continue;
    const sp = toScreen(0, y);
    drawHaloText(ctx, y.toString(), Math.min(Math.max(o.x - 12, 14), w - 14), sp.y, {
      font: 'bold 12px monospace',
      fillStyle: theme.text,
      align: 'right'
    });
  }

  drawHaloText(ctx, '+X', w - 20, Math.min(Math.max(o.y - 14, 16), h - 16), { fillStyle: theme.axis, font: 'bold 14px system-ui' });
  drawHaloText(ctx, '+Y', Math.min(Math.max(o.x + 18, 18), w - 28), 20, { fillStyle: theme.axis, font: 'bold 14px system-ui' });

  ctx.restore();
}

function drawComponentDashes(ctx, pWorld, toScreen, color) {
  if (Math.hypot(pWorld.x, pWorld.y) < 1e-4) return;
  const pHead = toScreen(pWorld.x, pWorld.y);
  const pOnX = toScreen(pWorld.x, 0);
  const pOnY = toScreen(0, pWorld.y);

  ctx.save();
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.3;
  ctx.globalAlpha = 0.85;

  ctx.beginPath();
  ctx.moveTo(pHead.x, pHead.y);
  ctx.lineTo(pOnX.x, pOnX.y);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(pHead.x, pHead.y);
  ctx.lineTo(pOnY.x, pOnY.y);
  ctx.stroke();

  ctx.restore();

  drawHaloText(ctx, fmt(pWorld.x), pOnX.x, pOnX.y + (pWorld.y >= 0 ? 30 : -14), {
    font: 'bold 12px monospace',
    fillStyle: color,
    clamp: true
  });
  drawHaloText(ctx, fmt(pWorld.y), pOnY.x + (pWorld.x >= 0 ? -34 : 12), pOnY.y, {
    font: 'bold 12px monospace',
    fillStyle: color,
    align: pWorld.x >= 0 ? 'right' : 'left',
    clamp: true
  });
}
