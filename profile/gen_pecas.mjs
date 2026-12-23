// Gera todas as peças do README, menos o banner (esse é o gen_banner.mjs).
//
//   npm i opentype.js @fontsource/fredoka @fontsource/poppins simple-icons@11
//   node gen_pecas.mjs
//
// Cada peça sai em -dark.svg e -light.svg. O texto vira path porque um SVG dentro de <img>
// não carrega fontes da web. As fotos (fotos/) vão embutidas em base64 pelo mesmo motivo.
// Toda animação fica atrás de prefers-reduced-motion; parado, o desenho já está completo.
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = dirname(fileURLToPath(import.meta.url));
// NODE_BASE permite usar um node_modules que está em outra pasta.
const require = createRequire(join(process.env.NODE_BASE ?? OUT, "x.js"));
const opentype = require("opentype.js");
const icons = require("simple-icons");

const EMAIL = "nickolasmellodev@gmail.com";

const THEMES = {
  dark: { card: "#140424", border: "#43208a", title: "#ffffff", text: "#cbbbe8", accent: "#b48cff", tile: "#210a42", icon: "#c9adff", live: "#ffffff" },
  light: { card: "#ffffff", border: "#cdb6f5", title: "#1d0540", text: "#4f3a78", accent: "#5e17eb", tile: "#f3ebff", icon: "#5e17eb", live: "#5e17eb" },
};

// --- texto -------------------------------------------------------------------
function font(pkg, file) {
  const b = readFileSync(require.resolve(`@fontsource/${pkg}/files/${file}`));
  return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
}
const F = font("fredoka", "fredoka-latin-600-normal.woff");
const P = font("poppins", "poppins-latin-400-normal.woff");
const M = font("poppins", "poppins-latin-500-normal.woff");
const width = (f, s, size) => f.getAdvanceWidth(s, size);
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

function text(f, s, x, y, size, fill, max = Infinity) {
  if (width(f, s, size) > max) throw new Error(`Texto não cabe (${Math.ceil(width(f, s, size))} > ${max}): ${s}`);
  return `<path fill="${fill}" d="${f.getPath(s, x, y, size).toPathData(1)}"/>`;
}
function paragraph(f, s, x, y, size, fill, max, lead, maxLines) {
  const lines = [""];
  for (const w of s.split(" ")) {
    const next = lines.at(-1) ? `${lines.at(-1)} ${w}` : w;
    if (width(f, next, size) <= max) lines[lines.length - 1] = next; else lines.push(w);
  }
  if (lines.length > maxLines) throw new Error(`${lines.length} linhas (máx. ${maxLines}): ${s}`);
  return lines.map((l, i) => text(f, l, x, y + i * lead, size, fill, max)).join("");
}

// --- base --------------------------------------------------------------------
const CSS = `@media (prefers-reduced-motion:no-preference){.tw{animation:tw 2.4s ease-in-out infinite alternate}.bob{animation:bob 2.6s ease-in-out infinite alternate}.spin{animation:spin 40s linear infinite}.pulse{animation:pulse 2.2s ease-out infinite}.grow{animation:grow 3.4s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:bottom}.move{animation:move 6s cubic-bezier(.65,0,.35,1) infinite}.wag{animation:wag 1.6s ease-in-out infinite alternate}}
@keyframes tw{from{opacity:.25}}@keyframes bob{to{transform:translateY(-3px)}}@keyframes spin{to{transform:rotate(-360deg)}}@keyframes pulse{from{transform:scale(1);opacity:.7}to{transform:scale(2.6);opacity:0}}@keyframes grow{from{transform:scaleY(.72)}}@keyframes move{0%,25%{transform:none}50%,75%{transform:translate(76px,0)}to{transform:none}}@keyframes wag{from{transform:rotate(-5deg)}to{transform:rotate(5deg)}}`;

