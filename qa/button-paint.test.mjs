/**
 * Regresión «botones siempre visibles» (2026-11-30). Copiar a qa/button-paint.test.mjs.
 *   node qa/button-paint.test.mjs
 *
 * Cubre los dos conflictos de cascada que dejaban ilegible la etiqueta de los botones:
 *  1. -webkit-text-fill-color / text-shadow heredados de los pies de modal (styles.css) ganaban a `color`.
 *  2. En tema oscuro, las reglas de hover/presionado claras tenían más especificidad que las oscuras.
 * No necesita navegador: lee styles/action-buttons.css y compara especificidad.
 */
import fs from "node:fs";
import assert from "node:assert/strict";

const cssPath = new URL("../styles/action-buttons.css", import.meta.url);
const css = fs.readFileSync(cssPath, "utf8").replace(/\r\n/g, "\n");
let checks = 0;
const ok = (cond, msg) => {
  assert.ok(cond, msg);
  checks += 1;
};

/* ── Lector mínimo de reglas (sin anidación CSS): devuelve { selector, body, index } ── */
function readRules(src) {
  const rules = [];
  let prelude = "";
  let preludeStart = 0;
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (ch === "/" && src[i + 1] === "*") {
      const end = src.indexOf("*/", i + 2);
      i = end < 0 ? src.length : end + 2;
      continue;
    }
    if (ch === '"' || ch === "'") {
      let j = i + 1;
      while (j < src.length && src[j] !== ch) j += src[j] === "\\" ? 2 : 1;
      prelude += src.slice(i, j + 1);
      i = j + 1;
      continue;
    }
    if (ch === "{") {
      const sel = prelude.trim();
      if (sel.startsWith("@")) {
        prelude = "";
        i += 1;
        continue;
      }
      let depth = 1;
      let j = i + 1;
      while (j < src.length && depth > 0) {
        if (src[j] === "/" && src[j + 1] === "*") {
          const end = src.indexOf("*/", j + 2);
          j = end < 0 ? src.length : end + 2;
          continue;
        }
        if (src[j] === "{") depth += 1;
        else if (src[j] === "}") depth -= 1;
        j += 1;
      }
      rules.push({ selector: sel, body: src.slice(i + 1, j - 1), index: preludeStart });
      prelude = "";
      i = j;
      preludeStart = i;
      continue;
    }
    if (ch === "}" || ch === ";") {
      prelude = "";
      i += 1;
      preludeStart = i;
      continue;
    }
    if (prelude === "") preludeStart = i;
    prelude += ch;
    i += 1;
  }
  return rules;
}

/* ── Especificidad [a, b, c] ── */
function splitTop(list) {
  const parts = [];
  let depth = 0;
  let cur = "";
  for (const ch of list) {
    if (ch === "(" || ch === "[") depth += 1;
    if (ch === ")" || ch === "]") depth -= 1;
    if (ch === "," && depth === 0) {
      parts.push(cur);
      cur = "";
    } else cur += ch;
  }
  if (cur.trim()) parts.push(cur);
  return parts.map((p) => p.trim());
}
const ident = (s, i) => {
  while (i < s.length && /[\w-]/.test(s[i])) i += 1;
  return i;
};
const matchParen = (s, i) => {
  let depth = 0;
  for (let j = i; j < s.length; j += 1) {
    if (s[j] === "(") depth += 1;
    else if (s[j] === ")") {
      depth -= 1;
      if (depth === 0) return j;
    }
  }
  return s.length - 1;
};
const maxSpec = (a, b) => (cmp(a, b) >= 0 ? a : b);
function cmp(a, b) {
  for (let k = 0; k < 3; k += 1) if (a[k] !== b[k]) return a[k] - b[k];
  return 0;
}
function specificity(sel) {
  let a = 0;
  let b = 0;
  let c = 0;
  let i = 0;
  while (i < sel.length) {
    const ch = sel[i];
    if (ch === "#") {
      a += 1;
      i = ident(sel, i + 1);
    } else if (ch === ".") {
      b += 1;
      i = ident(sel, i + 1);
    } else if (ch === "[") {
      b += 1;
      const end = sel.indexOf("]", i);
      i = end < 0 ? sel.length : end + 1;
    } else if (ch === ":") {
      if (sel[i + 1] === ":") {
        c += 1;
        i = ident(sel, i + 2);
      } else {
        const start = i + 1;
        i = ident(sel, start);
        const name = sel.slice(start, i).toLowerCase();
        if (sel[i] === "(") {
          const end = matchParen(sel, i);
          const inner = sel.slice(i + 1, end);
          i = end + 1;
          if (name === "is" || name === "not" || name === "has") {
            const m = splitTop(inner).map(specificity).reduce(maxSpec, [0, 0, 0]);
            a += m[0];
            b += m[1];
            c += m[2];
          } else if (name !== "where") b += 1;
        } else b += 1;
      }
    } else if (/[a-zA-Z]/.test(ch)) {
      c += 1;
      i = ident(sel, i);
    } else i += 1;
  }
  return [a, b, c];
}

