// The parts the draft pictures are built from. Every picture is 180 wide and 320 tall.
// Keep the subject between y 60 and y 225: the title sits above that and the captions below it.
export const C = { skin: "#a9694a", skinD: "#965a3e", skin2: "#d9a07a", skin2D: "#c48a64", hair: "#2a1a17", teal: "#2f7f8a", tealD: "#256872", ink: "#10282d", y: "#ffcb45", o: "#ff7a5c", oD: "#e2603f", r: "#c4452f", p: "#8d73d8", pD: "#7a60c6", g: "#5f9c4c", gD: "#4b8239", wood: "#c58d5e", woodD: "#a97346", steel: "#cfd8db", steelD: "#aab7bb", pale: "#eef3f0", wall: "#cfe0dc", wallD: "#b7cdc9", rice: "#f7f0dc", meat: "#d48347", meatD: "#a65d2a", kraft: "#c9a06c", kraftD: "#a98350", cream: "#f3e3b8" };

export const rect = (x, y, w, h, f, r = 0, x2 = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}"${r ? ` rx="${r}"` : ""} fill="${f}"${x2}/>`;
export const dot = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
export const oval = (x, y, a, b, f, t = "") => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}"${t && ` transform="${t}"`}/>`;
export const path = (d, f, x = "") => `<path d="${d}" fill="${f}"${x}/>`;
export const line = (d, c, w = 4) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const at = (x, y, s, inner, r = 0) => `<g transform="translate(${x} ${y})${r ? ` rotate(${r})` : ""}${s !== 1 ? ` scale(${s})` : ""}">${inner}</g>`;
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");

// Places
export const fill = (c) => rect(0, 0, 180, 320, c);
export const wood = (c = C.wood, d = C.woodD) => fill(c) + line("M0 62H180M0 140H180M0 222H180M0 292H180", d, 2);
export const stone = () => fill("#e6e9e4") + [[20, 40], [140, 30], [70, 90], [160, 120], [18, 150], [120, 190], [40, 240], [150, 260], [84, 300]].map(([x, y]) => dot(x, y, 2.5, "#cfd5cf")).join("");
export const kitchen = (wall = "#dfe9e4", top = C.wood) => fill(wall) + line("M0 50H180M0 100H180M0 150H180M45 0V50M135 0V50M90 50V100M0 50V50M45 100V150M135 100V150M90 150V200", "#c8d8d2", 2) + rect(0, 200, 180, 120, top) + rect(0, 200, 180, 7, C.woodD);
export const lockers = () => fill("#d5e5e1") + many(4, (i) => rect(4 + i * 46, 0, 40, 320, "#b9d0cb") + rect(14 + i * 46, 20, 20, 3, "#93b1ab") + rect(14 + i * 46, 28, 20, 3, "#93b1ab"));
export const tiles = (c = "#c3d8d4", d = "#aec6c1") => fill(c) + line("M0 70H180M0 150H180M0 230H180M60 0V320M130 0V320", d, 2);
export const breakRoom = () => fill("#cfe0dc") + rect(0, 214, 180, 106, C.pale) + rect(0, 214, 180, 6, "#b7cdc9");
export const night = () => fill("#1d3543") + path("M40 0h100l40 210H0z", "#274657") + rect(0, 210, 180, 110, "#d9e2df") + rect(0, 210, 180, 6, "#aebfbb");
export const hall = () => fill("#dbe7e3") + path("M0 0L60 70V200L0 320z", "#c3d6d1") + path("M180 0L120 70V200L180 320z", "#c3d6d1") + path("M0 320L60 200H120L180 320z", "#9db7b2") + path("M0 0L60 70H120L180 0z", "#eef5f2") + rect(60, 70, 60, 130, "#cddcd8") + rect(74, 104, 32, 96, C.teal) + rect(80, 112, 20, 26, "#bfe0e6") + path("M70 14h40l-6 14H76zM78 40h24l-4 9H82z", "#fff") + path("M12 92L40 108V214L12 262z", "#aac4be") + path("M168 92L140 108V214L168 262z", "#aac4be");
export const sofa = (win = true) => fill("#e9d9c4") + (win ? rect(16, 26, 72, 92, "#f7cf97") + rect(16, 78, 72, 40, "#f6a56b") + dot(64, 80, 13, "#ffe2a0") + line("M16 26h72v92H16zM52 26v92M16 72h72", "#fff", 5) : "") + rect(-8, 176, 196, 150, "#7f9d97", 22);
export const fridge = () => fill("#cfd8db") + rect(12, 10, 156, 320, "#f4f8f8", 8) + rect(20, 18, 140, 310, "#dfeaec", 5) + many(3, (i) => rect(20, 100 + i * 78, 140, 5, "#b9cbcf"));

