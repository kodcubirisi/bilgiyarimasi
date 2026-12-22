/* Matematik: soru metninde \( ... \) arası formüldür. Gösterim KaTeX, yazma MathLive ile, internetsiz. */
const FORMUL = /\\\(([\s\S]+?)\\\)/g;
const formulCiz = t => {
  const m = String(t).replace(/(\d),(?=\d)/g, '$1{,}');
  return `<span class="mat" role="math" aria-label="${esc(formulDuz(t))}">${katex.renderToString('\\displaystyle ' + m, { throwOnError: false, trust: false, strict: false, maxSize: 20, maxExpand: 200, output: 'html', macros: { '\\mleft': '\\left', '\\mright': '\\right', '\\exponentialE': 'e', '\\differentialD': 'd', '\\imaginaryI': 'i' } })}</span>`;
};
/* Metin + formül, ekrana güvenle basılır. 67 385 gibi sayılar satır sonunda bölünmez. */
function metinYaz(v) {
  const s = String(v ?? ''); let c = '', i = 0;
  const duz = x => esc(x).replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u00a0').replace(/\n/g, '<br>');
  for (const m of s.matchAll(FORMUL)) { c += duz(s.slice(i, m.index)) + formulCiz(m[1]); i = m.index + m[0].length; }
  return c + duz(s.slice(i));
}
function formulDuz(t) {
  let s = String(t), e; const U = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  s = s.replace(/\{,\}/g, ',').replace(/\\[dt]frac/g, '\\frac').replace(/\\frac(\d)(\d)/g, '\\frac{$1}{$2}').replace(/\\sqrt(\d)/g, '\\sqrt{$1}').replace(/\\m?(left|right)\b/g, '').replace(/\\displaystyle/g, '');
  do { e = s; s = s.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, (_, a, b) => `${/^[\w,]+$/.test(a) ? a : `(${a})`}/${/^[\w,]+$/.test(b) ? b : `(${b})`}`).replace(/\\sqrt\[([^\]]*)\]\{([^{}]*)\}/g, '$1√($2)').replace(/\\sqrt\{([^{}]*)\}/g, (_, a) => /^[\w,]+$/.test(a) ? '√' + a : `√(${a})`).replace(/\^\{?(\d+)\}?/g, (_, a) => [...a].map(x => U[x]).join('')).replace(/\^\{([^{}]*)\}/g, '^($1)').replace(/_\{([^{}]*)\}/g, '_$1').replace(/\\(?:overline|text|mathrm|operatorname)\{([^{}]*)\}/g, '$1'); } while (s !== e);
  const T = { times: '×', cdot: '·', div: '÷', le: '≤', leq: '≤', ge: '≥', geq: '≥', ne: '≠', neq: '≠', pm: '±', pi: 'π', circ: '°', degree: '°', infty: '∞', angle: '∠', triangle: '△', parallel: '∥', perp: '⊥', in: '∈', cup: '∪', cap: '∩', approx: '≈', lt: '<', gt: '>' };
  return s.replace(/\^\{?\\circ\}?/g, '°').replace(/\\([a-zA-Z]+)\s?/g, (_, k) => T[k] ?? k).replace(/\\([%{}])/g, '$1').replace(/[{}\\]/g, '').trim();
}
const duzMetin = v => String(v ?? '').replace(FORMUL, (_, t) => formulDuz(t));

/* Formülleri gerçek görünümüyle içinde taşıyan yazı alanı */
function zenginAlan(el, deger, { resim, tekSatir } = {}) {
  el.contentEditable = 'true'; el.classList.add('zengin'); el.setAttribute('role', 'textbox'); el.setAttribute('aria-multiline', String(!tekSatir));
  let yer = null;
  const cip = t => { const s = document.createElement('span'); s.className = 'formul'; s.contentEditable = 'false'; s.dataset.tex = t; s.title = 'Düzenlemek için tıkla'; s.innerHTML = formulCiz(t); return s; };
  const doldur = v => { el.textContent = ''; const s = String(v || ''); let i = 0; const m = x => x.split('\n').forEach((p, n) => { if (n) el.append(document.createElement('br')); if (p) el.append(p); }); for (const f of s.matchAll(FORMUL)) { m(s.slice(i, f.index)); el.append(cip(f[1])); i = f.index + f[0].length; } m(s.slice(i)); if (el.lastChild?.className === 'formul') el.append('\u00a0'); };
  const oku = k => { let s = ''; k.childNodes.forEach(n => { if (n.nodeType === 3) s += n.data; else if (n.nodeName === 'BR') s += '\n'; else if (n.dataset?.tex) s += `\\(${n.dataset.tex}\\)`; else { if (/^(DIV|P)$/.test(n.nodeName) && s && !s.endsWith('\n')) s += '\n'; s += oku(n); } }); return s; };
  const sakla = () => { const s = getSelection(); if (s.rangeCount && el.contains(s.anchorNode)) yer = s.getRangeAt(0).cloneRange(); };
  ['keyup', 'mouseup', 'blur', 'input'].forEach(o => el.addEventListener(o, sakla));
  el.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (!tekSatir) document.execCommand('insertLineBreak'); } });
  el.addEventListener('paste', e => { const f = [...e.clipboardData.files].find(x => x.type.startsWith('image/')); e.preventDefault(); if (f && resim) return resim(f); document.execCommand('insertText', false, e.clipboardData.getData('text/plain').replace(/\r/g, '').replace(/\n+/g, tekSatir ? ' ' : '\n').slice(0, 3000)); });
  el.addEventListener('drop', e => { const f = [...e.dataTransfer.files].find(x => x.type.startsWith('image/')); e.preventDefault(); if (f && resim) { e.stopPropagation(); resim(f); } });
  el.addEventListener('click', async e => { const c = e.target.closest('.formul'); if (!c) return; const t = await formulPenceresi(c.dataset.tex); if (t) c.replaceWith(cip(t)); else if (t === '') c.remove(); });
  doldur(deger);
  return {
    deger: () => oku(el).replace(/\u00a0/g, ' ').replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').trim(),
    async formul() {
      const t = await formulPenceresi(); if (!t) return el.focus(); const c = cip(t), b = document.createTextNode('\u00a0');
      if (yer && el.contains(yer.startContainer)) { yer.deleteContents(); yer.insertNode(b); yer.insertNode(c); } else el.append(c, b);
      el.focus(); const r = document.createRange(); r.setStart(b, 1); r.collapse(true); const s = getSelection(); s.removeAllRanges(); s.addRange(r); yer = r.cloneRange();
    }
  };
}

