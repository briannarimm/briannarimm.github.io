// Equation Workbench. Kept out of index.html so that Jekyll does not read double braces as Liquid.
// MathJax reads this setting when it loads, so the page loads MathJax after this file.
window.MathJax = {
  tex: { packages: { '[+]': ['ams'] } },
  svg: { fontCache: 'local' },
  startup: {
    typeset: false,
    ready() {
      MathJax.startup.defaultReady();
      MathJax.startup.promise.then(() => { window.__mjReady = true; if (window.__onMathJax) window.__onMathJax(); });
    }
  }
};

function LOGIC_ENGINE() {
'use strict';
/* ---------- formula helpers ---------- */
const BIN = { and: 1, or: 1, imp: 1, iff: 1, xor: 1, nand: 1, nor: 1 };
const isBin = (f) => BIN[f.k] === 1;
const isQ = (f) => f.k === 'all' || f.k === 'ex';
const isUn = (f) => f.k === 'not' || f.k === 'O' || f.k === 'P' || f.k === 'F';
const NOT = (a) => ({ k: 'not', a });
const B2 = (k, a, b) => ({ k, a, b });
const TOP = { k: 'top' }, BOT = { k: 'bot' };
function E(msg) { const e = new Error(msg); e.friendly = true; return e; }
function tkey(t) { return t.k === 'fn' ? t.n + '(' + t.args.map(tkey).join(',') + ')' : (t.k === 'var' ? '?' : '') + t.n; }
function key(f) {
  switch (f.k) {
    case 'atom': return f.args.length ? f.p + '(' + f.args.map(tkey).join(',') + ')' : f.p;
    case 'eq': return '(' + tkey(f.a) + '=' + tkey(f.b) + ')';
    case 'top': return '⊤';
    case 'bot': return '⊥';
    case 'not': case 'O': case 'P': case 'F': return f.k + '[' + key(f.a) + ']';
    case 'all': case 'ex': return f.k + ' ' + f.v + '[' + key(f.a) + ']';
    default: return f.k + '[' + key(f.a) + ',' + key(f.b) + ']';
  }
}
const same = (a, b) => key(a) === key(b);
function size(f) { return isBin(f) ? 1 + size(f.a) + size(f.b) : (f.a ? 1 + size(f.a) : 1); }
function freeVars(f, b, out) {
  b = b || new Set(); out = out || new Set();
  const tv = (t) => { if (t.k === 'var' && !b.has(t.n)) out.add(t.n); else if (t.k === 'fn') t.args.forEach(tv); };
  switch (f.k) {
    case 'atom': f.args.forEach(tv); break;
    case 'eq': tv(f.a); tv(f.b); break;
    case 'top': case 'bot': break;
    case 'all': case 'ex': { const nb = new Set(b); nb.add(f.v); freeVars(f.a, nb, out); break; }
    default: freeVars(f.a, b, out); if (f.b) freeVars(f.b, b, out);
  }
  return out;
}
function allNames(f, out) {
  out = out || new Set();
  const tv = (t) => { out.add(t.n); if (t.k === 'fn') t.args.forEach(tv); };
  switch (f.k) {
    case 'atom': f.args.forEach(tv); break;
    case 'eq': tv(f.a); tv(f.b); break;
    case 'top': case 'bot': break;
    case 'all': case 'ex': out.add(f.v); allNames(f.a, out); break;
    default: allNames(f.a, out); if (f.b) allNames(f.b, out);
  }
  return out;
}
function freshVar(base, used) {
  for (const c of ['x', 'y', 'z', 'u', 'v', 'w']) if (!used.has(c)) return c;
  let k = 1; while (used.has(base + '_' + k)) k++;
  return base + '_' + k;
}
function substT(t, v, r) { if (t.k === 'var' && t.n === v) return r; if (t.k === 'fn') return { k: 'fn', n: t.n, s: t.s, args: t.args.map((x) => substT(x, v, r)) }; return t; }
function subst(f, v, r) {
  switch (f.k) {
    case 'atom': return { k: 'atom', p: f.p, args: f.args.map((x) => substT(x, v, r)) };
    case 'eq': return { k: 'eq', a: substT(f.a, v, r), b: substT(f.b, v, r) };
    case 'top': case 'bot': return f;
    case 'all': case 'ex': {
      if (f.v === v) return f;
      if (r.k === 'var' && r.n === f.v) {
        const nv = freshVar(f.v, allNames(f).add(r.n).add(v));
        return { k: f.k, v: nv, a: subst(subst(f.a, f.v, { k: 'var', n: nv }), v, r) };
      }
      return { k: f.k, v: f.v, a: subst(f.a, v, r) };
    }
    default: return f.b ? B2(f.k, subst(f.a, v, r), subst(f.b, v, r)) : { k: f.k, a: subst(f.a, v, r) };
  }
}

/* ---------- parser (tokens come from the editor) ---------- */
const STARTS = { not: 1, O: 1, P: 1, F: 1, all: 1, ex: 1, nex: 1, top: 1, bot: 1, lp: 1, id: 1 };
function parseFormula(toks) {
  let p = 0;
  const peek = () => toks[p];
  const at = (i) => toks[i];
  const isT = (t, k) => !!t && t.t === k;
  const desc = (t) => t ? (t.text || t.t) : 'the end';
  const bind = (b, v) => { const s = new Set(b); s.add(v); return s; };
  const formula = (b) => iff(b);
  function iff(b) { let l = imp(b); while (isT(peek(), 'iff')) { p++; l = B2('iff', l, imp(b)); } return l; }
  function imp(b) { const l = xor(b); if (isT(peek(), 'imp')) { p++; return B2('imp', l, imp(b)); } return l; }
  function xor(b) { let l = or(b); while (isT(peek(), 'xor')) { p++; l = B2('xor', l, or(b)); } return l; }
  function or(b) { let l = and(b); while (isT(peek(), 'or') || isT(peek(), 'nor')) { const k = toks[p++].t; l = B2(k, l, and(b)); } return l; }
  function and(b) { let l = unary(b); while (isT(peek(), 'and') || isT(peek(), 'nand')) { const k = toks[p++].t; l = B2(k, l, unary(b)); } return l; }
  function body(b) { if (isT(peek(), 'dot')) { p++; return formula(b); } return unary(b); }
  function unary(b) {
    const t = peek();
    if (!t) throw E('The formula stops too early. Something is missing at the end.');
    switch (t.t) {
      case 'not': p++; return NOT(unary(b));
      case 'O': case 'P': case 'F': p++; return { k: t.t, a: unary(b) };
      case 'top': p++; return TOP;
      case 'bot': p++; return BOT;
      case 'all': case 'ex': case 'nex': {
        p++;
        const v = peek();
        if (!isT(v, 'id') || v.upper) throw E('A quantifier needs a lowercase variable right after it, as in ∀x or ∃y.');
        p++;
        const q = { k: t.t === 'all' ? 'all' : 'ex', v: v.name, a: body(bind(b, v.name)) };
        return t.t === 'nex' ? NOT(q) : q;
      }
      case 'lp': {
        const t1 = at(p + 1), t2 = at(p + 2), t3 = at(p + 3);
        if (isT(t1, 'id') && !t1.upper && isT(t2, 'rp') && t3 && STARTS[t3.t]) { p += 3; return { k: 'all', v: t1.name, a: body(bind(b, t1.name)) }; }
        if (t1 && (t1.t === 'ex' || t1.t === 'all') && isT(t2, 'id') && !t2.upper && isT(t3, 'rp')) { p += 4; return { k: t1.t, v: t2.name, a: body(bind(b, t2.name)) }; }
        p++;
        const f = formula(b);
        if (!isT(peek(), 'rp')) throw E(peek() ? 'Expected a closing bracket before “' + desc(peek()) + '”.' : 'A bracket is opened but never closed.');
        p++;
        return f;
      }
      case 'id': return atom(b);
      case 'rp': throw E('A closing bracket appears where a statement should be. Something is missing before it.');
      default: throw E('“' + desc(t) + '” appears where a statement should start. Something is missing before it.');
    }
  }
  function term(b) {
    const t = peek();
    if (!isT(t, 'id') || t.upper) throw E('Expected a name or variable (lowercase) here, but found “' + desc(t) + '”.');
    p++;
    return b.has(t.name) ? { k: 'var', n: t.name } : { k: 'const', n: t.name };
  }
  function termList(i) {
    let j = i + 1;
    const ok = (t) => isT(t, 'id') && !t.upper;
    if (!ok(at(j))) return false;
    j++;
    while (isT(at(j), 'comma')) { j++; if (!ok(at(j))) return false; j++; }
    return isT(at(j), 'rp');
  }
  function atom(b) {
    const t = peek();
    const nx = at(p + 1);
    if (!t.upper && !(isT(nx, 'lp') && termList(p + 1))) {
      if (isT(nx, 'eq') || isT(nx, 'neq')) { const l = term(b); p++; const r = term(b); const e = { k: 'eq', a: l, b: r }; return nx.t === 'neq' ? NOT(e) : e; }
      if (b.has(t.name)) throw E('The variable ' + t.name + ' stands alone as a statement. Put it after a predicate, as in P' + t.name + '.');
      p++;
      return { k: 'atom', p: t.name, args: [] };
    }
    p++;
    const args = [];
    if (isT(peek(), 'lp') && termList(p)) {
      p++;
      args.push(term(b));
      while (isT(peek(), 'comma')) { p++; args.push(term(b)); }
      p++;
    } else {
      while (isT(peek(), 'id') && !peek().upper && !(isT(at(p + 1), 'eq') || isT(at(p + 1), 'neq'))) args.push(term(b));
    }
    return { k: 'atom', p: t.name, args };
  }
  const f = formula(new Set());
  if (p < toks.length) {
    const t = toks[p];
    if (t.t === 'rp') throw E('There is an extra closing bracket.');
    throw E('Two statements sit side by side near “' + desc(t) + '”. Join them with a connective such as ∧ or →.');
  }
  return f;
}
function parseTop(toks) {
  const bad = toks.find((t) => t.t === 'bad');
  if (bad) throw E('“' + bad.text + '” has no meaning in logic.');
  let depth = 0;
  const seps = [];
  toks.forEach((t, i) => {
    if (t.t === 'lp') depth++;
    else if (t.t === 'rp') depth--;
    else if (depth === 0 && (t.t === 'sep' || t.t === 'eqsep')) seps.push(i);
  });
  if (seps.length > 1) throw E('Use one ⊢ (or ∴, or ⊣⊢) at most.');
  const split = (arr) => {
    const parts = [[]];
    let d = 0;
    for (const t of arr) {
      if (t.t === 'lp') d++;
      else if (t.t === 'rp') d--;
      if (d === 0 && t.t === 'comma') { parts.push([]); continue; }
      parts[parts.length - 1].push(t);
    }
    return parts;
  };
  const one = (arr) => { if (!arr.length) throw E('A formula is empty. Check the commas and the ⊢.'); return parseFormula(arr); };
  if (seps.length === 1) {
    const s = toks[seps[0]];
    const L = toks.slice(0, seps[0]), R = toks.slice(seps[0] + 1);
    if (s.t === 'eqsep') return { kind: 'equiv', a: one(L), b: one(R) };
    if (split(R).length !== 1) throw E('An argument has one conclusion after the ⊢ or ∴.');
    return { kind: 'argument', premises: L.length ? split(L).map(one) : [], conclusion: one(R) };
  }
  const parts = split(toks);
  if (parts.length === 1) return { kind: 'single', f: one(parts[0]) };
  return { kind: 'set', fs: parts.map(one) };
}
function info(fs) {
  const I = { preds: new Map(), props: new Set(), consts: new Set(), quant: false, deon: false, eq: false, errors: [] };
  const term = (t) => { if (t.k === 'const') I.consts.add(t.n); else if (t.k === 'fn') t.args.forEach(term); };
  const walk = (f) => {
    switch (f.k) {
      case 'atom':
        if (f.args.length) {
          const a = I.preds.get(f.p);
          if (a !== undefined && a !== f.args.length) I.errors.push(f.p + ' is used with ' + a + ' and with ' + f.args.length + ' places.');
          I.preds.set(f.p, f.args.length);
          f.args.forEach(term);
        } else I.props.add(f.p);
        break;
      case 'eq': I.eq = true; term(f.a); term(f.b); break;
      case 'all': case 'ex': I.quant = true; walk(f.a); break;
      case 'O': case 'P': case 'F': I.deon = true; walk(f.a); break;
      case 'top': case 'bot': break;
      default: walk(f.a); if (f.b) walk(f.b);
    }
  };
  fs.forEach(walk);
  for (const p of I.props) if (I.preds.has(p)) I.errors.push(p + ' is used both as a sentence and as a predicate.');
  for (const c of I.consts) if (I.props.has(c)) I.errors.push(c + ' is used both as a sentence and as a name.');
  return I;
}

/* ---------- names and printing ---------- */
const SUBD = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉', a: 'ₐ', e: 'ₑ', h: 'ₕ', i: 'ᵢ', j: 'ⱼ', k: 'ₖ', l: 'ₗ', m: 'ₘ', n: 'ₙ', o: 'ₒ', p: 'ₚ', r: 'ᵣ', s: 'ₛ', t: 'ₜ', u: 'ᵤ', v: 'ᵥ', x: 'ₓ' };
const GREEK = 'alpha α beta β gamma γ delta δ epsilon ϵ varepsilon ε zeta ζ eta η theta θ vartheta ϑ iota ι kappa κ lambda λ mu μ nu ν xi ξ pi π rho ρ sigma σ tau τ upsilon υ phi ϕ varphi φ chi χ psi ψ omega ω Gamma Γ Delta Δ Theta Θ Lambda Λ Xi Ξ Pi Π Sigma Σ Upsilon Υ Phi Φ Psi Ψ Omega Ω'.split(' ');
const GREEK_TEX = {};
for (let i = 0; i < GREEK.length; i += 2) GREEK_TEX[GREEK[i + 1]] = '\\' + GREEK[i];
const splitName = (n) => { const i = n.indexOf('_'); return i < 0 ? [n, ''] : [n.slice(0, i), n.slice(i + 1)]; };
function nameU(n) {
  const [b, s] = splitName(n);
  if (!s) return b;
  let o = '';
  for (const c of s) { if (SUBD[c] === undefined) return b + '_' + s; o += SUBD[c]; }
  return b + o;
}
const short = (n) => Array.from(splitName(n)[0].replace(/′/g, '')).length === 1;
function nameTex(n) {
  let [b, s] = splitName(n);
  let primes = '';
  while (b.endsWith('′')) { primes += "'"; b = b.slice(0, -1); }
  const core = GREEK_TEX[b] || (Array.from(b).length === 1 ? b : '\\text{' + b + '}');
  return core + primes + (s ? '_{' + s + '}' : '');
}
const SYM_U = {
  modern: { not: '¬', and: ' ∧ ', or: ' ∨ ', imp: ' → ', iff: ' ↔ ', xor: ' ⊕ ', nand: ' ↑ ', nor: ' ↓ ' },
  textbook: { not: '~', and: ' · ', or: ' ∨ ', imp: ' ⊃ ', iff: ' ≡ ', xor: ' ⊕ ', nand: ' ↑ ', nor: ' ↓ ' }
};
const SYM_T = {
  modern: { not: '\\neg ', and: ' \\wedge ', or: ' \\vee ', imp: ' \\to ', iff: ' \\leftrightarrow ', xor: ' \\oplus ', nand: ' \\uparrow ', nor: ' \\downarrow ' },
  textbook: { not: '\\sim ', and: ' \\cdot ', or: ' \\vee ', imp: ' \\supset ', iff: ' \\equiv ', xor: ' \\oplus ', nand: ' \\uparrow ', nor: ' \\downarrow ' }
};
const DEON_U = { O: '𝖮', P: '𝖯', F: '𝖥' };
function childParens(c, parent) { if (!isBin(c)) return false; if (parent.k === 'and' || parent.k === 'or') return c.k !== parent.k; return true; }
function fmt(f, st, tex) {
  const tb = st === 'textbook';
  const S = (tex ? SYM_T : SYM_U)[tb ? 'textbook' : 'modern'];
  const nm = tex ? nameTex : nameU;
  const P = (s) => tex ? '\\left(' + s + '\\right)' : '(' + s + ')';
  const term = (t) => t.k === 'fn' ? nm(t.n) + P(t.args.map(term).join(', ')) : nm(t.n);
  const atom = (f) => {
    if (!f.args.length) return nm(f.p);
    if (short(f.p) && f.args.every((t) => t.k !== 'fn' && short(t.n))) return nm(f.p) + f.args.map(term).join(tex ? ' ' : '');
    return nm(f.p) + P(f.args.map(term).join(', '));
  };
  function g(f) {
    switch (f.k) {
      case 'atom': return atom(f);
      case 'eq': return term(f.a) + ' = ' + term(f.b);
      case 'top': return tex ? '\\top' : '⊤';
      case 'bot': return tex ? '\\bot' : '⊥';
      case 'not':
        if (f.a.k === 'eq') return term(f.a.a) + (tex ? ' \\neq ' : ' ≠ ') + term(f.a.b);
        return S.not + (isBin(f.a) ? P(g(f.a)) : g(f.a));
      case 'O': case 'P': case 'F': {
        const op = tex ? '\\mathsf{' + f.k + '}' : DEON_U[f.k];
        return op + (isBin(f.a) ? P(g(f.a)) : ' ' + g(f.a));
      }
      case 'all': case 'ex': {
        let head;
        if (tb) head = '(' + (f.k === 'ex' ? (tex ? '\\exists ' : '∃') : '') + nm(f.v) + ')';
        else head = (f.k === 'all' ? (tex ? '\\forall ' : '∀') : (tex ? '\\exists ' : '∃')) + nm(f.v);
        if (isBin(f.a)) return head + P(g(f.a));
        if (tb) return head + g(f.a);
        if (isQ(f.a)) return head + (tex ? ' ' : '') + g(f.a);
        return head + (tex ? '\\, ' : ' ') + g(f.a);
      }
      default: {
        const l = childParens(f.a, f) ? P(g(f.a)) : g(f.a);
        const r = childParens(f.b, f) ? P(g(f.b)) : g(f.b);
        return l + S[f.k] + r;
      }
    }
  }
  return g(f);
}
const show = (f, st) => fmt(f, st, false);
const tex = (f, st) => fmt(f, st, true);
const SLOTS = ['x', 'y', 'z', 'w', 'u', 'v'];
function english(f, legend, opts) {
  const L = legend || {};
  const termE = (t) => t.k === 'fn' ? nameU(t.n) + '(' + t.args.map(termE).join(', ') + ')' : (t.k === 'const' && L[t.n] ? L[t.n].trim() : nameU(t.n));
  const atomE = (f) => {
    const m = (L[f.p] || '').trim();
    if (!f.args.length) return m || nameU(f.p);
    const args = f.args.map(termE);
    if (m) {
      if (/\b[xyzwuv]\b/.test(m)) return m.replace(/\b([xyzwuv])\b/g, (s) => { const i = SLOTS.indexOf(s); return i < args.length ? args[i] : s; });
      if (args.length === 1) return args[0] + ' ' + m;
      if (args.length === 2) return args[0] + ' ' + m + ' ' + args[1];
      return m + ' (' + args.join(', ') + ')';
    }
    return nameU(f.p) + '(' + args.join(', ') + ')';
  };
  const br = (c) => isBin(c) ? '[' + g(c) + ']' : g(c);
  const br2 = (c, par) => childParens(c, par) ? '[' + g(c) + ']' : g(c);
  function g(f) {
    switch (f.k) {
      case 'atom': return atomE(f);
      case 'eq': return termE(f.a) + ' is the same as ' + termE(f.b);
      case 'top': return 'something that is always true';
      case 'bot': return 'something impossible';
      case 'not': if (f.a.k === 'eq') return termE(f.a.a) + ' is not the same as ' + termE(f.a.b); return 'it is not the case that ' + br(f.a);
      case 'O': return 'it is obligatory that ' + br(f.a);
      case 'P': return 'it is permitted that ' + br(f.a);
      case 'F': return 'it is forbidden that ' + br(f.a);
      case 'all': return 'for every ' + nameU(f.v) + ', ' + br(f.a);
      case 'ex': return 'there is at least one ' + nameU(f.v) + ' such that ' + br(f.a);
      case 'and': return br2(f.a, f) + ' and ' + br2(f.b, f);
      case 'or': return br2(f.a, f) + ' or ' + br2(f.b, f);
      case 'imp': return 'if ' + br(f.a) + ', then ' + br(f.b);
      case 'iff': return br(f.a) + ' if and only if ' + br(f.b);
      case 'xor': return 'either ' + br(f.a) + ' or ' + br(f.b) + ', but not both';
      case 'nand': return 'not both ' + br(f.a) + ' and ' + br(f.b);
      case 'nor': return 'neither ' + br(f.a) + ' nor ' + br(f.b);
    }
    return '?';
  }
  const s = g(f);
  if (opts && opts.raw) return s;
  return s.charAt(0).toUpperCase() + s.slice(1) + '.';
}

/* ---------- truth tables ---------- */
function groundAtoms(fs) {
  const seen = new Map();
  const walk = (f) => {
    if (f.k === 'atom') { const k = key(f); if (!seen.has(k)) seen.set(k, f); }
    else if (isBin(f)) { walk(f.a); walk(f.b); }
    else if (f.a) walk(f.a);
  };
  fs.forEach(walk);
  return [...seen.values()];
}
function evalP(f, val) {
  switch (f.k) {
    case 'atom': return !!val[key(f)];
    case 'top': return true;
    case 'bot': return false;
    case 'not': return !evalP(f.a, val);
    case 'and': return evalP(f.a, val) && evalP(f.b, val);
    case 'or': return evalP(f.a, val) || evalP(f.b, val);
    case 'imp': return !evalP(f.a, val) || evalP(f.b, val);
    case 'iff': return evalP(f.a, val) === evalP(f.b, val);
    case 'xor': return evalP(f.a, val) !== evalP(f.b, val);
    case 'nand': return !(evalP(f.a, val) && evalP(f.b, val));
    case 'nor': return !(evalP(f.a, val) || evalP(f.b, val));
  }
  throw E('This formula needs more than a truth table.');
}
function subformulas(f) {
  const out = [], seen = new Set();
  (function w(g) {
    if (g.k === 'atom' || g.k === 'top' || g.k === 'bot') return;
    if (isBin(g)) { w(g.a); w(g.b); } else if (g.a) w(g.a);
    const k = key(g);
    if (!seen.has(k)) { seen.add(k); out.push(g); }
  })(f);
  return out;
}

/* ---------- rewriting with named laws ---------- */
const AND = (a, b) => B2('and', a, b), OR = (a, b) => B2('or', a, b), IMP = (a, b) => B2('imp', a, b), IFF = (a, b) => B2('iff', a, b);
function flat(f, k, out) { out = out || []; if (f.k === k) { flat(f.a, k, out); flat(f.b, k, out); } else out.push(f); return out; }
function build(k, xs) { return xs.reduce((acc, x) => acc ? B2(k, acc, x) : x, null); }
const negOf = (x) => x.k === 'not' ? x.a : NOT(x);
const R = (name, fn) => ({ name, fn });
const NNF = [
  R('Material implication', (f) => f.k === 'imp' ? OR(NOT(f.a), f.b) : null),
  R('Material equivalence', (f) => f.k === 'iff' ? AND(IMP(f.a, f.b), IMP(f.b, f.a)) : null),
  R('Definition of exclusive or', (f) => f.k === 'xor' ? AND(OR(f.a, f.b), NOT(AND(f.a, f.b))) : null),
  R('Definition of nand', (f) => f.k === 'nand' ? NOT(AND(f.a, f.b)) : null),
  R('Definition of nor', (f) => f.k === 'nor' ? NOT(OR(f.a, f.b)) : null),
  R('Prohibition as duty not to', (f) => f.k === 'F' ? { k: 'O', a: NOT(f.a) } : null),
  R('Double negation', (f) => f.k === 'not' && f.a.k === 'not' ? f.a.a : null),
  R("De Morgan's law", (f) => f.k === 'not' && f.a.k === 'and' ? OR(NOT(f.a.a), NOT(f.a.b)) : (f.k === 'not' && f.a.k === 'or' ? AND(NOT(f.a.a), NOT(f.a.b)) : null)),
  R('Quantifier negation', (f) => f.k === 'not' && isQ(f.a) ? { k: f.a.k === 'all' ? 'ex' : 'all', v: f.a.v, a: NOT(f.a.a) } : null),
  R('Deontic duality', (f) => f.k === 'not' && (f.a.k === 'O' || f.a.k === 'P') ? { k: f.a.k === 'O' ? 'P' : 'O', a: NOT(f.a.a) } : null),
  R('Negated constant', (f) => f.k === 'not' && f.a.k === 'top' ? BOT : (f.k === 'not' && f.a.k === 'bot' ? TOP : null))
];
const DIST_OR = [R('Distribution', (f) => {
  if (f.k !== 'or') return null;
  if (f.b.k === 'and') return AND(OR(f.a, f.b.a), OR(f.a, f.b.b));
  if (f.a.k === 'and') return AND(OR(f.a.a, f.b), OR(f.a.b, f.b));
  return null;
})];
const DIST_AND = [R('Distribution', (f) => {
  if (f.k !== 'and') return null;
  if (f.b.k === 'or') return OR(AND(f.a, f.b.a), AND(f.a, f.b.b));
  if (f.a.k === 'or') return OR(AND(f.a.a, f.b), AND(f.a.b, f.b));
  return null;
})];
const SIMP = [
  R('Double negation', (f) => f.k === 'not' && f.a.k === 'not' ? f.a.a : null),
  R('Negated constant', (f) => f.k === 'not' && f.a.k === 'top' ? BOT : (f.k === 'not' && f.a.k === 'bot' ? TOP : null)),
  R('Simplify', (f) => {
    if (f.k !== 'and' && f.k !== 'or') return null;
    const xs = flat(f, f.k);
    const zero = f.k === 'and' ? 'bot' : 'top', unit = f.k === 'and' ? 'top' : 'bot';
    if (xs.some((x) => x.k === zero)) return [{ k: zero }, 'Domination'];
    if (xs.some((x) => x.k === unit)) { const ys = xs.filter((x) => x.k !== unit); return [ys.length ? build(f.k, ys) : { k: unit }, 'Identity']; }
    const ks = xs.map(key);
    for (let i = 0; i < xs.length; i++) for (let j = 0; j < xs.length; j++) if (i !== j && ks[j] === key(negOf(xs[i]))) return [{ k: zero }, f.k === 'and' ? 'Contradiction (A and not A)' : 'Excluded middle (A or not A)'];
    const uniq = xs.filter((x, i) => ks.indexOf(ks[i]) === i);
    if (uniq.length < xs.length) return [build(f.k, uniq), 'Idempotence'];
    const other = f.k === 'and' ? 'or' : 'and';
    for (let i = 0; i < xs.length; i++) {
      if (xs[i].k !== other) continue;
      const inner = flat(xs[i], other).map(key);
      if (ks.some((kk, j) => j !== i && inner.includes(kk))) return [build(f.k, xs.filter((_, j) => j !== i)), 'Absorption'];
    }
    return null;
  }),
  R('Conditional with a constant', (f) => {
    if (f.k !== 'imp') return null;
    if (f.a.k === 'top') return f.b;
    if (f.a.k === 'bot' || f.b.k === 'top') return TOP;
    if (f.b.k === 'bot') return NOT(f.a);
    if (same(f.a, f.b)) return [TOP, 'Self-implication'];
    return null;
  }),
  R('Self-equivalence', (f) => f.k === 'iff' && same(f.a, f.b) ? TOP : null),
  R('Vacuous quantifier', (f) => isQ(f) && !freeVars(f.a).has(f.v) ? f.a : null),
  R('Deontic constants (no impossible duties)', (f) => {
    if (f.k === 'O' || f.k === 'P') { if (f.a.k === 'top') return TOP; if (f.a.k === 'bot') return BOT; }
    if (f.k === 'F') { if (f.a.k === 'top') return BOT; if (f.a.k === 'bot') return TOP; }
    return null;
  })
];
const PRENEX = [R('Quantifier extraction', (f) => {
  if (f.k !== 'and' && f.k !== 'or') return null;
  for (const side of ['a', 'b']) {
    const q = f[side], other = f[side === 'a' ? 'b' : 'a'];
    if (!isQ(q)) continue;
    if (freeVars(other).has(q.v)) {
      const nv = freshVar(q.v, allNames(f));
      const ren = { k: q.k, v: nv, a: subst(q.a, q.v, { k: 'var', n: nv }) };
      return [side === 'a' ? B2(f.k, ren, f.b) : B2(f.k, f.a, ren), 'Rename bound variable'];
    }
    return { k: q.k, v: q.v, a: side === 'a' ? B2(f.k, q.a, other) : B2(f.k, other, q.a) };
  }
  return null;
})];
function rw(f, rules) {
  for (const r of rules) {
    const o = r.fn(f);
    if (o) return Array.isArray(o) ? { f: o[0], rule: o[1] } : { f: o, rule: r.name };
  }
  if (isBin(f)) {
    let c = rw(f.a, rules); if (c) return { f: B2(f.k, c.f, f.b), rule: c.rule };
    c = rw(f.b, rules); if (c) return { f: B2(f.k, f.a, c.f), rule: c.rule };
    return null;
  }
  if (isUn(f)) { const c = rw(f.a, rules); return c ? { f: { k: f.k, a: c.f }, rule: c.rule } : null; }
  if (isQ(f)) { const c = rw(f.a, rules); return c ? { f: { k: f.k, v: f.v, a: c.f }, rule: c.rule } : null; }
  return null;
}
const MODES = {
  nnf: [NNF], cnf: [NNF, DIST_OR, SIMP], dnf: [NNF, DIST_AND, SIMP], simp: [SIMP], prenex: [NNF, PRENEX]
};
function normalize(f, mode) {
  const steps = [];
  let cur = f;
  for (const rules of MODES[mode]) {
    for (;;) {
      if (steps.length >= 160) return { steps, f: cur, stopped: 'steps' };
      const r = rw(cur, rules);
      if (!r) break;
      cur = r.f;
      steps.push({ rule: r.rule, f: cur });
      if (size(cur) > 500) return { steps, f: cur, stopped: 'size' };
    }
  }
  return { steps, f: cur };
}
function findApply(f, fn) {
  const o = fn(f);
  if (o) return o;
  if (isBin(f)) { let c = findApply(f.a, fn); if (c) return B2(f.k, c, f.b); c = findApply(f.b, fn); if (c) return B2(f.k, f.a, c); }
  else if (isUn(f)) { const c = findApply(f.a, fn); if (c) return { k: f.k, a: c }; }
  else if (isQ(f)) { const c = findApply(f.a, fn); if (c) return { k: f.k, v: f.v, a: c }; }
  return null;
}
const LAWS = [
  R('Transposition (contraposition)', (f) => f.k === 'imp' ? IMP(NOT(f.b), NOT(f.a)) : null),
  R('Material implication', (f) => f.k === 'imp' ? OR(NOT(f.a), f.b) : (f.k === 'or' && f.a.k === 'not' ? IMP(f.a.a, f.b) : null)),
  R('Exportation', (f) => f.k === 'imp' && f.a.k === 'and' ? IMP(f.a.a, IMP(f.a.b, f.b)) : (f.k === 'imp' && f.b.k === 'imp' ? IMP(AND(f.a, f.b.a), f.b.b) : null)),
  R('Material equivalence', (f) => f.k === 'iff' ? AND(IMP(f.a, f.b), IMP(f.b, f.a)) : (f.k === 'and' && f.a.k === 'imp' && f.b.k === 'imp' && same(f.a.a, f.b.b) && same(f.a.b, f.b.a) ? IFF(f.a.a, f.a.b) : null)),
  R("De Morgan's law", (f) => {
    if (f.k === 'not' && f.a.k === 'and') return OR(NOT(f.a.a), NOT(f.a.b));
    if (f.k === 'not' && f.a.k === 'or') return AND(NOT(f.a.a), NOT(f.a.b));
    if (f.k === 'or' && f.a.k === 'not' && f.b.k === 'not') return NOT(AND(f.a.a, f.b.a));
    if (f.k === 'and' && f.a.k === 'not' && f.b.k === 'not') return NOT(OR(f.a.a, f.b.a));
    return null;
  }),
  R('Double negation', (f) => f.k === 'not' && f.a.k === 'not' ? f.a.a : null),
  R('Negated conditional', (f) => f.k === 'not' && f.a.k === 'imp' ? AND(f.a.a, NOT(f.a.b)) : null),
  R('Commutation', (f) => (f.k === 'and' || f.k === 'or' || f.k === 'iff') && !same(f.a, f.b) ? B2(f.k, f.b, f.a) : null),
  R('Distribution', (f) => {
    if (f.k === 'and' && f.b.k === 'or') return OR(AND(f.a, f.b.a), AND(f.a, f.b.b));
    if (f.k === 'or' && f.b.k === 'and') return AND(OR(f.a, f.b.a), OR(f.a, f.b.b));
    return null;
  }),
  R('Quantifier negation', (f) => {
    if (f.k === 'not' && isQ(f.a)) return { k: f.a.k === 'all' ? 'ex' : 'all', v: f.a.v, a: NOT(f.a.a) };
    if (isQ(f) && f.a.k === 'not') return NOT({ k: f.k === 'all' ? 'ex' : 'all', v: f.v, a: f.a.a });
    return null;
  }),
  R('Quantifier distribution', (f) => (f.k === 'all' && f.a.k === 'and') || (f.k === 'ex' && f.a.k === 'or') ? B2(f.a.k, { k: f.k, v: f.v, a: f.a.a }, { k: f.k, v: f.v, a: f.a.b }) : null),
  R('Deontic duality', (f) => {
    if (f.k === 'not' && (f.a.k === 'O' || f.a.k === 'P')) return { k: f.a.k === 'O' ? 'P' : 'O', a: NOT(f.a.a) };
    if (f.k === 'O' || f.k === 'P') return NOT({ k: f.k === 'O' ? 'P' : 'O', a: NOT(f.a) });
    return null;
  }),
  R('Prohibition', (f) => f.k === 'F' ? { k: 'O', a: NOT(f.a) } : (f.k === 'O' && f.a.k === 'not' ? { k: 'F', a: f.a.a } : null)),
  R('Prohibition as no permission', (f) => f.k === 'F' ? NOT({ k: 'P', a: f.a }) : (f.k === 'not' && f.a.k === 'P' ? { k: 'F', a: f.a.a } : null))
];
function laws(f) {
  const out = [];
  for (const L of LAWS) { const r = findApply(f, L.fn); if (r && !same(r, f)) out.push({ name: L.name, f: r }); }
  return out;
}

/* ---------- named argument forms ---------- */
const MV = (n) => ({ k: 'atom', p: '#' + n, args: [] });
const A_ = MV('A'), B_ = MV('B'), C_ = MV('C'), D_ = MV('D');
const FORMS = [
  ['Modus ponens', true, [IMP(A_, B_), A_], B_],
  ['Modus tollens', true, [IMP(A_, B_), NOT(B_)], NOT(A_)],
  ['Hypothetical syllogism', true, [IMP(A_, B_), IMP(B_, C_)], IMP(A_, C_)],
  ['Disjunctive syllogism', true, [OR(A_, B_), NOT(A_)], B_],
  ['Disjunctive syllogism', true, [OR(A_, B_), NOT(B_)], A_],
  ['Constructive dilemma', true, [IMP(A_, B_), IMP(C_, D_), OR(A_, C_)], OR(B_, D_)],
  ['Constructive dilemma', true, [AND(IMP(A_, B_), IMP(C_, D_)), OR(A_, C_)], OR(B_, D_)],
  ['Destructive dilemma', true, [IMP(A_, B_), IMP(C_, D_), OR(NOT(B_), NOT(D_))], OR(NOT(A_), NOT(C_))],
  ['Simplification', true, [AND(A_, B_)], A_],
  ['Simplification', true, [AND(A_, B_)], B_],
  ['Conjunction', true, [A_, B_], AND(A_, B_)],
  ['Addition', true, [A_], OR(A_, B_)],
  ['Deontic detachment', true, [{ k: 'O', a: IMP(A_, B_) }, { k: 'O', a: A_ }], { k: 'O', a: B_ }],
  ['Fallacy: affirming the consequent', false, [IMP(A_, B_), B_], A_],
  ['Fallacy: denying the antecedent', false, [IMP(A_, B_), NOT(A_)], NOT(B_)],
  ['Fallacy: affirming a disjunct', false, [OR(A_, B_), A_], NOT(B_)],
  ['Fallacy: converting a conditional', false, [IMP(A_, B_)], IMP(B_, A_)],
  ['Fallacy: inverting a conditional', false, [IMP(A_, B_)], IMP(NOT(A_), NOT(B_))],
  ['Detaching a duty from a conditional duty (not valid in standard deontic logic)', false, [{ k: 'O', a: IMP(A_, B_) }, A_], { k: 'O', a: B_ }]
];
function match(pat, f, env) {
  if (pat.k === 'atom' && pat.p[0] === '#') { const b = env[pat.p]; if (b) return same(b, f); env[pat.p] = f; return true; }
  if (pat.k !== f.k) return false;
  if (isBin(pat)) return match(pat.a, f.a, env) && match(pat.b, f.b, env);
  if (isUn(pat)) return match(pat.a, f.a, env);
  return same(pat, f);
}
function perms(a) { if (a.length <= 1) return [a]; const out = []; a.forEach((x, i) => perms(a.filter((_, j) => j !== i)).forEach((p) => out.push([x].concat(p)))); return out; }
function matchForm(prem, concl) {
  const hits = [];
  if (prem.length <= 4) {
    for (const [name, valid, ps, c] of FORMS) {
      if (ps.length !== prem.length) continue;
      for (const order of perms(prem)) {
        const env = {};
        if (ps.every((pp, i) => match(pp, order[i], env)) && match(c, concl, env)) { hits.push({ name, valid }); break; }
      }
    }
  }
  if (prem.length === 2) {
    for (const [u, other] of [[prem[0], prem[1]], [prem[1], prem[0]]]) {
      if (u.k !== 'all' || u.a.k !== 'imp') continue;
      for (const c of info([other]).consts) {
        const t = { k: 'const', n: c };
        if (same(subst(u.a.a, u.v, t), other) && same(subst(u.a.b, u.v, t), concl)) hits.push({ name: 'Universal instantiation, then modus ponens', valid: true });
        if (same(subst(u.a.b, u.v, t), other) && same(subst(u.a.a, u.v, t), concl)) hits.push({ name: 'Fallacy: affirming the consequent (with a universal rule)', valid: false });
      }
    }
  }
  return hits;
}

/* ---------- SAT solver: DPLL with two watched literals ---------- */
function solve(nv, clauses, deadline) {
  const val = new Int8Array(nv + 1);
  const W = new Array(2 * nv + 2);
  for (let i = 0; i < W.length; i++) W[i] = [];
  const wi = (l) => l > 0 ? 2 * l : -2 * l + 1;
  const lv = (l) => l > 0 ? val[l] : -val[-l];
  const cls = [], units = [];
  const occ = new Float64Array(nv + 1);
  for (const c0 of clauses) {
    const c = c0.length > 1 ? Array.from(new Set(c0)) : c0.slice();
    if (c.length > 1) { const s = new Set(c); if (c.some((l) => s.has(-l))) continue; }
    if (!c.length) return { sat: false };
    for (const l of c) occ[Math.abs(l)] += 1 / c.length;
    if (c.length === 1) { units.push(c[0]); continue; }
    W[wi(c[0])].push(cls.length); W[wi(c[1])].push(cls.length); cls.push(c);
  }
  const trail = [];
  let qh = 0;
  const set = (l) => { val[l > 0 ? l : -l] = l > 0 ? 1 : -1; trail.push(l); };
  for (const u of units) { const x = lv(u); if (x === -1) return { sat: false }; if (x === 0) set(u); }
  function prop() {
    while (qh < trail.length) {
      const fl = -trail[qh++];
      const ws = W[wi(fl)];
      let i = 0, j = 0;
      while (i < ws.length) {
        const ci = ws[i++], c = cls[ci];
        if (c[0] === fl) { c[0] = c[1]; c[1] = fl; }
        if (lv(c[0]) === 1) { ws[j++] = ci; continue; }
        let moved = false;
        for (let k = 2; k < c.length; k++) if (lv(c[k]) !== -1) { c[1] = c[k]; c[k] = fl; W[wi(c[1])].push(ci); moved = true; break; }
        if (moved) continue;
        ws[j++] = ci;
        if (lv(c[0]) === -1) { while (i < ws.length) ws[j++] = ws[i++]; ws.length = j; return false; }
        set(c[0]);
      }
      ws.length = j;
    }
    return true;
  }
  const order = [];
  for (let v = 1; v <= nv; v++) order.push(v);
  order.sort((a, b) => occ[b] - occ[a]);
  const decs = [];
  const undo = (to) => { while (trail.length > to) { const l = trail.pop(); val[l > 0 ? l : -l] = 0; } qh = to; };
  if (!prop()) return { sat: false };
  let steps = 0;
  for (;;) {
    if ((++steps & 255) === 0 && Date.now() > deadline) return { sat: null };
    let v = 0;
    for (let k = 0; k < order.length; k++) if (val[order[k]] === 0) { v = order[k]; break; }
    if (!v) return { sat: true, val };
    decs.push({ lit: -v, at: trail.length, flipped: false });
    set(-v);
    while (!prop()) {
      let d;
      for (;;) { d = decs.pop(); if (!d) return { sat: false }; undo(d.at); if (!d.flipped) break; }
      decs.push({ lit: -d.lit, at: d.at, flipped: true });
      set(-d.lit);
    }
  }
}
class Builder {
  constructor() { this.n = 0; this.cls = []; this.vars = new Map(); this.memo = new Map(); this.gates = 0; }
  v(k) { let id = this.vars.get(k); if (id === undefined) { id = ++this.n; this.vars.set(k, id); } return id; }
  not(x) { return x === true ? false : x === false ? true : -x; }
  and(xs) {
    const lits = [], seen = new Set();
    for (const x of xs) {
      if (x === false) return false;
      if (x === true) continue;
      if (seen.has(-x)) return false;
      if (!seen.has(x)) { seen.add(x); lits.push(x); }
    }
    if (!lits.length) return true;
    if (lits.length === 1) return lits[0];
    lits.sort((a, b) => a - b);
    const k = '&' + lits.join(',');
    let g = this.memo.get(k);
    if (g) return g;
    if (++this.gates > 250000) throw TOO_BIG;
    g = ++this.n;
    this.memo.set(k, g);
    for (const l of lits) this.cls.push([-g, l]);
    this.cls.push([g].concat(lits.map((l) => -l)));
    return g;
  }
  or(xs) { return this.not(this.and(xs.map((x) => this.not(x)))); }
  iff(a, b) {
    if (a === true) return b; if (a === false) return this.not(b);
    if (b === true) return a; if (b === false) return this.not(a);
    if (a === b) return true; if (a === -b) return false;
    const k = '=' + Math.min(a, b) + ',' + Math.max(a, b);
    let g = this.memo.get(k);
    if (g) return g;
    if (++this.gates > 250000) throw TOO_BIG;
    g = ++this.n;
    this.memo.set(k, g);
    this.cls.push([-g, -a, b], [-g, a, -b], [g, a, b], [g, -a, -b]);
    return g;
  }
}
const TOO_BIG = { tooBig: true };
// Connectives shared by every grounding; leaves(f, env, w) handles atoms, identity, quantifiers and duties.
function gate(B, f, env, w, leaf) {
  const g = (x) => gate(B, x, env, w, leaf);
  switch (f.k) {
    case 'top': return true;
    case 'bot': return false;
    case 'not': return B.not(g(f.a));
    case 'and': return B.and([g(f.a), g(f.b)]);
    case 'or': return B.or([g(f.a), g(f.b)]);
    case 'imp': return B.or([B.not(g(f.a)), g(f.b)]);
    case 'iff': return B.iff(g(f.a), g(f.b));
    case 'xor': return B.not(B.iff(g(f.a), g(f.b)));
    case 'nand': return B.not(B.and([g(f.a), g(f.b)]));
    case 'nor': return B.not(B.or([g(f.a), g(f.b)]));
  }
  return leaf(f, env, w);
}

/* propositional (and ground predicate) satisfiability: complete */
function propSat(fs, deadline) {
  const B = new Builder();
  const atoms = groundAtoms(fs);
  const leaf = (f) => B.v(key(f));
  for (const f of fs) {
    const r = gate(B, f, null, 0, leaf);
    if (r === false) return { status: 'unsat', method: 'prop', atoms: atoms.length };
    if (r !== true) B.cls.push([r]);
  }
  const r = solve(B.n, B.cls, deadline);
  if (r.sat === null) return { status: 'unknown', method: 'prop' };
  if (!r.sat) return { status: 'unsat', method: 'prop', atoms: atoms.length };
  return { status: 'sat', method: 'prop', atoms: atoms.length, model: { kind: 'prop', vals: atoms.map((a) => [a, B.vars.has(key(a)) ? r.val[B.vars.get(key(a))] === 1 : false]) } };
}

/* finite model search: n things, m deontic worlds */
function groundModel(fs, n, m, cmap, deon) {
  const B = new Builder();
  const D = [], Wd = [];
  for (let i = 0; i < n; i++) D.push(i);
  for (let i = 0; i < m; i++) Wd.push(i);
  const R = (w, v) => B.v('#R|' + w + '|' + v);
  const tv = (t, env) => t.k === 'var' ? env[t.n] : cmap[t.n];
  function leaf(f, env, w) {
    const g = (x, e, ww) => gate(B, x, e, ww, leaf);
    switch (f.k) {
      case 'atom': return B.v(f.p + '|' + (deon ? w : 0) + '|' + f.args.map((t) => tv(t, env)).join(','));
      case 'eq': return tv(f.a, env) === tv(f.b, env);
      case 'all': return B.and(D.map((d) => g(f.a, Object.assign({}, env, { [f.v]: d }), w)));
      case 'ex': return B.or(D.map((d) => g(f.a, Object.assign({}, env, { [f.v]: d }), w)));
      case 'O': return B.and(Wd.map((v) => B.or([B.not(R(w, v)), g(f.a, env, v)])));
      case 'P': return B.or(Wd.map((v) => B.and([R(w, v), g(f.a, env, v)])));
      case 'F': return B.and(Wd.map((v) => B.or([B.not(R(w, v)), B.not(g(f.a, env, v))])));
    }
    throw new Error('unknown node ' + f.k);
  }
  for (const f of fs) {
    const r = gate(B, f, {}, 0, leaf);
    if (r === false) return { unsat: true };
    if (r !== true) B.cls.push([r]);
  }
  if (deon) for (const w of Wd) B.cls.push(Wd.map((v) => R(w, v)));
  return B;
}
function rgs(k, n, cap) {
  const out = [], cur = [];
  (function rec(i, mx) {
    if (out.length >= cap) return;
    if (i === k) { out.push(cur.slice()); return; }
    for (let v = 0; v <= Math.min(mx + 1, n - 1); v++) { cur[i] = v; rec(i + 1, Math.max(mx, v)); }
  })(0, -1);
  return out;
}
function modelSearch(fs, I, sizes, deadline) {
  const consts = [...I.consts];
  let done = null;
  for (const [n, m] of sizes) {
    let complete = true;
    for (const arr of rgs(consts.length, n, 400)) {
      if (Date.now() > deadline) return { timeout: true, done };
      const cmap = {};
      consts.forEach((c, i) => { cmap[c] = arr[i]; });
      let B;
      try { B = groundModel(fs, n, m, cmap, I.deon); } catch (e) { if (e === TOO_BIG) { complete = false; break; } throw e; }
      if (B.unsat) continue;
      const r = solve(B.n, B.cls, deadline);
      if (r.sat === null) return { timeout: true, done };
      if (r.sat) return { model: extractModel(B, r.val, n, m, cmap, I) };
    }
    if (complete && (!done || n >= done[0])) done = [n, m];
  }
  return { exhausted: true, done };
}
function extractModel(B, val, n, m, cmap, I) {
  const facts = {}, R = [];
  for (const [k, id] of B.vars) {
    if (val[id] !== 1) continue;
    const parts = k.split('|');
    if (parts[0] === '#R') { R.push([+parts[1], +parts[2]]); continue; }
    (facts[parts[0]] = facts[parts[0]] || []).push([+parts[1], parts[2] === '' ? [] : parts[2].split(',').map(Number)]);
  }
  const preds = {};
  for (const [p, a] of I.preds) preds[p] = a;
  return { kind: 'fo', n, m: I.deon ? m : 1, deon: I.deon, consts: cmap, facts, R, preds, props: [...I.props] };
}

/* refutation prover: Skolemize, then ground over the Herbrand universe level by level */
function prove(fs, I, maxDepth, deadline) {
  const deon = I.deon;
  let wn = 0, uid = 0, skn = 0;
  const W0 = { k: 'const', n: '@w0', s: 'w' };
  function st(f, w) {
    switch (f.k) {
      case 'atom': return { k: 'atom', p: f.p, args: deon ? [w].concat(f.args) : f.args };
      case 'eq': case 'top': case 'bot': return f;
      case 'not': return NOT(st(f.a, w));
      case 'all': case 'ex': return { k: f.k, v: f.v, s: 'i', a: st(f.a, w) };
      case 'O': case 'P': case 'F': {
        const v = 'w#' + (wn++);
        const vt = { k: 'var', n: v };
        const acc = { k: 'atom', p: '#R', args: [w, vt] };
        const b = st(f.a, vt);
        if (f.k === 'O') return { k: 'all', v, s: 'w', a: IMP(acc, b) };
        if (f.k === 'F') return { k: 'all', v, s: 'w', a: IMP(acc, NOT(b)) };
        return { k: 'ex', v, s: 'w', a: AND(acc, b) };
      }
      default: return B2(f.k, st(f.a, w), st(f.b, w));
    }
  }
  const forms = fs.map((f) => st(f, W0));
  if (deon) forms.push({ k: 'all', v: 'w#a', s: 'w', a: { k: 'ex', v: 'w#b', s: 'w', a: { k: 'atom', p: '#R', args: [{ k: 'var', n: 'w#a' }, { k: 'var', n: 'w#b' }] } } });
  function nnf(f, neg) {
    switch (f.k) {
      case 'atom': case 'eq': return neg ? NOT(f) : f;
      case 'top': return neg ? BOT : TOP;
      case 'bot': return neg ? TOP : BOT;
      case 'not': return nnf(f.a, !neg);
      case 'and': return B2(neg ? 'or' : 'and', nnf(f.a, neg), nnf(f.b, neg));
      case 'or': return B2(neg ? 'and' : 'or', nnf(f.a, neg), nnf(f.b, neg));
      case 'imp': return neg ? AND(nnf(f.a, false), nnf(f.b, true)) : OR(nnf(f.a, true), nnf(f.b, false));
      case 'iff': return neg ? OR(AND(nnf(f.a, false), nnf(f.b, true)), AND(nnf(f.a, true), nnf(f.b, false))) : AND(OR(nnf(f.a, true), nnf(f.b, false)), OR(nnf(f.a, false), nnf(f.b, true)));
      case 'xor': return nnf(IFF(f.a, f.b), !neg);
      case 'nand': return nnf(AND(f.a, f.b), !neg);
      case 'nor': return nnf(OR(f.a, f.b), !neg);
      case 'all': case 'ex': return { k: (f.k === 'all') !== neg ? 'all' : 'ex', v: f.v, s: f.s || 'i', a: nnf(f.a, neg) };
    }
    throw new Error('nnf ' + f.k);
  }
  const fnSig = new Map();
  const subT = (t, env) => {
    if (t.k === 'var') return env[t.n] || t;
    if (t.k === 'fn') return { k: 'fn', n: t.n, s: t.s, args: t.args.map((x) => subT(x, env)) };
    if (t.k === 'const' && !t.s) return { k: 'const', n: t.n, s: 'i' };
    return t;
  };
  function sk(f, univ, env) {
    switch (f.k) {
      case 'atom': return { k: 'atom', p: f.p, args: f.args.map((t) => subT(t, env)) };
      case 'eq': return { k: 'eq', a: subT(f.a, env), b: subT(f.b, env) };
      case 'not': return NOT(sk(f.a, univ, env));
      case 'top': case 'bot': return f;
      case 'and': case 'or': return B2(f.k, sk(f.a, univ, env), sk(f.b, univ, env));
      case 'all': { const t = { k: 'var', n: 'V' + (uid++), s: f.s }; return sk(f.a, univ.concat([t]), Object.assign({}, env, { [f.v]: t })); }
      case 'ex': {
        const name = 'sk' + (skn++);
        const t = univ.length ? { k: 'fn', n: name, s: f.s, args: univ.slice() } : { k: 'const', n: name, s: f.s };
        fnSig.set(name, { args: univ.map((u) => u.s), s: f.s });
        return sk(f.a, univ, Object.assign({}, env, { [f.v]: t }));
      }
    }
    throw new Error('sk ' + f.k);
  }
  const matrix = [];
  for (const f of forms) flat(sk(nnf(f, false), [], {}), 'and', matrix);
  if (I.eq) {
    const iv = (n) => ({ k: 'var', n, s: 'i' });
    const EQ = (a, b) => ({ k: 'eq', a, b });
    const x = iv('E#x'), y = iv('E#y'), z = iv('E#z');
    matrix.push(EQ(x, x), OR(NOT(EQ(x, y)), EQ(y, x)), OR(OR(NOT(EQ(x, y)), NOT(EQ(y, z))), EQ(x, z)));
    const sigs = new Map();
    const sortOf = (t) => t.s || 'i';
    const walkA = (f) => { if (f.k === 'atom') { if (!sigs.has(f.p)) sigs.set(f.p, f.args.map(sortOf)); } else if (isBin(f)) { walkA(f.a); walkA(f.b); } else if (f.a) walkA(f.a); };
    matrix.forEach(walkA);
    for (const [p, sg] of sigs) sg.forEach((s, j) => {
      if (s !== 'i') return;
      const a1 = sg.map((ss, k) => ({ k: 'var', n: 'C#' + k, s: ss }));
      const a2 = a1.slice(); a2[j] = y;
      matrix.push(OR(OR(NOT(EQ(a1[j], y)), NOT({ k: 'atom', p, args: a1 })), { k: 'atom', p, args: a2 }));
    });
    for (const [fn, sg] of fnSig) {
      if (!sg.args.length || sg.s !== 'i') continue;
      sg.args.forEach((s, j) => {
        if (s !== 'i') return;
        const a1 = sg.args.map((ss, k) => ({ k: 'var', n: 'C#' + k, s: ss }));
        const a2 = a1.slice(); a2[j] = y;
        matrix.push(OR(NOT(EQ(a1[j], y)), EQ({ k: 'fn', n: fn, s: 'i', args: a1 }, { k: 'fn', n: fn, s: 'i', args: a2 })));
      });
    }
  }
  const conj = matrix.map((f) => {
    const vars = new Map();
    const tv = (t) => { if (t.k === 'var') vars.set(t.n, t.s || 'i'); else if (t.k === 'fn') t.args.forEach(tv); };
    const w = (g) => { if (g.k === 'atom') g.args.forEach(tv); else if (g.k === 'eq') { tv(g.a); tv(g.b); } else if (isBin(g)) { w(g.a); w(g.b); } else if (g.a) w(g.a); };
    w(f);
    return { f, vars: [...vars] };
  });
  const U = { i: new Map(), w: new Map() };
  const addT = (t) => { const s = t.s || 'i'; const k = tkey(t); if (!U[s].has(k)) U[s].set(k, t); };
  const walkT = (t) => { if (t.k === 'const') addT(t); else if (t.k === 'fn') t.args.forEach(walkT); };
  const walkF = (g) => { if (g.k === 'atom') g.args.forEach(walkT); else if (g.k === 'eq') { walkT(g.a); walkT(g.b); } else if (isBin(g)) { walkF(g.a); walkF(g.b); } else if (g.a) walkF(g.a); };
  matrix.forEach(walkF);
  for (const [n, sg] of fnSig) if (!sg.args.length) addT({ k: 'const', n, s: sg.s });
  if (!U.i.size) addT({ k: 'const', n: 'c#0', s: 'i' });
  if (deon && !U.w.size) addT(W0);
  const fns = [...fnSig].filter(([, sg]) => sg.args.length > 0);
  const gT = (t, env) => t.k === 'var' ? env[t.n] : t.k === 'fn' ? { k: 'fn', n: t.n, s: t.s, args: t.args.map((x) => gT(x, env)) } : t;
  let instances = 0;
  for (let d = 0; d <= maxDepth; d++) {
    if (d > 0) {
      if (!fns.length) break;
      const snap = { i: [...U.i.values()], w: [...U.w.values()] };
      for (const [n, sg] of fns) {
        const lists = sg.args.map((s) => snap[s]);
        const idx = lists.map(() => 0);
        if (lists.some((l) => !l.length)) continue;
        for (;;) {
          if (U[sg.s].size > 60) break;
          addT({ k: 'fn', n, s: sg.s, args: idx.map((ix, k) => lists[k][ix]) });
          let k = 0;
          while (k < idx.length && ++idx[k] >= lists[k].length) { idx[k] = 0; k++; }
          if (k === idx.length) break;
        }
      }
    }
    let total = 0;
    for (const c of conj) { let p = 1; for (const [, s] of c.vars) p *= U[s].size; total += p; }
    if (total > 60000) return { limit: true, depth: d - 1 };
    const B = new Builder();
    const leaf = (f, env) => {
      if (f.k === 'atom') return B.v(f.p + '(' + f.args.map((t) => tkey(gT(t, env))).join(',') + ')');
      if (f.k === 'eq') return B.v('=(' + tkey(gT(f.a, env)) + ',' + tkey(gT(f.b, env)) + ')');
      throw new Error('leaf ' + f.k);
    };
    let contradiction = false;
    try {
      for (const c of conj) {
        if (Date.now() > deadline) return { timeout: true };
        const lists = c.vars.map(([, s]) => [...U[s].values()]);
        const idx = lists.map(() => 0);
        for (;;) {
          const env = {};
          c.vars.forEach(([n], k) => { env[n] = lists[k][idx[k]]; });
          const r = gate(B, c.f, env, 0, leaf);
          if (r === false) { contradiction = true; break; }
          if (r !== true) B.cls.push([r]);
          let k = 0;
          while (k < idx.length && ++idx[k] >= lists[k].length) { idx[k] = 0; k++; }
          if (k === idx.length) break;
        }
        if (contradiction) break;
      }
    } catch (e) { if (e === TOO_BIG) return { limit: true, depth: d - 1 }; throw e; }
    instances = total;
    if (contradiction) return { proved: true, depth: d, instances };
    const r = solve(B.n, B.cls, deadline);
    if (r.sat === null) return { timeout: true };
    if (r.sat === false) return { proved: true, depth: d, instances };
    if (!fns.length) return { herbrandModel: true };
  }
  return { depthLimit: true };
}

function decideSat(fs, ms) {
  const deadline = Date.now() + ms;
  const I = info(fs);
  if (I.errors.length) return { status: 'error', msg: I.errors[0] };
  if (!I.quant && !I.deon && !I.eq) return propSat(fs, deadline);
  const qfree = !I.quant && !I.deon;
  const maxN = qfree ? Math.max(1, I.consts.size) : Math.max(4, Math.min(6, I.consts.size + 2));
  const maxM = I.deon ? 4 : 1;
  const sizes = [];
  for (let n = 1; n <= maxN; n++) for (let m = 1; m <= maxM; m++) sizes.push([n, m]);
  sizes.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]) || a[0] - b[0]);
  if (qfree) {
    const r = modelSearch(fs, I, sizes, deadline);
    if (r.model) return { status: 'sat', method: 'model', model: r.model };
    if (r.exhausted) return { status: 'unsat', method: 'finite', n: maxN };
    return { status: 'unknown', n: r.done ? r.done[0] : 0 };
  }
  const tot = (s) => s[0] + s[1];
  const stages = [['m', (s) => tot(s) <= 3], ['p', 1], ['m', (s) => tot(s) > 3 && tot(s) <= 5], ['p', 2], ['m', (s) => tot(s) > 5], ['p', 4]];
  let searched = null;
  for (const [kind, arg] of stages) {
    if (Date.now() > deadline) break;
    if (kind === 'm') {
      const r = modelSearch(fs, I, sizes.filter(arg), deadline);
      if (r.model) return { status: 'sat', method: 'model', model: r.model };
      if (r.done) searched = r.done;
    } else {
      const r = prove(fs, I, arg, deadline);
      if (r.proved) return { status: 'unsat', method: 'proof', depth: r.depth, instances: r.instances };
      if (r.herbrandModel) return { status: 'sat', method: 'herbrand' };
    }
  }
  return { status: 'unknown', n: searched ? searched[0] : 0, m: searched ? searched[1] : 0, deon: I.deon };
}
function run(d) {
  const T = d.ms || 3000;
  if (d.op === 'analyze') {
    if (d.fs.length === 1) return { s: decideSat([d.fs[0]], T * 0.5), n: decideSat([NOT(d.fs[0])], T * 0.5) };
    return { set: decideSat(d.fs, T) };
  }
  if (d.op === 'argument') {
    const neg = NOT(d.conclusion);
    const out = { v: decideSat(d.premises.concat([neg]), T * 0.55) };
    out.cons = d.premises.length ? decideSat(d.premises, T * 0.15) : { status: 'sat' };
    if (out.v.status === 'unsat') {
      out.taut = decideSat([neg], T * 0.1);
      if (d.premises.length > 1 && d.premises.length <= 8) out.unneeded = d.premises.map((_, i) => decideSat(d.premises.filter((__, j) => j !== i).concat([neg]), T * 0.2 / d.premises.length).status === 'unsat');
    }
    return out;
  }
  if (d.op === 'equiv') return { ab: decideSat([d.a, NOT(d.b)], T * 0.5), ba: decideSat([d.b, NOT(d.a)], T * 0.5) };
  return { error: 'unknown task' };
}
return { parseTop, info, show, tex, english, key, same, nameU, groundAtoms, evalP, subformulas, normalize, laws, matchForm, run, decideSat, NOT, isBin };
}

