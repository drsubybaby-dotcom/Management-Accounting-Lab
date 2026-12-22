const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let id = 'cvp', v = Lab.sample(id), mark = false, last = null, asked = '';
const tool = () => Lab.TOOLS.find(t => t.id === id), val = x => x == null ? '' : x, cls = (x, opt) => mark && x == null && !opt ? ' class="miss"' : '';
const SAMPLES = [
  'A factory has a capacity of 10,000 units and at present sells 8,000 units at a normal selling price of Rs. 100 per unit. Variable cost is Rs. 55 per unit. An export order of 3,000 units is received at Rs. 75 per unit. Should it be accepted?',
  'Labour hours are the key factor. Total hours available are 12,000. Fixed cost is Rs. 60,000. Find the best product mix.\nParticulars  A  B  C\nSelling price 100 120 80\nDirect material 30 40 20\nDirect labour 20 22 20\nVariable overhead 10 10 10\nLabour hours per unit 4 6 2\nMaximum demand 2,000 1,000 1,500',
  'Division X has a capacity of 10,000 units. Its variable cost is Rs. 60 per unit and the market price is Rs. 100 per unit. The external demand is 8,000 units. Division Y requires 3,000 units and can purchase from an outside supplier at Rs. 90 per unit. Find the minimum and maximum transfer price.',
  'Compute the cost per unit under activity based costing and the traditional method.\nProduct A Product B\nUnits produced 10,000 2,000\nDirect cost per unit 50 60\nMachine hours per unit 2 2\nNumber of set-ups 20 40\nNumber of inspections 50 50\nMachine set-up cost Rs. 60,000\nInspection cost Rs. 40,000',
  'The P/V ratio of a firm is 40% and its margin of safety is Rs. 80,000. Sales are Rs. 2,00,000. Find the fixed cost, the profit and the break-even sales.' ]; let sampleAt = 0;

