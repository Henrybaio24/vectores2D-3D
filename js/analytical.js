/* ==========================================================================
   DESARROLLO ANALÍTICO DETALLADO (COMPONENTES, PARALELOGRAMO Y POLÍGONO)
   ========================================================================== */
function buildAnalytical(method) {
  let outLead = '';
  const is3D = AppState.dimension === '3D';
  const isSub = AppState.operation === 'sub';
  const hasC = AppState.hasC;

  const A = AppState.A;
  const B = AppState.B;
  const C = AppState.C;
  const R = AppState.R;
  const R_p = AppState.R_partial;

  const opSign = isSub ? '−' : '+';

  // -------------------------------------------------------------
  // CASO A: COMPONENTES CARTESIANAS
  // -------------------------------------------------------------
  if (method === 'components') {
    let leadHtml = '';
    let lineX = `Rx = ${fmt(A.x)} ${opSign} ${parenNeg(B.x)}`;
    if (hasC) lineX += ` ${opSign} ${parenNeg(C.x)}`;
    lineX += ` = ${fmt(R.x)}`;
    leadHtml += `<div>${lineX}</div>`;

    let lineY = `Ry = ${fmt(A.y)} ${opSign} ${parenNeg(B.y)}`;
    if (hasC) lineY += ` ${opSign} ${parenNeg(C.y)}`;
    lineY += ` = ${fmt(R.y)}`;
    leadHtml += `<div>${lineY}</div>`;

    if (is3D) {
      let lineZ = `Rz = ${fmt(A.z)} ${opSign} ${parenNeg(B.z)}`;
      if (hasC) lineZ += ` ${opSign} ${parenNeg(C.z)}`;
      lineZ += ` = ${fmt(R.z)}`;
      leadHtml += `<div>${lineZ}</div>`;
    }
    outLead = leadHtml;

    let secHtml = '';

    // 1. Vectores unitarios
    let sec1 = '';
    const unitZ = is3D;
    const strUnitVec = (v) => {
      let res = `${fmt(v.x)}i ${v.y >= 0 ? '+' : '−'} ${fmt(Math.abs(v.y))}j`;
      if (unitZ) res += ` ${v.z >= 0 ? '+' : '−'} ${fmt(Math.abs(v.z))}k`;
      return res;
    };
    sec1 += `A = ${strUnitVec(A)}\n`;
    sec1 += `B = ${strUnitVec(B)}\n`;
    if (hasC) sec1 += `C = ${strUnitVec(C)}\n`;
    if (isSub) {
      sec1 += `−B = ${strUnitVec({ x: -B.x, y: -B.y, z: -B.z })}\n`;
      if (hasC) sec1 += `−C = ${strUnitVec({ x: -C.x, y: -C.y, z: -C.z })}\n`;
    }
    sec1 += `R = ${strUnitVec(R)}`;
    secHtml += createSectionCard(1, 'Vectores Unitarios (i, j, k)', sec1);

    // 2. Magnitudes
    let sec2 = '';
    const calcMagStr = (name, v) => {
      const parts = [`${parenNeg(v.x)}²`, `${parenNeg(v.y)}²`];
      if (is3D) parts.push(`${parenNeg(v.z)}²`);
      const sumSqr = v.x*v.x + v.y*v.y + (is3D ? v.z*v.z : 0);
      return `|${name}| = √(${parts.join(' + ')}) = √(${fmt(sumSqr)}) = ${fmt(Math.sqrt(sumSqr))}`;
    };
    sec2 += calcMagStr('A', A) + '\n';
    sec2 += calcMagStr('B', B) + '\n';
    if (hasC) sec2 += calcMagStr('C', C) + '\n';
    sec2 += calcMagStr('R', R);
    secHtml += createSectionCard(2, 'Magnitud de los Vectores', sec2);

    // 3. Dirección
    let sec3 = '';
    const vectorsToProcess = [{ name: 'A', v: A }, { name: 'B', v: B }];
    if (hasC) vectorsToProcess.push({ name: 'C', v: C });
    vectorsToProcess.push({ name: 'R', v: R });

    if (!is3D) {
      vectorsToProcess.forEach(item => {
        const v = item.v;
        if (Math.abs(v.x) < 1e-7 && Math.abs(v.y) < 1e-7) {
          sec3 += `θ_${item.name}: indeterminado (vector nulo)\n`;
          return;
        }
        if (Math.abs(v.x) < 1e-7) {
          const direct = v.y > 0 ? 90 : 270;
          sec3 += `θ_${item.name} = ${fmt(direct)}°\n`;
          return;
        }
        const rawRad = Math.atan(v.y / v.x);
        const rawDeg = radToDeg(rawRad);
        let finalDeg = rawDeg;
        if (v.x < 0) finalDeg = rawDeg + 180;
        else if (v.y < 0) finalDeg = rawDeg + 360;
        sec3 += `θ_${item.name} = arctan(${fmt(v.y)} / ${fmt(v.x)}) = ${fmt(finalDeg)}°\n`;
      });
    } else {
      vectorsToProcess.forEach(item => {
        const v = item.v;
        const mag = vectorMag(v);
        if (mag < 1e-7) { sec3 += `${item.name}: indeterminado (vector nulo)\n`; return; }
        const cosA = Math.max(-1, Math.min(1, v.x / mag));
        const cosB = Math.max(-1, Math.min(1, v.y / mag));
        const cosG = Math.max(-1, Math.min(1, v.z / mag));
        const alpha = radToDeg(Math.acos(cosA));
        const beta = radToDeg(Math.acos(cosB));
        const gamma = radToDeg(Math.acos(cosG));
        sec3 += `${item.name}: α = arccos(${fmt(cosA, 4)}) = ${fmt(alpha)}°,  β = arccos(${fmt(cosB, 4)}) = ${fmt(beta)}°,  γ = arccos(${fmt(cosG, 4)}) = ${fmt(gamma)}°\n`;
      });
    }
    secHtml += createSectionCard(3, is3D ? 'Cosenos Directores (α, β, γ)' : 'Dirección (Ángulo θ)', sec3.trim());

    // 4. Comprobación
    let sec4 = '';
    if (!isSub) {
      let compX = R.x - B.x - (hasC ? C.x : 0);
      let compY = R.y - B.y - (hasC ? C.y : 0);
      let compZ = R.z - B.z - (hasC ? C.z : 0);
      sec4 += `R − B${hasC ? ' − C' : ''} = (${fmt(compX)}, ${fmt(compY)}${is3D ? ', ' + fmt(compZ) : ''}) = A\n`;
      if (!hasC) {
        sec4 += `B + A = (${fmt(B.x + A.x)}, ${fmt(B.y + A.y)}${is3D ? ', ' + fmt(B.z + A.z) : ''}) = R`;
      }
    } else {
      let compX = R.x + B.x + (hasC ? C.x : 0);
      let compY = R.y + B.y + (hasC ? C.y : 0);
      let compZ = R.z + B.z + (hasC ? C.z : 0);
      sec4 += `R + B${hasC ? ' + C' : ''} = (${fmt(compX)}, ${fmt(compY)}${is3D ? ', ' + fmt(compZ) : ''}) = A\n`;
      if (!hasC) {
        sec4 += `B − A = (${fmt(B.x - A.x)}, ${fmt(B.y - A.y)}${is3D ? ', ' + fmt(B.z - A.z) : ''}) = −R`;
      }
    }
    secHtml += createSectionCard(4, 'Comprobación', sec4);

    // 5. (solo 3D) Paralelogramo espacial: ángulo φ y ley de cosenos como verificación
    if (is3D) {
      const mA = vectorMag(A), mB = vectorMag(B);
      let sec5 = '';
      if (mA > 1e-7 && mB > 1e-7) {
        const dAB = dotProduct(A, B);
        const cphi = Math.max(-1, Math.min(1, dAB / (mA * mB)));
        const phi = radToDeg(Math.acos(cphi));
        const rp = Math.sqrt(Math.max(0, mA*mA + mB*mB + (isSub ? -2 : 2) * mA * mB * cphi));
        sec5 += `A · B = (${fmt(A.x)})(${fmt(B.x)}) + (${fmt(A.y)})(${fmt(B.y)}) + (${fmt(A.z)})(${fmt(B.z)}) = ${fmt(dAB)}\n`;
        sec5 += `cos φ = A·B / (|A||B|) = ${fmt(cphi, 4)}  →  φ = ${fmt(phi)}°\n`;
        if (isSub) sec5 += `φ' = 180° − φ = ${fmt(180 - phi)}°  (ángulo entre A y −B, el que se dibuja en el paso 3)\n`;
        sec5 += `|${isSub ? 'A − B' : 'A + B'}| = √(|A|² + |B|² ${isSub ? '−' : '+'} 2|A||B|cos φ) = ${fmt(rp)}\n`;
        sec5 += `|${isSub ? 'A − B' : 'A + B'}| por componentes = ${fmt(R_p.mag)}`;
      } else {
        sec5 = 'Ángulo φ indeterminado (algún vector es nulo)';
      }
      secHtml += createSectionCard(5, `Paralelogramo espacial: φ y ley de cosenos${hasC ? ' (A y B)' : ''}`, sec5);
    }

    return { lead: outLead, sec: secHtml };
  }

  // -------------------------------------------------------------
  // CASO B: MÉTODO DEL POLÍGONO
  // -------------------------------------------------------------
  if (method === 'polygon') {
    const effB = isSub ? { x: -B.x, y: -B.y, z: -B.z } : B;
    const effC = hasC ? (isSub ? { x: -C.x, y: -C.y, z: -C.z } : C) : null;

    let leadHtml = '';
    leadHtml += `<div>P₀ = (0, 0)</div>`;
    leadHtml += `<div>P₁ = P₀ + A = (${fmt(A.x)}, ${fmt(A.y)})</div>`;
    leadHtml += `<div>P₂ = P₁ + ${isSub ? '(−B)' : 'B'} = (${fmt(A.x + effB.x)}, ${fmt(A.y + effB.y)})</div>`;
    if (hasC && effC) {
      leadHtml += `<div>P₃ = P₂ + ${isSub ? '(−C)' : 'C'} = (${fmt(R.x)}, ${fmt(R.y)})</div>`;
    }
    leadHtml += `<div>R = P_${hasC ? '3' : '2'} − P₀ = (${fmt(R.x)}, ${fmt(R.y)})</div>`;
    outLead = leadHtml;

    let secHtml = '';

    // Tramo 1
    const magA = vectorMag(A);
    let p1 = `|A| = ${fmt(magA)}\nθ_A = ${fmtAng(A)}\nP₁ = (${fmt(A.x)}, ${fmt(A.y)})`;
    secHtml += createSectionCard(1, 'Vector A (P₀ → P₁)', p1);

    // Tramo 2
    const magB = vectorMag(effB);
    const p2_x = A.x + effB.x;
    const p2_y = A.y + effB.y;
    let p2 = `|${isSub ? '−B' : 'B'}| = ${fmt(magB)}\n`;
    p2 += `θ_${isSub ? '−B' : 'B'} = ${fmtAng(effB)}\n`;
    p2 += `x₂ = ${fmt(A.x)} + (${fmt(effB.x)}) = ${fmt(p2_x)}\n`;
    p2 += `y₂ = ${fmt(A.y)} + (${fmt(effB.y)}) = ${fmt(p2_y)}\n`;
    p2 += `P₂ = (${fmt(p2_x)}, ${fmt(p2_y)})`;
    secHtml += createSectionCard(2, `Vector ${isSub ? '−B' : 'B'} (P₁ → P₂)`, p2);

    // Tramo 3
    if (hasC && effC) {
      const magC = vectorMag(effC);
      let p3 = `|${isSub ? '−C' : 'C'}| = ${fmt(magC)}\n`;
      p3 += `θ_${isSub ? '−C' : 'C'} = ${fmtAng(effC)}\n`;
      p3 += `x₃ = ${fmt(p2_x)} + (${fmt(effC.x)}) = ${fmt(R.x)}\n`;
      p3 += `y₃ = ${fmt(p2_y)} + (${fmt(effC.y)}) = ${fmt(R.y)}\n`;
      p3 += `P₃ = (${fmt(R.x)}, ${fmt(R.y)})`;
      secHtml += createSectionCard(3, `Vector ${isSub ? '−C' : 'C'} (P₂ → P₃)`, p3);
    }

    // Cierre R
    const stepCloseNum = hasC ? 4 : 3;
    let pClose = `R = (${fmt(R.x)}, ${fmt(R.y)})\n`;
    pClose += `|R| = √[(${fmt(R.x)})² + (${fmt(R.y)})²] = ${fmt(R.mag)}\n`;
    pClose += `θ_R = ${fmtAng(R)}`;
    secHtml += createSectionCard(stepCloseNum, 'Resultante de Cierre R', pClose);

    // Verificación
    const resX = A.x + effB.x + (effC ? effC.x : 0) - R.x;
    const resY = A.y + effB.y + (effC ? effC.y : 0) - R.y;
    let pVerif = `A + (${isSub ? '−B' : 'B'})${hasC ? ` + (${isSub ? '−C' : 'C'})` : ''} − R = (${fmt(resX)}, ${fmt(resY)})`;
    pVerif += (Math.abs(resX) < 1e-9 && Math.abs(resY) < 1e-9) ? '  ✓ el polígono cierra' : '  ✗ no cierra';
    secHtml += createSectionCard(stepCloseNum + 1, 'Comprobación de Cierre Poligonal', pVerif);

    return { lead: outLead, sec: secHtml };
  }

  // -------------------------------------------------------------
  // CASO C: MÉTODO DEL PARALELOGRAMO
  // -------------------------------------------------------------
  const magA = vectorMag(A);
  const magB = vectorMag(B);
  const dotAB = dotProduct(A, B);
  let phiDeg = 0;
  let cosPhi = 1;
  if (magA > 1e-7 && magB > 1e-7) {
    cosPhi = Math.max(-1, Math.min(1, dotAB / (magA * magB)));
    phiDeg = radToDeg(Math.acos(cosPhi));
  }

  let leadHtml = '';
  leadHtml += `<div>|A| = ${fmt(magA)},  |B| = ${fmt(magB)}</div>`;
  leadHtml += `<div>φ = arccos[(A · B) / (|A|·|B|)] = ${fmt(phiDeg)}°</div>`;
  outLead = leadHtml;

  let secHtml = '';

  // 1. Módulos y ángulo
  let p1 = `|A| = √[(${fmt(A.x)})² + (${fmt(A.y)})²] = ${fmt(magA)}\n`;
  p1 += `|B| = √[(${fmt(B.x)})² + (${fmt(B.y)})²] = ${fmt(magB)}\n`;
  p1 += `A · B = (${fmt(A.x)})(${fmt(B.x)}) + (${fmt(A.y)})(${fmt(B.y)}) = ${fmt(dotAB)}\n`;
  p1 += `cos φ = ${fmt(dotAB)} / (${fmt(magA)} · ${fmt(magB)}) = ${fmt(cosPhi, 4)}\n`;
  p1 += `φ = arccos(${fmt(cosPhi, 4)}) = ${fmt(phiDeg)}°`;
  secHtml += createSectionCard(1, 'Módulos y Ángulo φ', p1);

  // 2. Ley de Cosenos
  const term2AB = 2 * magA * magB * cosPhi;
  const termSigned = (isSub ? -1 : 1) * term2AB;
  const aSqr = magA * magA;
  const bSqr = magB * magB;
  const radTot = Math.max(0, aSqr + bSqr + termSigned);
  const rMagParall = Math.sqrt(radTot);

  let p2 = '';
  if (!isSub) {
    p2 += `|R| = √(|A|² + |B|² + 2|A||B|cos φ)\n`;
    p2 += `|R| = √[(${fmt(magA)})² + (${fmt(magB)})² + 2(${fmt(magA)})(${fmt(magB)})cos(${fmt(phiDeg)}°)]\n`;
    p2 += `|R| = √[${fmt(aSqr)} + ${fmt(bSqr)} + ${fmt(term2AB)}]\n`;
    p2 += `|R| = √(${fmt(radTot)}) = ${fmt(rMagParall)}`;
  } else {
    p2 += `|D| = √(|A|² + |B|² − 2|A||B|cos φ)\n`;
    p2 += `|D| = √[(${fmt(magA)})² + (${fmt(magB)})² − 2(${fmt(magA)})(${fmt(magB)})cos(${fmt(phiDeg)}°)]\n`;
    p2 += `|D| = √[${fmt(aSqr)} + ${fmt(bSqr)} − ${fmt(term2AB)}]\n`;
    p2 += `|D| = √(${fmt(radTot)}) = ${fmt(rMagParall)}`;
  }
  secHtml += createSectionCard(2, 'Ley de Cosenos', p2);

  // 3. Dirección por Ley de Senos
  let p3 = '';
  if (rMagParall > 1e-4 && magB > 1e-4) {
    const sinPhi = Math.sin(degToRad(phiDeg));
    const sinAlpha = Math.max(-1, Math.min(1, (magB * sinPhi) / rMagParall));
    const dotRA = R_p.x * A.x + R_p.y * A.y + R_p.z * A.z;
    const cosAlpha = magA > 1e-7 ? Math.max(-1, Math.min(1, dotRA / (rMagParall * magA))) : 1;
    const alphaDeg = radToDeg(Math.acos(cosAlpha));
    p3 += `α = ángulo entre ${isSub ? 'D' : 'R'} y A\n`;
    p3 += `sen α = (|B| · sen φ) / |${isSub ? 'D' : 'R'}|\n`;
    p3 += `sen α = (${fmt(magB)} · sen(${fmt(phiDeg)}°)) / ${fmt(rMagParall)} = ${fmt(sinAlpha, 4)}\n`;
    p3 += `cos α = (${isSub ? 'D' : 'R'} · A) / (|${isSub ? 'D' : 'R'}|·|A|) = ${fmt(cosAlpha, 4)}\n`;
    p3 += `α = ${fmt(alphaDeg)}°${cosAlpha < 0 ? '  (obtuso: se toma por cos α, no por arcsen)' : ''}\n`;
  }
  p3 += `R = (${fmt(R_p.x)}, ${fmt(R_p.y)})\nθ_R = ${fmtAng(R_p)}`;
  secHtml += createSectionCard(3, 'Dirección (Ley de Senos)', p3);

  // 4. Vector C si existe
  if (hasC) {
    let p4 = `R_parcial = (${fmt(R_p.x)}, ${fmt(R_p.y)})\n`;
    p4 += `R = R_parcial ${opSign} C = (${fmt(R.x)}, ${fmt(R.y)})\n`;
    p4 += `|R| = √[(${fmt(R.x)})² + (${fmt(R.y)})²] = ${fmt(R.mag)}`;
    secHtml += createSectionCard(4, `${isSub ? 'Resta' : 'Suma'} con Vector C`, p4);
  }

  // Comprobación
  let pComp = `|R| (Ley de Cosenos) = ${fmt(rMagParall)}\n`;
  pComp += `|R| (Pitágoras) = √[(${fmt(R_p.x)})² + (${fmt(R_p.y)})²] = ${fmt(R_p.mag)}`;
  secHtml += createSectionCard(hasC ? 5 : 4, 'Comprobación de Equivalencia', pComp);

  return { lead: outLead, sec: secHtml };
}

function createSectionCard(num, title, bodyText) {
  return `
    <div class="section-item">
      <h3>${num}. ${title}</h3>
      <pre>${bodyText}</pre>
    </div>
  `;
}

function fillAnalytical(leadId, secId, res) {
  document.getElementById(leadId).innerHTML = res.lead;
  document.getElementById(secId).innerHTML = res.sec;
}

function renderAnalyticalText() {
  fillAnalytical('analyticalLead', 'analyticalSections', buildAnalytical('components'));
  if (AppState.dimension === '2D') {
    fillAnalytical('parallLead', 'parallSections', buildAnalytical('parallelogram'));
    fillAnalytical('polyLead', 'polySections', buildAnalytical('polygon'));
  }
}