(() => {
'use strict';

/* =========================================================
   Storage (may throw in private windows)
   ========================================================= */
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
};

/* =========================================================
   Symbol tables
   ========================================================= */
const SYM = new Map();      // latex command -> entry
const CHAR = new Map();     // unicode char -> entry
function def(kind, list) {
  // list: "latex glyph name|latex glyph name|..."
  for (const part of list.split('|')) {
    const bits = part.trim().split(' ');
    const latex = bits[0], v = bits[1], name = bits.slice(2).join(' ');
    const e = { latex, v, kind, name };
    SYM.set(latex, e);
    if (!CHAR.has(v)) CHAR.set(v, e);
  }
}
def('ord', '\\alpha α alpha|\\beta β beta|\\gamma γ gamma|\\delta δ delta|\\epsilon ϵ epsilon|\\varepsilon ε epsilon variant|\\zeta ζ zeta|\\eta η eta|\\theta θ theta|\\vartheta ϑ theta variant|\\iota ι iota|\\kappa κ kappa|\\lambda λ lambda|\\mu μ mu|\\nu ν nu|\\xi ξ xi|\\pi π pi|\\varpi ϖ pi variant|\\rho ρ rho|\\varrho ϱ rho variant|\\sigma σ sigma|\\varsigma ς final sigma|\\tau τ tau|\\upsilon υ upsilon|\\phi ϕ phi|\\varphi φ phi variant|\\chi χ chi|\\psi ψ psi|\\omega ω omega');
def('ord', '\\Gamma Γ Gamma capital|\\Delta Δ Delta capital|\\Theta Θ Theta capital|\\Lambda Λ Lambda capital|\\Xi Ξ Xi capital|\\Pi Π Pi capital|\\Sigma Σ Sigma capital|\\Upsilon Υ Upsilon capital|\\Phi Φ Phi capital|\\Psi Ψ Psi capital|\\Omega Ω Omega capital');
def('bin', '\\pm ± plus or minus|\\mp ∓ minus or plus|\\times × times|\\div ÷ divide|\\cdot · dot product center dot|\\ast ∗ asterisk convolution|\\circ ∘ compose ring|\\bullet • bullet|\\oplus ⊕ direct sum xor|\\ominus ⊖ circled minus|\\otimes ⊗ tensor product|\\odot ⊙ hadamard circled dot|\\star ⋆ star|\\dagger † dagger adjoint|\\setminus ∖ set minus difference|\\cup ∪ union|\\cap ∩ intersection|\\wedge ∧ and wedge|\\vee ∨ or vee|\\bmod mod modulo');
def('ord', '\\infty ∞ infinity|\\partial ∂ partial derivative|\\nabla ∇ nabla gradient del|\\prime ′ prime|\\ldots … ellipsis dots|\\cdots ⋯ center dots|\\vdots ⋮ vertical dots|\\ddots ⋱ diagonal dots|\\hbar ℏ h bar planck|\\ell ℓ script l|\\Re ℜ real part|\\Im ℑ imaginary part|\\aleph ℵ aleph cardinal|\\emptyset ∅ empty set|\\varnothing ∅ empty set variant|\\forall ∀ for all|\\exists ∃ there exists|\\nexists ∄ there does not exist|\\neg ¬ not negation|\\top ⊤ top true transpose|\\bot ⊥ bottom false|\\angle ∠ angle|\\triangle △ triangle|\\square □ square box|\\therefore ∴ therefore|\\because ∵ because|\\wp ℘ weierstrass power set|\\% % percent|\\degree ° degree');
def('rel', '\\neq ≠ not equal|\\le ≤ less than or equal|\\ge ≥ greater than or equal|\\ll ≪ much less than|\\gg ≫ much greater than|\\approx ≈ approximately equal|\\simeq ≃ asymptotically equal|\\cong ≅ congruent isomorphic|\\equiv ≡ equivalent identical congruent mod|\\sim ∼ similar distributed as tilde|\\propto ∝ proportional to|\\triangleq ≜ defined as|\\doteq ≐ approaches the limit|\\parallel ∥ parallel|\\perp ⊥ perpendicular independent|\\mid ∣ divides given conditional bar|\\nmid ∤ does not divide|\\prec ≺ precedes|\\succ ≻ succeeds|\\preceq ⪯ precedes or equal|\\succeq ⪰ succeeds or equal|\\leqslant ⩽ less than or equal slanted|\\geqslant ⩾ greater than or equal slanted|\\in ∈ element of in|\\notin ∉ not an element of|\\ni ∋ contains as member|\\subset ⊂ subset|\\supset ⊃ superset|\\subseteq ⊆ subset or equal|\\supseteq ⊇ superset or equal|\\subsetneq ⊊ proper subset|\\vdash ⊢ proves turnstile|\\models ⊨ models entails');
def('rel', '\\to → to approaches maps arrow right|\\rightarrow → right arrow|\\leftarrow ← left arrow gets|\\leftrightarrow ↔ left right arrow|\\Rightarrow ⇒ implies double arrow right|\\Leftarrow ⇐ double arrow left|\\Leftrightarrow ⇔ if and only if double arrow|\\implies ⟹ implies long|\\impliedby ⟸ implied by|\\iff ⟺ if and only if long|\\longrightarrow ⟶ long right arrow|\\longleftarrow ⟵ long left arrow|\\mapsto ↦ maps to|\\longmapsto ⟼ long maps to|\\uparrow ↑ up arrow|\\downarrow ↓ down arrow|\\updownarrow ↕ up down arrow|\\Uparrow ⇑ double up arrow|\\Downarrow ⇓ double down arrow|\\nearrow ↗ north east arrow|\\searrow ↘ south east arrow|\\nwarrow ↖ north west arrow|\\swarrow ↙ south west arrow|\\hookrightarrow ↪ hook arrow injection|\\rightleftharpoons ⇌ equilibrium harpoons|\\rightharpoonup ⇀ right harpoon|\\leftharpoonup ↼ left harpoon');
def('rel', '\\dashv ⊣ reverse turnstile');
def('bin', '\\veebar ⊻ exclusive or');
def('open', '\\langle ⟨ left angle|\\lfloor ⌊ left floor|\\lceil ⌈ left ceiling|\\{ { left brace');
def('close', '\\rangle ⟩ right angle|\\rfloor ⌋ right floor|\\rceil ⌉ right ceiling|\\} } right brace');
def('ord', '\\| ‖ double bar norm|\\vert | vertical bar|\\Vert ‖ double vertical bar');
// aliases that keep the user's own command name
const ALIAS = { '\\ne': '\\neq', '\\leq': '\\le', '\\geq': '\\ge', '\\land': '\\wedge', '\\lor': '\\vee', '\\lnot': '\\neg', '\\gets': '\\leftarrow', '\\lbrace': '\\{', '\\rbrace': '\\}', '\\lvert': '\\vert', '\\rvert': '\\vert', '\\lVert': '\\Vert', '\\rVert': '\\Vert', '\\dots': '\\ldots', '\\dotsc': '\\ldots', '\\dotsb': '\\cdots', '\\owns': '\\ni', '\\colon': ':' };
for (const [a, b] of Object.entries(ALIAS)) { const e = SYM.get(b); if (e) SYM.set(a, Object.assign({}, e, { latex: a })); }
SYM.set('\\colon', { latex: '\\colon', v: ':', kind: 'punct', name: 'colon' });

const FN = ['sin', 'cos', 'tan', 'sec', 'csc', 'cot', 'arcsin', 'arccos', 'arctan', 'sinh', 'cosh', 'tanh', 'coth', 'log', 'ln', 'lg', 'exp', 'det', 'dim', 'ker', 'deg', 'gcd', 'hom', 'arg', 'Pr', 'max', 'min', 'sup', 'inf', 'lim', 'limsup', 'liminf'];
const FNSET = new Set(FN.map(f => '\\' + f));
const UNDER_ALWAYS = new Set(['\\lim', '\\limsup', '\\liminf']);
const UNDER_OK = new Set(['\\lim', '\\limsup', '\\liminf', '\\max', '\\min', '\\sup', '\\inf', '\\Pr', '\\det', '\\gcd']);
const AUTO = ['arcsin', 'arccos', 'arctan', 'sinh', 'cosh', 'tanh', 'sin', 'cos', 'tan', 'sec', 'csc', 'cot', 'log', 'exp', 'det', 'lim', 'max', 'min', 'gcd', 'ln'];

const BIG = { '\\sum': '∑', '\\prod': '∏', '\\coprod': '∐', '\\int': '∫', '\\iint': '∬', '\\iiint': '∭', '\\oint': '∮', '\\bigcup': '⋃', '\\bigcap': '⋂', '\\bigoplus': '⨁', '\\bigotimes': '⨂', '\\bigvee': '⋁', '\\bigwedge': '⋀', '\\bigsqcup': '⨆' };
const SIDE = new Set(['\\int', '\\iint', '\\iiint', '\\oint']);
const ACC = {
  '\\hat': { m: 'ˆ', u: '̂' }, '\\widehat': { m: 'ˆ', u: '̂' }, '\\check': { m: 'ˇ', u: '̌' }, '\\breve': { m: '˘', u: '̆' },
  '\\acute': { m: '´', u: '́' }, '\\grave': { m: '`', u: '̀' }, '\\dot': { m: '˙', u: '̇' }, '\\ddot': { m: '¨', u: '̈' },
  '\\tilde': { m: '˜', u: '̃' }, '\\widetilde': { m: '˜', u: '̃' }, '\\vec': { m: '→', u: '⃗', vec: true }, '\\overrightarrow': { m: '→', u: '⃗', vec: true },
  '\\bar': { line: 'over', u: '̄' }, '\\overline': { line: 'over', u: '̅', each: true }, '\\underline': { line: 'under', u: '̲', each: true }
};
const DELIM_IN = { '(': '(', ')': ')', '[': '[', ']': ']', '\\{': '{', '\\}': '}', '\\lbrace': '{', '\\rbrace': '}', '|': '|', '\\vert': '|', '\\lvert': '|', '\\rvert': '|', '\\|': '‖', '\\Vert': '‖', '\\lVert': '‖', '\\rVert': '‖', '\\langle': '⟨', '\\rangle': '⟩', '<': '⟨', '>': '⟩', '\\lfloor': '⌊', '\\rfloor': '⌋', '\\lceil': '⌈', '\\rceil': '⌉', '.': '.', '/': '/' };
const DELIM_TEX = { '(': '(', ')': ')', '[': '[', ']': ']', '{': '\\{', '}': '\\}', '|': '|', '‖': '\\|', '⟨': '\\langle', '⟩': '\\rangle', '⌊': '\\lfloor', '⌋': '\\rfloor', '⌈': '\\lceil', '⌉': '\\rceil', '.': '.', '/': '/' };
const DPATH = {
  '(': 'M8 2 C1 26 1 74 8 98', ')': 'M2 2 C9 26 9 74 2 98',
  '[': 'M8 2 L3 2 L3 98 L8 98', ']': 'M2 2 L7 2 L7 98 L2 98',
  '{': 'M8 2 C4 2 5 7 5 18 L5 40 C5 47 4 50 1 50 C4 50 5 53 5 60 L5 82 C5 93 4 98 8 98',
  '}': 'M2 2 C6 2 5 7 5 18 L5 40 C5 47 6 50 9 50 C6 50 5 53 5 60 L5 82 C5 93 6 98 2 98',
  '|': 'M5 2 L5 98', '‖': 'M3 2 L3 98 M7 2 L7 98',
  '⟨': 'M8 2 L2 50 L8 98', '⟩': 'M2 2 L8 50 L2 98',
  '⌊': 'M3 2 L3 98 L8 98', '⌋': 'M7 2 L7 98 L2 98', '⌈': 'M8 2 L3 2 L3 98', '⌉': 'M2 2 L7 2 L7 98',
  '/': 'M8 2 L2 98'
};
const ENV_DELIM = { pmatrix: ['(', ')'], bmatrix: ['[', ']'], Bmatrix: ['{', '}'], vmatrix: ['|', '|'], Vmatrix: ['‖', '‖'], cases: ['{', '.'], dcases: ['{', '.'], rcases: ['.', '}'] };
const ALIGN_ENVS = new Set(['aligned', 'align', 'align*', 'split', 'alignat', 'eqnarray']);
const SPACE_CMDS = { '\\,': 's1', '\\:': 's2', '\\>': 's2', '\\;': 's3', '\\ ': 's3', '~': 's3', '\\quad': 's4', '\\qquad': 's5', '\\!': 's0', '\\enspace': 's3', '\\thinspace': 's1' };
const SIZE_CMDS = new Set(['\\big', '\\Big', '\\bigg', '\\Bigg', '\\bigl', '\\bigr', '\\Bigl', '\\Bigr', '\\biggl', '\\biggr', '\\Biggl', '\\Biggr', '\\bigm', '\\Bigm', '\\displaystyle', '\\textstyle', '\\scriptstyle', '\\limits', '\\nolimits', '\\nonumber', '\\notag', '\\middle']);
const TEXT_CMDS = new Set(['\\text', '\\textrm', '\\textnormal', '\\mbox', '\\textit', '\\textbf', '\\mathrm', '\\mathit', '\\textsf', '\\texttt']);
const STYLE_CMDS = new Set(['\\mathbb', '\\mathcal', '\\mathbf', '\\boldsymbol', '\\bm', '\\mathsf', '\\mathfrak', '\\mathscr']);

/* math alphanumerics for \mathbb and friends */
const BB_EX = { C: 'ℂ', H: 'ℍ', N: 'ℕ', P: 'ℙ', Q: 'ℚ', R: 'ℝ', Z: 'ℤ' };
const CAL_EX = { B: 'ℬ', E: 'ℰ', F: 'ℱ', H: 'ℋ', I: 'ℐ', L: 'ℒ', M: 'ℳ', R: 'ℛ', e: 'ℯ', g: 'ℊ', o: 'ℴ' };
const FRAK_EX = { C: 'ℭ', H: 'ℌ', I: 'ℑ', R: 'ℜ', Z: 'ℨ' };
function styledChar(cmd, ch) {
  const up = ch >= 'A' && ch <= 'Z', lo = ch >= 'a' && ch <= 'z', dg = ch >= '0' && ch <= '9';
  const off = up ? ch.charCodeAt(0) - 65 : lo ? ch.charCodeAt(0) - 97 + 26 : -1;
  const at = (base) => String.fromCodePoint(base + off);
  if (cmd === '\\mathbb') { if (BB_EX[ch]) return BB_EX[ch]; if (dg) return String.fromCodePoint(0x1D7D8 + (+ch)); if (off >= 0) return at(0x1D538); }
  if (cmd === '\\mathcal' || cmd === '\\mathscr') { if (CAL_EX[ch]) return CAL_EX[ch]; if (off >= 0) return at(0x1D49C); }
  if (cmd === '\\mathfrak') { if (FRAK_EX[ch]) return FRAK_EX[ch]; if (off >= 0) return at(0x1D504); }
  if (cmd === '\\mathbf') { if (dg) return String.fromCodePoint(0x1D7CE + (+ch)); if (off >= 0) return at(0x1D400); }
  if (cmd === '\\boldsymbol' || cmd === '\\bm') { if (dg) return String.fromCodePoint(0x1D7CE + (+ch)); if (off >= 0) return at(0x1D468); }
  if (cmd === '\\mathsf') { if (off >= 0) return at(0x1D5A0); }
  return ch;
}

/* =========================================================
   Nodes
   ========================================================= */
const CHARNAME = { '+': 'plus', '-': 'minus', '=': 'equals', '<': 'less than', '>': 'greater than', '!': 'factorial', '/': 'slash divide', "'": 'prime', ',': 'comma', ':': 'colon such that', '.': 'point' };
function charSym(c) {
  if (/^[A-Za-z0-9]$/.test(c)) return { t: 'sym', latex: c, v: c, kind: 'ord' };
  switch (c) {
    case '+': return { t: 'sym', latex: '+', v: '+', kind: 'bin' };
    case '-': case '−': return { t: 'sym', latex: '-', v: '−', kind: 'bin' };
    case '*': return { t: 'sym', latex: '*', v: '∗', kind: 'bin' };
    case '=': case '<': case '>': case ':': return { t: 'sym', latex: c, v: c, kind: 'rel' };
    case ',': case ';': return { t: 'sym', latex: c, v: c, kind: 'punct' };
    case '(': case '[': return { t: 'sym', latex: c, v: c, kind: 'open' };
    case ')': case ']': return { t: 'sym', latex: c, v: c, kind: 'close' };
    case "'": return { t: 'sym', latex: "'", v: '′', kind: 'ord' };
    case '#': case '$': case '%': case '&': case '_': return { t: 'sym', latex: '\\' + c, v: c, kind: 'ord' };
    case '{': return { t: 'sym', latex: '\\{', v: '{', kind: 'open' };
    case '}': return { t: 'sym', latex: '\\}', v: '}', kind: 'close' };
    case '~': return { t: 'sym', latex: '\\sim', v: '∼', kind: 'rel' };
  }
  const e = CHAR.get(c);
  if (e) return symOf(e);
  return { t: 'sym', latex: c, v: c, kind: 'ord' };
}
function symOf(e) { return { t: 'sym', latex: e.latex, v: e.v, kind: e.kind }; }
function fnSym(name) { return { t: 'sym', latex: '\\' + name, v: name, kind: 'fn' }; }
function spaceSym(latex) { return { t: 'sym', latex, v: ' ', kind: 'space' }; }
function txtSym(c) {
  const esc = { '{': '\\{', '}': '\\}', '\\': '\\textbackslash{}', '$': '\\$', '%': '\\%', '&': '\\&', '#': '\\#', '_': '\\_' };
  return { t: 'sym', latex: esc[c] || c, v: c, kind: 'txt' };
}
const clone = (x) => JSON.parse(JSON.stringify(x));

/* =========================================================
   LaTeX parser (a practical subset)
   ========================================================= */
function tokenize(s) {
  const out = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === '\\') {
      let j = i + 1;
      if (j < s.length && /[a-zA-Z]/.test(s[j])) {
        while (j < s.length && /[a-zA-Z]/.test(s[j])) j++;
        let name = s.slice(i, j);
        if (s[j] === '*' && name === '\\operatorname') { j++; name += '*'; }
        out.push({ t: 'cmd', v: name });
        i = j;
      } else if (j < s.length) { out.push({ t: 'cmd', v: '\\' + s[j] }); i = j + 1; }
      else i = j;
    } else if (c === '%') {
      while (i < s.length && s[i] !== '\n') i++;
    } else if (/\s/.test(c)) {
      while (i < s.length && /\s/.test(s[i])) i++;
      out.push({ t: 'ws' });
    } else {
      const ch = String.fromCodePoint(s.codePointAt(i));
      out.push({ t: 'ch', v: ch });
      i += ch.length;
    }
  }
  return out;
}

