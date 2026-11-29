// news-image-20261129 — "The World in One Day — 29 November 2026"
// A newspaper front page drawn programmatically: own PNG encoder + 5x7
// bitmap font, Node stdlib only (node:zlib), no network. Deterministic:
// two runs write byte-identical /output/entry.png (1024x1024, <= 1 MiB).
//
// Content: verified world news first reported on Sunday 29 November 2026.
// Lead: Spain's snap general election (polls favour the conservative
// People's Party). Panels: Asadabad school blast, Russian drone strikes
// in Ukraine, 5.0 quake off Los Angeles, Davis Cup semi-final.
// ALSO strip: Netanyahu unity offer, NZ deadlock, Saudi intercepts,
// Iran drone claim, UK pensions cyber attack, Gukesh-Sindarov draw.

import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";

const W = 1024;
const H = 1024;

// ---- palette -------------------------------------------------------------
const PAPER: [number, number, number] = [247, 242, 231];
const INK: [number, number, number] = [17, 17, 17];
const RED: [number, number, number] = [179, 32, 44];
const BLUE: [number, number, number] = [26, 58, 92];
const GREY: [number, number, number] = [110, 104, 92];

// ---- 5x7 bitmap font -----------------------------------------------------
// Each glyph: 7 base-36 chars, one per row, each char = 5-bit row value.
const FONT: Record<string, string> = {
  A: "ehhvhhh", B: "uhhuhhu", C: "ehggghe", D: "uhhhhhu", E: "vgguggv",
  F: "vgguggg", G: "ehgnhhf", H: "hhhvhhh", I: "e44444e", J: "72222ic",
  K: "hikokih", L: "ggggggv", M: "hrllhhh", N: "hpljhhh", O: "ehhhhhe",
  P: "uhhuggg", Q: "ehhhlid", R: "uhhukih", S: "fgge11u", T: "v444444",
  U: "hhhhhhe", V: "hhhhha4", W: "hhhllrh", X: "hha4ahh", Y: "hha4444",
  Z: "v1248gv",
  "0": "ehjlphe", "1": "4c4444e", "2": "eh168gv", "3": "v2421he",
  "4": "26aiv22", "5": "vgu11he", "6": "68guhhe", "7": "v124888",
  "8": "ehhehhe", "9": "ehhf12c",
  " ": "0000000", ".": "00000cc", ",": "0000c48", "'": "4480000",
  "-": "000e000", ":": "0cc0cc0", ";": "0cc0c48", "!": "4444404",
  "?": "eh12404", "(": "2488842", ")": "8422248", "/": "122488g",
  "&": "cik8lid", "%": "pq248bj", "+": "044e440", '"': "aa00000",
  "=": "00v0v00", "*": "0level0",
};
const GLYPHS = new Map<string, number[]>();
for (const [ch, code] of Object.entries(FONT)) {
  GLYPHS.set(ch, [...code].map((c) => parseInt(c, 36)));
}