const TUSLAR = [
  ['Şablonlar', [['\\frac{a}{b}', '\\frac{#?}{#?}', 'Kesir'], ['1\\frac{a}{b}', '#?\\frac{#?}{#?}', 'Tam sayılı kesir'], ['x^{n}', '#@^{#?}', 'Üslü'], ['\\sqrt{x}', '\\sqrt{#?}', 'Karekök'], ['\\sqrt[n]{x}', '\\sqrt[#?]{#?}', 'Köklü'], ['x_{n}', '#@_{#?}', 'Alt indis'], ['|x|', '\\left|#?\\right|', 'Mutlak değer'], ['(x)', '\\left(#?\\right)', 'Parantez'], ['\\overline{AB}', '\\overline{#?}', 'Üst çizgi']]],
  ['Sayılar', [...'1234567890'].map(x => [x, x]).concat([['{,}', '{,}', 'Virgül'], ['x', 'x'], ['y', 'y'], ['a', 'a'], ['b', 'b']])],
  ['İşaretler', ['+', '-', '\\times', '\\div', '=', '\\ne', '<', '>', '\\le', '\\ge', '\\pm', '\\cdot', '\\%', '\\pi', '\\approx', '\\infty', '\\angle', '\\triangle', '\\parallel', '\\perp', '\\in', '\\cup', '\\cap'].map(x => [x, x]).concat([['x^{\\circ}', '^{\\circ}', 'Derece']])]
];
/* Sonuç: LaTeX metni, silindiyse '', vazgeçildiyse null */
async function formulPenceresi(bas = '') {
  try { await betikYukle('kutuphane/mathlive.min.js'); await customElements.whenDefined('math-field'); } catch { bildir('Formül yazıcı açılamadı: kutuphane/mathlive.min.js dosyası eksik.'); return null; }
  const M = window.MathfieldElement || window.MathLive.MathfieldElement; M.fontsDirectory = new URL('kutuphane/fonts', document.baseURI).href; M.soundsDirectory = null; M.decimalSeparator = ',';
  return new Promise(c => {
    const d = pencere(bas ? 'Formülü düzenle' : 'Matematik ifadesi yaz', `<div id="mfK"></div><p class="ince">Kutular arasında ok tuşlarıyla ya da dokunarak geç. Klavyeden / kesir, ^ üs yapar.</p>${TUSLAR.map(([ad, l], g) => `<div class="tuslar t${g}" role="group" aria-label="${ad}">${l.map(([g2, t, e]) => `<button type="button" data-t="${esc(t)}" ${e ? `title="${e}"` : ''}><span>${formulCiz(g2)}</span>${e && !g ? `<small>${e}</small>` : ''}</button>`).join('')}</div>`).join('')}
      <div class="tuslar yon"><button type="button" data-k="moveToPreviousChar" aria-label="Sola">${ikon('sol')}</button><button type="button" data-k="moveToNextChar" aria-label="Sağa">${ikon('sag')}</button><button type="button" data-k="deleteBackward">Sil</button><button type="button" data-k="deleteAll">Temizle</button></div>
      <p class="hata" id="mfH" role="alert"></p><div class="dugmeler">${bas ? '<button type="button" class="dugme tehlike-metin" id="mfSil">Formülü kaldır</button>' : ''}<button type="button" class="dugme" data-kapat>Vazgeç</button><button type="button" class="dugme ana" id="mfTamam">${bas ? 'Değiştir' : 'Metne ekle'}</button></div>`, 'genis'), m = new M();
    let s = null; m.mathVirtualKeyboardPolicy = 'manual'; $('#mfK', d).append(m); m.menuItems = []; m.smartFence = true; m.value = bas; setTimeout(() => m.focus(), 60);
    $$('.tuslar button', d).forEach(b => { b.onpointerdown = e => e.preventDefault(); b.onclick = () => { b.dataset.k ? m.executeCommand(b.dataset.k) : m.insert(b.dataset.t, { focus: true, feedback: false, selectionMode: 'placeholder' }); m.focus(); }; });
    const bitir = () => { const v = m.getValue('latex').trim(); if (!v) return $('#mfH', d).textContent = 'Önce bir ifade yaz.'; if (/\\placeholder/.test(v)) return $('#mfH', d).textContent = 'Boş kutu kaldı. Doldur ya da sil.'; s = v.replace(/\\\)/g, ')'); d.close(); };
    $('#mfTamam', d).onclick = bitir; m.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); bitir(); } }); if (bas) $('#mfSil', d).onclick = () => { s = ''; d.close(); };
    /* Esc pencereyi kapatsın, ters bölü kod kipini açmasın */
    d.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); d.close(); } else if (e.key === '\\') { e.preventDefault(); e.stopPropagation(); } }, true);
    d.addEventListener('close', () => c(s));
  });
}
