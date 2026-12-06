// Generates assets/lum-utilities.css
// Same class names as FLumera's Lum-utilities.css, but every length is in rem,
// so spacing scales together with the root font-size above 1920px.
//
//   node tools/build-utilities.mjs
//
// Rules:
//   - 1 step = 0.25rem (= 4px while the root is 16px)
//   - @media queries stay in px on purpose: rem inside a media query always means
//     the browser default (16px), never the scaled root, so px is clearer.
//   - 4xl / 5xl only get layout utilities (display, flex, grid, cols, text-align).
//     Above 1920 spacing already scales by itself; those two prefixes exist only
//     so a grid can ADD columns on very wide screens.

import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const OUT = join(here, '..', 'assets', 'lum-utilities.css');

// key -> px (copied from FLumera so the class names mean the same thing)
const SCALE = [
  ['0', 0], ['0.5', 2], ['1', 4], ['1.5', 6], ['2', 8], ['2.5', 10], ['3', 12],
  ['3.5', 14], ['4', 16], ['5', 20], ['6', 24], ['7', 28], ['8', 32], ['9', 36],
  ['10', 40], ['11', 44], ['12', 48], ['14', 56], ['16', 64], ['20', 80],
  ['24', 96], ['28', 112], ['32', 128], ['40', 160], ['48', 192], ['56', 224],
  ['64', 256],
];

const SPACING = [
  ['gap', 'gap'], ['gap-x', 'column-gap'], ['gap-y', 'row-gap'],
  ['p', 'padding'], ['px', 'padding-inline'], ['py', 'padding-block'],
  ['pt', 'padding-block-start'], ['pb', 'padding-block-end'],
  ['ps', 'padding-inline-start'], ['pe', 'padding-inline-end'],
  ['m', 'margin'], ['mx', 'margin-inline'], ['my', 'margin-block'],
  ['mt', 'margin-block-start'], ['mb', 'margin-block-end'],
  ['ms', 'margin-inline-start'], ['me', 'margin-inline-end'],
];

const LAYOUT = [
  ['block', 'display:block'], ['inline-block', 'display:inline-block'],
  ['flex', 'display:flex'], ['inline-flex', 'display:inline-flex'],
  ['grid', 'display:grid'], ['inline-grid', 'display:inline-grid'],
  ['contents', 'display:contents'], ['hidden', 'display:none'],
  ['flex-row', 'flex-direction:row'], ['flex-col', 'flex-direction:column'],
  ['flex-row-reverse', 'flex-direction:row-reverse'],
  ['flex-col-reverse', 'flex-direction:column-reverse'],
  ['flex-col-reveres', 'flex-direction:column-reverse'], // old FLumera typo, kept as alias
  ['flex-wrap', 'flex-wrap:wrap'], ['flex-nowrap', 'flex-wrap:nowrap'],
  ['flex-1', 'flex:1 1 0%'], ['flex-auto', 'flex:1 1 auto'], ['flex-none', 'flex:none'],
  ['grow', 'flex-grow:1'], ['grow-0', 'flex-grow:0'],
  ['shrink', 'flex-shrink:1'], ['shrink-0', 'flex-shrink:0'],
  ['items-start', 'align-items:flex-start'], ['items-end', 'align-items:flex-end'],
  ['items-center', 'align-items:center'], ['items-baseline', 'align-items:baseline'],
  ['items-stretch', 'align-items:stretch'],
  ['justify-start', 'justify-content:flex-start'], ['justify-end', 'justify-content:flex-end'],
  ['justify-center', 'justify-content:center'], ['justify-between', 'justify-content:space-between'],
  ['justify-around', 'justify-content:space-around'], ['justify-evenly', 'justify-content:space-evenly'],
  ['self-auto', 'align-self:auto'], ['self-start', 'align-self:flex-start'],
  ['self-end', 'align-self:flex-end'], ['self-center', 'align-self:center'],
  ['self-stretch', 'align-self:stretch'],
  ['text-start', 'text-align:start'], ['text-center', 'text-align:center'], ['text-end', 'text-align:end'],
];
for (let i = 1; i <= 12; i++) LAYOUT.push([`grid-cols-${i}`, `grid-template-columns:repeat(${i},minmax(0,1fr))`]);
for (let i = 1; i <= 12; i++) LAYOUT.push([`col-span-${i}`, `grid-column:span ${i}/span ${i}`]);
LAYOUT.push(['col-span-full', 'grid-column:1/-1']);