const rules = readRules(css);
ok(rules.length > 20, "se leyeron las reglas de action-buttons.css");
ok(rules.some((r) => r.selector === ".ab.ab"), "existe la regla base .ab.ab");

/* ── 1. El texto se pinta con `color`, nunca con un relleno heredado ── */
const paint = rules.find((r) => /^\.ab\.ab,\s*\.ab\.ab :is\(/.test(r.selector));
ok(paint, "existe la regla que fija el relleno del texto de .ab");
ok(/-webkit-text-fill-color:\s*currentColor\s*!important/i.test(paint.body), ".ab usa -webkit-text-fill-color: currentColor !important");
ok(/text-shadow:\s*none\s*!important/i.test(paint.body), ".ab anula la sombra de texto heredada");
ok(/module-panel-btn__label/.test(paint.selector), "las etiquetas heredadas (module-panel-btn__label) también se normalizan");
const inner = rules.find((r) => /^\.ab\.ab :is\(\.module-panel-btn__label/.test(r.selector));
ok(inner && /color:\s*inherit\s*!important/i.test(inner.body), "la etiqueta heredada hereda el color del botón");

/* ── 2. Tema oscuro: hover y presionado nunca pueden perder contra las reglas claras ── */
const setsProp = (r, prop) => new RegExp(`${prop}\\s*:`).test(r.body);
for (const variant of ["outline", "ghost", "soft"]) {
  for (const [state, token] of [["hover", ":hover"], ["pressed", ":active"]]) {
    const matching = rules.filter((r) => new RegExp(`\\.ab--${variant}:is\\(${token.replace(":", "\\:")}`).test(r.selector) && setsProp(r, "--ab-bg"));
    const light = [];
    const dark = [];
    for (const r of matching) {
      for (const s of splitTop(r.selector)) {
        if (!new RegExp(`\\.ab--${variant}:is\\(${token.replace(":", "\\:")}`).test(s)) continue;
        (/data-theme="dark"/.test(s) ? dark : light).push({ spec: specificity(s), index: r.index });
      }
    }
    ok(light.length > 0, `hay regla clara de ${state} para ${variant}`);
    ok(dark.length > 0, `hay regla oscura de ${state} para ${variant}`);
    const L = light.reduce((m, x) => (cmp(x.spec, m.spec) > 0 ? x : m));
    const D = dark.reduce((m, x) => (cmp(x.spec, m.spec) > 0 ? x : m));
    const wins = cmp(D.spec, L.spec) > 0 || (cmp(D.spec, L.spec) === 0 && D.index > L.index);
    ok(wins, `tema oscuro · ${variant} · ${state}: la regla oscura [${D.spec}] debe ganar a la clara [${L.spec}]`);
    const darkRule = matching.find((r) => /data-theme="dark"/.test(r.selector) && cmp(specificity(splitTop(r.selector).find((s) => /data-theme="dark"/.test(s))), D.spec) === 0);
    ok(darkRule && /--ab-fg:\s*#fff/i.test(darkRule.body), `tema oscuro · ${variant} · ${state}: el texto pasa a blanco sobre el fondo oscuro tintado`);
  }
}

/* ── 3. Aviso (ámbar) legible en contorno, fantasma, presionado y deshabilitado ── */
ok(rules.some((r) => /^\.ab\.ab--aviso:is\(\.ab--outline, \.ab--ghost\)/.test(r.selector) && /--ab-fg:\s*var\(--ab-ink\)/.test(r.body)), "aviso contorno/fantasma usa el tono oscuro --ab-ink");
ok(rules.some((r) => /^\.ab\.ab--aviso:is\(:disabled/.test(r.selector) && /color-mix\(in srgb, var\(--ab-ink\)/.test(r.body)), "aviso deshabilitado conserva lectura (tinte de --ab-ink)");

/* ── 4. Eliminar suave y raya bajo la «×» ── */
ok(rules.some((r) => /^\.ab\.ab--eliminar\.ab--soft$/.test(r.selector) && /--ab-fg:\s*var\(--ab-ca\)/.test(r.body)), "eliminar suave usa el tono profundo (contraste ≥ 4.5)");
ok(rules.some((r) => /modal-head--sr-only/.test(r.selector) && /border-bottom:\s*0\s*!important/.test(r.body)), "el encabezado oculto del modal de detalle no dibuja borde inferior");

/* ── 5. Sanidad: llaves balanceadas ── */
let depth = 0;
for (const ch of css.replace(/\/\*[\s\S]*?\*\//g, "")) {
  if (ch === "{") depth += 1;
  if (ch === "}") depth -= 1;
}
ok(depth === 0, "las llaves de action-buttons.css están balanceadas");

console.log(`button-paint.test.mjs: ${checks} comprobaciones OK`);