function parseLatex(src) {
  const toks = tokenize(src);
  let p = 0;
  const unknown = new Set();
  const peek = () => { while (p < toks.length && toks[p].t === 'ws') p++; return toks[p]; };
  const next = () => { const t = peek(); p++; return t; };
  const isCh = (t, v) => !!t && t.t === 'ch' && t.v === v;
  const isCmd = (t, v) => !!t && t.t === 'cmd' && t.v === v;

  function parseRow(stop) {
    const row = [];
    for (;;) {
      const t = peek();
      if (!t) break;
      if (stop && stop(t)) break;
      if (isCh(t, '}')) { p++; continue; }
      parseAtom(row);
    }
    return row;
  }
  function parseGroup() { const r = parseRow(t => isCh(t, '}')); if (isCh(peek(), '}')) p++; return r; }
  function parseArg() {
    const t = peek();
    if (!t || isCh(t, '}') || isCh(t, '&') || isCh(t, ']') || isCmd(t, '\\\\') || isCmd(t, '\\right') || isCmd(t, '\\end')) return [];
    if (isCh(t, '{')) { p++; return parseGroup(); }
    const r = [];
    parseAtom(r);
    return r;
  }
  function parseOpt() {
    if (!isCh(peek(), '[')) return null;
    p++;
    const r = parseRow(t => isCh(t, ']'));
    if (isCh(peek(), ']')) p++;
    return r;
  }
  function rawGroup() {
    const t0 = peek();
    if (!t0) return '';
    if (!isCh(t0, '{')) { p++; return t0.v || ''; }
    p++;
    let depth = 1, s = '';
    while (p < toks.length) {
      const t = toks[p++];
      if (t.t === 'ch' && t.v === '{') { depth++; s += '{'; continue; }
      if (t.t === 'ch' && t.v === '}') { if (--depth === 0) break; s += '}'; continue; }
      if (t.t === 'ws') s += ' ';
      else if (t.t === 'cmd') {
        if (t.v.length === 2 && !/[a-zA-Z]/.test(t.v[1])) s += (' ,;:'.includes(t.v[1]) ? ' ' : t.v[1]);
        else s += t.v + ' ';
      } else s += t.v;
    }
    return s;
  }
  function delimTok() {
    const t = next();
    if (!t) return '.';
    return DELIM_IN[t.v] || '.';
  }
  function scripts(node, lo, hi) {
    for (let k = 0; k < 3; k++) {
      const t = peek();
      if (t && t.t === 'cmd' && (t.v === '\\limits' || t.v === '\\nolimits')) { p++; continue; }
      if (isCh(t, '_') && lo >= 0) { p++; node.s[lo] = parseArg(); continue; }
      if (isCh(t, '^') && hi >= 0) { p++; node.s[hi] = parseArg(); continue; }
      break;
    }
  }

  function parseAtom(row) {
    const t = next();
    if (!t) return;
    if (t.t === 'ch') {
      const c = t.v;
      if (c === '{') { row.push(...parseGroup()); return; }
      if (c === '^' || c === '_') { row.push({ t: c === '^' ? 'sup' : 'sub', s: [parseArg()] }); return; }
      if (c === '&') return;
      if (c === '~') { row.push(spaceSym('~')); return; }
      row.push(charSym(c));
      return;
    }
    const c = t.v;
    if (c === '\\frac' || c === '\\dfrac' || c === '\\tfrac' || c === '\\cfrac') { const a = parseArg(); const b = parseArg(); row.push({ t: 'frac', s: [a, b] }); return; }
    if (c === '\\binom' || c === '\\dbinom' || c === '\\tbinom') { const a = parseArg(); const b = parseArg(); row.push({ t: 'binom', s: [a, b] }); return; }
    if (c === '\\sqrt') { const idx = parseOpt(); const body = parseArg(); row.push(idx ? { t: 'root', s: [idx, body] } : { t: 'sqrt', s: [body] }); return; }
    if (c === '\\left') {
      const l = delimTok();
      const body = parseRow(t => isCmd(t, '\\right'));
      let r = '.';
      if (isCmd(peek(), '\\right')) { p++; r = delimTok(); }
      row.push({ t: 'delim', l, r, s: [body] });
      return;
    }
    if (c === '\\right') { delimTok(); return; }
    if (SIZE_CMDS.has(c)) return;
    if (BIG[c]) { const n = { t: 'big', op: c, s: [[], []] }; scripts(n, 0, 1); row.push(n); return; }
    if (UNDER_OK.has(c)) {
      let q = p; while (q < toks.length && (toks[q].t === 'ws' || isCmd(toks[q], '\\limits'))) q++;
      if (UNDER_ALWAYS.has(c) || isCh(toks[q], '_')) {
        const n = { t: 'under', op: c, v: c.slice(1), s: [[]] };
        scripts(n, 0, -1);
        row.push(n);
        return;
      }
    }
    if (ACC[c]) { row.push({ t: 'acc', a: c, s: [parseArg()] }); return; }
    if (TEXT_CMDS.has(c)) {
      const str = rawGroup();
      row.push({ t: 'text', a: c, s: [Array.from(str).map(txtSym)] });
      return;
    }
    if (c === '\\operatorname' || c === '\\operatorname*') {
      const name = rawGroup().replace(/\\,|\s+/g, '').trim();
      const latex = c + '{' + name + '}';
      const tq = peek();
      if (c === '\\operatorname*' && isCh(tq, '_')) { const n = { t: 'under', op: latex, v: name, s: [[]] }; scripts(n, 0, -1); row.push(n); return; }
      row.push({ t: 'sym', latex, v: name, kind: 'fn' });
      return;
    }
    if (STYLE_CMDS.has(c)) {
      const str = rawGroup().trim();
      const cls = (c === '\\mathbf' || c === '\\boldsymbol' || c === '\\bm') ? 'bf' : '';
      if (str.startsWith('\\')) {
        const e = SYM.get(str.trim());
        if (e) { row.push({ t: 'sym', latex: c + '{' + e.latex + '}', v: e.v, kind: e.kind, cls }); return; }
      }
      for (const ch of Array.from(str)) {
        if (ch === ' ') continue;
        const u = styledChar(c, ch);
        const shown = (c === '\\mathbf' || c === '\\boldsymbol' || c === '\\bm') ? ch : u;
        const it = (c === '\\boldsymbol' || c === '\\bm') && /[a-zA-Z]/.test(ch);
        row.push({ t: 'sym', latex: c + '{' + ch + '}', v: shown, u, kind: 'ord', cls: cls + (it ? ' it' : '') });
      }
      return;
    }
    if (c === '\\begin') {
      const env = rawGroup().trim();
      if (env === 'array' || env === 'alignat') rawGroup();
      if (env === 'equation' || env === 'equation*' || env === 'displaymath') {
        row.push(...parseRow(t => isCmd(t, '\\end')));
        if (isCmd(peek(), '\\end')) { p++; rawGroup(); }
        return;
      }
      const rows = [];
      let cur = [];
      for (;;) {
        const cell = parseRow(t => isCh(t, '&') || isCmd(t, '\\\\') || isCmd(t, '\\end'));
        cur.push(cell);
        const tk = peek();
        if (isCh(tk, '&')) { p++; continue; }
        if (isCmd(tk, '\\\\')) { p++; parseOpt(); rows.push(cur); cur = []; continue; }
        if (isCmd(tk, '\\end')) { p++; rawGroup(); }
        rows.push(cur);
        break;
      }
      while (rows.length > 1 && rows[rows.length - 1].length === 1 && rows[rows.length - 1][0].length === 0) rows.pop();
      const cols = Math.max(1, ...rows.map(r => r.length));
      const cells = [];
      for (const r of rows) for (let j = 0; j < cols; j++) cells.push(r[j] || []);
      row.push({ t: 'mat', env, rows: rows.length, cols, s: cells });
      return;
    }
    if (c === '\\end') { rawGroup(); return; }
    if (c === '\\not') {
      const tmp = [];
      parseAtom(tmp);
      const n = tmp[0];
      if (n && n.t === 'sym') {
        if (n.latex === '=') { row.push(symOf(SYM.get('\\neq'))); return; }
        if (n.latex === '\\in') { row.push(symOf(SYM.get('\\notin'))); return; }
        row.push({ t: 'sym', latex: '\\not' + n.latex, v: n.v + '̸', kind: n.kind });
      } else row.push(...tmp);
      return;
    }
    if (SPACE_CMDS[c]) { row.push(spaceSym(c)); return; }
    if (c === '\\\\') return;
    if (c === '\\$' || c === '\\#' || c === '\\&' || c === '\\_') { row.push({ t: 'sym', latex: c, v: c[1], kind: 'ord' }); return; }
    if (SYM.has(c)) { row.push(symOf(SYM.get(c))); return; }
    if (FNSET.has(c)) { row.push(fnSym(c.slice(1))); return; }
    unknown.add(c);
    row.push({ t: 'sym', latex: c, v: c, kind: 'ord', raw: true });
  }

  const row = parseRow(null);
  return { row, unknown: [...unknown] };
}