// ---- canvas --------------------------------------------------------------
const px = new Uint8Array(W * H * 3);
function fill(c: [number, number, number]) {
  for (let i = 0; i < W * H; i++) {
    px[i * 3] = c[0]; px[i * 3 + 1] = c[1]; px[i * 3 + 2] = c[2];
  }
}
function setPix(x: number, y: number, c: [number, number, number]) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
}
function rect(x: number, y: number, w: number, h: number, c: [number, number, number]) {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) setPix(i, j, c);
}
function hline(x: number, y: number, w: number, c: [number, number, number], t = 1) {
  rect(x, y, w, t, c);
}
function vline(x: number, y: number, h: number, c: [number, number, number], t = 1) {
  rect(x, y, t, h, c);
}
function frame(x: number, y: number, w: number, h: number, c: [number, number, number], t = 2) {
  hline(x, y, w, c, t); hline(x, y + h - t, w, c, t);
  vline(x, y, h, c, t); vline(x + w - t, y, h, c, t);
}
function line(x0: number, y0: number, x1: number, y1: number, c: [number, number, number], t = 1) {
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy, x = x0, y = y0;
  for (let n = 0; n < 4000; n++) {
    rect(x, y, t, t, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
}
function circle(cx: number, cy: number, r: number, c: [number, number, number], t = 2) {
  for (let a = 0; a < 360; a += 2) {
    const rad = (a * Math.PI) / 180;
    rect(Math.round(cx + r * Math.cos(rad)), Math.round(cy + r * Math.sin(rad)), t, t, c);
  }
}

// ---- text ----------------------------------------------------------------
function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale;
}
function drawText(s: string, x: number, y: number, scale: number, c: [number, number, number]) {
  // The bitmap font holds A-Z, 0-9 and punctuation only: fold to upper
  // case here so mixed-case copy never renders as blank gaps.
  let cx = x;
  for (const ch of s.toUpperCase()) {
    const g = GLYPHS.get(ch) ?? GLYPHS.get(" ")!;
    for (let r = 0; r < 7; r++) {
      const row = g[r];
      for (let col = 0; col < 5; col++) {
        if ((row >> (4 - col)) & 1) rect(cx + col * scale, y + r * scale, scale, scale, c);
      }
    }
    cx += 6 * scale;
  }
}
function drawCentered(s: string, y: number, scale: number, c: [number, number, number]) {
  drawText(s, Math.round((W - textWidth(s, scale)) / 2), y, scale, c);
}
// Greedy word wrap; returns lines.
function wrap(s: string, maxW: number, scale: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const trial = cur ? cur + " " + w : w;
    if (textWidth(trial, scale) <= maxW || !cur) cur = trial;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}
function drawWrapped(s: string, x: number, y: number, maxW: number, scale: number,
  c: [number, number, number], leading?: number): number {
  const ls = leading ?? 7 * scale + 4;
  const lines = wrap(s, maxW, scale);
  lines.forEach((ln, i) => drawText(ln, x, y + i * ls, scale, c));
  return y + lines.length * ls;
}

// ---- pictograms -----------------------------------------------------------
function ballotBox(cx: number, cy: number, s: number, c: [number, number, number]) {
  // ballot paper + box + check mark
  rect(cx - 14 * s, cy - 26 * s, 20 * s, 16 * s, PAPER);
  frame(cx - 14 * s, cy - 26 * s, 20 * s, 16 * s, c, s);
  line(cx - 11 * s, cy - 18 * s, cx - 6 * s, cy - 13 * s, RED, s);
  line(cx - 6 * s, cy - 13 * s, cx + 2 * s, cy - 23 * s, RED, s);
  frame(cx - 22 * s, cy - 10 * s, 44 * s, 30 * s, c, 2 * s);
  hline(cx - 12 * s, cy - 10 * s, 24 * s, c, 2 * s);
}
function burst(cx: number, cy: number, r: number, c: [number, number, number]) {
  for (let a = 0; a < 360; a += 30) {
    const rad = (a * Math.PI) / 180;
    line(cx, cy, Math.round(cx + r * Math.cos(rad)), Math.round(cy + r * Math.sin(rad)), c, 3);
  }
  circle(cx, cy, Math.round(r * 0.35), c, 3);
}
function drone(cx: number, cy: number, s: number, c: [number, number, number]) {
  rect(cx - 10 * s, cy - 4 * s, 20 * s, 8 * s, c);
  line(cx - 16 * s, cy - 8 * s, cx - 10 * s, cy - 4 * s, c, 2);
  line(cx + 10 * s, cy - 4 * s, cx + 16 * s, cy - 8 * s, c, 2);
  line(cx - 16 * s, cy + 8 * s, cx - 10 * s, cy + 4 * s, c, 2);
  line(cx + 10 * s, cy + 4 * s, cx + 16 * s, cy + 8 * s, c, 2);
  circle(cx - 18 * s, cy - 10 * s, 5 * s, c, 2);
  circle(cx + 18 * s, cy - 10 * s, 5 * s, c, 2);
  circle(cx - 18 * s, cy + 10 * s, 5 * s, c, 2);
  circle(cx + 18 * s, cy + 10 * s, 5 * s, c, 2);
}
function seismic(cx: number, cy: number, s: number, c: [number, number, number]) {
  for (let k = -1; k <= 1; k++) {
    const y0 = cy + k * 10 * s;
    let x = cx - 30 * s, y = y0;
    const pts: [number, number][] = [[x, y]];
    for (let i = 0; i < 12; i++) {
      x += 5 * s;
      y = y0 + ((i % 4 === 1 ? -6 : i % 4 === 3 ? 6 : 0) * s);
      pts.push([x, y]);
    }
    for (let i = 1; i < pts.length; i++) line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], c, 2);
  }
}
function tennisBall(cx: number, cy: number, r: number, c: [number, number, number]) {
  circle(cx, cy, r, c, 3);
  line(cx - r + 6, cy - r + 4, cx - 2, cy, c, 2);
  line(cx - 2, cy, cx - r + 6, cy + r - 4, c, 2);
  line(cx + r - 6, cy - r + 4, cx + 2, cy, c, 2);
  line(cx + 2, cy, cx + r - 6, cy + r - 4, c, 2);
}