const DEFS = `<linearGradient id="sky" x2="1" y2="1"><stop stop-color="#0f001a"/><stop offset=".55" stop-color="#2a0a63"/><stop offset="1" stop-color="#5e17eb"/></linearGradient><linearGradient id="lilac" x2="0" y2="1"><stop stop-color="#d9c4ff"/><stop offset="1" stop-color="#8c52ff"/></linearGradient>`;

const svg = (w, h, title, body, defs = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img">
<title>${esc(title)}</title><style>${CSS}</style><defs>${DEFS}${defs}</defs>
${body}
</svg>
`;
function save(name, w, h, title, draw, defs) {
  for (const [theme, t] of Object.entries(THEMES)) writeFileSync(join(OUT, `${name}-${theme}.svg`), svg(w, h, title, draw(t), defs));
  console.log(name);
}
const frame = (t, w, h) => `<rect x=".75" y=".75" width="${w - 1.5}" height="${h - 1.5}" rx="12" fill="${t.card}" stroke="${t.border}" stroke-width="1.5"/>`;
const outline = (t, w, h) => `<rect x=".75" y=".75" width="${w - 1.5}" height="${h - 1.5}" rx="12" fill="none" stroke="${t.border}" stroke-width="1.5"/>`;
const arrow = (x, y, c) => `<path d="M${x} ${y + 9}L${x + 9} ${y}M${x + 2} ${y}H${x + 9}V${y + 7}" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
const brand = (key, x, y, size, c) => `<path transform="translate(${x} ${y}) scale(${size / 24})" fill="${c}" d="${icons[key].path}"/>`;
const photo = (name) => `data:image/webp;base64,${readFileSync(join(OUT, "fotos", `${name}.webp`)).toString("base64")}`;

let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const stars = (w, h, count) => Array.from({ length: count }, (_, i) =>
  `<circle${i % 3 ? "" : ` class="tw" style="animation-delay:${-(i % 7) * 0.6}s"`} cx="${(rnd() * w).toFixed(1)}" cy="${(rnd() * h).toFixed(1)}" r="${(0.6 + rnd() * 0.9).toFixed(1)}" fill="#fff" opacity="${(0.4 + rnd() * 0.5).toFixed(1)}"/>`).join("");

// --- ícones desenhados (caixa de 40x40, traço na cor recebida) ------------------
const line = (c, d, w = 2.4) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const ICON = {
  helmet: (c) => `${line(c, "M7 21a13 13 0 0 1 26 0v3a9 9 0 0 1-9 9h-8a9 9 0 0 1-9-9Z")}<rect x="12" y="15" width="16" height="11" rx="5.500" fill="${c}"/>${line("#ffffff", "M16 19.500h3", 1.8)}`,
  flag: (c) => `${line(c, "M12 7V31M5 34q15-6 30 0")}<path d="M12 7H31l-5 6 5 6H12Z" fill="${c}"/>`,
  rocket: (c) => `<g transform="rotate(38 20 20)"><path d="M20 3q8 7 8 17v7H12v-7Q12 10 20 3Z" fill="${c}"/><circle cx="20" cy="16" r="3.400" fill="#fff"/><path d="M12 19l-5 7v4l5-3ZM28 19l5 7v4l-5-3Z" fill="${c}" opacity=".6"/><path class="tw" d="M16 29h8l-4 9Z" fill="#c04dff"/></g>`,
  satellite: (c) => `<g transform="rotate(-38 20 20)"><rect x="14.500" y="12" width="11" height="16" rx="2.500" fill="${c}"/>${line(c, "M2 15h8v10H2ZM30 15h8v10h-8ZM10 20h4.500M25.500 20H30M6 15v10M34 15v10", 2)}</g>`,
  galaxy: (c) => `<circle cx="20" cy="20" r="10" fill="${c}"/><path d="M11.500 24.500C4 29 1 32 2.500 34 5 37 16 31 25 23.500S38 8 36.500 5.500C35 3.500 31 5 26.500 8" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/><circle class="tw" cx="6" cy="9" r="1.800" fill="${c}"/><circle class="tw" style="animation-delay:-1.2s" cx="34" cy="31" r="1.800" fill="${c}"/>`,
  signal: (c) => `${line(c, "M20 21V35M13 35h14")}<circle cx="20" cy="18" r="3.500" fill="${c}"/><g class="tw">${line(c, "M13 25a10 10 0 0 1 0-14M27 25a10 10 0 0 0 0-14")}</g>${line(c, "M8 30a17 17 0 0 1 0-24M32 30a17 17 0 0 0 0-24", 2)}`,
  target: (c) => `<circle cx="20" cy="20" r="14" fill="none" stroke="${c}" stroke-width="2.4"/><circle cx="20" cy="20" r="7.500" fill="none" stroke="${c}" stroke-width="2.4"/><circle class="tw" cx="20" cy="20" r="2.600" fill="${c}"/>${line(c, "M20 2v6M20 32v6M2 20h6M32 20h6")}`,
  code: (c) => `${line(c, "M12 11L3 20l9 9M28 11l9 9-9 9", 3)}${line(c, "M23 8l-6 24", 3)}`,
  cap: (c) => `<path d="M20 8L38 16 20 24 2 16Z" fill="${c}"/>${line(c, "M9 20.500V28q11 7 22 0V20.500M36 17v10")}`,
  chip: (c) => `<rect x="9" y="9" width="22" height="22" rx="4" fill="none" stroke="${c}" stroke-width="2.4"/><rect x="15" y="15" width="10" height="10" rx="2" fill="${c}"/>${line(c, "M15 9V3M25 9V3M15 37V31M25 37V31M9 15H3M9 25H3M37 15H31M37 25H31")}`,
  stack: (c) => `<path d="M20 4L37 12.500 20 21 3 12.500Z" fill="${c}"/>${line(c, "M4 20l16 8 16-8M4 27.500l16 8 16-8")}`,
  mail: (c) => `<rect x="4" y="9" width="32" height="23" rx="4" fill="none" stroke="${c}" stroke-width="2.4"/>${line(c, "M5 12l15 11L35 12")}`,
  globe: (c) => `<circle cx="20" cy="20" r="15" fill="none" stroke="${c}" stroke-width="2.4"/>${line(c, "M5 20h30M20 5q-9 7-9 15t9 15q9-7 9-15T20 5Z")}`,
};
const icon = (name, x, y, size, c) => `<g transform="translate(${x} ${y}) scale(${size / 40})">${ICON[name](c)}</g>`;

// --- 1. botões -----------------------------------------------------------------
for (const [file, label, draw] of [
  ["portfolio", "Portfólio", (c) => icon("globe", 17, 14, 20, c)],
  ["linkedin", "LinkedIn", (c) => brand("siLinkedin", 18, 15, 18, c)],
  ["email", "E-mail", (c) => icon("mail", 17, 14, 20, c)],
  ["instagram", "Nebula", (c) => brand("siInstagram", 18, 15, 18, c)],
]) save(`link-${file}`, 203, 48, label, (t) => frame(t, 203, 48) + `<rect x="9" y="6" width="36" height="36" rx="9" fill="${t.tile}"/>` + draw(t.icon) + text(M, label, 56, 29.5, 15.5, t.title) + arrow(177, 19.5, t.accent));

// --- 2. títulos de seção ---------------------------------------------------------
[["sobre", "Sobre", "helmet"], ["clientes", "Clientes reais", "flag"], ["projetos", "Projetos", "rocket"], ["stack", "Stack", "satellite"], ["nebula", "Nebula e formação", "galaxy"], ["contato", "Contato", "signal"]].forEach(([file, name, ic], i) => {
  const pre = `Missão 0${i + 1}:`;
  save(`secao-${file}`, 412, 44, `${pre} ${name}`, (t) => `<g class="bob">${icon(ic, 2, 5, 34, t.accent)}</g>` + text(F, pre, 48, 31, 25, t.accent) + text(F, name, 48 + width(F, pre + " ", 25), 31, 25, t.title, 410 - 48 - width(F, pre + " ", 25)));
});

// --- 3. cards de informação -------------------------------------------------------
function info(file, kicker, title, sub, art, link) {
  save(`info-${file}`, 412, 112, `${kicker}: ${title}. ${sub}`, (t) => `${frame(t, 412, 112)}<g clip-path="url(#left)"><rect width="96" height="112" fill="url(#sky)"/>${stars(96, 112, 14)}${art}</g>${outline(t, 412, 112)}`
    + text(M, kicker, 116, 35, 13.5, t.accent) + text(F, title, 116, 62, 20, t.title, 280) + text(P, sub, 116, 86, 13.5, t.text, 280) + (link ? arrow(384, 20, t.accent) : ""),
  `<clipPath id="left"><path d="M12 0H96V112H12A12 12 0 0 1 0 100V12A12 12 0 0 1 12 0Z"/></clipPath>`);
}
const big = (name) => icon(name, 24, 32, 48, "url(#lilac)").replaceAll("url(#lilac)", "#cdb2ff");
info("objetivo", "Objetivo", "Dev full-stack júnior", "Primeira vaga, região de São Paulo", big("target"));
info("foco", "Foco", "Back-end com C#/.NET", "E front-end com React", big("code"));
info("nebula", "Fundador desde 2025", "Nebula", "Estúdio de design e desenvolvimento", `<image href="${photo("nebula")}" x="15" y="23" width="66" height="66"/>`, true);
info("faculdade", "2025 a 2028", "Ciência da Computação", "UNISAGRADO, 5 bootcamps concluídos", big("cap"));
info("itera", "2026", "Full Stack, Itera360", "580 horas de formação", big("stack"));
info("etec", "2021 a 2023", "Técnico em Sistemas", "Desenvolvimento de Sistemas, ETEC", big("chip"));
info("email", "E-mail", "Vamos conversar?", EMAIL, big("mail"), true);
info("linkedin", "LinkedIn", "Me encontre por lá", "linkedin.com/in/nickolasmello", brand("siLinkedin", 29, 37, 38, "#cdb2ff"), true);

// --- 4. clientes -----------------------------------------------------------------
function client(file, name, type, desc, stack, url) {
  const w = 412, h = 404;
  save(`cliente-${file}`, w, h, `${name}. ${desc}`, (t) => {
    const pw = width(M, "No ar", 12.5) + 36;
    return `${frame(t, w, h)}<g clip-path="url(#top)"><rect width="${w}" height="216" fill="url(#sky)"/><image href="${photo(file)}" width="${w}" height="216" preserveAspectRatio="xMidYMid slice"/></g>`
      + `<rect x="${w - pw - 14}" y="14" width="${pw}" height="26" rx="13" fill="#0f001a" opacity=".82"/><g transform="translate(${w - pw + 1} 27)"><circle class="pulse" r="4" fill="#8c52ff" opacity=".5"/><circle r="4" fill="#b48cff"/></g>${text(M, "No ar", w - pw + 11, 31.500, 12.5, "#ffffff")}`
      + outline(t, w, h)
      + text(M, type, 22, 247, 13, t.accent, 368) + text(F, name, 22, 276, 24, t.title, 368)
      + paragraph(P, desc, 22, 302, 14, t.text, 368, 21, 2)
      + text(M, stack, 22, 353, 12.5, t.accent, 368)
      + text(M, url, 22, 382, 13.5, t.title, 340) + arrow(26 + width(M, url, 13.5) + 4, 372.5, t.accent);
  }, `<clipPath id="top"><path d="M0 216V12A12 12 0 0 1 12 0H400A12 12 0 0 1 412 12V216Z"/></clipPath>`);
}
client("zero14", "Grupo Zero 14", "Site e painel administrativo", "O grupo atualiza agenda, fotos e clipes sozinho. O site gerou mais contatos para eles.", "React · TypeScript · .NET 9 · PostgreSQL · Docker", "grupozero14.com.br");
client("guerra", "Guerra Arquitetura", "Portfólio e painel administrativo", "Portfólio do estúdio, com painel para o arquiteto publicar projetos e galerias sozinho.", "React · TypeScript · .NET 9 · PostgreSQL · Cloudinary", "guerraarq.com.br");
client("eletrofranca", "Eletrofrança", "Site institucional", "Manutenção elétrica residencial, com raio 3D na abertura e orçamento pelo WhatsApp.", "HTML · CSS · JavaScript · GSAP · Three.js", "eletro-franca.vercel.app");
client("trevo", "Trevo Veículos", "Meu primeiro site vendido", "Vitrine de seminovos para uma loja de carros, com filtro e contato direto pelo WhatsApp.", "HTML · CSS · JavaScript", "trevoveiculosmacatuba.com");

// --- 5. projetos -----------------------------------------------------------------
const spiral = (r0, r1) => Array.from({ length: 24 }, (_, i) => { const r = r0 + (i / 23) * (r1 - r0), a = (i / 23) * 3.6; return `${i ? "L" : "M"}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; }).join("");
const ART = {
  // Barras de vendas crescendo dentro de um redemoinho
  vortex: `<g transform="translate(136 66) scale(1 .52)"><g class="spin">${[0, 120, 240].map((a) => `<path transform="rotate(${a})" d="${spiral(20, 112)}" fill="none" stroke="#8c52ff" stroke-width="9" stroke-linecap="round" opacity=".5"/><path transform="rotate(${a + 50})" d="${spiral(30, 104)}" fill="none" stroke="#d9c4ff" stroke-width="2.500" stroke-linecap="round" opacity=".5"/>`).join("")}</g></g>`
    + [[94, 26], [114, 42], [134, 34], [154, 58], [174, 72]].map(([x, h], i) => `<rect class="grow" style="animation-delay:${-i * 0.7}s" x="${x}" y="${106 - h}" width="13" height="${h}" rx="3.500" fill="${i === 4 ? "#ffffff" : "url(#lilac)"}"/>`).join("") + `<path d="M84 107H197" stroke="#d9c4ff" stroke-width="2" stroke-linecap="round"/>`,
  // Quadro kanban com um cartão trocando de coluna
  tarefa360: [22, 98, 174].map((x, i) => `<rect x="${x}" y="20" width="68" height="94" rx="8" fill="#0f001a" opacity=".5"/><rect x="${x + 9}" y="29" width="${[26, 34, 22][i]}" height="4" rx="2" fill="#b48cff"/>`).join("")
    + [[30, 41], [106, 67], [182, 41]].map(([x, y], i) => `<rect x="${x}" y="${y}" width="52" height="21" rx="5" fill="${i === 2 ? "#5e17eb" : "#4a22a8"}"/>${i === 2 ? line("#fff", `M${x + 9} ${y + 11}l4 4 7-8`, 2.2) : `<rect x="${x + 8}" y="${y + 7}" width="30" height="3" rx="1.500" fill="#d9c4ff"/><rect x="${x + 8}" y="${y + 12.500}" width="20" height="3" rx="1.500" fill="#d9c4ff" opacity=".6"/>`}`).join("")
    + `<g class="move"><rect x="30" y="93" width="52" height="17" rx="5" fill="#ffffff"/><rect x="38" y="99.500" width="26" height="4" rx="2" fill="#8c52ff"/></g>`,
  // Pata-planeta com anel
  mytcc: `<g transform="translate(136 66)"><path d="M-74 6A74 17 0 0 1 74 6" fill="none" stroke="#b48cff" stroke-width="4" opacity=".5" transform="rotate(-12)"/><g class="wag"><path d="M0 0C15 0 29 15 27 28 25 39 11 35 0 35S-25 39-27 28C-29 15-15 0 0 0Z" fill="url(#lilac)"/><ellipse cx="-30" cy="-4" rx="9" ry="12.500" transform="rotate(-24 -30 -4)" fill="url(#lilac)"/><ellipse cx="-12" cy="-22" rx="9.500" ry="14" transform="rotate(-7 -12 -22)" fill="url(#lilac)"/><ellipse cx="12" cy="-22" rx="9.500" ry="14" transform="rotate(7 12 -22)" fill="url(#lilac)"/><ellipse cx="30" cy="-4" rx="9" ry="12.500" transform="rotate(24 30 -4)" fill="url(#lilac)"/></g><path d="M-74 6A74 17 0 0 0 74 6" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" transform="rotate(-12)"/></g>`,
};
function project(file, name, type, desc, stack) {
  const w = 273, h = 312;
  save(`projeto-${file}`, w, h, `${name}. ${desc}`, (t) => `${frame(t, w, h)}<g clip-path="url(#top)"><rect width="${w}" height="132" fill="url(#sky)"/>${stars(w, 132, 26)}${ART[file]}</g>${outline(t, w, h)}`
    + text(M, type, 20, 161, 12.5, t.accent, 233) + text(F, name, 20, 188, 22, t.title, 200) + arrow(244, 174, t.accent)
    + paragraph(P, desc, 20, 212, 13.5, t.text, 235, 20, 4) + text(M, stack, 20, 294, 12, t.accent, 235),
  `<clipPath id="top"><path d="M0 132V12A12 12 0 0 1 12 0H261A12 12 0 0 1 273 12V132Z"/></clipPath>`);
}
project("vortex", "Vortex", "TCC Itera360, individual", "Gestão comercial com vendas, estoque e relatórios com IA. Fiz tudo do zero, em 5 camadas.", ".NET 9 · SQL Server · React 19");
project("tarefa360", "Tarefa360", "TCC Itera360, em equipe", "Gestão de tarefas com Scrum. Eu fiz o back-end: API, login com JWT, 2FA e CAPTCHA.", "C# · .NET · Dapper · JWT");
project("mytcc", "MyTcc", "TCC da ETEC", "Adoção de animais. Fiz o desenvolvimento completo: API, front-end e banco de dados.", "Java · Spring Boot · React");

// --- 6. stack ---------------------------------------------------------------------
function stack(file, name, items) {
  const w = 412, h = 142, gap = 10, tw = (w - 36 - gap * (items.length - 1)) / items.length;
  save(`stack-${file}`, w, h, `${name}: ${items.map((i) => i[1]).join(", ")}`, (t) => frame(t, w, h) + text(F, name, 20, 32, 17, t.title)
    + items.map(([key, label], i) => {
      const x = 18 + i * (tw + gap);
      return `<rect x="${x}" y="46" width="${tw}" height="80" rx="10" fill="${t.tile}"/>${brand(key, x + tw / 2 - 14, 59, 28, t.icon)}${text(M, label, x + tw / 2 - width(M, label, 12.5) / 2, 112, 12.5, t.title, tw - 4)}`;
    }).join(""));
}
stack("backend", "Back-end", [["siCsharp", "C#"], ["siDotnet", ".NET 9"], ["siOpenjdk", "Java"], ["siPython", "Python"]]);
stack("frontend", "Front-end", [["siReact", "React"], ["siTypescript", "TypeScript"], ["siJavascript", "JavaScript"], ["siTailwindcss", "Tailwind"]]);
stack("dados", "Dados", [["siPostgresql", "PostgreSQL"], ["siMicrosoftsqlserver", "SQL Server"], ["siPowerbi", "Power BI"]]);
stack("ferramentas", "Ferramentas", [["siDocker", "Docker"], ["siGit", "Git"], ["siGithub", "GitHub"]]);