function stripMathDelims(s) {
  let t = s.trim();
  const pairs = [['$$', '$$'], ['\\[', '\\]'], ['\\(', '\\)'], ['$', '$']];
  for (const [a, b] of pairs) {
    if (t.startsWith(a) && t.endsWith(b) && t.length >= a.length + b.length) { t = t.slice(a.length, t.length - b.length).trim(); break; }
  }
  return t;
}

/* =========================================================
   LaTeX writer
   ========================================================= */
const isUnaryCtx = (prev) => !prev || (prev.t === 'sym' && ['bin', 'rel', 'open', 'punct'].includes(prev.kind)) || prev.t === 'big' || prev.t === 'under';
function texRow(row) {
  let out = '';
  let prev = null;
  for (const n of row) {
    const s = texNode(n, prev);
    if (s === '') { continue; }
    const spaced = n.t === 'sym' && (n.kind === 'rel' || (n.kind === 'bin' && !isUnaryCtx(prev)));
    if (spaced) {
      out = out.replace(/\s+$/, '');
      out += (out ? ' ' : '') + s + ' ';
    } else {
      if (/\\[a-zA-Z]+$/.test(out) && /^[a-zA-Z]|^\\[a-zA-Z]/.test(s)) out += ' ';
      else if (/[\^_][a-zA-Z0-9]$/.test(out) && /^[a-zA-Z0-9]/.test(s)) out += ' ';
      out += s;
      if (n.t === 'sym' && n.kind === 'punct') out += ' ';
    }
    prev = n;
  }
  return out.replace(/\s+/g, ' ').trim();
}
function texArg(row) {
  const s = texRow(row);
  if (s === '') return '{}';
  if (Array.from(s).length === 1 && !/[{}\s]/.test(s)) return s;
  if (/^\\[a-zA-Z]+$/.test(s)) return s;
  return '{' + s + '}';
}
function texNode(n, prev) {
  const sc = n.s || [];
  switch (n.t) {
    case 'sym': return n.latex;
    case 'cmd': return '';
    case 'frac': return '\\frac{' + texRow(sc[0]) + '}{' + texRow(sc[1]) + '}';
    case 'binom': return '\\binom{' + texRow(sc[0]) + '}{' + texRow(sc[1]) + '}';
    case 'sup': case 'sub': {
      const pre = (!prev || (prev.t === 'sym' && ['bin', 'rel', 'open', 'punct', 'space'].includes(prev.kind))) ? '{}' : '';
      return pre + (n.t === 'sup' ? '^' : '_') + texArg(sc[0]);
    }
    case 'sqrt': return '\\sqrt{' + texRow(sc[0]) + '}';
    case 'root': return '\\sqrt[' + texRow(sc[0]) + ']{' + texRow(sc[1]) + '}';
    case 'delim': {
      const L = DELIM_TEX[n.l] || '.', R = DELIM_TEX[n.r] || '.';
      const body = texRow(sc[0]);
      const sp = /[a-zA-Z]$/.test(L) && /^[a-zA-Z]/.test(body) ? ' ' : '';
      return '\\left' + L + sp + body + '\\right' + R;
    }
    case 'big': {
      let s = n.op;
      if (sc[0].length) s += '_' + texArg(sc[0]);
      if (sc[1].length) s += '^' + texArg(sc[1]);
      return s;
    }
    case 'under': return n.op + (sc[0].length ? '_' + texArg(sc[0]) : '');
    case 'acc': return n.a + '{' + texRow(sc[0]) + '}';
    case 'text': return n.a + '{' + sc[0].map(c => c.latex).join('') + '}';
    case 'mat': {
      const rows = [];
      for (let r = 0; r < n.rows; r++) rows.push(sc.slice(r * n.cols, r * n.cols + n.cols).map(texRow).join(' & '));
      return '\\begin{' + n.env + '} ' + rows.join(' \\\\ ') + ' \\end{' + n.env + '}';
    }
  }
  return '';
}

/* =========================================================
   Unicode writer
   ========================================================= */
const SUPM = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '+': '⁺', '−': '⁻', '-': '⁻', '=': '⁼', '(': '⁽', ')': '⁾', a: 'ᵃ', b: 'ᵇ', c: 'ᶜ', d: 'ᵈ', e: 'ᵉ', f: 'ᶠ', g: 'ᵍ', h: 'ʰ', i: 'ⁱ', j: 'ʲ', k: 'ᵏ', l: 'ˡ', m: 'ᵐ', n: 'ⁿ', o: 'ᵒ', p: 'ᵖ', r: 'ʳ', s: 'ˢ', t: 'ᵗ', u: 'ᵘ', v: 'ᵛ', w: 'ʷ', x: 'ˣ', y: 'ʸ', z: 'ᶻ', A: 'ᴬ', B: 'ᴮ', D: 'ᴰ', E: 'ᴱ', G: 'ᴳ', H: 'ᴴ', I: 'ᴵ', J: 'ᴶ', K: 'ᴷ', L: 'ᴸ', M: 'ᴹ', N: 'ᴺ', O: 'ᴼ', P: 'ᴾ', R: 'ᴿ', T: 'ᵀ', U: 'ᵁ', V: 'ⱽ', W: 'ᵂ', '⊤': 'ᵀ', 'α': 'ᵅ', 'β': 'ᵝ', 'γ': 'ᵞ', 'δ': 'ᵟ', 'θ': 'ᶿ', 'φ': 'ᵠ', 'ϕ': 'ᵠ', 'χ': 'ᵡ', '∘': '°' };
const SUBM = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉', '+': '₊', '−': '₋', '-': '₋', '=': '₌', '(': '₍', ')': '₎', a: 'ₐ', e: 'ₑ', h: 'ₕ', i: 'ᵢ', j: 'ⱼ', k: 'ₖ', l: 'ₗ', m: 'ₘ', n: 'ₙ', o: 'ₒ', p: 'ₚ', r: 'ᵣ', s: 'ₛ', t: 'ₜ', u: 'ᵤ', v: 'ᵥ', x: 'ₓ', 'β': 'ᵦ', 'γ': 'ᵧ', 'ρ': 'ᵨ', 'φ': 'ᵩ', 'ϕ': 'ᵩ', 'χ': 'ᵪ' };
function toScript(s, map) {
  if (!s) return null;
  let out = '';
  for (const ch of s) { if (map[ch] === undefined) return null; out += map[ch]; }
  return out;
}
function isWrapped(s) {
  const open = '([{|⟨', close = ')]}|⟩';
  const a = s[0], k = open.indexOf(a);
  if (k < 0 || s[s.length - 1] !== close[k]) return false;
  let d = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === a && (a !== '|' || i === 0)) d++;
    else if (s[i] === close[k]) d--;
    if (d === 0 && i < s.length - 1) return false;
  }
  return true;
}
const SCRIPT_TAIL = '[\\u00B2\\u00B3\\u00B9\\u2070-\\u209F\\u1D2C-\\u1DBF\\u2C7C\\u2C7D′″]*';
const ATOM_RE = new RegExp('^(?:[\\p{N}.]+|\\p{L}\\p{M}*|[∞∂∇])' + SCRIPT_TAIL + '$', 'u');
const TAIL_RE = new RegExp(SCRIPT_TAIL + '$', 'u');
function wrapU(s) {
  if (s === '') return '□';
  if (ATOM_RE.test(s)) return s;
  const core = s.replace(TAIL_RE, '');
  if (core && isWrapped(core)) return s;
  return '(' + s + ')';
}
function scriptU(row, map, mark) {
  const s = uniRow(row, true);
  if (!s) return '';
  if (map === SUPM && /^[′″]+$/.test(s)) return s;
  const t = toScript(s, map);
  return t !== null ? t : mark + wrapU(s);
}
function uniRow(row, compact) {
  let out = '';
  let prev = null;
  row.forEach((n, i) => {
    let s = uniNode(n, compact, prev);
    const nx = row[i + 1];
    if (n.t === 'sym') {
      if (n.kind === 'rel' || (n.kind === 'bin' && !isUnaryCtx(prev))) s = compact ? s : ' ' + s + ' ';
      else if (n.kind === 'punct') s = s + ' ';
      else if (n.kind === 'fn' && nx && !(nx.t === 'delim' || nx.t === 'sup' || nx.t === 'sub' || (nx.t === 'sym' && nx.kind === 'open'))) s += ' ';
    } else if ((n.t === 'big' || n.t === 'under') && nx) s += ' ';
    else if (n.t === 'frac' && nx && !compact && !(nx.t === 'sym' && ['bin', 'rel', 'punct', 'close'].includes(nx.kind))) s += ' ';
    out += s;
    prev = n;
  });
  return compact ? out.trim() : out.replace(/ {2,}/g, ' ').trim();
}
function uniNode(n, compact) {
  const sc = n.s || [];
  switch (n.t) {
    case 'sym': return n.kind === 'space' ? ' ' : (n.u || n.v);
    case 'cmd': return '';
    case 'frac': return wrapU(uniRow(sc[0], true)) + '/' + wrapU(uniRow(sc[1], true));
    case 'binom': return 'C(' + uniRow(sc[0], true) + ', ' + uniRow(sc[1], true) + ')';
    case 'sup': return scriptU(sc[0], SUPM, '^');
    case 'sub': return scriptU(sc[0], SUBM, '_');
    case 'sqrt': return '√' + wrapU(uniRow(sc[0], true));
    case 'root': {
      const ix = uniRow(sc[0], true);
      const sign = ix === '3' ? '∛' : ix === '4' ? '∜' : (toScript(ix, SUPM) || ('(' + ix + ')')) + '√';
      return sign + wrapU(uniRow(sc[1], true));
    }
    case 'delim': return (n.l === '.' ? '' : n.l) + uniRow(sc[0], compact) + (n.r === '.' ? '' : n.r);
    case 'big': return (BIG[n.op] || '') + scriptU(sc[0], SUBM, '_') + scriptU(sc[1], SUPM, '^');
    case 'under': return n.v + (sc[0].length ? scriptU(sc[0], SUBM, '_') : '');
    case 'acc': {
      const a = ACC[n.a] || {};
      const s = uniRow(sc[0], true);
      const chars = Array.from(s);
      if (chars.length === 1) return s + a.u;
      if (a.each) return chars.map(c => c + a.u).join('');
      return n.a.slice(1) + '(' + s + ')';
    }
    case 'text': return sc[0].map(c => c.v).join('');
    case 'mat': {
      const rows = [];
      for (let r = 0; r < n.rows; r++) rows.push(sc.slice(r * n.cols, r * n.cols + n.cols).map(c => uniRow(c, true)));
      if (n.env.indexOf('cases') >= 0) return '{ ' + rows.map(r => r.join(', ')).join('; ');
      if (ALIGN_ENVS.has(n.env)) return rows.map(r => r.join(' ')).join('; ');
      const d = ENV_DELIM[n.env] || ['', ''];
      const body = n.cols === 1 ? rows.map(r => r[0]).join('; ') : rows.map(r => r.join(', ')).join('; ');
      return (d[0] === '.' ? '' : d[0]) + body + (d[1] === '.' ? '' : d[1]);
    }
  }
  return '';
}

/* =========================================================
   Editor state
   ========================================================= */
let root = [];
const cur = { row: root, i: 0, anchor: null };
let rowInfo = new WeakMap(), nodeRow = new WeakMap();
function relink() {
  rowInfo = new WeakMap(); nodeRow = new WeakMap();
  (function walk(row) {
    for (const n of row) {
      nodeRow.set(n, row);
      if (n.s) n.s.forEach((sl, k) => { rowInfo.set(sl, { node: n, k }); walk(sl); });
    }
  })(root);
}
const selRange = () => (cur.anchor == null || cur.anchor === cur.i) ? null : [Math.min(cur.anchor, cur.i), Math.max(cur.anchor, cur.i)];
const setCur = (row, i, anchor = null) => { cur.row = row; cur.i = Math.max(0, Math.min(i, row.length)); cur.anchor = anchor; };
const hasSlots = (n) => !!(n.s && n.s.length);
const hasContent = (n) => hasSlots(n) && n.s.some(sl => sl.length > 0);
function firstEmptySlot(nodes) {
  for (const n of nodes) {
    if (!n.s) continue;
    for (const sl of n.s) {
      if (sl.length === 0) return sl;
      const r = firstEmptySlot(sl);
      if (r) return r;
    }
  }
  return null;
}
function pathOf(row) {
  const path = [];
  let r = row;
  for (;;) {
    const info = rowInfo.get(r);
    if (!info) break;
    const pr = nodeRow.get(info.node);
    path.unshift([pr.indexOf(info.node), info.k]);
    r = pr;
  }
  return path;
}
function rowAt(path) {
  let r = root;
  for (const [i, k] of path) {
    const n = r[i];
    if (!n || !n.s || !n.s[k]) return root;
    r = n.s[k];
  }
  return r;
}
function isInside(row, nodes) {
  let r = row;
  for (;;) {
    const info = rowInfo.get(r);
    if (!info) return false;
    if (nodes.includes(info.node)) return true;
    r = nodeRow.get(info.node);
  }
}

/* ---------- history ---------- */
let hist = [], hpos = -1;
function snapshot() { return JSON.stringify({ root, path: pathOf(cur.row), i: cur.i }); }
function pushHistory() {
  const snap = snapshot();
  if (hist[hpos] === snap) return;
  hist = hist.slice(0, hpos + 1);
  hist.push(snap);
  if (hist.length > 300) hist.shift();
  hpos = hist.length - 1;
}
function restore(snap) {
  const o = JSON.parse(snap);
  root = o.root;
  relink();
  setCur(rowAt(o.path), o.i);
  refresh();
}
function undo() { commitCmd(false); if (hpos > 0) { hpos--; restore(hist[hpos]); } }
function redo() { if (hpos < hist.length - 1) { hpos++; restore(hist[hpos]); } }
function changed() { relink(); pushHistory(); refresh(); }

/* =========================================================
   Editing operations
   ========================================================= */
function wrapSlot(n) {
  switch (n.t) { case 'frac': case 'sqrt': case 'delim': case 'acc': case 'text': case 'binom': return 0; case 'root': return 1; }
  return -1;
}
function deleteSel() {
  const s = selRange();
  if (!s) return false;
  cur.row.splice(s[0], s[1] - s[0]);
  setCur(cur.row, s[0]);
  return true;
}
function insertNodes(nodes, wrap = true) {
  const s = selRange();
  const row = cur.row;
  if (s && wrap && nodes.length === 1 && wrapSlot(nodes[0]) >= 0) {
    const n = nodes[0];
    const taken = row.splice(s[0], s[1] - s[0]);
    n.s[wrapSlot(n)].push(...taken);
    row.splice(s[0], 0, n);
    relink();
    const e = firstEmptySlot([n]);
    if (e) setCur(e, 0); else setCur(row, s[0] + 1);
    return;
  }
  if (s) {
    if (nodes.length && (nodes[0].t === 'sup' || nodes[0].t === 'sub')) setCur(row, s[1]);
    else deleteSel();
  }
  row.splice(cur.i, 0, ...nodes);
  relink();
  const e = firstEmptySlot(nodes);
  if (e) setCur(e, 0); else setCur(row, cur.i + nodes.length);
}
function insertAt(row, i, nodes) {
  row.splice(i, 0, ...nodes);
  relink();
  const e = firstEmptySlot(nodes);
  if (e) setCur(e, 0); else setCur(row, i + nodes.length);
}
function removeNode(n) {
  const r = nodeRow.get(n);
  const i = r.indexOf(n);
  r.splice(i, 1);
  setCur(r, i);
}
function unwrapNode(n) {
  const r = nodeRow.get(n);
  const i = r.indexOf(n);
  const items = n.s[wrapSlot(n) >= 0 ? wrapSlot(n) : 0];
  r.splice(i, 1, ...items);
  setCur(r, i);
}