const SIZING = [
  ['mx-auto', 'margin-inline:auto'], ['ms-auto', 'margin-inline-start:auto'], ['me-auto', 'margin-inline-end:auto'],
  ['w-full', 'inline-size:100%'], ['w-auto', 'inline-size:auto'], ['w-fit', 'inline-size:fit-content'],
  ['w-screen', 'inline-size:100vw'], ['w-min', 'inline-size:min-content'], ['w-max', 'inline-size:max-content'],
  ['h-full', 'block-size:100%'], ['h-auto', 'block-size:auto'], ['h-screen', 'block-size:100vh'],
  ['min-w-0', 'min-inline-size:0'], ['min-h-0', 'min-block-size:0'], ['max-w-full', 'max-inline-size:100%'],
];

// prefix, min-width px, full set?
const BREAKPOINTS = [
  ['xs', 400, true], ['sm', 520, true], ['md', 768, true], ['lg', 1024, true],
  ['xl', 1280, true], ['2xl', 1536, true], ['3xl', 1800, true],
  ['4xl', 2200, false], ['5xl', 2700, false],
];

const rem = px => (px === 0 ? '0' : `${+(px / 16).toFixed(4)}rem`);
const esc = s => s.replace(/\./g, '\\.');
// a class can't start with a digit in a selector: "2xl:" -> "\32 xl\:"
const prefix = p => (p ? (/^\d/.test(p) ? `\\3${p[0]} ${p.slice(1)}\\:` : `${p}\\:`) : '');

function spacingRules(p) {
  const out = [];
  for (const [key, px] of SCALE)
    for (const [cls, prop] of SPACING) out.push(`.${prefix(p)}${cls}-${esc(key)}{${prop}:${rem(px)}}`);
  return out;
}
const simple = (list, p) => list.map(([cls, decl]) => `.${prefix(p)}${cls}{${decl}}`);

const header = `/* ==========================================================================
   lum-utilities.css  —  GENERATED by tools/build-utilities.mjs, do not edit by hand.
   Same classes as FLumera (gap-4, md:flex, 2xl:px-6, p-0.5 ...) but in rem,
   so they scale with the root font-size above the 1920 design width.

   Breakpoints (min-width, mobile-first):
     xs 400  sm 520  md 768  lg 1024  xl 1280  2xl 1536  3xl 1800
     4xl 2200  5xl 2700   ← layout only (display / flex / grid-cols / col-span)
   In HTML write 2xl: / 4xl: normally; here the leading digit is escaped.
   ========================================================================== */
`;

let css = header + '\n/* ---------- base (no prefix) ---------- */\n';
css += [...spacingRules(''), ...simple(SIZING, ''), ...simple(LAYOUT, '')].join('\n') + '\n';

for (const [p, min, full] of BREAKPOINTS) {
  const rules = full
    ? [...spacingRules(p), ...simple(SIZING, p), ...simple(LAYOUT, p)]
    : simple(LAYOUT, p);
  css += `\n/* ---------- ${p}: min-width ${min}px${full ? '' : ' (layout only)'} ---------- */\n`;
  css += `@media (min-width: ${min}px) {\n${rules.map(r => '  ' + r).join('\n')}\n}\n`;
}

writeFileSync(OUT, css);
console.log(`wrote ${OUT} (${(css.length / 1024).toFixed(1)} KB)`);
