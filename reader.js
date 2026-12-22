/* Reads a typed or pasted question: works out the application and picks up the figures. Rules only, no AI. */
(function (root) {
  const L = typeof require !== 'undefined' ? require('./tools.js') : root.Lab;
  const clean = q => q.replace(/\r/g, '').replace(/[’‘]/g, "'").replace(/[–—−]/g, '-').replace(/\bRs\s*\./gi, m => 'Rs' + ' '.repeat(m.length - 2)).replace(/\/-/g, '  ').replace(/\bp\.\s?u\.?/gi, m => 'per unit'.padEnd(m.length)).toLowerCase();
  function numbers(s) {
    const out = [], re = /(₹|\brs|\binr)?\s*(-\s?)?(\d[\d,]*(?:\.\d+)?)(?:\s*(lakhs?|lacs?|crores?|cr\b|%|per ?cent|percent))?/g; let m;
    while ((m = re.exec(s))) { const digit = m.index + m[0].indexOf(m[3]), end = m.index + m[0].length, before = s[digit - 1] || ' ', after = s.slice(end, end + 34); if (/[a-z]/.test(before) && !m[1]) continue; if (/^\s*[.)]\s/.test(s.slice(end)) && /(^|\n)\s*\(?$/.test(s.slice(0, digit)) && +m[3] < 30 && !m[1]) continue; if (/^(19|20)\d\d$/.test(m[3]) && !m[1] && (/^\s*-\s*\d\d\b/.test(after) || /\b(?:in|year|during|since|ended|ending|january|february|march|april|may|june|july|august|september|october|november|december)[ ,]*$/.test(s.slice(Math.max(0, digit - 14), digit)))) continue;
      let v = +m[3].replace(/,/g, ''); const sfx = m[4] || ''; if (/^la/.test(sfx)) v *= 1e5; if (/^cr/.test(sfx)) v *= 1e7; if (m[2] && !/[\d\w]\s*$/.test(s.slice(0, m.index + (m[1] || '').length))) v = -v;
      const kind = /%|cent/.test(sfx) ? 'pct' : /^\s*(?:per|each|a|an|\/)\s*(?:unit|piece|kg|hour|hr|article|each|component)?\b/.test(after) && !/^\s*(?:per|a|an)\s*(?:year|month|annum)/.test(after) && /^\s*(?:per|each|\/|an? (?:unit|piece|kg|hour))/.test(after) ? 'unit' : /^\s*(?:units?|kgs?|kilograms|hours|hrs|minutes|nos|pieces|articles|components)\b/.test(after) ? 'qty' : m[1] ? 'money' : null;
      out.push({ v, kind, rs: !!m[1], a: digit, b: end }); }
    return out;
  }
  const G = re => new RegExp(re.source, 'g');
  const spans = (s, re) => [...s.matchAll(G(re))].filter(m => m[0].trim()).map(m => ({ a: m.index, b: m.index + m[0].trimEnd().length }));
  const cutAt = (s, a, b) => /\n|;|\.\s/.test(s.slice(a, b));
  function costOf(kind, x) { if (!x.kind) return 0; if (x.kind === kind) return -14; if ((kind === 'unit' && x.kind === 'money' && x.v < 10000) || (kind === 'money' && x.kind === 'unit')) return kind === 'unit' ? 2 : 45; return 60; }
  function pickFields(s, nums, fields) {
    const c = []; fields.forEach(f => { if (!f.re) return; spans(s, f.re).forEach(p => nums.forEach((x, i) => { let g; if (x.a >= p.b) { if (cutAt(s, p.b, x.a)) return; g = x.a - p.b; } else if (x.b <= p.a) { if (cutAt(s, x.b, p.a)) return; g = p.a - x.b + 9; if (g > 34) return; } else return; if (g > 60) return; const lo = Math.min(p.b, x.b), hi = Math.max(p.a, x.a); g += 26 * nums.filter(y => y !== x && y.a >= lo && y.b <= hi).length + costOf(f.kind, x) - Math.min(12, (p.b - p.a) / 2); if (g < 50) c.push({ f, i, g }); })); });
    c.sort((a, b) => a.g - b.g); const got = {}, used = new Set(); c.forEach(q => { if (got[q.f.k] == null && !used.has(q.i)) { got[q.f.k] = nums[q.i].v; used.add(q.i); } }); return { got, used };
  }
  /* lines such as "Direct material   20  30  40" */
  function rowsOf(s, nums) { let at = 0; return s.split('\n').map(t => { const a = at; at += t.length + 1; const x = nums.map((q, i) => ({ ...q, i })).filter(q => q.a >= a && q.b <= a + t.length + 1); return { t: x.length ? t.slice(0, x[0].a - a).replace(/(₹|\brs)\s*$/, '').replace(/[:|\t-]+\s*$/, '').trim() : t.trim(), x, a }; }); }
  const stem = t => new Set((t.toLowerCase().match(/[a-z]{3,}/g) || []).filter(w => !/^(the|and|number|cost|costs|total|per|unit|units|product|products|overhead|overheads|expenses|activity|driver|for)$/.test(w)).map(w => w.replace(/(ings?|ions?|s|ed|ery|eries)$/, '').slice(0, 6)));
  function read(q) {
    const raw = q.replace(/\r/g, ''), s = clean(raw), nums = numbers(s), lines = rowsOf(s, nums), wide = lines.filter(l => l.x.length > 1 && l.t.length > 2 && l.t.length < 60 && !/[.?]\s/.test(l.t)); const freq = {}; wide.forEach(l => { freq[l.x.length] = (freq[l.x.length] || 0) + 1; }); let k = +(Object.entries(freq).sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0] || 0); const grid = wide.length > 1;
    const score = L.TOOLS.map(t => ({ id: t.id, s: t.keys.reduce((n, [re, w]) => n + (re.test(s) ? w : 0), 0) + (grid && t.grid ? t.gridBonus || 0 : 0) + (grid && t.grid && !t.grid.fixedCols ? 1 : 0) - (!grid && t.grid && !t.pairs ? 2 : 0) })).sort((a, b) => b.s - a.s);
    if (!nums.length || score[0].s < 2) return { id: null, options: [], numbers: nums.map(x => x.v) }; const id = score[0].id; return { ...fill(raw, id), options: score.filter(x => x.s >= Math.max(2, score[0].s - 4)).slice(0, 4).map(x => x.id) };
  }
  function fill(raw, id) {
    raw = raw.replace(/\r/g, ''); const s = clean(raw), nums = numbers(s), t = L.TOOLS.find(x => x.id === id), v = L.blank(id), used = new Set(), W = L.WORDS; const lines = rowsOf(s, nums); let found = 0;
    if (t.grid) {
      const rx = [...t.grid.rows, ...Object.values(t.sums || {}).flat().map(k => ({ k: '+' + k, re: W[k] }))], m = lines.filter(l => l.x.length > 1).map(l => ({ l, r: rx.filter(r => r.re && r.re.test(l.t)) })).filter(q => q.r.length || t.list), cnt = {}; m.filter(q => q.r.length).forEach(q => { cnt[q.l.x.length] = (cnt[q.l.x.length] || 0) + 1; }); const total = lines.some(l => !l.x.length && /\btotal\s*$/.test(l.t)); let k = t.grid.fixedCols ? 2 : +(Object.entries(cnt).sort((a, b) => b[1] - a[1])[0]?.[0] || 0); if (total && k > 2) k--;
      if (k >= 2 && k <= 6) {
        const head = raw.split('\n').map(z => z.trim()).find(z => { const w = z.match(/\b[A-Z]\b|\b(?:Product|Dept|Department|Method|Machine|Customer|Period|Year)\s+\w+/g) || []; return w.length === k && !/\d{3}/.test(z); }); v.cols = t.grid.fixedCols ? v.cols : head ? head.match(/\b(?:Product|Dept|Department|Method|Machine|Customer|Period|Year)\s+\w+|\b[A-Z]\b/g).slice(0, k).map(z => z.replace(/^Product\s+/, '')) : Array.from({ length: k }, (_, i) => `${t.grid.col} ${String.fromCharCode(65 + i)}`);
        t.grid.rows.forEach(r => { v.rows[r.k] = Array(k).fill(null); }); const sums = {}, taken = new Set();
        m.forEach(({ l, r }) => { if (l.x.length < k) return; const hit = r.map(z => ({ z, n: l.t.match(z.re)[0].length })).sort((a, b) => b.n - a.n).map(q => q.z).find(z => !taken.has(z.k)); if (!hit) return; taken.add(hit.k); l.row = 1; const x = l.x.slice(0, k); x.forEach(q => used.add(q.i)); if (hit.k[0] === '+') sums[hit.k.slice(1)] = x.map(q => q.v); else { v.rows[hit.k] = x.map(q => q.v); found += k; } });
        Object.entries(t.sums || {}).forEach(([to, ps]) => { if (v.rows[to] && v.rows[to].every(x => x == null)) { const have = ps.filter(p => sums[p]); if (have.length) { v.rows[to] = v.cols.map((_, i) => have.reduce((n, p) => n + sums[p][i], 0)); found += k; } } });
        if (t.list && t.list.perCol) { const free = lines.filter(l => !l.row && l.x.length && l.t.length > 2 && l.t.length < 60), nm = l => raw.slice(l.a, l.x[0].a).replace(/[:|\t]+/g, ' ').replace(/(₹|\bRs\.?|\bINR)\s*$/i, '').trim(), out = []; const whole = free.filter(l => l.x.length === k + 1 && t.list.cols.length); whole.forEach(l => { out.push([nm(l), ...l.x.map(q => q.v)]); l.x.forEach(q => used.add(q.i)); });
          if (t.list.cols.length) { const cost = free.filter(l => l.x.length === 1), drv = free.filter(l => l.x.length === k || (total && l.x.length === k + 1 && !whole.includes(l))); cost.forEach(c => { const a = stem(c.t); const d = drv.filter(z => !z.done).map(z => ({ z, n: [...stem(z.t)].filter(w => a.has(w)).length })).sort((x, y) => y.n - x.n)[0]; if (d && d.n) { d.z.done = 1; out.push([nm(c), c.x[0].v, ...d.z.x.slice(0, k).map(q => q.v)]); [...c.x, ...d.z.x].forEach(q => used.add(q.i)); } }); } else free.filter(l => l.x.length === k).forEach(l => { out.push([nm(l), ...l.x.map(q => q.v)]); l.x.forEach(q => used.add(q.i)); });
          if (out.length) { v.list = out; found += out.length * k; } else v.list = [L.emptyRow(t, v)]; }
      }
    } else if (t.list) { const c = t.list.cols.length + 1, out = []; lines.forEach(l => { const need = t.list.numeric ? c : c - 1; if (l.x.length === need && (t.list.numeric || l.t.length > 2)) { out.push(t.list.numeric ? l.x.map(q => q.v) : [raw.slice(l.a, l.a + l.t.length).trim(), ...l.x.map(q => q.v)]); l.x.forEach(q => used.add(q.i)); } }); if (out.length) { v.list = out; found += out.length * c; } }
    const rest = nums.filter((_, i) => !used.has(i)), parts = t.grid ? [] : Object.entries(t.sums || {}).flatMap(([, ps]) => ps.map(k => ({ k: '+' + k, re: W[k], kind: 'unit' }))), pk = pickFields(s, rest, [...t.fields, ...parts]), add = {};
    t.fields.forEach(f => { if (pk.got[f.k] != null) { let x = pk.got[f.k]; if (t.id === 'change' && /^d/.test(f.k) && x > 0) { const m = spans(s, f.re).some(p => /reduc|cut|decreas|lower|fall/.test(s.slice(p.a, p.b))); if (m) x = -x; } v[f.k] = x; found++; } });
    if (!t.grid) Object.entries(t.sums || {}).forEach(([to, ps]) => { const have = ps.filter(p => pk.got['+' + p] != null); if (have.length > 1) { const x = have.reduce((n, p) => n + pk.got['+' + p], 0); if (v[to] == null || have.some(p => pk.got['+' + p] === v[to]) || have.length === 3) { v[to] = x; add[to] = 1; found++; } } });
    const seen = new Set([...pk.used].map(i => rest[i])); return { id, v, found, unused: rest.filter(x => !seen.has(x)).map(x => x.v) };
  }
  const api = { read, fill, numbers, clean };
  if (typeof module !== 'undefined') module.exports = api; else root.Reader = api;
})(typeof window !== 'undefined' ? window : globalThis);