/* ---------- pending backslash command ---------- */
function cmdBefore() { const n = cur.row[cur.i - 1]; return n && n.t === 'cmd' ? n : null; }
const CMD_ALIAS = { matrix: '\\begin{pmatrix}&\\\\&\\end{pmatrix}', pmatrix: '\\begin{pmatrix}&\\\\&\\end{pmatrix}', bmatrix: '\\begin{bmatrix}&\\\\&\\end{bmatrix}', vmatrix: '\\begin{vmatrix}&\\\\&\\end{vmatrix}', cases: '\\begin{cases}&\\\\&\\end{cases}', abs: '\\left|\\right|', norm: '\\left\\|\\right\\|', nthroot: '\\sqrt[]{}', root: '\\sqrt[]{}', paren: '\\left(\\right)', text: '\\text{}', R: '\\mathbb{R}', N: '\\mathbb{N}', Z: '\\mathbb{Z}', Q: '\\mathbb{Q}', C: '\\mathbb{C}', E: '\\mathbb{E}' };
function commitCmd(record = true) {
  const n = cmdBefore();
  if (!n) return false;
  const row = cur.row, i = cur.i - 1;
  row.splice(i, 1);
  setCur(row, i);
  if (n.buf) {
    const src = CMD_ALIAS[n.buf] || ('\\' + n.buf);
    const { row: nodes, unknown } = parseLatex(src);
    if (unknown.length) toast('Unknown command \\' + n.buf + '. It stays as raw LaTeX.');
    insertNodes(nodes, true);
  }
  if (record) changed();
  return true;
}

/* ---------- typing ---------- */
function inTextSlot() { const info = rowInfo.get(cur.row); return !!(info && info.node.t === 'text'); }
function typeChar(ch) {
  const cmd = cmdBefore();
  if (cmd) {
    if (/^[a-zA-Z]$/.test(ch)) { cmd.buf += ch; changed(); return; }
    commitCmd(false);
    if (ch === ' ') { changed(); return; }
  }
  if (inTextSlot()) { deleteSel(); cur.row.splice(cur.i, 0, txtSym(ch)); setCur(cur.row, cur.i + 1); changed(); return; }
  switch (ch) {
    case '\\': deleteSel(); cur.row.splice(cur.i, 0, { t: 'cmd', buf: '' }); setCur(cur.row, cur.i + 1); break;
    case '/': fracFromPrev(); break;
    case '^': insertNodes([{ t: 'sup', s: [[]] }], false); break;
    case '_': insertNodes([{ t: 'sub', s: [[]] }], false); break;
    case '(': insertNodes([{ t: 'delim', l: '(', r: ')', s: [[]] }]); break;
    case '[': insertNodes([{ t: 'delim', l: '[', r: ']', s: [[]] }]); break;
    case '{': insertNodes([{ t: 'delim', l: '{', r: '}', s: [[]] }]); break;
    case ')': case ']': case '}': {
      const info = rowInfo.get(cur.row);
      const want = ch === '}' ? '}' : ch;
      if (info && info.node.t === 'delim' && info.node.r === want && cur.i === cur.row.length && !selRange()) {
        const pr = nodeRow.get(info.node);
        setCur(pr, pr.indexOf(info.node) + 1);
      } else insertNodes([charSym(ch)], false);
      break;
    }
    case ' ': {
      const info = rowInfo.get(cur.row);
      if (info && (info.node.t === 'sup' || info.node.t === 'sub') && cur.i === cur.row.length) {
        const pr = nodeRow.get(info.node); setCur(pr, pr.indexOf(info.node) + 1);
      } else return;
      break;
    }
    case '*': insertNodes([symOf(SYM.get('\\cdot'))], false); break;
    case '>': {
      const pr = cur.row[cur.i - 1], pp = cur.row[cur.i - 2];
      if (!selRange() && pr && pr.t === 'sym' && (pr.latex === '-' || pr.latex === '=')) {
        const both = !!(pp && pp.t === 'sym' && pp.latex === '<');
        const name = pr.latex === '-' ? (both ? '\\leftrightarrow' : '\\to') : (both ? '\\Leftrightarrow' : '\\Rightarrow');
        const at = cur.i - (both ? 2 : 1);
        cur.row.splice(at, both ? 2 : 1, symOf(SYM.get(name)));
        setCur(cur.row, at + 1);
      } else insertNodes([charSym(ch)], false);
      break;
    }
    default:
      insertNodes([charSym(ch)], false);
      if (/^[a-zA-Z]$/.test(ch)) autoFn();
  }
  changed();
}
function autoFn() {
  const row = cur.row;
  let j = cur.i, s = '';
  while (j > 0) {
    const n = row[j - 1];
    if (n.t === 'sym' && n.kind === 'ord' && /^[a-zA-Z]$/.test(n.latex)) { s = n.latex + s; j--; } else break;
  }
  const prev = row[j - 1];
  if (prev && prev.t === 'sym' && prev.kind === 'fn' && AUTO.includes(prev.v + s)) {
    const at = j - 1;
    row.splice(at, cur.i - at, fnSym(prev.v + s));
    setCur(row, at + 1);
    return;
  }
  for (const name of AUTO) {
    if (s.endsWith(name)) {
      const at = cur.i - name.length;
      if (name === 'lim') {
        const n = { t: 'under', op: '\\lim', v: 'lim', s: [[]] };
        row.splice(at, name.length, n);
        relink();
        setCur(n.s[0], 0);
      } else {
        row.splice(at, name.length, fnSym(name));
        setCur(row, at + 1);
      }
      return;
    }
  }
}
function fracFromPrev() {
  if (selRange()) { insertNodes([{ t: 'frac', s: [[], []] }]); const info = rowInfo.get(cur.row); if (info && info.node.t === 'frac') setCur(info.node.s[1], 0); return; }
  const row = cur.row;
  let j = cur.i;
  while (j > 0) {
    const n = row[j - 1];
    if (n.t === 'sym' && ['bin', 'rel', 'punct', 'open', 'space', 'fn'].includes(n.kind)) break;
    if (n.t === 'big' || n.t === 'under' || n.t === 'cmd') break;
    j--;
  }
  const taken = row.splice(j, cur.i - j);
  const f = { t: 'frac', s: [taken, []] };
  row.splice(j, 0, f);
  relink();
  setCur(taken.length ? f.s[1] : f.s[0], 0);
}

/* ---------- navigation ---------- */
function moveH(dir, shift) {
  if (commitCmd()) return;
  const row = cur.row;
  if (shift) {
    const a = cur.anchor == null ? cur.i : cur.anchor;
    const ni = cur.i + dir;
    if (ni >= 0 && ni <= row.length) { setCur(row, ni, a); }
    else {
      const info = rowInfo.get(row);
      if (info) { const pr = nodeRow.get(info.node); const k = pr.indexOf(info.node); setCur(pr, dir > 0 ? k + 1 : k, dir > 0 ? k : k + 1); }
    }
    refresh();
    return;
  }
  const s = selRange();
  if (s) { setCur(row, dir < 0 ? s[0] : s[1]); refresh(); return; }
  if (dir > 0) {
    if (cur.i < row.length) {
      const n = row[cur.i];
      if (hasSlots(n)) setCur(n.s[0], 0); else setCur(row, cur.i + 1);
    } else exitSlot(1);
  } else {
    if (cur.i > 0) {
      const n = row[cur.i - 1];
      if (hasSlots(n)) { const sl = n.s[n.s.length - 1]; setCur(sl, sl.length); } else setCur(row, cur.i - 1);
    } else exitSlot(-1);
  }
  refresh();
}
function exitSlot(dir) {
  const info = rowInfo.get(cur.row);
  if (!info) return false;
  const { node, k } = info;
  const pr = nodeRow.get(node);
  const nk = k + dir;
  if (nk >= 0 && nk < node.s.length) { const sl = node.s[nk]; setCur(sl, dir > 0 ? 0 : sl.length); }
  else { const idx = pr.indexOf(node); setCur(pr, dir > 0 ? idx + 1 : idx); }
  return true;
}
function vNeighbor(node, k, dir) {
  switch (node.t) {
    case 'frac': case 'binom': return (k === 0 && dir > 0) ? 1 : (k === 1 && dir < 0) ? 0 : -1;
    case 'big': return (k === 0 && dir < 0) ? 1 : (k === 1 && dir > 0) ? 0 : -1;
    case 'root': return (k === 0 && dir > 0) ? 1 : (k === 1 && dir < 0) ? 0 : -1;
    case 'mat': { const nk = k + dir * node.cols; return nk >= 0 && nk < node.s.length ? nk : -1; }
  }
  return -1;
}
function moveV(dir) {
  commitCmd();
  const cx = caretPos(cur.row, cur.i);
  let r = cur.row;
  for (;;) {
    const info = rowInfo.get(r);
    if (!info) break;
    const t = vNeighbor(info.node, info.k, dir);
    if (t >= 0) {
      const target = info.node.s[t];
      const x = cx ? cx.clientX : 0;
      setCur(target, cx ? idxFromX(target, x) : 0);
      refresh();
      return;
    }
    r = nodeRow.get(info.node);
  }
}
function tab(shift) {
  if (commitCmd()) return true;
  if (!rowInfo.get(cur.row)) return false;
  exitSlot(shift ? -1 : 1);
  refresh();
  return true;
}
function backspace() {
  const cmd = cmdBefore();
  if (cmd) { if (cmd.buf) cmd.buf = cmd.buf.slice(0, -1); else { cur.row.splice(cur.i - 1, 1); setCur(cur.row, cur.i - 1); } changed(); return; }
  if (deleteSel()) { changed(); return; }
  const row = cur.row;
  if (cur.i > 0) {
    const n = row[cur.i - 1];
    if (hasContent(n)) { setCur(row, cur.i, cur.i - 1); refresh(); return; }
    row.splice(cur.i - 1, 1);
    setCur(row, cur.i - 1);
    changed();
    return;
  }
  const info = rowInfo.get(row);
  if (!info) return;
  const n = info.node;
  if (!hasContent(n)) { removeNode(n); changed(); return; }
  if (n.s.length === 1 || (n.t === 'root' && info.k === 1)) {
    if (n.t === 'mat') { exitSlot(-1); refresh(); return; }
    unwrapNode(n); changed(); return;
  }
  exitSlot(-1);
  refresh();
}
function del() {
  if (commitCmd()) return;
  if (deleteSel()) { changed(); return; }
  const row = cur.row;
  if (cur.i < row.length) {
    const n = row[cur.i];
    if (hasContent(n)) { setCur(row, cur.i + 1, cur.i); refresh(); return; }
    row.splice(cur.i, 1);
    changed();
    return;
  }
  const info = rowInfo.get(row);
  if (!info) return;
  if (!hasContent(info.node)) { removeNode(info.node); changed(); return; }
  exitSlot(1);
  refresh();
}
function selectAll() { commitCmd(); setCur(root, root.length, 0); refresh(); }

/* ---------- matrix actions ---------- */
function findMat() {
  let r = cur.row;
  for (;;) {
    const info = rowInfo.get(r);
    if (!info) return null;
    if (info.node.t === 'mat') return { m: info.node, k: info.k };
    r = nodeRow.get(info.node);
  }
}
function matAction(kind) {
  const f = findMat();
  if (!f) { toast('Put the cursor inside a matrix or cases block first.'); return; }
  const { m, k } = f;
  const r = Math.floor(k / m.cols), c = k % m.cols;
  const cells = [];
  for (let i = 0; i < m.rows; i++) cells.push(m.s.slice(i * m.cols, i * m.cols + m.cols));
  let focus = null;
  if (kind === 'addRow') { const nr = Array.from({ length: m.cols }, () => []); cells.splice(r + 1, 0, nr); m.rows++; focus = nr[0]; }
  if (kind === 'addCol') { cells.forEach(rr => rr.splice(c + 1, 0, [])); m.cols++; focus = cells[r][c + 1]; }
  if (kind === 'delRow') { if (m.rows < 2) { toast('A matrix needs at least one row.'); return; } cells.splice(r, 1); m.rows--; focus = cells[Math.min(r, m.rows - 1)][c]; }
  if (kind === 'delCol') { if (m.cols < 2) { toast('A matrix needs at least one column.'); return; } cells.forEach(rr => rr.splice(c, 1)); m.cols--; focus = cells[r][Math.min(c, m.cols - 1)]; }
  m.s = [].concat(...cells);
  relink();
  setCur(focus, focus.length);
  changed();
}

/* =========================================================
   Rendering
   ========================================================= */
const $ = (s) => document.querySelector(s);
function h(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
let rowEls = new WeakMap(), rowNodeEls = new WeakMap();
let LIVE = false;
function svgDelim(ch, side) {
  const sp = h('span', 'dl ' + side);
  if (ch && ch !== '.') sp.innerHTML = '<svg viewBox="0 0 10 100" preserveAspectRatio="none" aria-hidden="true"><path d="' + (DPATH[ch] || DPATH['|']) + '"/></svg>';
  return sp;
}
function svgRad() {
  const sp = h('span', 'rad');
  sp.innerHTML = '<svg viewBox="0 0 20 100" preserveAspectRatio="none" aria-hidden="true"><path d="M1 62 L5.5 56 L10.5 97 L19 1.2 L20.5 1.2"/></svg>';
  return sp;
}
function symCls(n, prev) {
  let c = 'n sym';
  const k = n.kind;
  if (k === 'ord') { if ((/^[A-Za-z]$/.test(n.v) && !n.cls) || /^[α-ωϵϑϕϱϖ]$/.test(n.v)) c += ' it'; }
  else if (k === 'bin') c += isUnaryCtx(prev) ? ' un' : ' bin';
  else if (k === 'rel') c += ' rel';
  else if (k === 'punct') c += ' punct';
  else if (k === 'fn') c += ' fn';
  else if (k === 'txt') c += ' txtc';
  else if (k === 'space') c += ' sp ' + (SPACE_CMDS[n.latex] || 's3');
  if (n.cls) c += ' ' + n.cls;
  if (n.raw) c += ' raw';
  return c;
}
function renderRow(row, cls) {
  const el = h('span', 'row' + (cls ? ' ' + cls : ''));
  el._row = row;
  const els = [];
  const sel = LIVE && row === cur.row ? selRange() : null;
  const mark = (e, i) => { if (sel && i >= sel[0] && i < sel[1]) e.classList.add('sel'); };
  if (!row.length) { el.classList.add('empty'); el.append(h('span', 'ph')); }
  for (let i = 0; i < row.length; i++) {
    const n = row[i], nx = row[i + 1];
    if (nx && ((n.t === 'sub' && nx.t === 'sup') || (n.t === 'sup' && nx.t === 'sub'))) {
      const a = renderNode(n, row[i - 1]), b = renderNode(nx, n);
      const pair = h('span', 'pair');
      pair.append(n.t === 'sup' ? a : b, n.t === 'sup' ? b : a);
      el.append(pair);
      els.push(a, b);
      mark(a, i); mark(b, i + 1);
      i++;
      continue;
    }
    const e = renderNode(n, row[i - 1]);
    mark(e, i);
    el.append(e);
    els.push(e);
  }
  if (LIVE) { rowEls.set(row, el); rowNodeEls.set(row, els); if (row === cur.row) el.classList.add('active'); }
  return el;
}
function renderNode(n, prev) {
  const sc = n.s || [];
  let el;
  switch (n.t) {
    case 'sym': el = h('span', symCls(n, prev), n.raw ? n.latex : (n.kind === 'space' ? '' : n.v)); break;
    case 'cmd': el = h('span', 'n cmd', '\\' + n.buf); break;
    case 'frac': el = h('span', 'n frac'); el.append(renderRow(sc[0], 'num'), h('span', 'bar'), renderRow(sc[1], 'den')); break;
    case 'binom': {
      el = h('span', 'n delim');
      const mid = h('span', 'frac nobar dbody');
      mid.append(renderRow(sc[0], 'num'), h('span', 'bar'), renderRow(sc[1], 'den'));
      el.append(svgDelim('(', 'l'), mid, svgDelim(')', 'r'));
      break;
    }
    case 'sup': el = h('span', 'n sup'); el.append(renderRow(sc[0], 'script')); break;
    case 'sub': el = h('span', 'n sub'); el.append(renderRow(sc[0], 'script')); break;
    case 'sqrt': el = h('span', 'n sqrt'); el.append(svgRad(), renderRow(sc[0], 'rbody')); break;
    case 'root': el = h('span', 'n sqrt nroot'); el.append(renderRow(sc[0], 'rindex'), svgRad(), renderRow(sc[1], 'rbody')); break;
    case 'delim': el = h('span', 'n delim'); el.append(svgDelim(n.l, 'l'), renderRow(sc[0], 'dbody'), svgDelim(n.r, 'r')); break;
    case 'big': {
      const side = SIDE.has(n.op);
      el = h('span', 'n big ' + (side ? 'side' : 'lims'));
      const g = h('span', 'bigop', BIG[n.op] || '?');
      if (side) { const col = h('span', 'limcol'); col.append(renderRow(sc[1], 'script up'), renderRow(sc[0], 'script lo')); el.append(g, col); }
      else el.append(renderRow(sc[1], 'script up'), g, renderRow(sc[0], 'script lo'));
      break;
    }
    case 'under': el = h('span', 'n under'); el.append(h('span', 'opname', n.v), renderRow(sc[0], 'script lo')); break;
    case 'acc': {
      const a = ACC[n.a] || { m: '?' };
      el = h('span', 'n acc' + (a.line === 'over' ? ' over' : a.line === 'under' ? ' underl' : ''));
      if (!a.line) el.append(h('span', 'accmark' + (a.vec ? ' vec' : ''), a.m));
      el.append(renderRow(sc[0], 'abody'));
      break;
    }
    case 'text': el = h('span', 'n textn'); el.append(renderRow(sc[0], 'txt')); break;
    case 'mat': {
      const d = ENV_DELIM[n.env] || ['.', '.'];
      const cls = ALIGN_ENVS.has(n.env) ? ' align nodelim' : (n.env.indexOf('cases') >= 0 ? ' cases leftonly' : (d[0] === '.' && d[1] === '.' ? ' nodelim' : ''));
      el = h('span', 'n mat' + cls);
      const grid = h('span', 'grid');
      grid.style.gridTemplateColumns = 'repeat(' + n.cols + ', auto)';
      sc.forEach((cell, k) => grid.append(renderRow(cell, 'cell c' + ((k % n.cols) % 2))));
      el.append(svgDelim(d[0], 'l'), grid, svgDelim(d[1], 'r'));
      break;
    }
    default: el = h('span', 'n', '?');
  }
  el._node = n;
  return el;
}
function renderMini(nodes) {
  const box = h('span', 'mini');
  const wasLive = LIVE;
  LIVE = false;
  box.append(renderRow(nodes, ''));
  LIVE = wasLive;
  return box;
}

/* ---------- stage refresh ---------- */
const eqEl = $('#eq'), canvas = $('#canvas'), caretEl = $('#caret'), dropEl = $('#dropcaret'), kbd = $('#kbd'), stage = $('#stage');
function refresh() {
  LIVE = true;
  rowEls = new WeakMap(); rowNodeEls = new WeakMap();
  const r = renderRow(root, 'root');
  if (!root.length) r.firstChild.textContent = 'Drag symbols here, or click and start typing';
  eqEl.replaceChildren(r);
  LIVE = false;
  placeCaret();
  updateOutputs();
  $('#bUndo').disabled = hpos <= 0;
  $('#bRedo').disabled = hpos >= hist.length - 1;
}
function caretPos(row, i) {
  const rEl = rowEls.get(row);
  if (!rEl) return null;
  const els = rowNodeEls.get(row) || [];
  const cb = canvas.getBoundingClientRect();
  const rr = rEl.getBoundingClientRect();
  let x, top = rr.top, ht = rr.height;
  if (!els.length) {
    const ph = rEl.querySelector('.ph');
    const pr = (ph || rEl).getBoundingClientRect();
    x = row === root ? pr.left : pr.left + pr.width / 2;
    top = pr.top - 2; ht = pr.height + 4;
    if (row === root) { top = rr.top - 6; ht = rr.height + 12; }
  } else if (i < els.length) x = els[i].getBoundingClientRect().left;
  else x = els[els.length - 1].getBoundingClientRect().right;
  return { clientX: x, left: x - cb.left + canvas.scrollLeft - 1, top: top - cb.top + canvas.scrollTop, h: Math.max(ht, 14) };
}
function placeCaret() {
  const p = caretPos(cur.row, cur.i);
  if (!p || selRange()) { caretEl.hidden = true; }
  else {
    caretEl.hidden = false;
    caretEl.style.left = p.left + 'px'; caretEl.style.top = p.top + 'px'; caretEl.style.height = p.h + 'px';
    kbd.style.left = Math.min(p.left, canvas.scrollWidth - 4) + 'px'; kbd.style.top = p.top + 'px';
    const vis = p.left - canvas.scrollLeft;
    if (vis < 16) canvas.scrollLeft = Math.max(0, p.left - 40);
    else if (vis > canvas.clientWidth - 16) canvas.scrollLeft = p.left - canvas.clientWidth + 40;
    caretEl.style.animation = 'none'; void caretEl.offsetWidth; caretEl.style.animation = '';
  }
}
function idxFromX(row, x) {
  const els = rowNodeEls.get(row) || [];
  for (let i = 0; i < els.length; i++) {
    const r = els[i].getBoundingClientRect();
    if (x < r.left + r.width / 2) return i;
  }
  return els.length;
}
function hitTest(x, y) {
  const el = document.elementFromPoint(x, y);
  if (!el || !canvas.contains(el)) return null;
  let rEl = el.closest('.row');
  if (!rEl || !eqEl.contains(rEl)) rEl = rowEls.get(root);
  const row = rEl._row;
  return { row, i: idxFromX(row, x) };
}

/* =========================================================
   Outputs
   ========================================================= */
const outLatex = $('#outLatex'), outUni = $('#outUni'), outMml = $('#outMml'), preview = $('#preview');
const outImg = $('#outImg'), imgWrap = $('#imgWrap'), imgWait = $('#imgWait'), imgSize = $('#imgSize');
let latexNow = '', mmlNow = '', svgNow = '', pngBlob = null, mjTimer = 0, imgUrl = '';
const imgOpt = { ink: 'dark', bg: 'clear' };
function fitRows(ta, max) { ta.rows = Math.min(max, Math.max(1, Math.ceil(ta.value.length / 70), ta.value.split('\n').length)); }
function updateOutputs() {
  latexNow = texRow(root);
  outLatex.value = latexNow;
  outUni.value = uniRow(root, false);
  fitRows(outLatex, 6); fitRows(outUni, 4);
  store.set('eqw-draft', latexNow);
  scheduleLogic();
  clearTimeout(mjTimer);
  mjTimer = setTimeout(typeset, 140);
}
function mjReady() { return !!(window.__mjReady && window.MathJax && MathJax.tex2svg); }
function typeset() {
  if (!mjReady()) return;
  if (!latexNow) {
    preview.replaceChildren(h('span', 'wait', 'The typeset equation appears here.'));
    outMml.value = ''; svgNow = ''; pngBlob = null; outImg.hidden = true; imgWait.hidden = false; imgWait.textContent = 'Nothing to draw yet.'; imgSize.textContent = '';
    return;
  }
  let node;
  try { node = MathJax.tex2svg(latexNow, { display: true }); } catch (e) { preview.replaceChildren(h('span', 'err', 'The typesetter could not read this LaTeX.')); return; }
  const err = node.querySelector('[data-mjx-error]');
  preview.replaceChildren(node);
  if (err) preview.append(h('span', 'err', ' ' + err.getAttribute('data-mjx-error')));
  try {
    let mml = MathJax.tex2mml(latexNow, { display: true });
    mml = mml.replace(/\s+data-[a-z-]+="[^"]*"/g, '');
    if (mml.indexOf('xmlns=') < 0) mml = mml.replace('<math', '<math xmlns="http://www.w3.org/1998/Math/MathML"');
    mmlNow = mml;
  } catch (e) { mmlNow = ''; }
  outMml.value = mmlNow;
  fitRows(outMml, 8);
  makeImage(node.querySelector('svg'));
}
function makeImage(svg) {
  if (!svg) return;
  const s = svg.cloneNode(true);
  const EX = 8.5, SCALE = 4;
  const w = parseFloat(s.getAttribute('width')) * EX, ht = parseFloat(s.getAttribute('height')) * EX;
  const ink = imgOpt.ink === 'dark' ? '#0a0e13' : '#f3f1ec';
  s.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  s.setAttribute('width', w.toFixed(2) + 'px');
  s.setAttribute('height', ht.toFixed(2) + 'px');
  s.setAttribute('style', 'color:' + ink);
  s.removeAttribute('focusable'); s.removeAttribute('role');
  let str = new XMLSerializer().serializeToString(s);
  if (str.indexOf('xlink:href') >= 0 && str.indexOf('xmlns:xlink') < 0) str = str.replace('<svg', '<svg xmlns:xlink="http://www.w3.org/1999/xlink"');
  svgNow = str.replace(/currentColor/g, ink);
  const img = new Image();
  const pad = 12;
  img.onload = () => {
    const cw = Math.ceil((w + pad * 2) * SCALE), ch = Math.ceil((ht + pad * 2) * SCALE);
    const cv = document.createElement('canvas');
    cv.width = cw; cv.height = ch;
    const ctx = cv.getContext('2d');
    if (imgOpt.bg === 'white') { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cw, ch); }
    ctx.drawImage(img, pad * SCALE, pad * SCALE, w * SCALE, ht * SCALE);
    cv.toBlob((blob) => {
      if (!blob) return;
      pngBlob = blob;
      if (imgUrl) URL.revokeObjectURL(imgUrl);
      imgUrl = URL.createObjectURL(blob);
      outImg.src = imgUrl;
      outImg.style.width = Math.round(cw / SCALE * 1.6) + 'px';
      outImg.hidden = false; imgWait.hidden = true;
      imgSize.textContent = cw + ' × ' + ch + ' px';
    }, 'image/png');
  };
  img.onerror = () => { imgWait.hidden = false; imgWait.textContent = 'This browser could not draw the image.'; };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgNow);
  imgWrap.classList.toggle('white', imgOpt.bg === 'white');
  imgWrap.classList.toggle('inkdark', imgOpt.ink === 'dark');
  imgWrap.classList.toggle('inklight', imgOpt.ink !== 'dark');
}
window.__onMathJax = () => {
  try { if (!document.getElementById('MJX-SVG-styles')) document.head.appendChild(MathJax.svgStylesheet()); } catch (e) { /* ignore */ }
  typeset(); renderSaved(); renderExamples();
};

