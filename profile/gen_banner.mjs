// Gera banner-dark.svg e banner-light.svg do README do perfil.
//
//   npm i opentype.js @fontsource/fredoka @fontsource/poppins
//   node gen_banner.mjs
//
// O texto vira path porque um SVG dentro de <img> não carrega fontes da web.
// Toda animação fica atrás de prefers-reduced-motion; parado, o desenho já está completo.
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = dirname(fileURLToPath(import.meta.url));
// NODE_BASE permite usar um node_modules que está em outra pasta.
const require = createRequire(join(process.env.NODE_BASE ?? OUT, "x.js"));
const opentype = require("opentype.js");

const NAME = "Nickolas Passos";
const ROLE = "Desenvolvedor Full-Stack. C#/.NET e React.";
const W = 880, H = 280;

const THEMES = {
  dark: {
    sky: ["#0f001a", "#1e0547", "#4a14b8"],
    cloud: ["#5e17eb", "#8c52ff", "#c04dff"], cloudOp: 0.42,
    star: "#ffffff", arms: ["#ffffff", "#d9c4ff", "#a678ff", "#7a3cff"], core: ["#ffffff", "#d8bcff", "#8c52ff"],
    far: ["#4a1aa8", "#33107c"], mid: ["#34107c", "#220a57"], ground: ["#220848", "#0f001a"], rim: "#a678ff", crater: "#0f001a", craterLip: "#6a35d6",
    planet: ["#d9b8ff", "#8c52ff", "#3a0f8f"], ring: "#d9c4ff",
    alien: "#b68cff", eye: "#0f001a", name: "#ffffff", role: "#d9c9f7",
  },
  light: {
    sky: ["#f6f0ff", "#e4d3ff", "#bd97ff"],
    cloud: ["#b48cff", "#cfaeff", "#efb8ff"], cloudOp: 0.55,
    star: "#7a3cff", arms: ["#5e17eb", "#7a3cff", "#8c52ff", "#a678ff"], core: ["#ffffff", "#e6d4ff", "#a678ff"],
    far: ["#b18af5", "#9a6cf0"], mid: ["#8d5bea", "#7440d8"], ground: ["#5e2bc9", "#3a0f8f"], rim: "#e9dcff", crater: "#3a0f8f", craterLip: "#a981f7",
    planet: ["#ffffff", "#b48cff", "#6a35d6"], ring: "#7a3cff",
    alien: "#5e17eb", eye: "#ffffff", name: "#1d0540", role: "#4b2a86",
  },
};

// --- utilitários -------------------------------------------------------------
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const range = (a, b) => a + (b - a) * rnd();
const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) / 2;
const n = (v) => +v.toFixed(1);

function font(pkg, file) {
  const b = readFileSync(require.resolve(`@fontsource/${pkg}/files/${file}`));
  return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
}
const fredoka = font("fredoka", "fredoka-latin-600-normal.woff");
const poppins = font("poppins", "poppins-latin-500-normal.woff");
const label = (f, s, x, y, size, fill) => `<path fill="${fill}" d="${f.getPath(s, x, y, size).toPathData(1)}"/>`;

// Vários pontos num path só: "M x y h0" com ponta redonda desenha um círculo.
const dots = (pts, colour, width, opacity = 1, extra = "") =>
  `<path ${extra} fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" opacity="${opacity}" d="${pts.map(([x, y]) => `M${n(x)} ${n(y)}h0`).join("")}"/>`;

const stops = (cs, op) => cs.map((c, i) => `<stop offset="${n(i / (cs.length - 1) * 100)}%" stop-color="${c}"${op ? ` stop-opacity="${op[i]}"` : ""}/>`).join("");