// People. top is the shirt, face is smile, flat, sigh, tired or oh.
export const person = ({ top = C.teal, trim = C.tealD, face = "smile", badge = true, hair = "bun", skin = C.skin, skinD = C.skinD, neck = "v", hairC = C.hair } = {}) => {
  const brow = { smile: "M74 124q5-4 10 0M96 124q5-4 10 0", flat: "M74 123h10M96 123h10", sigh: "M73 125l11-4M107 125l-11-4", tired: "M73 126l11-3M107 126l-11-3", oh: "M73 119q6-5 11 0M96 119q6-5 11 0", angry: "M72 120l13 6M108 120l-13 6", shock: "M72 116q7-6 12 0M96 116q7-6 12 0" }[face];
  const eyes = face === "sigh" || face === "tired" ? line("M74 134q5 4 10 0M96 134q5 4 10 0", C.hair, 2.5) : face === "shock" ? dot(79, 133, 6, "#fff") + dot(101, 133, 6, "#fff") + dot(79, 133, 3, C.hair) + dot(101, 133, 3, C.hair) : dot(79, 133, 3, C.hair) + dot(101, 133, 3, C.hair);
  const mouth = { smile: line("M81 149q9 8 18 0", "#6d2f22", 2.5), flat: line("M82 151h16", "#6d2f22", 2.5), sigh: oval(90, 151, 5, 3.5, "#6d2f22"), tired: line("M82 153q8-6 16 0", "#6d2f22", 2.5), oh: oval(90, 151, 5, 6, "#6d2f22"), angry: line("M81 154q9-7 18 0", "#6d2f22", 3), shock: oval(90, 153, 6, 8, "#6d2f22") }[face];
  const back = hair === "bun" ? dot(90, 84, 17, hairC) + oval(90, 128, 36, 40, hairC) : hair === "tail" ? path("M112 98C146 96 142 150 128 172C124 150 122 130 108 116z", hairC) + oval(90, 128, 35, 39, hairC) : "";
  const front = hair === "short" ? path("M60 132C52 92 72 84 92 85C116 86 128 100 120 132C117 118 112 110 104 109C90 113 74 110 68 112C63 118 62 124 60 132Z", hairC) : path("M61 134C56 98 74 88 92 89C114 90 124 104 119 134C116 114 104 106 88 107C74 108 65 116 61 134Z", hairC);
  return back + rect(78, 150, 24, 40, skinD) + path("M14 320C14 236 34 200 74 188L90 208L106 188C146 200 166 236 166 320Z", top) + (neck === "v" ? line("M74 188L90 212L106 188", trim, 5) : path("M72 186q18 16 36 0l4 8q-22 20-44 0z", trim)) + oval(90, 132, 28, 34, skin) + front + line(brow, C.hair, 2.5) + eyes + mouth + (badge ? rect(42, 236, 22, 30, "#fff", 3) + rect(42, 236, 22, 8, C.o, 3) + line("M47 252h12M47 258h8", "#9db0b2", 2) : "");
};
// An arm from the shoulder or the frame's edge (x1 y1) to the hand (x2 y2). `cut` is how far up the sleeve goes, 0 to 1.
export const arm = (x1, y1, x2, y2, { sleeve = C.tealD, cut = 0.5, skin = C.skin, w = 20 } = {}) => {
  const mx = x1 + (x2 - x1) * cut, my = y1 + (y2 - y1) * cut;
  return line(`M${x1} ${y1}L${x2} ${y2}`, skin, w) + dot(x2, y2, w * 0.66, skin) + (cut ? line(`M${x1} ${y1}L${mx} ${my}`, sleeve, w + 9) : "");
};
export const fingers = (x, y, r = 0, { skin = C.skin, edge = C.skinD, w = 30 } = {}) => at(x, y, 1, many(4, (i) => `<rect x="0" y="${i * 10}" width="${w - Math.abs(i - 1) * 2}" height="10" rx="5" fill="${skin}" stroke="${edge}" stroke-width="1"/>`), r);