/* ---------- copying ---------- */
let toastTimer = 0;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}
function flash(btn, text) {
  if (!btn) return;
  const old = btn.innerHTML;
  btn.classList.add('done');
  btn.textContent = text;
  setTimeout(() => { btn.classList.remove('done'); btn.innerHTML = old; }, 1400);
}
function copyText(text, btn, field) {
  if (!text) { toast('Nothing to copy yet.'); return; }
  const fallback = () => {
    if (field) { field.focus(); field.select(); toast('Copying is blocked here. The text is selected, so press Ctrl+C or Cmd+C.'); }
    else toast('Copying is blocked in this browser.');
  };
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => flash(btn, 'Copied'), fallback);
    else fallback();
  } catch (e) { fallback(); }
}
document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', () => { const f = $('#' + b.dataset.copy); copyText(f.value, b, f); }));
$('#bCopySvg').addEventListener('click', (e) => copyText(svgNow, e.currentTarget, null));
$('#bCopyImg').addEventListener('click', (e) => {
  const btn = e.currentTarget;
  if (!pngBlob) { toast('The image is not ready yet.'); return; }
  try {
    if (!window.ClipboardItem || !navigator.clipboard || !navigator.clipboard.write) throw new Error('no');
    navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })]).then(() => flash(btn, 'Copied'), () => toast('Image copying is blocked here. Right-click or long-press the picture instead.'));
  } catch (err) { toast('Image copying is blocked here. Right-click or long-press the picture instead.'); }
});
function segment(id, key) {
  const seg = $(id);
  seg.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    imgOpt[key] = b.dataset.v;
    seg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    store.set('eqw-img', JSON.stringify(imgOpt));
    typeset();
  });
}
segment('#segInk', 'ink'); segment('#segBg', 'bg');
try {
  const saved = JSON.parse(store.get('eqw-img') || 'null');
  if (saved) {
    Object.assign(imgOpt, saved);
    for (const [id, key] of [['#segInk', 'ink'], ['#segBg', 'bg']]) $(id).querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.v === imgOpt[key])));
  }
} catch (e) { /* ignore */ }

/* =========================================================
   Palette
   ========================================================= */
const T = (latex, name, wide) => ({ latex, name, wide: wide !== false });
const S = (list) => list.trim().split(/\s+/).map(l => {
  const e = SYM.get(l);
  return { latex: l, name: e ? e.name : (CHARNAME[l] || l), wide: false };
});
const A = (action, label, name) => ({ action, label, name });
const GROUPS = [
  { id: 'struct', name: 'Structures', items: [
    T('\\frac{}{}', 'fraction (type /)'), T('^{}', 'power superscript exponent (type ^)'), T('_{}', 'subscript index (type _)'), T('_{}^{}', 'subscript and superscript'),
    T('\\sqrt{}', 'square root'), T('\\sqrt[]{}', 'nth root cube root'), T('\\left(\\right)', 'parentheses (type ( )'), T('\\left[\\right]', 'square brackets'),
    T('\\left\\{\\right\\}', 'braces curly'), T('\\left|\\right|', 'absolute value'), T('\\left\\|\\right\\|', 'norm'), T('\\left\\langle\\right\\rangle', 'angle brackets inner product'),
    T('\\left\\lfloor\\right\\rfloor', 'floor'), T('\\left\\lceil\\right\\rceil', 'ceiling'), T('\\binom{}{}', 'binomial coefficient choose'), T('\\text{}', 'text words'),
    T('\\begin{cases}&\\\\&\\end{cases}', 'cases piecewise'), T('\\begin{pmatrix}&\\\\&\\end{pmatrix}', 'matrix 2 by 2')
  ] },
  { id: 'ops', name: 'Operators', items: S('+ - \\pm \\mp \\times \\div \\cdot \\ast \\circ \\bullet \\oplus \\ominus \\otimes \\odot \\star \\dagger / ! \\% \\infty \\ldots \\cdots \\vdots \\ddots \' \\setminus \\degree').concat([T('^{\\circ}', 'degrees superscript circle', false)]) },
  { id: 'rel', name: 'Relations', items: S('= \\neq < > \\le \\ge \\leqslant \\geqslant \\ll \\gg \\approx \\simeq \\cong \\equiv \\sim \\propto \\triangleq \\doteq \\parallel \\perp \\mid \\nmid \\prec \\succ \\preceq \\succeq :') },
  { id: 'greek', name: 'Greek', items: [{ sub: 'Lowercase' }].concat(S('\\alpha \\beta \\gamma \\delta \\epsilon \\varepsilon \\zeta \\eta \\theta \\vartheta \\iota \\kappa \\lambda \\mu \\nu \\xi \\pi \\varpi \\rho \\varrho \\sigma \\varsigma \\tau \\upsilon \\phi \\varphi \\chi \\psi \\omega'), [{ sub: 'Uppercase' }], S('\\Gamma \\Delta \\Theta \\Lambda \\Xi \\Pi \\Sigma \\Upsilon \\Phi \\Psi \\Omega')) },
  { id: 'calc', name: 'Calculus', items: [
    T('\\sum_{}^{}', 'sum sigma summation'), T('\\prod_{}^{}', 'product pi'), T('\\int_{}^{}', 'integral'), T('\\iint_{}^{}', 'double integral'), T('\\iiint_{}^{}', 'triple integral'), T('\\oint_{}^{}', 'contour line integral'),
    T('\\lim_{}', 'limit'), T('\\frac{d}{dx}', 'derivative d/dx'), T('\\frac{dy}{dx}', 'derivative dy/dx'), T('\\frac{d^{2}}{dx^{2}}', 'second derivative'), T('\\frac{\\partial}{\\partial x}', 'partial derivative'),
    T('\\,dx', 'differential dx'), T('e^{}', 'exponential e power'), T('\\left.\\right|_{}^{}', 'evaluated at bar limits')
  ].concat(S('\\partial \\nabla \\infty \\Delta \' \\to \\approx')) },
  { id: 'logic', name: 'Logic', items: logicItems },
  { id: 'sets', name: 'Sets', items: S('\\in \\notin \\ni \\subset \\supset \\subseteq \\supseteq \\subsetneq \\cup \\cap \\setminus \\emptyset \\aleph \\forall \\exists \\mid')
      .concat([T('\\mathbb{N}', 'natural numbers', false), T('\\mathbb{Z}', 'integers', false), T('\\mathbb{Q}', 'rational numbers', false), T('\\mathbb{R}', 'real numbers', false), T('\\mathbb{C}', 'complex numbers', false),
        T('\\bigcup_{}^{}', 'big union'), T('\\bigcap_{}^{}', 'big intersection'), T('\\left\\{\\mid\\right\\}', 'set builder such that'), T('^{c}', 'complement'), T('\\mathcal{P}\\left(\\right)', 'power set')]) },
  { id: 'arrows', name: 'Arrows', items: S('\\to \\leftarrow \\leftrightarrow \\Rightarrow \\Leftarrow \\Leftrightarrow \\longrightarrow \\longleftarrow \\implies \\impliedby \\iff \\mapsto \\longmapsto \\uparrow \\downarrow \\updownarrow \\Uparrow \\Downarrow \\nearrow \\searrow \\nwarrow \\swarrow \\hookrightarrow \\rightleftharpoons \\rightharpoonup \\leftharpoonup') },
  { id: 'mat', name: 'Matrices & stats', items: [
    { sub: 'Matrices' },
    T('\\begin{pmatrix}&\\\\&\\end{pmatrix}', 'matrix 2 by 2 parentheses'), T('\\begin{bmatrix}&\\\\&\\end{bmatrix}', 'matrix 2 by 2 brackets'), T('\\begin{vmatrix}&\\\\&\\end{vmatrix}', 'determinant bars'),
    T('\\begin{pmatrix}&&\\\\&&\\\\&&\\end{pmatrix}', 'matrix 3 by 3'), T('\\begin{pmatrix}\\\\\\\\\\end{pmatrix}', 'column vector'), T('\\begin{cases}&\\\\&\\end{cases}', 'cases piecewise'),
    A('addRow', '+ Row', 'add row below the cursor'), A('addCol', '+ Col', 'add column right of the cursor'), A('delRow', '− Row', 'remove the cursor row'), A('delCol', '− Col', 'remove the cursor column'),
    T('^{\\top}', 'transpose', false), T('^{-1}', 'inverse', false), T('\\operatorname{tr}', 'trace'), T('\\det', 'determinant det'),
    { sub: 'Statistics' },
    T('\\mathbb{E}\\left[\\right]', 'expected value expectation'), T('\\operatorname{Var}\\left(\\right)', 'variance'), T('\\operatorname{Cov}\\left(\\right)', 'covariance'), T('P\\left(\\right)', 'probability'),
    T('P\\left(\\mid\\right)', 'conditional probability given'), T('\\bar{x}', 'sample mean x bar', false), T('\\hat{\\theta}', 'estimate theta hat', false), T('\\sigma^{2}', 'variance sigma squared', false),
    T('\\mathcal{N}\\left(\\mu,\\sigma^{2}\\right)', 'normal distribution gaussian'), T('\\binom{}{}', 'n choose k binomial')
  ].concat(S('\\sim \\propto \\perp \\mid')) },
  { id: 'acc', name: 'Accents', items: [
    T('\\hat{}', 'hat', false), T('\\bar{}', 'bar mean', false), T('\\vec{}', 'vector arrow', false), T('\\dot{}', 'dot time derivative', false), T('\\ddot{}', 'double dot second derivative', false),
    T('\\tilde{}', 'tilde', false), T('\\check{}', 'check', false), T('\\breve{}', 'breve', false), T('\\overline{}', 'overline conjugate', true), T('\\underline{}', 'underline', true),
    T('\\widehat{}', 'wide hat', true), T('\\widetilde{}', 'wide tilde', true), T('\\overrightarrow{}', 'arrow over vector AB', true)
  ] },
  { id: 'fn', name: 'Functions', items: S('\\sin \\cos \\tan \\sec \\csc \\cot \\arcsin \\arccos \\arctan \\sinh \\cosh \\tanh \\log \\ln \\exp \\det \\gcd \\max \\min \\sup \\inf \\bmod')
      .map(x => Object.assign(x, { wide: x.latex.length > 5, name: (x.name === x.latex ? x.latex.slice(1) : x.name) + ' function' }))
      .concat([T('\\log_{}', 'log base'), T('\\max_{}', 'max over arg'), T('\\min_{}', 'min over'), T('\\operatorname*{arg\\,max}_{}', 'arg max argmax'), T('\\operatorname*{arg\\,min}_{}', 'arg min argmin'), T('f\\left(\\right)', 'function f of x')]) }
];

const palGrid = $('#palGrid'), palTabs = $('#palTabs'), palTitle = $('#palTitle'), palSearch = $('#palSearch');
let activeGroup = store.get('eqw-tab') || 'struct';
if (!GROUPS.some(g => g.id === activeGroup)) activeGroup = 'struct';
function itemButton(it) {
  const b = h('button', 'pi' + (it.wide ? ' wide' : '') + (it.action ? ' act' : ''));
  b.type = 'button';
  if (it.action) {
    b.textContent = it.label;
    b.dataset.tip = it.name.charAt(0).toUpperCase() + it.name.slice(1);
    b.setAttribute('aria-label', it.name);
    b.addEventListener('click', () => matAction(it.action));
    b.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') e.preventDefault(); });
    return b;
  }
  const parsed = parseLatex(it.latex).row;
  const mini = renderMini(parsed);
  if (parsed[0] && (parsed[0].t === 'sup' || parsed[0].t === 'sub')) mini.prepend(h('span', 'basebox'));
  b.append(mini);
  const typed = /\(type (.*)\)$/.exec(it.name);
  const nm = it.name.replace(/\s*\(type .*\)$/, '');
  b.dataset.tip = nm.charAt(0).toUpperCase() + nm.slice(1);
  b.dataset.tipSub = it.latex.replace(/\{\}/g, '{ }');
  if (typed) b.dataset.key = typed[1].trim();
  b.setAttribute('aria-label', 'Insert ' + nm);
  b._item = it;
  b.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    if (e.pointerType === 'mouse') e.preventDefault();
    press(e, { kind: 'pal', item: it });
  });
  b.addEventListener('click', () => {
    if (Date.now() < suppressClickUntil) return;
    commitCmd(false);
    insertNodes(parseLatex(it.latex).row, true);
    changed();
    if (document.activeElement !== kbd && matchMedia('(pointer: fine)').matches) focusEditor();
  });
  return b;
}
function renderTabs() {
  palTabs.replaceChildren(...GROUPS.map(g => {
    const t = h('button', 'tab', g.name);
    t.type = 'button';
    t.setAttribute('role', 'tab');
    t.setAttribute('aria-selected', String(g.id === activeGroup && !palSearch.value.trim()));
    t.addEventListener('click', () => { activeGroup = g.id; store.set('eqw-tab', g.id); palSearch.value = ''; renderPalette(); });
    return t;
  }));
}
function renderPalette() {
  renderTabs();
  const q = palSearch.value.trim().toLowerCase();
  let items;
  if (q) {
    const seen = new Set();
    items = [];
    for (const g of GROUPS) for (const it of (typeof g.items === 'function' ? g.items() : g.items)) {
      if (it.sub) continue;
      const key = it.latex || it.action;
      if (seen.has(key)) continue;
      const hay = (it.name + ' ' + (it.latex || '')).toLowerCase();
      if (hay.indexOf(q) >= 0) { seen.add(key); items.push(it); }
    }
    palTitle.textContent = items.length + (items.length === 1 ? ' match' : ' matches');
  } else {
    const g = GROUPS.find(x => x.id === activeGroup);
    items = typeof g.items === 'function' ? g.items() : g.items;
    palTitle.textContent = g.name;
  }
  const kids = items.map(it => it.sub ? h('span', 'subhead', it.sub) : itemButton(it));
  if (!kids.length) kids.push(h('span', 'empty-results', 'No symbols match. Try a name such as sigma, arrow or matrix, or type a backslash command in the editor.'));
  palGrid.replaceChildren(...kids);
}
palSearch.addEventListener('input', renderPalette);

/* =========================================================
   Drag and drop (pointer events, works with touch)
   ========================================================= */
const ghost = $('#ghost');
let drag = null, suppressClickUntil = 0;
function press(e, src) {
  drag = { src, id: e.pointerId, x0: e.clientX, y0: e.clientY, active: false, target: null };
}
function activateDrag(e) {
  drag.active = true;
  let nodes;
  if (drag.src.kind === 'pal') nodes = parseLatex(drag.src.item.latex).row;
  else {
    const n = drag.src.node;
    const row = nodeRow.get(n);
    const s = row === cur.row ? selRange() : null;
    const i = row.indexOf(n);
    if (s && i >= s[0] && i < s[1]) { drag.src.row = row; drag.src.start = s[0]; drag.src.nodes = row.slice(s[0], s[1]); }
    else { drag.src.row = row; drag.src.start = i; drag.src.nodes = [n]; }
    nodes = drag.src.nodes;
    eqEl.querySelectorAll('.n').forEach(el => { if (drag.src.nodes.includes(el._node)) el.classList.add('dragging'); });
  }
  ghost.replaceChildren(renderMini(clone(nodes)));
  ghost.hidden = false;
  document.body.style.cursor = 'grabbing';
  moveGhost(e);
}
function moveGhost(e) {
  ghost.style.transform = 'translate(' + (e.clientX + 14) + 'px,' + (e.clientY + 14) + 'px)';
  eqEl.querySelectorAll('.droprow').forEach(x => x.classList.remove('droprow'));
  let t = hitTest(e.clientX, e.clientY);
  if (t && drag.src.kind === 'node' && isInside(t.row, drag.src.nodes)) t = null;
  drag.target = t;
  const outside = !t && drag.src.kind === 'node' && !stage.contains(document.elementFromPoint(e.clientX, e.clientY));
  drag.remove = outside;
  ghost.classList.toggle('remove', outside);
  const note = ghost.querySelector('.gnote');
  if (outside && !note) ghost.append(h('span', 'gnote', 'Release to remove'));
  if (!outside && note) note.remove();
  stage.classList.toggle('dropping', !!t);
  if (t) {
    const p = caretPos(t.row, t.i);
    const rEl = rowEls.get(t.row);
    if (rEl && t.row !== root) rEl.classList.add('droprow');
    if (p) { dropEl.hidden = false; dropEl.style.left = (p.left - 0.5) + 'px'; dropEl.style.top = p.top + 'px'; dropEl.style.height = p.h + 'px'; }
  } else dropEl.hidden = true;
}
function endDrag(cancelled) {
  ghost.hidden = true;
  ghost.classList.remove('remove');
  dropEl.hidden = true;
  stage.classList.remove('dropping');
  document.body.style.cursor = '';
  eqEl.querySelectorAll('.droprow, .dragging').forEach(x => x.classList.remove('droprow', 'dragging'));
  const d = drag;
  drag = null;
  if (cancelled || !d) return;
  suppressClickUntil = Date.now() + 350;
  commitCmd(false);
  if (d.src.kind === 'pal') {
    if (!d.target) return;
    insertAt(d.target.row, d.target.i, parseLatex(d.src.item.latex).row);
    changed();
    focusEditor();
    return;
  }
  const { row, start, nodes } = d.src;
  if (d.remove) {
    row.splice(start, nodes.length);
    relink();
    if (!rowInfo.get(cur.row) && cur.row !== root) setCur(root, root.length);
    else setCur(cur.row, Math.min(cur.i, cur.row.length));
    if (cur.row === row) setCur(row, start);
    changed();
    toast(nodes.length > 1 ? 'Removed ' + nodes.length + ' pieces' : 'Removed');
    return;
  }
  if (!d.target) return;
  let { row: tr, i: ti } = d.target;
  if (tr === row && ti >= start && ti <= start + nodes.length) { refresh(); return; }
  row.splice(start, nodes.length);
  if (tr === row && ti > start) ti -= nodes.length;
  tr.splice(ti, 0, ...nodes);
  relink();
  setCur(tr, ti + nodes.length);
  changed();
  focusEditor();
}
window.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.active) {
    if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 6) return;
    if (drag.src.kind === 'node' && !drag.src.node) { drag = null; return; }
    activateDrag(e);
  }
  e.preventDefault();
  moveGhost(e);
}, { passive: false });
window.addEventListener('pointerup', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  if (drag.active) { endDrag(false); return; }
  const d = drag;
  drag = null;
  if (d.src.kind === 'node') canvasClick(e, d.src);
});
window.addEventListener('pointercancel', (e) => { if (drag && e.pointerId === drag.id) endDrag(true); });
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && drag) endDrag(true); });

/* ---------- canvas pointer ---------- */
canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  const nEl = e.target.closest('.n');
  const node = nEl && eqEl.contains(nEl) ? nEl._node : null;
  if (nEl) nEl.style.touchAction = 'none';
  if (e.pointerType === 'mouse') e.preventDefault();
  press(e, { kind: 'node', node, shift: e.shiftKey });
});
function canvasClick(e, src) {
  const t = hitTest(e.clientX, e.clientY);
  commitCmd(false);
  relink();
  if (t) {
    if (src.shift && t.row === cur.row) setCur(t.row, t.i, cur.anchor == null ? cur.i : cur.anchor);
    else setCur(t.row, t.i);
  }
  pushHistory();
  refresh();
  focusEditor();
}
canvas.addEventListener('dblclick', (e) => {
  const nEl = e.target.closest('.n');
  if (!nEl || !eqEl.contains(nEl)) return;
  const n = nEl._node, row = nodeRow.get(n);
  if (!row) return;
  const i = row.indexOf(n);
  setCur(row, i + 1, i);
  refresh();
});
function focusEditor() { try { kbd.focus({ preventScroll: true }); } catch (e) { kbd.focus(); } }
kbd.addEventListener('focus', () => { canvas.classList.add('focused'); stage.classList.add('focused'); });
kbd.addEventListener('blur', () => { canvas.classList.remove('focused'); stage.classList.remove('focused'); });