// ---- layout --------------------------------------------------------------
function draw() {
  fill(PAPER);
  frame(8, 8, W - 16, H - 16, INK, 4);

  // Masthead
  drawCentered("THE WORLD IN ONE DAY", 34, 5, INK);
  hline(32, 96, W - 64, RED, 4);
  drawCentered("SUNDAY 29 NOVEMBER 2026", 112, 3, RED);
  hline(32, 152, W - 64, INK, 2);

  // Lead kicker + headline
  drawCentered("SPAIN DECIDES", 172, 2, RED);
  drawCentered("SPAIN VOTES IN", 204, 6, INK);
  drawCentered("SNAP ELECTION", 256, 6, INK);
  drawCentered("Polls favour the conservative People's Party", 316, 2, INK);
  drawCentered("as Spaniards go to the polls in a snap vote", 340, 2, INK);
  ballotBox(512, 408, 2, INK);
  hline(32, 462, W - 64, INK, 2);

  // 2x2 panels
  const panels = [
    { x: 32, y: 478, kick: "AFGHANISTAN", head: "SCHOOL BLAST KILLS AT LEAST 10",
      deck: "Explosion in Asadabad wounds 110, mostly children; blast blamed on a mining explosives store.",
      art: (cx: number, cy: number) => burst(cx, cy, 26, RED) },
    { x: 528, y: 478, kick: "UKRAINE", head: "RUSSIAN DRONES KILL 10 CIVILIANS",
      deck: "Seven die in Nizhyn; Moscow says it downed 1,246 Ukrainian drones in a day.",
      art: (cx: number, cy: number) => drone(cx, cy, 2, BLUE) },
    { x: 32, y: 690, kick: "CALIFORNIA", head: "5.0 QUAKE SHAKES LOS ANGELES",
      deck: "Tremors felt across the city from off Manhattan Beach; no major damage reported.",
      art: (cx: number, cy: number) => seismic(cx, cy, 2, BLUE) },
    { x: 528, y: 690, kick: "DAVIS CUP", head: "ALCARAZ PUTS SPAIN IN THE FINAL",
      deck: "Spain beats Britain 2-0 in the semi-final; Alcaraz powers the hosts through.",
      art: (cx: number, cy: number) => tennisBall(cx, cy, 26, RED) },
  ];
  for (const p of panels) {
    frame(p.x, p.y, 464, 196, INK, 2);
    drawText(p.kick, p.x + 16, p.y + 14, 1, RED);
    const headEnd = drawWrapped(p.head, p.x + 16, p.y + 36, 300, 2, INK, 20);
    drawWrapped(p.deck, p.x + 16, headEnd + 8, 300, 1, INK, 12);
    p.art(p.x + 392, p.y + 96);
  }

  // ALSO strip
  hline(32, 906, W - 64, INK, 2);
  drawText("ALSO TODAY", 32, 922, 2, RED);
  const also = [
    "Netanyahu offers unity deal; Eisenkot PM first",
    "New Zealand vote deadlocked; outsider kingmaker",
    "Saudis intercept missiles; Houthis claim Riyadh strikes",
    "Iran claims drone downed over Strait of Hormuz",
    "UK pensions hit by cyber attack; payments go on",
    "Gukesh and Sindarov draw game 4; level at 2-2",
  ];
  also.forEach((item, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    drawText("- " + item, 32 + col * 480, 952 + row * 16, 1, INK);
  });

  // Footer
  drawCentered("All stories first reported on Sunday 29 November 2026", 1000, 1, GREY);
}