// --- peças da cena -----------------------------------------------------------
function stars(t) {
  const field = (count) => Array.from({ length: count }, () => [range(0, W), range(0, 215)])
    .filter(([x, y]) => !(x > 30 && x < 460 && y > 66 && y < 162)); // nada atrás do texto
  let s = dots(field(110), t.star, 1, 0.45) + dots(field(40), t.star, 1.7, 0.6);
  for (let i = 0; i < 4; i++) s += dots(field(9), t.star, 2.3, 0.9, `class="tw" style="animation-delay:${-i * 1.3}s"`);
  // estrelas de quatro pontas
  for (const [x, y, r, d] of [[506, 60, 6, 0], [742, 128, 5, -2], [24, 52, 5, -3.4], [352, 188, 5, -1.2]])
    s += `<path class="tw" style="animation-delay:${d}s" fill="${t.star}" d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z"/>`;
  return s;
}

function galaxy(t) {
  // Dois braços principais e dois fracos, em espiral logarítmica.
  const buckets = t.arms.map(() => [[], []]);
  for (const [phase, count] of [[0, 520], [Math.PI, 520], [Math.PI / 2, 170], [Math.PI * 1.5, 170]])
    for (let i = 0; i < count; i++) {
      const u = rnd() ** 0.8, r = 10 + u * 128;
      const a = phase + Math.log(r / 10) * 2.15 + gauss() * (0.42 - u * 0.1);
      const rr = r + gauss() * 10;
      const c = Math.min(t.arms.length - 1, Math.floor(u * t.arms.length + gauss() * 0.9 + 0.2));
      buckets[Math.max(0, c)][rnd() < 0.2 ? 1 : 0].push([Math.cos(a) * rr, Math.sin(a) * rr]);
    }
  const round = `vector-effect="non-scaling-stroke"`; // pontos redondos apesar da perspectiva
  const body = buckets.map(([small, big], i) => dots(small, t.arms[i], 1.2, 0.8, round) + dots(big, t.arms[i], 2.1, 0.9, round)).join("");
  // Névoa que acompanha os braços
  const arm = (phase) => Array.from({ length: 26 }, (_, i) => {
    const r = 10 + (i / 25) * 112, a = phase + Math.log(r / 10) * 2.15;
    return `${i ? "L" : "M"}${n(Math.cos(a) * r)} ${n(Math.sin(a) * r)}`;
  }).join("");
  const haze = [[34, 0.1], [22, 0.13], [11, 0.17]].map(([w, o]) =>
    `<path d="${arm(0)}${arm(Math.PI)}" fill="none" stroke="${t.cloud[1]}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`).join("");
  return `<g class="in gal"><circle class="glow" cx="592" cy="112" r="170" fill="url(#halo)"/><g transform="translate(592 112) rotate(-24) scale(1 .5)"><g class="spin">${haze}${body}</g></g><ellipse class="glow" cx="592" cy="112" rx="40" ry="27" transform="rotate(-24 592 112)" fill="url(#core)"/></g>`;
}

const planet = (t) => `<g class="in far"><g class="bob"><g transform="translate(812 62) rotate(-18)">
<path d="M-38 0A38 9 0 0 1 38 0" fill="none" stroke="${t.ring}" stroke-width="3" opacity=".55"/>
<circle r="21" fill="url(#planet)"/><path d="M-20 -6Q0 1 20 -6M-20.500 4Q0 12 20.500 4" fill="none" stroke="${t.planet[2]}" stroke-width="2.500" opacity=".3"/>
<path d="M-38 0A38 9 0 0 0 38 0" fill="none" stroke="${t.ring}" stroke-width="3"/></g></g></g>`;

function ridge(y, amp, step, fill, rim, rimOp, cls, d) {
  const p = [];
  for (let x = -30; x <= W + 30; x += step) p.push([x, y + Math.sin(x / 97 + amp) * amp * 0.6 + Math.sin(x / 41 + y) * amp * 0.35 + range(-amp, amp) * 0.22]);
  let line = `M${n(p[0][0])} ${n(p[0][1])}`;
  for (let i = 1; i < p.length - 1; i++) line += `Q${n(p[i][0])} ${n(p[i][1])} ${n((p[i][0] + p[i + 1][0]) / 2)} ${n((p[i][1] + p[i + 1][1]) / 2)}`;
  line += `L${W + 30} ${n(p.at(-1)[1])}`;
  return `<g class="in ${cls}"><g class="drift" style="--d:${d}px"><path d="${line}V${H + 10}H-30Z" fill="${fill}"/><path d="${line}" fill="none" stroke="${rim}" stroke-width="1.400" opacity="${rimOp}"/></g></g>`;
}