/* ---------- keyboard ---------- */
kbd.addEventListener('keydown', (e) => {
  const k = e.key;
  const mod = e.ctrlKey || e.metaKey;
  if (mod) {
    const kl = k.toLowerCase();
    if (kl === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
    else if ((kl === 'z' && e.shiftKey) || kl === 'y') { e.preventDefault(); redo(); }
    else if (kl === 'a') { e.preventDefault(); selectAll(); }
    return;
  }
  let handled = true;
  switch (k) {
    case 'ArrowLeft': moveH(-1, e.shiftKey); break;
    case 'ArrowRight': moveH(1, e.shiftKey); break;
    case 'ArrowUp': moveV(-1); break;
    case 'ArrowDown': moveV(1); break;
    case 'Home': commitCmd(); setCur(cur.row, 0, e.shiftKey ? (cur.anchor ?? cur.i) : null); refresh(); break;
    case 'End': commitCmd(); setCur(cur.row, cur.row.length, e.shiftKey ? (cur.anchor ?? cur.i) : null); refresh(); break;
    case 'Backspace': backspace(); break;
    case 'Delete': del(); break;
    case 'Tab': handled = tab(e.shiftKey); break;
    case 'Enter': commitCmd(); break;
    case 'Escape': if (!commitCmd()) { if (selRange()) { setCur(cur.row, cur.i); refresh(); } else kbd.blur(); } break;
    default:
      if (Array.from(k).length === 1) typeChar(k);
      else handled = false;
  }
  if (handled) e.preventDefault();
});
kbd.addEventListener('input', () => {
  const v = kbd.value;
  kbd.value = '';
  for (const ch of Array.from(v)) { if (ch === '\n') commitCmd(); else typeChar(ch); }
});
kbd.addEventListener('copy', (e) => {
  const s = selRange();
  const text = s ? texRow(cur.row.slice(s[0], s[1])) : latexNow;
  e.clipboardData.setData('text/plain', text);
  e.preventDefault();
  toast(s ? 'Copied the selection as LaTeX' : 'Copied the equation as LaTeX');
});
kbd.addEventListener('cut', (e) => {
  const s = selRange();
  if (!s) return;
  e.clipboardData.setData('text/plain', texRow(cur.row.slice(s[0], s[1])));
  e.preventDefault();
  deleteSel();
  changed();
});
kbd.addEventListener('paste', (e) => {
  const text = (e.clipboardData || window.clipboardData).getData('text/plain');
  e.preventDefault();
  if (!text) return;
  commitCmd(false);
  if (inTextSlot()) { for (const ch of Array.from(text.replace(/\s+/g, ' '))) { cur.row.splice(cur.i, 0, txtSym(ch)); setCur(cur.row, cur.i + 1); } changed(); return; }
  const { row, unknown } = parseLatex(stripMathDelims(text));
  insertNodes(row, false);
  changed();
  if (unknown.length) toast('Kept as raw LaTeX: ' + unknown.join(' '));
});

/* =========================================================
   Toolbar, import, examples, saved
   ========================================================= */
function loadLatex(src, record = true) {
  const { row, unknown } = parseLatex(stripMathDelims(src));
  root = row;
  relink();
  setCur(root, root.length);
  if (record) changed(); else refresh();
  return unknown;
}
$('#bUndo').addEventListener('click', undo);
$('#bRedo').addEventListener('click', redo);
$('#bClear').addEventListener('click', () => { root = []; relink(); setCur(root, 0); changed(); toast('Cleared. Undo brings it back.'); focusEditor(); });
function togglePanel(btn, panel) {
  const open = panel.hidden;
  for (const [b, p] of [[$('#bExamples'), $('#examplesPanel')], [$('#bImport'), $('#importPanel')]]) { p.hidden = true; b.setAttribute('aria-expanded', 'false'); }
  panel.hidden = !open;
  btn.setAttribute('aria-expanded', String(open));
  return open;
}
$('#bExamples').addEventListener('click', (e) => { togglePanel(e.currentTarget, $('#examplesPanel')); });
$('#bImport').addEventListener('click', (e) => {
  if (togglePanel(e.currentTarget, $('#importPanel'))) { const ta = $('#importText'); if (!ta.value) ta.value = latexNow; ta.focus(); ta.select(); }
});
function importReport(unknown) {
  const m = $('#importMsg');
  if (unknown.length) { m.className = 'msg warn'; m.textContent = 'Loaded. These commands are not in the palette, so they stay as raw LaTeX: ' + unknown.join(' '); }
  else { m.className = 'msg'; m.textContent = 'Loaded into the editor.'; }
}
$('#bImportReplace').addEventListener('click', () => { const u = loadLatex($('#importText').value); importReport(u); });
$('#bImportInsert').addEventListener('click', () => {
  const { row, unknown } = parseLatex(stripMathDelims($('#importText').value));
  commitCmd(false);
  insertNodes(row, false);
  changed();
  importReport(unknown);
});

const EXAMPLES = [
  ['Quadratic formula', 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}'],
  ['Pythagorean theorem', 'a^2 + b^2 = c^2'],
  ["Euler's identity", 'e^{i\\pi} + 1 = 0'],
  ["Bayes' theorem", 'P(A \\mid B) = \\frac{P(B \\mid A)\\, P(A)}{P(B)}'],
  ['Normal density', 'f(x) = \\frac{1}{\\sigma\\sqrt{2\\pi}} e^{-\\frac{(x - \\mu)^2}{2\\sigma^2}}'],
  ['Derivative', "f'(x) = \\lim_{h \\to 0} \\frac{f(x + h) - f(x)}{h}"],
  ['Taylor series of eˣ', 'e^x = \\sum_{n=0}^{\\infty} \\frac{x^n}{n!}'],
  ['Gaussian integral', '\\int_{-\\infty}^{\\infty} e^{-x^2}\\, dx = \\sqrt{\\pi}'],
  ['Binomial theorem', '\\left(x + y\\right)^n = \\sum_{k=0}^{n} \\binom{n}{k} x^{n-k} y^k'],
  ['2 by 2 determinant', '\\det \\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix} = ad - bc'],
  ['Absolute value', '\\left|x\\right| = \\begin{cases} x & \\text{if } x \\ge 0 \\\\ -x & \\text{if } x < 0 \\end{cases}'],
  ['Continuity', '\\forall \\varepsilon > 0\\ \\exists \\delta > 0 : \\left|x - a\\right| < \\delta \\implies \\left|f(x) - f(a)\\right| < \\varepsilon'],
  ['Sample variance', 's^2 = \\frac{1}{n - 1} \\sum_{i=1}^{n} \\left(x_i - \\bar{x}\\right)^2'],
  ['Gradient descent step', '\\theta \\leftarrow \\theta - \\eta \\nabla_{\\theta} \\mathcal{L}\\left(\\theta\\right)']
];
function mathThumb(latex) {
  const box = h('span', 'tmath');
  if (mjReady()) {
    try { const n = MathJax.tex2svg(latex, { display: false }); box.append(n); return box; } catch (e) { /* fall through */ }
  }
  box.append(h('code', '', latex));
  return box;
}
function renderExamples() {
  const list = $('#exampleList');
  const tile = (name, latex, onClick) => {
    const b = h('button', 'tile');
    b.type = 'button';
    b.append(h('span', 'tname', name), mathThumb(latex));
    b.addEventListener('click', onClick);
    return b;
  };
  list.replaceChildren(
    h('span', 'label gsub', 'Logic for legal reasoning'),
    ...LOGIC_EXAMPLES.map((ex) => tile(ex.name, ex.latex, () => { loadExample(ex); })),
    h('span', 'label gsub', 'Math'),
    ...EXAMPLES.map(([name, latex]) => tile(name, latex, () => { loadLatex(latex); toast('Loaded ' + name); focusEditor(); }))
  );
}
function getSaved() { try { const a = JSON.parse(store.get('eqw-saved') || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function setSaved(a) { store.set('eqw-saved', JSON.stringify(a.slice(0, 40))); }
function renderSaved() {
  const list = $('#savedList');
  const items = getSaved();
  if (!items.length) { list.replaceChildren(h('span', 'note', 'Nothing saved yet. Press Save to keep the current equation here.')); return; }
  list.replaceChildren(...items.map((it, idx) => {
    const wrap = h('div', 'tile');
    wrap.setAttribute('role', 'button');
    wrap.tabIndex = 0;
    wrap.setAttribute('aria-label', 'Load saved equation ' + it.latex);
    const d = new Date(it.t);
    wrap.append(h('span', 'tname', isNaN(d) ? 'Saved' : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ', ' + d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })), mathThumb(it.latex));
    const x = h('button', 'del');
    x.type = 'button';
    x.setAttribute('aria-label', 'Delete this saved equation');
    x.dataset.tip = 'Delete from this browser';
    x.innerHTML = '<svg class="ico" aria-hidden="true"><use href="#i-x"/></svg>';
    x.addEventListener('click', (e) => { e.stopPropagation(); const a = getSaved(); a.splice(idx, 1); setSaved(a); renderSaved(); toast('Deleted'); });
    wrap.append(x);
    const load = () => { loadLatex(it.latex); toast('Loaded'); focusEditor(); };
    wrap.addEventListener('click', load);
    wrap.addEventListener('keydown', (e) => { if (e.target === wrap && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); load(); } });
    return wrap;
  }));
}
$('#bSave').addEventListener('click', () => {
  commitCmd();
  if (!latexNow) { toast('The editor is empty.'); return; }
  const a = getSaved();
  if (a.length && a[0].latex === latexNow) { toast('Already saved'); return; }
  a.unshift({ latex: latexNow, t: Date.now() });
  setSaved(a);
  renderSaved();
  toast('Saved to this browser');
});

/* =========================================================
   Logic mode
   ========================================================= */
const LG = LOGIC_ENGINE();
const LOGIC_TOK = {
  '\\neg': 'not', '\\lnot': 'not', '\\sim': 'not',
  '\\wedge': 'and', '\\land': 'and', '\\cdot': 'and', '\\&': 'and',
  '\\vee': 'or', '\\lor': 'or',
  '\\to': 'imp', '\\rightarrow': 'imp', '\\Rightarrow': 'imp', '\\implies': 'imp', '\\supset': 'imp', '\\longrightarrow': 'imp',
  '\\leftrightarrow': 'iff', '\\Leftrightarrow': 'iff', '\\iff': 'iff', '\\equiv': 'iff', '\\longleftrightarrow': 'iff',
  '\\oplus': 'xor', '\\veebar': 'xor', '\\uparrow': 'nand', '\\downarrow': 'nor',
  '\\forall': 'all', '\\exists': 'ex', '\\nexists': 'nex', '\\top': 'top', '\\bot': 'bot',
  '=': 'eq', '\\neq': 'neq', '\\ne': 'neq',
  '\\vdash': 'sep', '\\models': 'sep', '\\therefore': 'sep',
  ',': 'comma', ';': 'comma', '(': 'lp', '[': 'lp', ')': 'rp', ']': 'rp', '.': 'dot', ':': 'dot',
  '\\mathsf{O}': 'O', '\\mathsf{P}': 'P', '\\mathsf{F}': 'F'
};
const NODE_WORDS = { frac: 'a fraction', binom: 'a binomial', sup: 'an exponent', sub: 'a subscript', sqrt: 'a square root', root: 'a root', big: 'a sum or integral', under: 'a limit', acc: 'an accent', mat: 'a matrix' };
function plainText(row) { return row.map(n => n.t === 'sym' ? (n.kind === 'space' ? '' : n.v) : (n.t === 'text' ? n.s[0].map(c => c.v).join('') : '?')).join(''); }
function logicTokens(row, out) {
  for (let i = 0; i < row.length; i++) {
    const n = row[i];
    if (n.t === 'cmd') continue;
    if (n.t === 'delim') { out.push({ t: 'lp', text: n.l }); logicTokens(n.s[0], out); out.push({ t: 'rp', text: n.r }); continue; }
    let name = null, letter = false;
    if (n.t === 'text') { name = plainText(n.s[0]).replace(/\s+/g, ''); if (!name) continue; }
    else if (n.t === 'sym') {
      if (n.kind === 'space') continue;
      if (n.latex === '\\dashv' && row[i + 1] && row[i + 1].latex === '\\vdash') { out.push({ t: 'eqsep', text: '⊣⊢' }); i++; continue; }
      const k = LOGIC_TOK[n.latex];
      if (k) { out.push({ t: k, text: n.v }); continue; }
      if (/^[A-Za-z]$/.test(n.latex)) { name = n.latex; letter = true; }
      else if (/^[0-9]$/.test(n.latex)) {
        const prev = out[out.length - 1];
        if (prev && prev.t === 'id' && prev.row === row && prev.end === i - 1) { prev.name += (prev.name.indexOf('_') >= 0 ? '' : '_') + n.latex; prev.text = prev.name; prev.end = i; prev.letter = false; continue; }
      }
      else if (n.kind === 'ord' && /^[Ͱ-Ͽ]$/u.test(n.v)) name = n.v;
      else if (/^\\math(bb|cal|bf|frak|scr)\{/.test(n.latex)) name = n.v;
    }
    if (name === null) { out.push({ t: 'bad', text: n.t === 'sym' ? (n.raw ? n.latex : n.v) : (NODE_WORDS[n.t] || n.t) }); continue; }
    const start = i;
    while (row[i + 1] && (row[i + 1].t === 'sub' || (row[i + 1].t === 'sym' && row[i + 1].latex === "'"))) {
      const nx = row[++i];
      letter = false;
      if (nx.t === 'sub') name += '_' + plainText(nx.s[0]).replace(/\s+/g, ''); else name += '′';
    }
    out.push({ t: 'id', name, upper: !/^[a-z]/.test(name), text: name, letter, row, start, end: i });
  }
}
// Glue runs of typed letters into words where a word is clearly meant: Tenant(x), Owes(alice, bob), alice = bob.
function mergeWords(toks) {
  const out = [];
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (!(t.t === 'id' && t.letter)) { out.push(t); continue; }
    let j = i;
    while (toks[j + 1] && toks[j + 1].t === 'id' && toks[j + 1].letter && toks[j + 1].row === t.row && toks[j + 1].start === toks[j].end + 1) j++;
    let run = toks.slice(i, j + 1);
    const prevTok = out[out.length - 1];
    if (prevTok && (prevTok.t === 'all' || prevTok.t === 'ex' || prevTok.t === 'nex') && run.length > 1) { out.push(run[0]); run = run.slice(1); }
    if (run.length < 2) { out.push(...run); i = j; continue; }
    const before = out[out.length - 1], after = toks[j + 1];
    const isT = (x, ...ks) => !!x && ks.includes(x.t);
    let mergeFrom = -1;
    if (isT(after, 'lp')) {
      const up = run.findIndex(x => /^[A-Z]/.test(x.name));
      mergeFrom = up >= 0 ? up : 0;
    } else if ((isT(before, 'lp', 'comma') && isT(after, 'comma', 'rp')) || isT(after, 'eq', 'neq') || isT(before, 'eq', 'neq')) mergeFrom = 0;
    if (mergeFrom < 0 || run.length - mergeFrom < 2) { out.push(...run); i = j; continue; }
    out.push(...run.slice(0, mergeFrom));
    const word = run.slice(mergeFrom).map(x => x.name).join('');
    out.push({ t: 'id', name: word, upper: !/^[a-z]/.test(word), text: word });
    i = j;
  }
  return out;
}
function readLogic() {
  const raw = [];
  logicTokens(root, raw);
  if (!raw.length) return { ok: false, empty: true };
  const toks = mergeWords(raw);
  try {
    const r = LG.parseTop(toks);
    const all = r.kind === 'single' ? [r.f] : r.kind === 'set' ? r.fs : r.kind === 'argument' ? r.premises.concat([r.conclusion]) : [r.a, r.b];
    const I = LG.info(all);
    if (I.errors.length) return { ok: false, msg: I.errors[0] };
    return { ok: true, r, all, I };
  } catch (e) {
    if (!e.friendly) console.error(e);
    return { ok: false, msg: e.friendly ? e.message : 'This could not be read as logic.', math: raw.some(t => t.t === 'bad') };
  }
}

let notation = store.get('eqw-notation') === 'textbook' ? 'textbook' : 'modern';
let legend = (() => { try { const o = JSON.parse(store.get('eqw-legend') || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } })();
let logicTab = store.get('eqw-ltab') || 'analyze';
let tfStyle = store.get('eqw-tf') === '10' ? '10' : 'TF';
let showSubs = store.get('eqw-subs') !== '0';
let rwMode = 'cnf', ttAll = false;
const LTABS = [['analyze', 'Analyze'], ['table', 'Truth table'], ['argument', 'Argument'], ['equiv', 'Equivalence'], ['rewrite', 'Rewrite'], ['legend', 'Legend']];
if (!LTABS.some(t => t[0] === logicTab)) logicTab = 'analyze';
const saveLegend = () => store.set('eqw-legend', JSON.stringify(legend));
const logicTabsEl = $('#logicTabs'), readingEl = $('#logicReading'), lbody = $('#logicBody'), logicCard = $('#logicCard');
let logicNow = { ok: false, empty: true }, logicTimer = 0, logicSeq = 0;
function scheduleLogic() { clearTimeout(logicTimer); logicTimer = setTimeout(updateLogic, 260); }

/* ---------- background checks in a worker ---------- */
let worker = null, pending = null, jobId = 0;
const taskCache = new Map();
function makeWorker() {
  try {
    const src = 'const LG=(' + LOGIC_ENGINE.toString() + ')();self.onmessage=function(e){var d=e.data,r;try{r=LG.run(d);}catch(err){r={error:String(err&&err.message||err)};}self.postMessage({id:d.id,result:r});};';
    const w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
    w.onmessage = (e) => { if (pending && pending.id === e.data.id) { const p = pending; pending = null; p.done(e.data.result); } };
    w.onerror = () => { worker = null; if (pending) { const p = pending; pending = null; p.done(LG.run(p.task)); } };
    return w;
  } catch (e) { return null; }
}
function runTask(task) {
  const k = JSON.stringify(task);
  if (taskCache.has(k)) return Promise.resolve(taskCache.get(k));
  return new Promise((resolve) => {
    const done = (r) => { taskCache.set(k, r); if (taskCache.size > 80) taskCache.delete(taskCache.keys().next().value); resolve(r); };
    if (pending) { if (worker) worker.terminate(); worker = null; pending = null; }
    if (!worker) worker = makeWorker();
    if (!worker) { setTimeout(() => done(LG.run(task)), 15); return; }
    pending = { id: ++jobId, task, done };
    worker.postMessage(Object.assign({ id: pending.id }, task));
  });
}

/* ---------- small view helpers ---------- */
const fml = (f, cls) => h('span', 'fml' + (cls ? ' ' + cls : ''), LG.show(f, notation));
const engl = (f) => h('p', 'english', LG.english(f, legend));
function vchip(cls, text) { return h('span', 'vchip ' + cls, text); }
function para(cls, text) { return h('p', cls, text); }
function btn(text, fn, cls) { const b = h('button', 'btn small' + (cls ? ' ' + cls : ''), text); b.type = 'button'; b.addEventListener('click', fn); return b; }
function useBtn(f) { const b = btn('Use', () => { loadLatex(LG.tex(f, notation)); toast('Loaded into the editor'); }); b.dataset.tip = 'Put this formula in the editor'; return b; }
function sec(label, ...kids) { const s = h('div', 'lsec'); s.append(h('span', 'label', label), ...kids); return s; }
function verdict(cls, title, text) { const d = h('div', 'verdict'); d.append(vchip(cls, title), h('span', 'vtext', text)); return d; }
const waitEl = () => h('p', 'note', 'Checking…');
const elName = (model, i) => {
  const names = Object.keys(model.consts).filter(c => model.consts[c] === i).map(c => LG.nameU(c));
  return names.length ? names.join(' = ') : 'd' + String(i + 1).replace(/\d/g, d => '₀₁₂₃₄₅₆₇₈₉'[d]);
};
const wName = (i) => 'w' + String(i).replace(/\d/g, d => '₀₁₂₃₄₅₆₇₈₉'[d]);
function meaningOf(sym) { const m = (legend[sym] || '').trim(); return m; }
function modelEl(title, res) {
  const box = h('div', 'mbox');
  box.append(h('span', 'label', title));
  const model = res && res.model;
  if (!model) { box.append(para('note', 'Such a situation exists, but the search that found it does not describe it in detail.')); return box; }
  const t = h('table', 'kv');
  const row = (a, b, c, cls) => { const tr = h('tr', cls || ''); const td1 = h('td', 'k'); td1.append(a); tr.append(td1, h('td', 'm', b || ''), h('td', 'v ' + (c === true ? 'T' : c === false ? 'F' : ''), c === true ? 'true' : c === false ? 'false' : c)); t.append(tr); };
  if (model.kind === 'prop') {
    for (const [atom, val] of model.vals) row(fml(atom), atom.args.length ? '' : meaningOf(atom.p), val);
    box.append(t);
    return box;
  }
  const things = [];
  for (let i = 0; i < model.n; i++) things.push(elName(model, i));
  if (Object.keys(model.preds).length || Object.keys(model.consts).length) box.append(h('p', 'note', (model.n === 1 ? 'One thing: ' : model.n + ' things: ') + things.join(', ') + '.'));
  const worlds = model.deon ? Array.from({ length: model.m }, (_, i) => i) : [0];
  if (model.deon) {
    const alts = worlds.map(w => wName(w) + ' sees ' + (model.R.filter(r => r[0] === w).map(r => wName(r[1])).join(', ') || 'nothing')).join('; ');
    box.append(h('p', 'note', 'w₀ is how things actually are. The others are ideal alternatives, the situations in which every duty is met. ' + alts + '.'));
  }
  for (const w of worlds) {
    const tw = h('table', 'kv');
    if (model.deon) { const cap = h('caption', '', wName(w) + (w === 0 ? ' (actual)' : ' (ideal alternative)')); tw.append(cap); }
    for (const p of model.props) {
      const on = (model.facts[p] || []).some(f => f[0] === (model.deon ? w : 0));
      const tr = h('tr'); const k = h('td', 'k'); k.append(h('span', 'fml', LG.nameU(p))); tr.append(k, h('td', 'm', meaningOf(p)), h('td', 'v ' + (on ? 'T' : 'F'), on ? 'true' : 'false')); tw.append(tr);
    }
    for (const p of Object.keys(model.preds)) {
      const tuples = (model.facts[p] || []).filter(f => f[0] === (model.deon ? w : 0)).map(f => f[1]);
      const txt = tuples.length ? tuples.map(tp => tp.length === 1 ? elName(model, tp[0]) : '(' + tp.map(x => elName(model, x)).join(', ') + ')').join(', ') : 'nothing';
      const tr = h('tr'); const k = h('td', 'k'); k.append(h('span', 'fml', LG.nameU(p))); tr.append(k, h('td', 'm', meaningOf(p)), h('td', 'v', 'holds of ' + txt)); tw.append(tr);
    }
    box.append(tw);
  }
  const consts = Object.keys(model.consts).filter(c => meaningOf(c));
  if (consts.length) box.append(h('p', 'note', consts.map(c => LG.nameU(c) + ' is ' + meaningOf(c)).join('; ') + '.'));
  return box;
}
function methodNote(res, I) {
  if (!res) return '';
  if (res.method === 'prop') return 'Settled by checking every combination of true and false for ' + res.atoms + ' sentence letter' + (res.atoms === 1 ? '' : 's') + '.';
  if (res.method === 'model') return 'Settled by finding a situation with ' + res.model.n + ' thing' + (res.model.n === 1 ? '' : 's') + (res.model.deon ? ' and ' + res.model.m + ' deontic alternative' + (res.model.m === 1 ? '' : 's') : '') + '.';
  if (res.method === 'proof') return 'Proved by refutation: assuming the opposite leads to a contradiction across ' + res.instances + ' ground instance' + (res.instances === 1 ? '' : 's') + '.';
  if (res.method === 'finite') return 'Settled by checking every situation with up to ' + res.n + ' thing' + (res.n === 1 ? '' : 's') + '.';
  if (res.method === 'herbrand') return 'Settled with a finite Herbrand model.';
  if (res.status === 'unknown') return 'Not settled within the search limits. No counterexample turned up' + (res.n ? ' with up to ' + res.n + ' things' + (res.deon ? ' and ' + res.m + ' alternatives' : '') : '') + ', and no proof was found in time. First-order logic has no procedure that always finishes, so some questions stay open.';
  if (res.status === 'error') return res.msg;
  return '';
}
function editorTex(r) {
  const t = (f) => LG.tex(f, notation);
  if (r.kind === 'single') return t(r.f);
  if (r.kind === 'set') return r.fs.map(t).join(',\\ ');
  if (r.kind === 'equiv') return t(r.a) + ' \\dashv\\vdash ' + t(r.b);
  return r.premises.map(t).join(',\\ ') + (notation === 'textbook' ? ' \\therefore ' : ' \\vdash ') + t(r.conclusion);
}
function editorShow(r) {
  const s = (f) => LG.show(f, notation);
  if (r.kind === 'single') return s(r.f);
  if (r.kind === 'set') return r.fs.map(s).join(',  ');
  if (r.kind === 'equiv') return s(r.a) + '  ⊣⊢  ' + s(r.b);
  return r.premises.map(s).join(',  ') + (notation === 'textbook' ? '  ∴  ' : '  ⊢  ') + s(r.conclusion);
}
function appendToEditor(latex) {
  commitCmd(false);
  const { row } = parseLatex(latex);
  root.push(...row);
  relink();
  setCur(root, root.length);
  changed();
  focusEditor();
}

/* ---------- card ---------- */
function renderLogicTabs() {
  logicTabsEl.replaceChildren(...LTABS.map(([id, name]) => {
    const t = h('button', 'tab', name);
    t.type = 'button';
    t.setAttribute('role', 'tab');
    t.setAttribute('aria-selected', String(id === logicTab));
    t.addEventListener('click', () => { logicTab = id; store.set('eqw-ltab', id); ttAll = false; renderLogicTabs(); renderLogicBody(); });
    return t;
  }));
}
function renderReading() {
  const L = logicNow;
  if (L.empty) {
    readingEl.replaceChildren(para('note', 'Write a formula in the editor, such as (P ∧ Q) → R, using the Logic tab of the palette. Separate premises with commas and put ⊢ or ∴ before a conclusion.'), exampleRow());
    return;
  }
  if (!L.ok) {
    const kids = [h('span', 'label', 'Not a logic formula yet'), para('lerr', L.msg)];
    if (L.math) kids.push(para('note', 'The logic tools read connectives, quantifiers, duty operators and letters. Fractions, powers and other math structures have no logical meaning.'));
    kids.push(exampleRow());
    readingEl.replaceChildren(...kids);
    return;
  }
  const r = L.r;
  const kind = r.kind === 'single' ? 'One formula' : r.kind === 'set' ? 'A set of ' + r.fs.length + ' formulas' : r.kind === 'equiv' ? 'Two formulas to compare' : 'An argument with ' + r.premises.length + ' premise' + (r.premises.length === 1 ? '' : 's');
  const head = h('div', 'rhead');
  head.append(h('span', 'label', 'Reading the editor as'), h('span', 'note', kind));
  const line = h('div', 'rline');
  line.append(h('span', 'fml big', editorShow(r)));
  const want = editorTex(r);
  const other = notation === 'textbook' ? /\\(neg|wedge|land|lor|to|rightarrow|implies|leftrightarrow|iff|forall)(?![a-zA-Z])/ : /\\(sim|cdot|supset|equiv|therefore)(?![a-zA-Z])/;
  if (other.test(latexNow)) {
    const b = btn('Switch the editor to ' + (notation === 'textbook' ? 'textbook' : 'modern') + ' notation', () => { loadLatex(want); toast('Rewritten in the editor'); });
    b.dataset.tip = 'Rewrite the editor in the notation you picked';
    line.append(b);
  }
  readingEl.replaceChildren(head, line);
}
function exampleRow() {
  const d = h('div', 'actions');
  d.append(btn('Load a legal example', () => loadExample(LOGIC_EXAMPLES[0])), btn('All examples', () => { const b = $('#bExamples'); if ($('#examplesPanel').hidden) b.click(); $('#examplesPanel').scrollIntoView({ block: 'nearest' }); }));
  return d;
}
function updateLogic() {
  logicNow = readLogic();
  logicSeq++;
  renderLogicTabs();
  renderReading();
  renderLogicBody();
}
function renderLogicBody() {
  const L = logicNow;
  const seq = logicSeq;
  if (!L.ok) { lbody.replaceChildren(); return; }
  const tabs = { analyze: tabAnalyze, table: tabTable, argument: tabArgument, equiv: tabEquiv, rewrite: tabRewrite, legend: tabLegend };
  lbody.replaceChildren(...[].concat(tabs[logicTab](L, seq)).filter(Boolean));
}
function later(task, seq, render) {
  const slot = h('div', 'lasync');
  slot.append(waitEl());
  runTask(task).then((res) => {
    if (seq !== logicSeq || !slot.isConnected) return;
    if (res && res.error) { slot.replaceChildren(para('lerr', 'The checker stopped: ' + res.error)); return; }
    slot.replaceChildren(...[].concat(render(res)).filter(Boolean));
  });
  return slot;
}

/* ---------- Analyze ---------- */
function tabAnalyze(L, seq) {
  const r = L.r;
  if (r.kind === 'argument') return [para('note', 'The editor holds an argument. The Argument tab checks whether the conclusion follows.'), btn('Open the Argument tab', () => switchTab('argument'))];
  if (r.kind === 'equiv') return [para('note', 'The editor holds two formulas to compare. The Equivalence tab checks them.'), btn('Open the Equivalence tab', () => switchTab('equiv'))];
  if (r.kind === 'set') {
    const list = h('ol', 'plist');
    r.fs.forEach(f => { const li = h('li'); li.append(fml(f), engl(f)); list.append(li); });
    return [sec('In plain English', list), later({ op: 'analyze', fs: r.fs }, seq, (res) => {
      const s = res.set;
      const out = [];
      if (s.status === 'sat') out.push(verdict('good', 'Consistent', 'All of these can be true at once. Here is a situation where they are.'), modelEl('A situation where all are true', s));
      else if (s.status === 'unsat') out.push(verdict('bad', 'Inconsistent', 'These cannot all be true together. In legal terms, the rules conflict: obeying or satisfying some of them makes another one fail.'));
      else out.push(verdict('unk', 'Not settled', 'The checker could not decide in time.'));
      out.push(para('note method', methodNote(s, L.I)));
      return out;
    })];
  }
  const f = r.f;
  return [sec('In plain English', engl(f)), later({ op: 'analyze', fs: [f] }, seq, (res) => {
    const s = res.s, n = res.n, out = [];
    if (n.status === 'unsat') out.push(verdict('good', 'Logically true', 'True in every possible situation. It is a tautology (a valid formula).'));
    else if (s.status === 'unsat') out.push(verdict('bad', 'Contradiction', 'False in every possible situation. Nothing could make it true.'));
    else if (s.status === 'sat' && n.status === 'sat') out.push(verdict('mid', 'Contingent', 'True in some situations and false in others. Whether it holds depends on the facts.'));
    else out.push(verdict('unk', 'Partly settled', (s.status === 'sat' ? 'It can be true. ' : '') + (n.status === 'sat' ? 'It can be false. ' : '') + 'The rest was not settled in time.'));
    const models = h('div', 'models');
    if (s.status === 'sat') models.append(modelEl('A situation where it is true', s));
    if (n.status === 'sat') models.append(modelEl('A situation where it is false', n));
    if (models.childNodes.length) out.push(models);
    out.push(para('note method', methodNote(n.status === 'unsat' ? n : s.status === 'unsat' ? s : n.status === 'unknown' ? n : s, L.I)));
    return out;
  })];
}
function switchTab(id) { logicTab = id; store.set('eqw-ltab', id); renderLogicTabs(); renderLogicBody(); }

/* ---------- Truth table ---------- */
function tabTable(L) {
  const r = L.r, I = L.I;
  if (I.quant || I.deon || I.eq) return [para('note', 'Truth tables cover formulas built from sentence letters and connectives. This one uses ' + [I.quant && 'quantifiers', I.deon && 'duty operators', I.eq && 'identity'].filter(Boolean).join(' and ') + ', so its truth depends on more than a row of true and false. The Analyze, Argument and Equivalence tabs search for situations instead.')];
  const atoms = LG.groundAtoms(L.all);
  const k = atoms.length;
  if (k > 12) return [para('note', 'This has ' + k + ' sentence letters, which would make ' + Math.pow(2, k).toLocaleString() + ' rows. The other tabs check it without a table.')];
  let cols, mainIdx = [];
  if (r.kind === 'single') { cols = showSubs ? LG.subformulas(r.f) : [r.f]; if (!cols.length) cols = [r.f]; mainIdx = [cols.length - 1]; }
  else if (r.kind === 'set') { cols = r.fs.slice(); mainIdx = cols.map((_, i) => i); }
  else if (r.kind === 'argument') { cols = r.premises.concat([r.conclusion]); mainIdx = cols.map((_, i) => i); }
  else { cols = [r.a, r.b]; mainIdx = [0, 1]; }
  const n = 1 << k;
  const T = tfStyle === 'TF' ? ['T', 'F'] : ['1', '0'];
  const rows = [];
  let count = 0, crit = 0, bad = 0;
  for (let i = 0; i < n; i++) {
    const val = {};
    atoms.forEach((a, j) => { val[LG.key(a)] = !((i >> (k - 1 - j)) & 1); });
    const vs = cols.map(c => LG.evalP(c, val));
    let cls = '';
    if (r.kind === 'single') { if (vs[vs.length - 1]) count++; else cls = 'offrow'; }
    else if (r.kind === 'set') { if (vs.every(Boolean)) { count++; cls = 'hit'; } }
    else if (r.kind === 'argument') { const pAll = vs.slice(0, -1).every(Boolean); if (pAll) { crit++; cls = 'hit'; if (!vs[vs.length - 1]) { bad++; cls = 'badrow'; } } }
    else { if (vs[0] !== vs[1]) { bad++; cls = 'badrow'; } }
    rows.push({ val, vs, cls });
  }
  let summary;
  if (r.kind === 'single') summary = count === n ? verdict('good', 'Tautology', 'True in all ' + n + ' rows.') : count === 0 ? verdict('bad', 'Contradiction', 'False in all ' + n + ' rows.') : verdict('mid', 'Contingent', 'True in ' + count + ' of ' + n + ' rows. The ' + (n - count === 1 ? 'row where it is false is' : (n - count) + ' rows where it is false are') + ' outlined.');
  else if (r.kind === 'set') summary = count ? verdict('good', 'Consistent', count + ' of ' + n + ' rows make every formula true (shaded).') : verdict('bad', 'Inconsistent', 'No row makes every formula true.');
  else if (r.kind === 'argument') summary = bad ? verdict('bad', 'Invalid', bad + ' row' + (bad === 1 ? '' : 's') + ' make every premise true and the conclusion false (marked). Each one is a counterexample.') : verdict('good', 'Valid', crit ? 'In all ' + crit + ' rows where every premise is true (shaded), the conclusion is true too.' : 'No row makes every premise true, so the premises are inconsistent and the argument is valid only in that empty sense.');
  else summary = bad ? verdict('bad', 'Not equivalent', 'The two formulas differ in ' + bad + ' row' + (bad === 1 ? '' : 's') + ' (marked).') : verdict('good', 'Equivalent', 'The two formulas agree in all ' + n + ' rows.');
  const ctl = h('div', 'imgctl');
  if (r.kind === 'single') {
    const lab = h('label', 'check');
    const cb = h('input'); cb.type = 'checkbox'; cb.checked = showSubs; cb.id = 'ttSubs';
    cb.addEventListener('change', () => { showSubs = cb.checked; store.set('eqw-subs', showSubs ? '1' : '0'); renderLogicBody(); });
    lab.append(cb, document.createTextNode(' Show a column for each step'));
    ctl.append(lab);
  }
  const seg = h('span', 'seg');
  for (const v of ['TF', '10']) { const b = h('button', '', v === 'TF' ? 'T F' : '1 0'); b.type = 'button'; b.setAttribute('aria-pressed', String(tfStyle === v)); b.addEventListener('click', () => { tfStyle = v; store.set('eqw-tf', v); renderLogicBody(); }); seg.append(b); }
  ctl.append(seg);
  const wrap = h('div', 'ttwrap');
  const table = h('table', 'tt');
  const thead = h('thead'), hr = h('tr');
  atoms.forEach((a, j) => { const th = h('th', j === k - 1 ? 'atom last' : 'atom'); th.append(fml(a)); hr.append(th); });
  cols.forEach((c, j) => {
    const th = h('th', mainIdx.includes(j) ? 'main' : '');
    if (r.kind === 'argument') th.append(h('span', 'colk', j === cols.length - 1 ? 'Conclusion' : 'Premise ' + (j + 1)));
    th.append(fml(c));
    hr.append(th);
  });
  thead.append(hr);
  const tbody = h('tbody');
  const limit = ttAll ? rows.length : Math.min(rows.length, 64);
  for (let i = 0; i < limit; i++) {
    const rw = rows[i];
    const tr = h('tr', rw.cls);
    atoms.forEach((a, j) => { const v = rw.val[LG.key(a)]; tr.append(h('td', (v ? 'T' : 'F') + (j === k - 1 ? ' last' : ''), v ? T[0] : T[1])); });
    rw.vs.forEach((v, j) => tr.append(h('td', (v ? 'T' : 'F') + (mainIdx.includes(j) ? ' main' : ''), v ? T[0] : T[1])));
    tbody.append(tr);
  }
  table.append(thead, tbody);
  wrap.append(table);
  const out = [summary, ctl, wrap];
  if (limit < rows.length) out.push(btn('Show all ' + rows.length + ' rows', () => { ttAll = true; renderLogicBody(); }));
  return out;
}

/* ---------- Argument ---------- */
function tabArgument(L, seq) {
  const r = L.r;
  if (r.kind !== 'argument') {
    const out = [para('note', 'Write the premises separated by commas, then ⊢ (or ∴), then the conclusion. For example: (S ∧ D) → P, S, D ⊢ P.')];
    const acts = h('div', 'actions');
    if (r.kind === 'single' || r.kind === 'set') acts.append(btn('Add ⊢ and write a conclusion', () => appendToEditor(notation === 'textbook' ? '\\therefore' : '\\vdash')));
    acts.append(btn('Load a legal example', () => loadExample(LOGIC_EXAMPLES[0])));
    out.push(acts);
    return out;
  }
  const list = h('ol', 'plist');
  r.premises.forEach(f => { const li = h('li'); li.append(fml(f), engl(f)); list.append(li); });
  const concl = h('div', 'concl');
  concl.append(h('span', 'fml', (notation === 'textbook' ? '∴ ' : '⊢ ') + LG.show(r.conclusion, notation)), engl(r.conclusion));
  const forms = LG.matchForm(r.premises, r.conclusion);
  const parts = [];
  if (r.premises.length) parts.push(sec('Premises', list));
  parts.push(sec('Conclusion', concl));
  parts.push(later({ op: 'argument', premises: r.premises, conclusion: r.conclusion }, seq, (res) => {
    const v = res.v, out = [];
    const valid = v.status === 'unsat';
    if (valid) out.push(verdict('good', 'Valid', 'The conclusion follows. Whenever every premise is true, the conclusion is true too.'));
    else if (v.status === 'sat') out.push(verdict('bad', 'Invalid', 'The conclusion does not follow. Below is a situation where every premise is true and the conclusion is false.'));
    else out.push(verdict('unk', 'Not settled', 'The checker could not decide in time.'));
    const form = forms.find(fm => (v.status === 'unsat') === fm.valid && v.status !== 'unknown');
    if (form) { const d = h('div', 'formline'); d.append(h('span', 'label', 'Form'), h('span', 'formname' + (form.valid ? '' : ' fallacy'), form.name)); out.push(d); }
    if (valid && res.cons && res.cons.status === 'unsat') out.push(para('lwarn', 'The premises contradict each other, so any conclusion would follow from them. The argument is valid only in that empty sense.'));
    if (valid && res.taut && res.taut.status === 'unsat') out.push(para('note', 'The conclusion is a logical truth, so it holds whatever the premises say.'));
    if (valid && res.unneeded && res.unneeded.some(Boolean)) {
      const idx = res.unneeded.map((u, i) => u ? i + 1 : 0).filter(Boolean);
      out.push(para('note', (idx.length === 1 ? 'Premise ' + idx[0] + ' is' : 'Premises ' + idx.join(', ') + ' are each') + ' not needed: the conclusion still follows without ' + (idx.length === 1 ? 'it.' : 'any one of them.')));
    }
    if (!valid && res.cons && res.cons.status === 'unsat') out.push(para('lwarn', 'The premises also contradict each other.'));
    if (v.status === 'sat') out.push(modelEl('Counterexample: premises true, conclusion false', v));
    out.push(para('note method', methodNote(v, L.I)));
    return out;
  }));
  return parts;
}

/* ---------- Equivalence ---------- */
function tabEquiv(L, seq) {
  const r = L.r;
  if (r.kind !== 'equiv') {
    const out = [para('note', 'Put ⊣⊢ between two formulas to check whether they say the same thing, for example ¬(A ∧ B) ⊣⊢ ¬A ∨ ¬B. The Rewrite tab lists equivalent forms of a single formula.')];
    if (r.kind === 'single') out.push(h('div', 'actions'), btn('Compare this formula with another', () => appendToEditor('\\dashv\\vdash')));
    return out;
  }
  const pair = h('div', 'models');
  const A = h('div', 'mbox'); A.append(h('span', 'label', 'Left'), fml(r.a), engl(r.a));
  const B = h('div', 'mbox'); B.append(h('span', 'label', 'Right'), fml(r.b), engl(r.b));
  pair.append(A, B);
  return [pair, later({ op: 'equiv', a: r.a, b: r.b }, seq, (res) => {
    const out = [];
    const ab = res.ab.status, ba = res.ba.status;
    if (ab === 'unsat' && ba === 'unsat') out.push(verdict('good', 'Equivalent', 'The two formulas are true in exactly the same situations, so either can replace the other.'));
    else if (ab === 'sat' || ba === 'sat') out.push(verdict('bad', 'Not equivalent', 'There is a situation where one is true and the other is false.'));
    else out.push(verdict('unk', 'Not settled', 'The checker could not decide in time.'));
    const dir = (s) => s === 'unsat' ? 'yes' : s === 'sat' ? 'no' : 'not settled';
    const t = h('table', 'kv');
    for (const [label, s] of [['Left implies right', ab], ['Right implies left', ba]]) { const tr = h('tr'); tr.append(h('td', 'k', label), h('td', 'v ' + (s === 'unsat' ? 'T' : s === 'sat' ? 'F' : ''), dir(s))); t.append(tr); }
    out.push(t);
    const models = h('div', 'models');
    if (ab === 'sat') models.append(modelEl('Left true, right false', res.ab));
    if (ba === 'sat') models.append(modelEl('Right true, left false', res.ba));
    if (models.childNodes.length) out.push(models);
    out.push(para('note method', methodNote(ab === 'sat' ? res.ab : ba === 'sat' ? res.ba : res.ab, L.I)));
    return out;
  })];
}

/* ---------- Rewrite ---------- */
const RW_MODES = [['nnf', 'Negation normal form', 'Pushes every negation down onto single statements.'], ['cnf', 'Conjunctive normal form', 'An “and” of “or” clauses: a checklist where every item must hold.'], ['dnf', 'Disjunctive normal form', 'An “or” of “and” cases: the separate ways the formula can be true.'], ['simp', 'Simplify', 'Removes redundancy with identity, idempotence, absorption and similar laws.'], ['prenex', 'Prenex form', 'Moves every quantifier to the front.']];
function tabRewrite(L) {
  const r = L.r;
  if (r.kind !== 'single') {
    const list = h('div', 'steps');
    const fs = L.all;
    fs.forEach(f => { const d = h('div', 'step two'); d.append(fml(f), useBtn(f)); list.append(d); });
    return [para('note', 'Rewriting works on one formula at a time. Put one of these in the editor on its own:'), list];
  }
  const f = r.f;
  const modes = RW_MODES.filter(m => m[0] !== 'prenex' || L.I.quant);
  if (!modes.some(m => m[0] === rwMode)) rwMode = 'cnf';
  const seg = h('div', 'tabs');
  modes.forEach(([id, name]) => { const b = h('button', 'tab', name); b.type = 'button'; b.setAttribute('aria-selected', String(rwMode === id)); b.addEventListener('click', () => { rwMode = id; renderLogicBody(); }); seg.append(b); });
  const mode = modes.find(m => m[0] === rwMode);
  const res = LG.normalize(f, rwMode);
  const steps = h('ol', 'steps');
  const first = h('li', 'step'); first.append(h('span', 'rule', 'Start'), fml(f)); steps.append(first);
  res.steps.forEach(s => { const li = h('li', 'step'); li.append(h('span', 'rule', s.rule), fml(s.f), useBtn(s.f)); steps.append(li); });
  const out = [seg, para('note', mode[2]), steps];
  if (!res.steps.length) out.push(para('note', 'The formula is already in this form.'));
  if (res.stopped) out.push(para('lwarn', res.stopped === 'size' ? 'Stopped because the result was growing too large. Normal forms can grow exponentially.' : 'Stopped after 160 steps.'));
  const lawList = LG.laws(f);
  if (lawList.length) {
    const box = h('div', 'steps');
    lawList.forEach(l => { const d = h('div', 'step'); d.append(h('span', 'rule', l.name), fml(l.f), useBtn(l.f)); box.append(d); });
    out.push(sec('Equivalent forms by one law', para('note', 'Each law applies at the first place it fits. Every result says the same thing as the original.'), box));
  }
  return out;
}

/* ---------- Legend ---------- */
function tabLegend(L) {
  const I = L.I;
  const rows = [];
  for (const p of I.props) rows.push([p, 'sentence', 'such as: the contract was signed']);
  for (const [p, a] of I.preds) rows.push([p, a === 1 ? 'predicate, 1 place' : 'predicate, ' + a + ' places', a === 1 ? 'such as: x is a tenant' : a === 2 ? 'such as: x owes rent to y' : 'use x, y, z for the places']);
  for (const c of I.consts) rows.push([c, 'name', 'such as: Acme Corp']);
  const table = h('div', 'legend');
  const preview = h('div', 'lsec');
  const drawPreview = () => {
    const kids = [h('span', 'label', 'In plain English')];
    const r = L.r;
    if (r.kind === 'argument') { r.premises.forEach((f, i) => kids.push(h('p', 'english', (i + 1) + '. ' + LG.english(f, legend)))); kids.push(h('p', 'english', 'Therefore: ' + LG.english(r.conclusion, legend))); }
    else L.all.forEach(f => kids.push(engl(f)));
    preview.replaceChildren(...kids);
  };
  rows.forEach(([sym, kind, ph]) => {
    const id = 'lg-' + sym.replace(/[^A-Za-z0-9_]/g, (c) => c.codePointAt(0).toString(16));
    const lab = h('label', 'lsym'); lab.htmlFor = id;
    lab.append(h('span', 'fml', LG.nameU(sym)), h('span', 'lkind', kind));
    const inp = h('input'); inp.id = id; inp.type = 'text'; inp.value = legend[sym] || ''; inp.placeholder = ph; inp.autocomplete = 'off';
    inp.addEventListener('input', () => { if (inp.value.trim()) legend[sym] = inp.value; else delete legend[sym]; saveLegend(); drawPreview(); });
    table.append(lab, inp);
  });
  drawPreview();
  if (!rows.length) return [para('note', 'This formula has no letters to explain.')];
  return [para('note', 'Say what each symbol means. Every tab then reads formulas and counterexamples in plain English. For predicates, use x, y and z for the places. Meanings stay in this browser.'), table, preview, btn('Clear all meanings', () => { legend = {}; saveLegend(); renderLogicBody(); })];
}

/* ---------- notation and palette ---------- */
function logicItems() {
  const tb = notation === 'textbook';
  const conn = tb
    ? [T('\\sim', 'not (negation)', false), T('\\cdot', 'and (conjunction)', false), T('\\vee', 'or, inclusive (disjunction)', false), T('\\supset', 'if then (conditional)', false), T('\\equiv', 'if and only if (biconditional)', false), T('\\oplus', 'exclusive or', false)]
    : [T('\\neg', 'not (negation)', false), T('\\wedge', 'and (conjunction)', false), T('\\vee', 'or, inclusive (disjunction)', false), T('\\to', 'if then (conditional)', false), T('\\leftrightarrow', 'if and only if (biconditional)', false), T('\\oplus', 'exclusive or', false), T('\\uparrow', 'nand, not both', false), T('\\downarrow', 'nor, neither', false)];
  const quant = tb
    ? [T('(x)', 'universal quantifier, for every x', false), T('(\\exists x)', 'existential quantifier, there is an x', true), T('(y)', 'universal quantifier, for every y', false), T('(\\exists y)', 'existential quantifier, there is a y', true)]
    : [T('\\forall x', 'universal quantifier, for every x', false), T('\\exists x', 'existential quantifier, there is an x', false), T('\\forall y', 'universal quantifier, for every y', false), T('\\exists y', 'existential quantifier, there is a y', false), T('\\forall x\\left(\\right)', 'for every x, with brackets for its scope'), T('\\exists x\\left(\\right)', 'there is an x, with brackets for its scope')];
  return [{ sub: 'Connectives' }].concat(conn, [T('\\left(\\right)', 'brackets (type ( )', false), { sub: 'Quantifiers and identity' }], quant,
    [T('=', 'is identical to', false), T('\\neq', 'is not identical to', false), { sub: 'Duties' },
      T('\\mathsf{O}', 'obligatory, it ought to be that (deontic)', false), T('\\mathsf{P}', 'permitted, it may be that (deontic)', false), T('\\mathsf{F}', 'forbidden, it must not be that (deontic)', false),
      { sub: 'Arguments' }, T(',', 'comma between premises', false), T('\\vdash', 'therefore, proves: premises on the left, conclusion on the right', false), T('\\therefore', 'therefore', false),
      T('\\dashv\\vdash', 'compare two formulas for equivalence', false), T('\\top', 'always true (tautology)', false), T('\\bot', 'always false (contradiction)', false),
      { sub: 'Letters and names' }], 'P Q R S A B p q x y a b'.split(' ').map(l => T(l, (l === l.toUpperCase() ? 'sentence or predicate letter ' : 'name or variable ') + l, false)),
    [T('P\\left(x\\right)', 'predicate with one place'), T('R\\left(x, y\\right)', 'predicate with two places'), T('\\text{}', 'word, such as Tenant or alice')]);
}
const segNot = $('#segNotation');
function syncNotationSeg() { segNot.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === notation))); }
segNot.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  notation = b.dataset.v;
  store.set('eqw-notation', notation);
  syncNotationSeg();
  renderPalette();
  updateLogic();
});
syncNotationSeg();

