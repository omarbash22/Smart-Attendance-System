(function (global) {
  function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function isFinderModule(r, c, size) {
    const inTopLeft = r < 7 && c < 7;
    const inTopRight = r < 7 && c >= size - 7;
    const inBottomLeft = r >= size - 7 && c < 7;
    if (!inTopLeft && !inTopRight && !inBottomLeft) return null;

    const lr = r >= size - 7 ? r - (size - 7) : r;
    const lc = c >= size - 7 ? c - (size - 7) : c;
    const border = lr === 0 || lr === 6 || lc === 0 || lc === 6;
    const inner = lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4;
    return border || inner;
  }

  function isFinderSeparator(r, c, size) {
    if ((r === 7 && c <= 7) || (c === 7 && r <= 7)) return true;
    if ((r === 7 && c >= size - 8) || (c === size - 8 && r <= 7)) return true;
    if ((r === size - 8 && c <= 7) || (c === 7 && r >= size - 8)) return true;
    return false;
  }

  function renderQRMatrixSvg(code, pxSize) {
    const size = 25;
    const seed = hashString("attendly:checkin:" + String(code || "ALG-0512"));
    const rects = [];

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const finder = isFinderModule(r, c, size);
        let filled = false;

        if (finder !== null) {
          filled = finder;
        } else if (isFinderSeparator(r, c, size)) {
          filled = false;
        } else if (r === 6 || c === 6) {
          filled = (r + c) % 2 === 0;
        } else {
          // Alignment pattern near bottom-right
          const ar = r - 18;
          const ac = c - 18;
          if (Math.abs(ar) <= 2 && Math.abs(ac) <= 2) {
            filled = Math.abs(ar) === 2 || Math.abs(ac) === 2 || (ar === 0 && ac === 0);
          } else {
            const bitMix = (seed ^ Math.imul(r + 11, 73856093) ^ Math.imul(c + 17, 19349663)) >>> 0;
            filled = ((bitMix >> ((r + c) % 13)) & 1) === 1;
          }
        }

        if (filled) {
          rects.push(`<rect x="${c}" y="${r}" width="1" height="1" fill="#14213D" />`);
        }
      }
    }

    return `
      <svg width="${pxSize}" height="${pxSize}" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges" role="img" aria-label="Session QR code for ${String(code || "ALG-0512")}">
        <rect width="${size}" height="${size}" fill="#FFFFFF" />
        ${rects.join("")}
      </svg>
    `;
  }

  global.AttendlyQR = { renderQRMatrixSvg };
})(window);
