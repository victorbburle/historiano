(function () {
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); };

  /* ---------- static lists ---------- */
  var words = [['Editorial','c-orange'],['Ilustração','c-red'],['Tipografia','c-blue'],['Capa de álbum','c-yellow'],['Estamparia','c-green'],['ID Visual','c-purple'],['Interfaces','c-pink'],['Design gráfico no Brasil','']];
  $('mq1').innerHTML = words.concat(words).map(function (w) {
    return '<span class="mq-item"><span class="' + w[1] + '">' + esc(w[0]) + '</span><span class="dia"></span></span>';
  }).join('');
  var w2 = ['Historiano','Edição 00','Maio de 2025','Do analógico ao digital'];
  w2 = w2.concat(w2); w2 = w2.concat(w2);
  $('mq2').innerHTML = w2.map(function (t) {
    return '<span class="mq-item"><span>' + esc(t) + '</span><span class="dia"></span></span>';
  }).join('');

  var sections = [
    ['O que é design','Contexto','06',3,'b-ink'],
    ['Capa de álbum','Maria Cau Levy','22',11,'b-yellow'],
    ['Editorial','Gisela Abad','08',4,'b-orange'],
    ['Estamparia','Mariá Vilar','24',12,'b-green'],
    ['Ilustração','Ina Carolina','12',6,'b-red'],
    ['ID Visual','Luciana de Mari','28',14,'b-purple'],
    ['Tipografia','Natália Amorim','16',8,'b-blue'],
    ['Interfaces','Lívia Pastichi','32',16,'b-pink']
  ];
  $('sum').innerHTML = sections.map(function (s) {
    return '<button type="button" class="band ' + s[4] + '" data-spread="' + s[3] + '" aria-label="Abrir ' + esc(s[0]) + ' na página ' + s[2] + '">' +
      '<span class="go">Abrir na revista</span>' +
      '<span class="bt"><span class="display">' + esc(s[0]) + '</span><span class="script">' + esc(s[1]) + '</span></span>' +
      '<span class="num display">' + s[2] + '</span></button>';
  }).join('');

  var voices = [
    ['Editorial','Gisela Abad','O livro não é o design, é o conteúdo. O papel do designer é fazer com que esse conteúdo seja lido, sentido, vivido.','08',4,'b-orange'],
    ['Ilustração','Ina Carolina','Meu trabalho é como uma ponte entre a história e a imaginação dos leitores.','12',6,'b-red'],
    ['Tipografia','Natália Amorim','Eu acho que a tipografia é uma forma de fazer poesia não necessariamente com as palavras, mas usando as palavras como suporte para mensagem visual.','16',8,'b-blue'],
    ['Capa de álbum','Maria Cau Levy','Eu entrei no design gráfico por conta da música.','22',11,'b-yellow'],
    ['Estamparia','Mariá Vilar','Às vezes são detalhes que mudam uma percepção.','24',12,'b-green'],
    ['ID Visual','Luciana de Mari','O design de uma marca vai além do visual.','28',14,'b-purple'],
    ['Interfaces','Lívia Pastichi','A gente precisa fazer com que as pessoas se enxerguem na entrega.','32',16,'b-pink']
  ];
  $('voices').innerHTML = voices.map(function (v) {
    return '<article class="vc ' + v[5] + '"><div><div class="q" aria-hidden="true">“</div><blockquote>' + esc(v[2]) + '</blockquote></div>' +
      '<div style="display:flex;flex-direction:column;gap:18px"><div class="who"><span class="display">' + esc(v[0]) + '</span><span class="script">' + esc(v[1]) + '</span></div>' +
      '<button type="button" class="read" data-spread="' + v[4] + '">Ler entrevista · pág. ' + v[3] + '</button></div></article>';
  }).join('');

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-spread]');
    if (b) jump(+b.getAttribute('data-spread'), true);
  });

  /* ---------- reader ---------- */
  var st = { s: 0, p: 0, flip: null, go: false, single: false, full: false };
  var timer = null, x0 = null;

  function pgCls(i) {
    if (i == null || i < 0 || i > 39) return 'pg empty';
    if (i === 0) return 'pg full im1';
    if (i === 39) return 'pg full im21';
    var k = Math.floor((i + 1) / 2) + 1;
    return 'pg ' + (i % 2 === 1 ? 'l' : 'r') + ' im' + k;
  }
  function leftOf(s) { return s === 0 ? -1 : 2 * s - 1; }
  function rightOf(s) { return s === 20 ? -1 : 2 * s; }

  var ico = {
    first: '<path d="M18 18l-6-6 6-6M7 6v12"></path>',
    prev: '<path d="M15 18l-6-6 6-6"></path>',
    next: '<path d="M9 18l6-6-6-6"></path>',
    exitFull: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"></path>',
    full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"></path>'
  };
  var svg = function (p) { return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; };

  var stage = $('stage');
  var thumbsHtml = '';
  for (var k = 1; k <= 21; k++) {
    var sp = k === 1 ? 0 : k === 21 ? 20 : k - 1;
    var lbl = k === 1 ? 'Capa' : k === 21 ? 'Contracapa' : 'Páginas ' + (2 * k - 2) + ' e ' + (2 * k - 1);
    thumbsHtml += '<button type="button" role="listitem" class="th im' + k + (k === 1 || k === 21 ? ' single' : '') + '" data-go="' + sp + '" aria-label="' + lbl + '"></button>';
  }
  stage.insertAdjacentHTML('afterbegin',
    '<div class="book-wrap"><div class="book" id="book">' +
      '<div class="half l" id="hl"></div><div class="half r" id="hr"></div><div class="half one" id="h1"></div>' +
      '<button type="button" class="zone zl" id="zl" aria-label="Página anterior"></button>' +
      '<button type="button" class="zone zr" id="zr" aria-label="Próxima página"></button>' +
    '</div></div>' +
    '<div class="prog" aria-hidden="true"><i id="prog"></i></div>' +
    '<div class="ctrl">' +
      '<button type="button" class="rbtn" id="bFirst" aria-label="Voltar à capa">' + svg(ico.first) + '</button>' +
      '<button type="button" class="rbtn" id="bPrev" aria-label="Página anterior">' + svg(ico.prev) + '</button>' +
      '<span class="plabel" aria-live="polite" id="plabel"></span>' +
      '<button type="button" class="rbtn solid" id="bNext" aria-label="Próxima página">' + svg(ico.next) + '</button>' +
      '<button type="button" class="rbtn" id="bFull"></button>' +
    '</div>' +
    '<div class="thumbs" role="list" aria-label="Páginas" id="thumbs">' + thumbsHtml + '</div>');

  var book = $('book'), hl = $('hl'), hr = $('hr'), h1 = $('h1'), leaf = null;

  function render() {
    var s = st.s, p = st.p, flip = st.flip, go = st.go, single = st.single, full = st.full;
    var staticL = '', staticR = '', staticOne = '', front = '', back = '', leafCls = 'leaf', leafT = 'rotateY(0deg)';
    if (single) {
      staticOne = pgCls(flip === 'next' ? p + 1 : p);
      if (flip === 'next') { front = pgCls(p); back = 'pg blank'; leafCls = 'leaf one'; leafT = go ? 'rotateY(-180deg)' : 'rotateY(0deg)'; }
      if (flip === 'prev') { front = pgCls(p - 1); back = 'pg blank'; leafCls = 'leaf one'; leafT = go ? 'rotateY(0deg)' : 'rotateY(-180deg)'; }
    } else {
      staticL = pgCls(flip === 'prev' ? leftOf(s - 1) : leftOf(s));
      staticR = pgCls(flip === 'next' ? rightOf(s + 1) : rightOf(s));
      if (flip === 'next') { front = pgCls(rightOf(s)); back = pgCls(leftOf(s + 1)); leafCls = 'leaf next'; leafT = go ? 'rotateY(-180deg)' : 'rotateY(0deg)'; }
      if (flip === 'prev') { front = pgCls(leftOf(s)); back = pgCls(rightOf(s - 1)); leafCls = 'leaf prev'; leafT = go ? 'rotateY(180deg)' : 'rotateY(0deg)'; }
    }
    var target = flip === 'next' ? s + 1 : flip === 'prev' ? s - 1 : s;
    book.className = single ? 'book one' : 'book';
    book.style.transform = single ? 'none' : target === 0 ? 'translateX(-25%)' : target === 20 ? 'translateX(25%)' : 'translateX(0)';
    stage.className = full ? 'stage full' : 'stage';

    hl.style.display = hr.style.display = single ? 'none' : '';
    h1.style.display = single ? '' : 'none';
    hl.className = 'half l ' + staticL;
    hr.className = 'half r ' + staticR;
    h1.className = 'half one ' + staticOne;

    if (flip) {
      if (!leaf) {
        leaf = document.createElement('div');
        leaf.innerHTML = '<div class="face front"></div><div class="face back"></div>';
        book.insertBefore(leaf, $('zl'));
      }
      leaf.className = leafCls;
      leaf.style.transform = leafT;
      leaf.children[0].className = 'face front ' + front;
      leaf.children[1].className = 'face back ' + back;
    } else if (leaf) {
      leaf.remove(); leaf = null;
    }

    var atStart = single ? p <= 0 : s <= 0;
    var atEnd = single ? p >= 39 : s >= 20;
    $('zl').disabled = $('bFirst').disabled = $('bPrev').disabled = atStart;
    $('zr').disabled = $('bNext').disabled = atEnd;
    $('plabel').textContent = single ? (p === 0 ? 'Capa' : p === 39 ? 'Contracapa' : 'Pág. ' + (p + 1))
                                     : (s === 0 ? 'Capa' : s === 20 ? 'Contracapa' : 'Págs. ' + (2 * s) + '–' + (2 * s + 1));
    $('prog').style.width = (single ? p / 39 : s / 20) * 100 + '%';
    var bf = $('bFull');
    bf.setAttribute('aria-label', full ? 'Sair da tela cheia' : 'Ler em tela cheia');
    bf.innerHTML = svg(full ? ico.exitFull : ico.full) + '<span>' + (full ? 'Sair' : 'Tela cheia') + '</span>';
    var ths = $('thumbs').children;
    for (var i = 0; i < ths.length; i++) ths[i].classList.toggle('on', +ths[i].getAttribute('data-go') === s);
  }
  function set(o) { for (var key in o) st[key] = o[key]; render(); }

  function turn(dir) {
    if (st.flip) return;
    if (st.single) {
      if (dir === 'next' && st.p >= 39) return;
      if (dir === 'prev' && st.p <= 0) return;
    } else {
      if (dir === 'next' && st.s >= 20) return;
      if (dir === 'prev' && st.s <= 0) return;
    }
    set({ flip: dir, go: false });
    requestAnimationFrame(function () { requestAnimationFrame(function () { set({ go: true }); }); });
    timer = setTimeout(function () {
      if (st.single) {
        var p = st.p + (dir === 'next' ? 1 : -1);
        set({ p: p, s: Math.floor((p + 1) / 2), flip: null, go: false });
      } else {
        var s = st.s + (dir === 'next' ? 1 : -1);
        set({ s: s, p: s === 0 ? 0 : 2 * s - 1, flip: null, go: false });
      }
    }, 870);
  }
  function jump(s, scroll) {
    clearTimeout(timer);
    set({ s: s, p: s === 0 ? 0 : 2 * s - 1, flip: null, go: false });
    if (scroll) { var el = $('leitor'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  }

  $('zl').onclick = $('bPrev').onclick = function () { turn('prev'); };
  $('zr').onclick = $('bNext').onclick = function () { turn('next'); };
  $('bFirst').onclick = function () { jump(0, false); };
  $('bFull').onclick = function () { set({ full: !st.full }); };
  $('thumbs').onclick = function (e) { var b = e.target.closest('[data-go]'); if (b) jump(+b.getAttribute('data-go'), false); };
  book.addEventListener('touchstart', function (e) { x0 = e.touches && e.touches[0] ? e.touches[0].clientX : null; }, { passive: true });
  book.addEventListener('touchend', function (e) {
    if (x0 == null || !e.changedTouches || !e.changedTouches[0]) return;
    var dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (dx < -40) turn('next'); else if (dx > 40) turn('prev');
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && st.full) set({ full: false });
  });

  var mq = window.matchMedia('(max-width: 760px)');
  var onMq = function () { set({ single: mq.matches }); };
  if (mq.addEventListener) mq.addEventListener('change', onMq); else mq.addListener(onMq);
  onMq();
})();