/* ---------- logic examples ---------- */
const LOGIC_EXAMPLES = [
  { name: 'Payment is due (modus ponens)', latex: '\\left(S \\wedge D\\right) \\to P,\\ S,\\ D \\vdash P', tab: 'argument', legend: { S: 'the contract was signed', D: 'the goods were delivered', P: 'payment is due' } },
  { name: 'Liability fallacy', latex: 'N \\to L,\\ L \\vdash N', tab: 'argument', legend: { N: 'the defendant was negligent', L: 'the defendant is liable' } },
  { name: 'Hearsay rule (quantifiers)', latex: '\\forall x\\left(\\left(\\text{Stmt}(x) \\wedge \\text{OutOfCourt}(x) \\wedge \\text{ForTruth}(x)\\right) \\to \\text{Hearsay}(x)\\right),\\ \\text{Stmt}(e) \\wedge \\text{OutOfCourt}(e) \\wedge \\text{ForTruth}(e) \\vdash \\text{Hearsay}(e)', tab: 'argument', legend: { Stmt: 'x is a statement', OutOfCourt: 'x was made out of court', ForTruth: 'x is offered to prove the truth of what it asserts', Hearsay: 'x is hearsay', e: 'the email' } },
  { name: 'Every tenant owes someone', latex: '\\forall x\\left(\\text{Tenant}(x) \\to \\exists y\\, \\text{Owes}(x, y)\\right),\\ \\text{Tenant}(a) \\vdash \\exists y\\, \\text{Owes}(a, y)', tab: 'argument', legend: { Tenant: 'x is a tenant', Owes: 'x owes rent to y', a: 'Alice' } },
  { name: 'Quantifier order matters', latex: '\\forall x\\, \\exists y\\, \\text{Owes}(x, y) \\vdash \\exists y\\, \\forall x\\, \\text{Owes}(x, y)', tab: 'argument', legend: { Owes: 'x owes rent to y' } },
  { name: 'Duty triggered by a fact', latex: 'R \\to \\mathsf{O} N,\\ R \\vdash \\mathsf{O} N', tab: 'argument', legend: { R: 'the tenant reports a needed repair', N: 'the landlord fixes it within 30 days' } },
  { name: 'Conditional duty pitfall', latex: '\\mathsf{O}\\left(R \\to N\\right),\\ R \\vdash \\mathsf{O} N', tab: 'argument', legend: { R: 'the tenant reports a needed repair', N: 'the landlord fixes it within 30 days' } },
  { name: 'Conflicting duties', latex: 'L \\to \\mathsf{O} D,\\ L \\to \\mathsf{F} D,\\ L', tab: 'analyze', legend: { L: 'the shed is a listed landmark', D: 'the owner demolishes the shed' } },
  { name: 'Forbidden means not permitted', latex: '\\mathsf{F} S \\dashv\\vdash \\neg \\mathsf{P} S', tab: 'equiv', legend: { S: 'the tenant sublets' } },
  { name: "De Morgan's law", latex: '\\neg\\left(A \\wedge B\\right) \\dashv\\vdash \\neg A \\vee \\neg B', tab: 'equiv', legend: {} },
  { name: 'Truth table for a contract term', latex: '\\left(S \\wedge \\neg W\\right) \\to \\left(P \\vee T\\right)', tab: 'table', legend: { S: 'the work is substantially complete', W: 'the owner waived the deadline', P: 'payment is due', T: 'the owner may terminate' } }
];
function loadExample(ex) {
  loadLatex(ex.latex);
  Object.assign(legend, ex.legend);
  saveLegend();
  logicTab = ex.tab;
  store.set('eqw-ltab', ex.tab);
  updateLogic();
  toast('Loaded ' + ex.name);
  logicCard.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}


/* ---------- tooltips: quick, keyboard friendly, and only inside the workbench:
   the shared header's buttons keep their own titles ---------- */
(function tooltips() {
  const tip = document.getElementById('tip');
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  const keyLabel = (k) => isMac ? k.replace(/Ctrl/g, 'Cmd') : k;
  let target = null, timer = 0, hideTimer = 0, lastHide = 0;
  const SHOW_DELAY = 120, WARM = 450;
  function adopt(el) {
    const t = el.getAttribute('title');
    if (t) {
      el.removeAttribute('title');
      const m = /^(.*?)\s*\(((?:Ctrl|Cmd|Shift|Alt|Tab)[^)]*)\)$/.exec(t);
      if (m && !el.dataset.key) { el.dataset.tip = m[1]; el.dataset.key = m[2]; } else if (!el.dataset.tip) el.dataset.tip = t;
    }
    return el.dataset.tip ? el : null;
  }
  function fill(el) {
    tip.replaceChildren();
    const row = h('span', 'tip-row');
    row.append(h('span', '', el.dataset.tip));
    if (el.dataset.key) { const k = h('kbd', '', keyLabel(el.dataset.key)); row.append(k); }
    tip.append(row);
    if (el.dataset.tipSub) tip.append(h('span', 'tip-sub', el.dataset.tipSub));
  }
  function place(el) {
    const r = el.getBoundingClientRect();
    const tw = tip.offsetWidth, th = tip.offsetHeight, gap = 9, m = 8;
    const below = r.top - th - gap < m + 64 && r.bottom + th + gap < innerHeight - m;
    let x = r.left + r.width / 2 - tw / 2;
    x = Math.max(m, Math.min(x, innerWidth - tw - m));
    const y = below ? r.bottom + gap : r.top - th - gap;
    const ax = Math.max(12, Math.min(tw - 12, r.left + r.width / 2 - x));
    tip.classList.toggle('below', below);
    tip.classList.toggle('above', !below);
    tip.style.setProperty('--tip-ax', ax + 'px');
    tip.style.left = Math.round(x) + 'px';
    tip.style.top = Math.round(y) + 'px';
  }
  function show(el, instant) {
    clearTimeout(hideTimer);
    target = el;
    fill(el);
    tip.hidden = false;
    tip.classList.remove('show');
    tip.classList.toggle('instant', !!instant);
    place(el);
    if (!tip.id) tip.id = 'tip';
    el.setAttribute('aria-describedby', 'tip');
    requestAnimationFrame(() => { if (target === el) tip.classList.add('show'); });
  }
  function hide() {
    clearTimeout(timer);
    if (!target) return;
    target.removeAttribute('aria-describedby');
    target = null;
    lastHide = Date.now();
    tip.classList.remove('show');
    hideTimer = setTimeout(() => { if (!target) tip.hidden = true; }, 180);
  }
  function want(el, delay) {
    clearTimeout(timer);
    if (el === target) return;
    const warm = !!target || Date.now() - lastHide < WARM;
    if (warm) { show(el, true); return; }
    hide();
    timer = setTimeout(() => show(el, false), delay);
  }
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType === 'touch' || drag) return;
    const el = e.target.closest && e.target.closest('.workbench [data-tip], .workbench [title]');
    const t = el && adopt(el);
    if (!t) { if (target && !target.contains(e.target)) hide(); return; }
    want(t, SHOW_DELAY);
  });
  document.addEventListener('pointerout', (e) => {
    if (!target) { clearTimeout(timer); return; }
    if (!e.relatedTarget || !target.contains(e.relatedTarget)) hide();
  });
  document.addEventListener('pointerdown', () => { clearTimeout(timer); if (target) { lastHide = 0; target.removeAttribute('aria-describedby'); target = null; tip.classList.remove('show'); tip.hidden = true; } }, true);
  document.addEventListener('focusin', (e) => {
    const el = e.target.closest && e.target.closest('.workbench [data-tip], .workbench [title]');
    if (!el || !el.matches(':focus-visible')) return;
    const t = adopt(el);
    if (t) want(t, 0);
  });
  document.addEventListener('focusout', () => hide());
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });
  window.addEventListener('scroll', hide, { passive: true, capture: true });
  window.addEventListener('resize', hide);
})();

/* =========================================================
   Boot
   ========================================================= */
renderPalette();
renderExamples();
renderSaved();
renderLogicTabs();
const draft = store.get('eqw-draft');
loadLatex(draft != null && draft !== '' ? draft : EXAMPLES[0][1], false);
pushHistory();
refresh();
window.addEventListener('resize', placeCaret);
canvas.addEventListener('scroll', placeCaret);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeCaret);
if (mjReady()) window.__onMathJax();
window.__eqw = { readLogic, LG, parseLatex, texRow, uniRow, get root() { return root; }, loadLatex };
})();