// ---- PNG encoder ---------------------------------------------------------
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function encodePNG(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---- self-check: full PNG structure + content --------------------------
// Validates the bytes we just wrote: signature, every chunk CRC, IEND
// last, IHDR 1024x1024 color type 2, IDAT inflates to the full image,
// and the picture is not near-blank (rejects a mostly-paper render).
import { inflateSync } from "node:zlib";
function validatePNG(png: Buffer): void {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (let i = 0; i < 8; i++) if (png[i] !== sig[i]) throw new Error("bad PNG signature");
  let off = 8, last = "", idat = Buffer.alloc(0), sawIHDR = false;
  while (off + 8 <= png.length) {
    const len = png.readUInt32BE(off);
    const type = png.toString("ascii", off + 4, off + 8);
    const data = png.subarray(off + 8, off + 8 + len);
    const crc = png.readUInt32BE(off + 8 + len);
    if (crc32(Buffer.concat([Buffer.from(type, "ascii"), data])) !== crc) {
      throw new Error(`CRC mismatch in ${type}`);
    }
    if (type === "IHDR") {
      sawIHDR = true;
      if (data.readUInt32BE(0) !== W || data.readUInt32BE(4) !== H) throw new Error("IHDR not 1024x1024");
      if (data[8] !== 8 || data[9] !== 2) throw new Error("IHDR must be 8-bit RGB");
    }
    if (type === "IDAT") idat = Buffer.concat([idat, data]);
    last = type;
    off += 12 + len;
  }
  if (!sawIHDR) throw new Error("no IHDR");
  if (last !== "IEND") throw new Error("IEND is not the last chunk");
  if (off !== png.length) throw new Error("trailing bytes after IEND");
  const raw = inflateSync(idat);
  if (raw.length !== H * (1 + W * 3)) throw new Error("IDAT inflates to wrong size");
  // Content check: count pixels that differ from paper; a near-blank
  // image (under 1% ink) means the drawing silently failed.
  let ink = 0;
  for (let i = 0; i < W * H; i++) {
    const row = Math.floor(i / W), col = i % W;
    const o = row * (1 + W * 3) + 1 + col * 3;
    const r = raw[o], g = raw[o + 1], b = raw[o + 2];
    if (r !== PAPER[0] || g !== PAPER[1] || b !== PAPER[2]) ink++;
  }
  const frac = ink / (W * H);
  console.log(`self-check: ink coverage ${(frac * 100).toFixed(2)}%`);
  if (frac < 0.01) throw new Error("image is near-blank");
  console.log("self-check: PNG valid (CRC per chunk, IEND last, IHDR 1024x1024, IDAT inflates)");
}

function main() {
  draw();
  const png = encodePNG();
  validatePNG(png);
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  mkdirSync(outDir, { recursive: true });
  writeFileSync(`${outDir}/entry.png`, png);
  console.log(`wrote ${outDir}/entry.png (${png.length} bytes)`);
}
main();