function drawForm() {
  const t = tool(); [...$('tabs').children].forEach(b => b.setAttribute('aria-pressed', b.textContent === t.group));
  $('tool').innerHTML = Lab.TOOLS.filter(x => x.group === t.group).map(x => `<option value="${x.id}" ${x.id === id ? 'selected' : ''}>${x.name}</option>`).join(''); $('use').textContent = t.use + (t.hint ? ' ' + t.hint : '');
  let h = t.fields.length ? `<div class="fields">${t.fields.map(f => `<label>${f.l}${f.opt ? ', optional' : ''}<input type="number" step="any" id="f-${f.k}" data-f="${f.k}" value="${val(v[f.k])}"${cls(v[f.k], f.opt)}></label>`).join('')}</div>` : '';
  const inp = (d, x, lab, opt) => `<td><input type="number" step="any" ${d} value="${val(x)}" aria-label="${esc(lab)}"${cls(x, opt)}></td>`;
  if (t.grid) { const max = t.grid.max || 6; h += `<h3>${t.grid.col}s</h3><div class="scroll"><table class="grid"><thead><tr><th></th>${v.cols.map((c, i) => `<td class="name"><input data-c="${i}" value="${esc(c)}" aria-label="${t.grid.col} ${i + 1} name"></td>`).join('')}</tr></thead><tbody>${t.grid.rows.map(r => `<tr><td>${r.l}${r.opt ? ', optional' : ''}</td>${v.cols.map((c, i) => inp(`data-r="${r.k}" data-i="${i}"`, v.rows[r.k][i], `${r.l}, ${c}`, r.opt)).join('')}</tr>`).join('')}</tbody></table></div>${t.grid.fixedCols ? '' : `<p class="row">${v.cols.length < max ? `<button data-a="col+">Add a ${t.grid.col.toLowerCase()}</button>` : ''}${v.cols.length > 2 ? '<button data-a="col-">Remove the last one</button>' : ''}</p>`}`; }
  if (t.list) { const l = t.list; h += `<h3>${l.numeric ? 'Levels' : l.name === 'Mix' ? 'Mixes' : 'Activities'}</h3><div class="scroll"><table class="grid"><thead><tr><th>${l.name}</th>${l.cols.map(c => `<th>${c[0]}</th>`).join('')}${l.perCol ? v.cols.map(c => `<th>${esc(l.perCol + c)}</th>`).join('') : ''}</tr></thead><tbody>${v.list.map((r, i) => `<tr>${r.map((x, j) => j || l.numeric ? inp(`data-l="${i}" data-j="${j}"`, x, `${l.name} ${i + 1}, column ${j + 1}`) : `<td class="name"><input data-l="${i}" data-j="0" value="${esc(x)}" aria-label="${l.name} ${i + 1} name"></td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="row"><button data-a="row+">Add a row</button>${v.list.length > 1 ? '<button data-a="row-">Remove the last row</button>' : ''}</p>`; }
  $('form').innerHTML = h; drawOut();
}
const tbl = t => `<div class="scroll"><table><thead><tr>${t[0].map((c, i) => `<th class="${i ? 'n' : ''}">${esc(c)}</th>`).join('')}</tr></thead><tbody>${t.slice(1).map(r => `<tr class="${/^(Total|Profit$|Total cost)/.test(r[0]) ? 'total' : ''}">${r.map((c, i) => `<td class="${i ? 'n' : ''}">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const plain = t => `<table><tbody>${t.map(r => `<tr class="${/^Profit$/.test(r[0]) ? 'total' : ''}">${r.map((c, i) => `<td class="${i ? 'n' : ''}">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
function drawOut() {
  const r = last = Lab.solve(id, v), t = tool(); if (r.error) { $('out').innerHTML = `<h2>Solution</h2><p class="err">${esc(r.error)}</p>`; return; }
  $('out').innerHTML = `<h2>${t.name}</h2>${r.steps.map((s, i) => `<div class="step"><h3>Step ${i + 1}. ${esc(s.t)}</h3>${s.f ? `<p class="hint">${esc(s.f)}</p>` : ''}${s.w ? `<p>= ${esc(s.w)}</p>` : ''}${s.table ? (id === 'absorb' ? plain : tbl)(s.table) : ''}${s.r ? `<p class="res">${s.table ? '' : '= '}${esc(s.r)}</p>` : ''}</div>`).join('')}${r.chart ? chart(r.chart) : ''}
  <div class="answer">${esc(r.answer)}</div><h3>Why</h3><ul>${r.why.map(w => `<li>${esc(w)}</li>`).join('')}</ul>${r.also && r.also.length ? `<h3>Also consider</h3><ul>${r.also.map(w => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}<p class="row"><button id="copy">Copy the solution</button><span id="copied" role="status"></span></p>`;
}
function chart(c) {
  const mu = Math.max(c.b * 2, c.units * 1.1, 1), my = Math.max(mu * c.price, c.fixed + mu * c.vc), x = u => 14 + u / mu * 572, y = m => 250 - m / my * 230, bx = Math.min(520, Math.max(80, x(c.b)));
  return `<svg viewBox="0 0 600 310" role="img" aria-label="Break-even chart. Sales and total cost meet at ${Lab.n(Math.ceil(c.b))} units"><g fill="none" stroke="var(--line)"><path d="M14 10V250H590"/><path d="M14 ${y(c.fixed)}H586" stroke-dasharray="5 5" stroke="var(--soft)"/></g><path d="M14 250L${x(mu)} ${y(mu * c.price)}" stroke="var(--accent)" stroke-width="3"/><path d="M14 ${y(c.fixed)}L${x(mu)} ${y(c.fixed + mu * c.vc)}" stroke="var(--bad)" stroke-width="3"/><path d="M${x(c.b)} ${y(c.b * c.price)}V250" stroke="var(--ink)" stroke-dasharray="3 4"/><circle cx="${x(c.b)}" cy="${y(c.b * c.price)}" r="6" fill="var(--ink)"/><g font-size="20" fill="var(--ink)"><text x="${bx}" y="273" text-anchor="middle">${Lab.n(Math.ceil(c.b - 1e-9))} units</text><text x="14" y="304" fill="var(--accent)">Sales</text><text x="100" y="304" fill="var(--bad)">Total cost</text><text x="225" y="304" fill="var(--soft)">Fixed cost (dashed)</text></g></svg>`;
}
function show(r) {
  const t = Lab.TOOLS.find(x => x.id === r.id); id = r.id; v = r.v; mark = true; drawForm(); const done = !last.error;
  $('told').innerHTML = `<div class="verdict"><p>Read as: <strong>${t.name}</strong></p>${r.options && r.options.length > 1 ? `<label>If this is wrong, choose another<select id="other">${r.options.map(o => `<option value="${o}" ${o === id ? 'selected' : ''}>${Lab.TOOLS.find(x => x.id === o).name}</option>`).join('')}</select></label>` : ''}${t.fields.some(f => v[f.k] != null) ? `<ul>${t.fields.filter(f => v[f.k] != null).map(f => `<li>${f.l}: <strong>${Lab.n(v[f.k])}</strong></li>`).join('')}</ul>` : ''}${t.grid ? `<p>${v.cols.map(esc).join(', ')}: see the table below.</p>` : ''}<p>${done ? 'The figures were filled in below. Check them against your question before you use the answer.' : 'Some figures were not found. Fill in the boxes with a red border.'}</p>${r.unused.length ? `<p>Not used: ${r.unused.map(x => Lab.n(x)).join('; ')}. If one of these matters, type it into the right box.</p>` : ''}<p><button id="go">${done ? 'See the solution' : 'Go to the figures'}</button></p></div>`;
  $('go').onclick = () => $(done ? 'out' : 'inputs').scrollIntoView({ behavior: 'smooth' }); const o = $('other'); if (o) o.onchange = () => show({ ...Reader.fill(asked, o.value), options: r.options });
}
$('read').onclick = () => { asked = $('q').value; if (!asked.trim()) { $('told').innerHTML = '<p class="err">Type or paste a question first.</p>'; return; } const r = Reader.read(asked); if (!r.id) { $('told').innerHTML = '<p class="err">The type of problem was not clear from the wording. Choose the topic and application below, then type in the figures.</p>'; return; } show(r); };
$('sampleq').onclick = () => { $('q').value = SAMPLES[sampleAt++ % SAMPLES.length]; $('read').click(); };
Lab.GROUPS.forEach(g => { const b = document.createElement('button'); b.textContent = g; b.onclick = () => pick(Lab.TOOLS.find(t => t.group === g).id); $('tabs').append(b); });
function pick(n) { id = n; v = Lab.sample(id); mark = false; $('told').innerHTML = ''; drawForm(); }
$('tool').onchange = e => pick(e.target.value); $('load').onclick = () => pick(id); $('clear').onclick = () => { v = Lab.blank(id); mark = false; $('told').innerHTML = ''; drawForm(); };
$('form').addEventListener('input', e => { const x = e.target, d = x.dataset, q = x.value === '' ? null : Number(x.value); if (d.f) v[d.f] = q; else if (d.r) v.rows[d.r][+d.i] = q; else if (d.c) v.cols[+d.c] = x.value; else if (d.l) v.list[+d.l][+d.j] = x.type === 'number' ? q : x.value; if (q != null) x.classList.remove('miss'); drawOut(); });
$('form').addEventListener('change', e => { if (e.target.dataset.c && tool().list) drawForm(); });
$('form').addEventListener('click', e => { const a = e.target.dataset.a, t = tool(); if (!a) return; if (a === 'col+') { v.cols.push(`${t.grid.col} ${v.cols.length + 1}`); t.grid.rows.forEach(r => v.rows[r.k].push(null)); if (t.list && t.list.perCol) v.list.forEach(r => r.push(null)); } if (a === 'col-') { v.cols.pop(); t.grid.rows.forEach(r => v.rows[r.k].pop()); if (t.list && t.list.perCol) v.list.forEach(r => r.pop()); } if (a === 'row+') v.list.push(Lab.emptyRow(t, v)); if (a === 'row-') v.list.pop(); drawForm(); });
$('out').addEventListener('click', e => {
  if (e.target.id !== 'copy') return;
  const r = last, t = tool().name + '\n\n' + r.steps.map((s, i) => `Step ${i + 1}. ${s.t}\n${[s.f, s.w && '= ' + s.w, s.table && s.table.map(q => q.join('\t')).join('\n'), s.r && (s.table ? '' : '= ') + s.r].filter(Boolean).join('\n')}`).join('\n\n') + `\n\nAnswer: ${r.answer}\n\nWhy:\n${r.why.map(w => '- ' + w).join('\n')}\n\nAlso consider:\n${(r.also || []).map(w => '- ' + w).join('\n')}`;
  const fallbackCopy = () => {
    const box = document.createElement('textarea');
    box.value = t;
    box.setAttribute('readonly', '');
    box.style.position = 'fixed';
    box.style.opacity = '0';
    document.body.appendChild(box);
    box.select();
    const copied = document.execCommand('copy');
    box.remove();
    return copied;
  };
  const done = () => { $('copied').textContent = 'Copied'; };
  const blocked = () => { $('copied').textContent = 'Copying was blocked. Select the text by hand.'; };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(t).then(done, () => fallbackCopy() ? done() : blocked());
  } else {
    fallbackCopy() ? done() : blocked();
  }
});
drawForm();