const crater = (t, x, y, rx) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${n(rx * 0.24)}" fill="${t.craterLip}" opacity=".55"/><ellipse cx="${x}" cy="${n(y + rx * 0.045)}" rx="${n(rx * 0.9)}" ry="${n(rx * 0.18)}" fill="${t.crater}" opacity=".8"/>`;

// Alien em pixel art, desenho próprio, com dois quadros de perninha.
const ALIEN = [
  ["..#......#..", "...#....#...", "..########..", ".##..##..##.", "############", "#.########.#", "#.#......#.#", "...##..##..."],
  ["..#......#..", "#..#....#..#", "#.########.#", "###..##..###", "############", ".##########.", "..#......#..", ".#........#."],
];
const pixels = (rows, s) => rows.flatMap((r, y) => [...r.matchAll(/#+/g)].map((m) => `M${n(m.index * s)} ${n(y * s)}h${n(m[0].length * s)}v${n(s)}h-${n(m[0].length * s)}z`)).join("");
function alien(t, x, y, s, delay) {
  return `<g class="fly" style="animation-delay:${delay}s"><g transform="translate(${x} ${y})"><g class="hop" style="animation-delay:${delay}s"><rect x="${n(s * 2)}" y="${n(s * 2.5)}" width="${n(s * 8)}" height="${n(s * 2)}" fill="${t.eye}"/><g fill="${t.alien}" shape-rendering="crispEdges"><path class="f1" d="${pixels(ALIEN[0], s)}"/><path class="f2" opacity="0" d="${pixels(ALIEN[1], s)}"/></g></g></g></g>`;
}

// Astronauta sentado numa pedra, de perfil para a galáxia, com o notebook no colo.
function astronaut() {
  const suit = "url(#suit)", shade = "#a58fd6", line = "#4b2a86";
  const limb = (d, w, c) => `<path d="${d}" fill="none" stroke="${line}" stroke-width="${w + 2.4}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `<g transform="translate(700 143)">
<path d="M34 112L38 90Q42 80 56 80L74 82Q86 86 92 108Q64 117 34 112Z" fill="url(#rock)"/><path d="M38 90Q42 80 56 80L74 82Q82 85 86 96" fill="none" stroke="#a678ff" stroke-width="1.400" opacity=".7"/>
<circle class="glow" cx="22" cy="50" r="46" fill="url(#screen)"/>
${limb("M56 75L33 74L36 101", 11, shade)}<path d="M41 107H24Q24 99 33 99H41Z" fill="#5e17eb" stroke="${line}" stroke-width="1.200"/>
<g class="breathe"><rect x="58" y="36" width="19" height="35" rx="7" fill="#7a4fe0" stroke="${line}" stroke-width="1.200"/><path d="M63 44H72M63 50H72" stroke="#d9c4ff" stroke-width="2" stroke-linecap="round"/>
<path d="M36 52Q36 37 50 37Q66 37 66 52V70Q66 81 54 81H47Q36 81 36 70Z" fill="${suit}" stroke="${line}" stroke-width="1.200"/>
<path d="M60 7L64 -4" stroke="#b39be6" stroke-width="2" stroke-linecap="round"/><circle class="tw" cx="64.500" cy="-5" r="2.600" fill="#ff7ad9"/>
<circle cx="48" cy="21" r="21" fill="${suit}" stroke="${line}" stroke-width="1.200"/>
<path d="M29 21Q29 8 42 8Q54 9 54 21Q54 33 42 34Q29 34 29 21Z" fill="url(#visor)" stroke="${line}" stroke-width="1.200"/>
<path d="M33.500 18Q35 12 41 11.500" fill="none" stroke="#fff" stroke-width="2.400" stroke-linecap="round" opacity=".85"/><circle cx="47" cy="27" r="1.500" fill="#fff" opacity=".6"/>
<rect x="60" y="15" width="7" height="13" rx="3.500" fill="#8c52ff" stroke="${line}" stroke-width="1.200"/></g>
${limb("M54 75L25 75L24 101", 13, "#efe8ff")}<path d="M31 109H9Q9 100 20 99H31Z" fill="#8c52ff" stroke="${line}" stroke-width="1.200"/>
<path d="M8 66.500H36" stroke="${line}" stroke-width="4.500" stroke-linecap="round"/><path d="M8 66H36" stroke="#cbb6f7" stroke-width="2.400" stroke-linecap="round"/>
<path d="M-6 42Q-6.500 40 -4 40H2Q4 40 4.600 42L11 66H1Z" fill="#cbb6f7" stroke="${line}" stroke-width="1.200" stroke-linejoin="round"/><path d="M4.600 42L11 66" stroke="#fff" stroke-width="1.600" stroke-linecap="round"/>
<g class="type">${limb("M55 48L49 62L31 62", 9, "#f8f4ff")}<circle cx="29.500" cy="62" r="4.600" fill="#8c52ff" stroke="${line}" stroke-width="1.200"/></g>
</g>`;
}

const flag = (t) => `<g transform="translate(822 196)"><path d="M0 0V50" stroke="#d9c4ff" stroke-width="2" stroke-linecap="round"/><path d="M1 1H31L26 11L31 21H1Z" fill="#5e17eb"/><path transform="translate(5 5)" fill="#fff" shape-rendering="crispEdges" d="${pixels(ALIEN[0], 1.5)}"/></g>`;

const css = `@media (prefers-reduced-motion:no-preference){.in{animation:rise .9s cubic-bezier(.23,1,.32,1) both}.name{--y:14px}.role{--y:8px;animation-delay:.11s}.gal{--y:50px;animation-duration:1.8s}.far{--y:20px;animation-delay:.06s}.mid{--y:28px;animation-delay:.1s}.front{--y:44px;animation-delay:.15s}
.drift{animation:drift 18s ease-in-out infinite alternate}.spin{animation:spin 120s linear infinite}.glow{animation:glow 5s ease-in-out infinite alternate}.tw{animation:tw 2.6s ease-in-out infinite alternate}.bob{animation:bob 9s ease-in-out infinite alternate}.breathe{animation:bob 2.8s ease-in-out infinite alternate;--b:1.2px}.type{animation:bob .32s ease-in-out infinite alternate;--b:.9px}
.fly{animation:fly 38s linear infinite}.hop{animation:bob 1.7s ease-in-out infinite alternate;--b:5px}.f1{animation:f1 1s steps(1) infinite}.f2{animation:f2 1s steps(1) infinite}.shoot{animation:shoot 11s ease-in infinite}}
@keyframes rise{from{opacity:0;transform:translateY(var(--y))}}@keyframes drift{from{transform:translateX(var(--d))}to{transform:translateX(calc(var(--d)*-1))}}@keyframes spin{to{transform:rotate(-360deg)}}@keyframes glow{from{opacity:.65}}@keyframes tw{from{opacity:.2}}@keyframes bob{to{transform:translateY(var(--b,4px))}}@keyframes fly{from{transform:translateX(-560px)}to{transform:translateX(480px)}}@keyframes f1{50%{opacity:0}}@keyframes f2{50%{opacity:1}}@keyframes shoot{0%,70%{opacity:0;transform:none}72%{opacity:1}80%,to{opacity:0;transform:translate(-190px,76px)}}`;

function banner(t) {
  seed = 7;
  const [c1, c2, c3] = t.cloud;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img">
<title>${NAME}. ${ROLE}</title>
<style>${css}</style>
<defs><clipPath id="frame"><rect width="${W}" height="${H}" rx="10"/></clipPath>
<linearGradient id="sky" x2="0" y2="1">${stops(t.sky)}</linearGradient>
${[c1, c2, c3].map((c, i) => `<radialGradient id="c${i}"><stop stop-color="${c}" stop-opacity="${t.cloudOp}"/><stop offset=".5" stop-color="${c}" stop-opacity="${n(t.cloudOp * 4) / 10}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join("")}
<radialGradient id="halo">${stops([c2, c1, c1], [0.55, 0.2, 0])}</radialGradient>
<radialGradient id="core">${stops(t.core, [1, 0.6, 0])}</radialGradient>
<radialGradient id="planet" cx=".3" cy=".28" r=".85">${stops(t.planet)}</radialGradient>
<linearGradient id="far" x2="0" y2="1">${stops(t.far)}</linearGradient><linearGradient id="mid" x2="0" y2="1">${stops(t.mid)}</linearGradient><linearGradient id="ground" x2="0" y2="1">${stops(t.ground)}</linearGradient>
<linearGradient id="suit" x2="1" y2=".6">${stops(["#ffffff", "#e4d8ff", "#b39be6"])}</linearGradient><linearGradient id="visor" x2=".8" y2="1">${stops(["#8c52ff", "#3a0f8f", "#0f001a"])}</linearGradient>
<linearGradient id="rock" x2="0" y2="1">${stops(["#5b2cc0", "#220848"])}</linearGradient><radialGradient id="screen">${stops(["#d9c4ff", "#8c52ff", "#8c52ff"], [0.6, 0.22, 0])}</radialGradient>
<linearGradient id="tail" x1="0" x2="1">${stops([t.star, t.star], [1, 0])}</linearGradient></defs>
<g clip-path="url(#frame)">
<rect width="${W}" height="${H}" fill="url(#sky)"/>
<ellipse cx="640" cy="70" rx="330" ry="120" fill="url(#c0)" transform="rotate(-14 640 70)"/><ellipse cx="420" cy="190" rx="300" ry="80" fill="url(#c1)" transform="rotate(-10 420 190)"/><ellipse cx="770" cy="150" rx="190" ry="80" fill="url(#c2)" transform="rotate(-24 770 150)"/>
${stars(t)}
<g class="shoot" opacity="0"><path d="M430 22L486 -.4" stroke="url(#tail)" stroke-width="2" stroke-linecap="round"/></g>
${galaxy(t)}
${planet(t)}
${ridge(205, 13, 38, "url(#far)", t.rim, 0.35, "far", 3)}
${alien(t, 424, 26, 3, -19)}${alien(t, 372, 52, 2, -18.6)}
${ridge(226, 10, 46, "url(#mid)", t.rim, 0.45, "mid", 5)}
<g class="in front"><path d="M-10 262Q220 236 470 246T890 238V290H-10Z" fill="url(#ground)"/><path d="M-10 262Q220 236 470 246T890 238" fill="none" stroke="${t.rim}" stroke-width="1.600" opacity=".8"/>
${crater(t, 150, 264, 34)}${crater(t, 338, 257, 19)}${crater(t, 560, 266, 44)}${crater(t, 640, 253, 13)}${crater(t, 850, 266, 24)}
${flag(t)}${astronaut()}</g>
<g class="in name">${label(fredoka, NAME, 38, 118, 58, t.name)}</g>
<g class="in role">${label(poppins, ROLE, 41, 152, 18, t.role)}</g>
</g>
</svg>
`;
}

for (const [name, theme] of Object.entries(THEMES)) {
  const svg = banner(theme);
  writeFileSync(join(OUT, `banner-${name}.svg`), svg);
  console.log(`banner-${name}.svg`, (svg.length / 1024).toFixed(0) + " KB");
}