// Things
export const bag = (x, y, s = 1, c = C.o, d = C.r) => at(x, y, s, line("M24 8c0-34 56-34 56 0", d, 8) + path("M0 16h104l8 116c0 6-4 10-10 10H2c-6 0-10-4-10-10z", c) + path("M0 16h104l2 22H-2z", d) + rect(34, 32, 36, 12, C.y, 3) + rect(18, 64, 68, 44, "#ffffff44", 6));
export const openBag = (c = C.o, d = C.r) => path("M24 150h132l10 150H14z", c) + path("M24 150h132l-10 26H34z", "#5a2417") + line("M30 150c-6-60 126-60 120 0", d, 8);
export const paperBag = (x, y, s = 1) => at(x, y, s, path("M0 6l8-6 8 6 8-6 8 6 8-6 8 6 8-6 8 6 8-6 8 6v112H0z", C.kraft) + path("M66 6l8-6 6 6v112H66z", C.kraftD) + line("M12 40h38M12 40v0", C.kraftD, 3));
export const box = (x, y, w, h, inner = "", edge = "#fff") => rect(x, y, w, h, edge, 10) + rect(x + 6, y + 6, w - 12, h - 12, "#e3ebe9", 7) + inner;
export const tub = (x, y, w, h, food, lid = C.teal) => rect(x, y, w, h, "#ffffffcc", 5) + rect(x + 4, y + h * 0.35, w - 8, h * 0.65 - 4, food, 3) + rect(x - 3, y - 7, w + 6, 10, lid, 4);
export const lid = (x, y, w, h, c = C.teal) => rect(x, y, w, h, c, 10) + rect(x + 7, y + 7, w - 14, h - 14, "#ffffff22", 6);
export const chicken = (x, y, s = 1, r = 0) => at(x, y, s, path("M-22-10C-14-20 12-20 20-8C27 4 16 16-2 16S-32 4-22-10z", C.meat) + line("M-14-6L4 8M-3-10L12 2", C.meatD, 3), r);
export const rice = (x, y, a, b) => oval(x, y, a, b, C.rice) + [[-0.5, -0.2], [0.1, -0.5], [0.5, 0.1], [-0.1, 0.3], [-0.5, 0.45], [0.35, 0.55]].map(([i, j]) => oval(x + a * i, y + b * j, 3.5, 1.5, "#e2d6b4")).join("");
export const greens = (x, y, s = 1) => at(x, y, s, dot(0, 0, 11, C.g) + dot(11, -8, 9, C.g) + dot(-9, -8, 9, C.g) + dot(10, 7, 9, C.g) + dot(0, 1, 4.5, C.gD) + dot(10, -6, 3.5, C.gD));
export const cubes = (x, y, w, h, c = "#e8893c", d = "#c96c22", n = 9) => many(n, (i) => { const u = x + ((i * 37) % 100) / 100 * (w - 14), v = y + ((i * 61) % 100) / 100 * (h - 14); return rect(u.toFixed(1), v.toFixed(1), 14, 14, i % 3 ? c : d, 3); });
export const salsa = (x, y, a, b) => oval(x, y, a, b, "#cf4a32") + dot(x - a * 0.4, y - 2, 3, C.g) + dot(x + a * 0.3, y + b * 0.3, 3, "#fff3e0") + dot(x + a * 0.1, y - b * 0.4, 3, C.g) + dot(x - a * 0.1, y + b * 0.35, 3, "#f08a6e");
export const lime = (x, y, s = 1, r = 0) => at(x, y, s, path("M-16 0a16 16 0 0 0 32 0z", C.gD) + path("M-12 0a12 12 0 0 0 24 0z", "#cfe39a") + line("M0 1v9M-6 1l3 7M6 1l-3 7", C.g, 1.5), r);
export const grapes = (x, y, s = 1) => at(x, y, s, [[0, 0], [12, 0], [24, 0], [6, 10], [18, 10], [12, 20]].map(([a, b]) => dot(a, b, 7, "#7a4fa8") + dot(a - 2, b - 2, 2, "#b08bd8")).join("") + line("M12-6v-8", C.gD, 3));
export const cheeseStick = (x, y, s = 1, r = 0) => at(x, y, s, rect(-9, -40, 18, 80, "#fff6d8", 8) + rect(-9, 0, 18, 40, "#5a9fc4", 4) + rect(-9, 14, 18, 12, "#fff"), r);
export const banana = (x, y, s = 1, r = 0) => at(x, y, s, path("M0 0C14 22 40 20 54-2C57-6 62-2 60 4C50 32 12 38-4 10C-7 3-4-4 0 0Z", C.y) + line("M55-3l5-6", "#8a6a1c", 4), r);
export const egg = (x, y, s = 1, half = false) => at(x, y, s, oval(0, 0, 13, 16, "#fffaf0") + (half ? dot(0, 2, 7, "#f5b52e") : oval(-4, -6, 3, 5, "#fff")));
export const timer = (x, y, r, turn = -40, c = C.o) => at(x, y, 1, rect(-r * 0.7, r * 0.75, r * 1.4, r * 0.35, C.ink, 4) + dot(0, 0, r, c) + dot(0, 0, r * 0.76, "#fff") + many(12, (i) => `<rect x="-1.500" y="${-r * 0.7}" width="3" height="${i % 3 ? r * 0.1 : r * 0.2}" fill="${C.ink}" transform="rotate(${i * 30})"/>`) + `<g transform="rotate(${turn})">${path(`M${-r * 0.1} ${r * 0.2}L0 ${-r * 0.58}L${r * 0.1} ${r * 0.2}z`, C.ink)}</g>` + dot(0, 0, r * 0.13, c));
export const clock = (x, y, r, h, m, rim = C.ink) => at(x, y, 1, dot(0, 0, r, rim) + dot(0, 0, r * 0.86, "#fff") + many(12, (i) => `<rect x="-${i % 3 ? 1.5 : 2.5}" y="${-r * 0.76}" width="${i % 3 ? 3 : 5}" height="${i % 3 ? r * 0.08 : r * 0.13}" rx="1.500" fill="${i % 3 ? "#9db0b2" : C.ink}" transform="rotate(${i * 30})"/>`) + `<g stroke-linecap="round"><path d="M0 0V${-r * 0.42}" stroke="${C.ink}" stroke-width="${r * 0.12}" transform="rotate(${h})"/><path d="M0 0V${-r * 0.62}" stroke="${C.ink}" stroke-width="${r * 0.08}" transform="rotate(${m})"/></g>` + dot(0, 0, r * 0.09, C.o));
export const phone = (x, y, w, h, inner, screen = "#fff") => rect(x, y, w, h, C.ink, 13) + rect(x + 6, y + 8, w - 12, h - 16, screen, 7) + inner;
export const lines = (x, y, ws, c = "#9db0b2", gap = 11, w = 4) => ws.map((n, i) => line(`M${x} ${y + i * gap}h${n}`, c, w)).join("");
export const receipt = (x, y, w, h, lit = [], s = 1) => at(x, y, s, path(`M0 0H${w}V${h}${many(Math.round(w / 10), (i) => `l-5 ${i % 1 ? 5 : 6}l-5-6`)}H0z`, "#fffdf6") + line(`M${w * 0.28} 16H${w * 0.72}`, C.ink, 5) + many(Math.floor((h - 60) / 18), (i) => (lit.includes(i) ? rect(6, 27 + i * 18, w - 12, 16, C.y, 3) : "") + line(`M12 ${35 + i * 18}h${w * (0.34 + ((i * 7) % 4) * 0.06)}`, lit.includes(i) ? C.ink : "#9db0b2", 4) + line(`M${w - 30} ${35 + i * 18}h18`, lit.includes(i) ? C.ink : "#9db0b2", 4)) + line(`M12 ${h - 24}h${w - 24}`, "#9db0b2", 2) + (lit.includes("total") ? rect(6, h - 20, w - 12, 15, C.y, 3) : "") + line(`M12 ${h - 12}h28M${w - 36} ${h - 12}h24`, C.ink, 5));
export const pot = (x, y, s, inner = "") => at(x, y, s, dot(0, 0, 62, "#5b6b70") + dot(0, 0, 54, "#cfe6ec") + inner + rect(-84, -8, 24, 16, "#39474b", 6) + rect(60, -8, 24, 16, "#39474b", 6));
export const tray = (inner, y = 78, h = 144) => rect(14, y, 152, h, "#5b6b70", 10) + rect(21, y + 7, 138, h - 14, "#8b9a9e", 6) + inner;
export const steam = (x, y, c = "#ffffffaa") => line(`M${x} ${y}q-7-9 0-18t0-18M${x + 16} ${y - 4}q-7-9 0-18t0-18M${x - 16} ${y - 4}q-7-9 0-18t0-18`, c, 4);
export const jar = (x, y, w, h, c, l = C.r) => rect(x, y, w, h, c, 6) + rect(x - 2, y - 9, w + 4, 12, l, 3) + rect(x + 4, y + h * 0.32, w - 8, h * 0.4, "#fffdf6", 2);
export const can = (x, y, w, h, c) => rect(x, y, w, h, C.steel, 5) + rect(x, y + 7, w, h - 14, c) + rect(x + 6, y + h * 0.3, w - 12, h * 0.38, "#fffdf6", 2);
export const pouch = (x, y, s = 1, r = 0) => at(x, y, s, path("M-20-28h40l4 58q-24 8-48 0z", C.p) + rect(-6, -42, 12, 15, "#fff", 2) + rect(-9, -48, 18, 10, C.y, 3) + oval(0, 4, 12, 10, "#fff"), r);
export const nuts = (x, y, s = 1) => at(x, y, s, rect(-24, -28, 48, 56, "#ffffffdd", 6) + rect(-24, -28, 48, 9, C.teal, 3) + [[-12, -6], [4, -8], [14, 2], [-6, 6], [6, 12], [-14, 16], [14, 18]].map(([a, b]) => oval(a, b, 7, 5, "#a9713f", `rotate(${a * 5} ${a} ${b})`)).join(""));
export const donut = (x, y, r, hole = "#f3f7f6") => dot(x, y, r, "#d99a56") + dot(x, y, r * 0.86, "#ef86a4") + dot(x, y, r * 0.32, hole) + [[-0.5, -0.3], [0.1, -0.62], [0.55, -0.2], [0.5, 0.35], [-0.1, 0.6], [-0.6, 0.2]].map(([a, b], i) => rect(x + a * r - 3, y + b * r - 1.5, 7, 3, [C.y, "#fff", C.teal][i % 3], 1.5)).join("");
export const wrap = (x, y, s = 1, r = 14) => at(x, y, s, rect(-31, -98, 62, 150, "#ecd0a0", 28) + oval(0, -86, 25, 15, "#6aa253") + oval(-8, -87, 9, 6, "#d9543c") + oval(9, -84, 9, 6, C.meat) + oval(0, -93, 7, 4, "#fff3c9") + path("M-34-14l12-12 10 11 12-12 12 12 10-11 12 12v52c0 18-14 30-34 30s-34-12-34-30z", C.steel) + line("M-22 0l10 34M3-10l6 44M21-4l-6 40", C.steelD, 3), r);
export const mug = (x, y, r, c = C.teal) => dot(x, y, r, c) + dot(x, y, r * 0.75, "#4a2c20") + line(`M${x + r - 2} ${y - 8}q12 8 0 17`, c, 6);
export const plate = (x, y, r, inner = "") => dot(x, y, r, "#fff") + dot(x, y, r * 0.77, "#ecefea") + inner;
export const note = (x, y, w, h, inner = "", c = "#ffe48a", r = 0) => at(x, y, 1, rect(0, 0, w, h, c) + path(`M${w} ${h}h-16l16-16z`, "#e0be55") + inner, r);
export const svg = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 320">${inner}</svg>\n`;
