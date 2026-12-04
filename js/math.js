/* ==========================================================================
   UTILIDADES MATEMÁTICAS Y DE FORMATO
   ========================================================================== */
function fmt(val, decimals = 2) {
  if (val === undefined || isNaN(val)) return '0,00';
  let s = Number(val).toFixed(decimals);
  if (/^-0(\.0*)?$/.test(s)) s = s.slice(1);
  return s.replace('.', ',');
}

function fmtSigned(val, decimals = 2) {
  const s = fmt(val, decimals);
  return s.startsWith('-') ? `− ${s.slice(1)}` : `+ ${s}`;
}

function parenNeg(val, decimals = 2) {
  const formatted = fmt(val, decimals);
  return formatted.startsWith('-') ? `(${formatted})` : formatted;
}

function radToDeg(rad) {
  return (rad * 180) / Math.PI;
}

function degToRad(deg) {
  return (deg * Math.PI) / 180;
}

// Ángulo polar en grados [0, 360) o null si el vector es nulo
function fmtAng(v) {
  if (Math.hypot(v.x, v.y) < 1e-9) return 'indeterminado (vector nulo)';
  let a = Math.atan2(v.y, v.x);
  if (a < 0) a += 2 * Math.PI;
  return fmt(radToDeg(a)) + '°';
}

function vectorMag(v) {
  return Math.hypot(v.x, v.y, v.z || 0);
}

function dotProduct(v1, v2) {
  return v1.x * v2.x + v1.y * v2.y + (v1.z || 0) * (v2.z || 0);
}
