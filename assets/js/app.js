/* نظام درجات الحاسوب — ثانوية تدمر للبنات · designed by OMAR INAAM */
(function () {
  'use strict';
  var C = Calc, H = C.toHindi, F = C.fmt;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var coll = new Intl.Collator('ar');

  var SEC_COLOR = { 'أ': 'var(--A)', 'ب': 'var(--B)', 'ج': 'var(--C)' };
  /* ألوان التظليل محسوبة مسبقاً (فاتح، داكن) حتى تظهر في كل متصفحات الهاتف، دون خلط ألوان وقت العرض */
  var SEC_TINT = { 'أ': 'light-dark(#e4edec,#222d31)', 'ب': 'light-dark(#e6ecf0,#242c35)', 'ج': 'light-dark(#eaeaf0,#282a36)', all: 'light-dark(#e3e6ed,#2f3543)' };
  var SEC_KEY = { 'أ': 'A', 'ب': 'B', 'ج': 'C' };

  var S = {
    pin: '', settings: {}, years: [], year: '', students: [], grades: {}, sections: {},
    sec: 'أ', exam: 'm1', rexam: 'm1', view: 'home', filter: 'all', draft: null, dirty: false,
    newYear: null, parsed: null, search: ''
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function E(s) { return esc(H(s)); }

  /* ===== أدوات عامة ===== */
  var busyCount = 0;
  function busy(on) { busyCount += on ? 1 : -1; $('#loadbar').classList.toggle('on', busyCount > 0); }
  var toastT;
  function toast(msg, err) {
    var t = $('#toast'); t.textContent = H(msg); t.classList.toggle('err', !!err); t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, err ? 5000 : 2800);
  }
  var call;
  call = function (action, data, btn) {
    busy(true); if (btn) btn.classList.add('busy');
    function done() { busy(false); if (btn) btn.classList.remove('busy'); }
    return API.call(action, data).then(function (o) { done(); return o; }, function (e) {
      done();
      if (e.code === 'PIN' && action !== 'login') { toast('انتهت الجلسة، أدخلي الرمز مرة أخرى', true); setTimeout(logout, 900); }
      throw e;
    });
  };
  function fail(e) { toast(e && e.message || 'حدث خطأ', true); }

  function icon(name) {
    var p = {
      home: '<path d="M3 11 12 4l9 7v9H3z"/><path d="M9 20v-6h6v6"/>',
      students: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18.5 14.8c1.6.8 2.6 2.6 3 5.2"/>',
      grades: '<path d="M4 20h16"/><path d="M14.5 4.5l5 5L9 20H4v-5z"/>',
      results: '<path d="M5 20V10M12 20V4M19 20v-7"/>',
      reports: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>',
      settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
      stats: '<path d="M4 4v16h16"/><path d="M7.5 15.5l3.5-4.5 3 2.5 4.5-6"/><circle cx="18.5" cy="7.5" r=".6"/>',
      curve: '<path d="M3 19c3.2 0 4.2-13 9-13s5.8 13 9 13"/><path d="M3 19h18M12 6v13"/>',
      search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
      edit: '<path d="M14.5 4.5l5 5L9 20H4v-5z"/>',
      xls: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 8l6 8M15 8l-6 8"/>',
      lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
      digits: '<path d="M9 4 7 20M17 4l-2 16M4 9h16M3 15h16"/>',
      logout: '<path d="M10 4H5v16h5"/><path d="M14 8l-4 4 4 4M10 12h10"/>',
      print: '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>'
    }[name];
    return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">' + p + '</svg>';
  }

  function setAccent(sec) {
    var c = SEC_COLOR[sec] || 'var(--A)';
    document.documentElement.style.setProperty('--accent', c);
    document.documentElement.style.setProperty('--tint', SEC_TINT[sec] || SEC_TINT['أ']);
  }

  /* ===== البيانات ===== */
  function activeIn(sec) {
    return S.students.filter(function (s) { return s.section === sec && s.active; })
      .sort(function (a, b) { return coll.compare(a.name, b.name); });
  }
  function allIn(sec) {
    return S.students.filter(function (s) { return s.section === sec; })
      .sort(function (a, b) { return coll.compare(a.name, b.name); });
  }
  function cfg(sec) { return S.sections[sec] || { curve: 0, curveWho: 'fail', round: 'none' }; }
  function result(st) { return C.studentResult(S.grades[st.id] || {}, cfg(st.section)); }
  function examState(sec, key) {
    var list = activeIn(sec), entered = 0, complete = 0;
    list.forEach(function (s) {
      var rec = (S.grades[s.id] || {})[key];
      if (rec) entered++;
      if (C.examTotal(key, rec) !== null) complete++;
    });
    return { n: list.length, entered: entered, complete: complete, done: !C.exam(key).opt && list.length > 0 && complete === list.length };
  }

  function load(year) {
    return call('load', { year: year || S.year }).then(applyLoad);
  }
  function applyLoad(o) {
    /* الخادم القديم يحسب العملي من ٢٠: لا نفتح الدرجات معه حتى لا تختلط */
    if (o.split !== C.SPLIT) throw new Error('الموقع على التقسيم الجديد، وسكربت Google ما زال على القديم. انشري ملف Code.gs الجديد ثم حدّثي الصفحة.');
    {
      S.settings = o.settings; S.years = o.years; S.year = o.year;
      applyDigits(S.settings.digits === 'عربية' ? 'latin' : 'hindi');
      S.students = o.students || []; S.grades = o.grades || {}; S.sections = o.sections || {};
      $('#brandSchool').textContent = S.settings.school;
      $('#brandSub').textContent = S.settings.subject + ' · ' + S.settings.grade;
      return o;
    }
  }

  /* ===== الدخول ===== */
  var entered = '';
  function initLogin() {
    var pad = $('#pad');
    pad.innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map(function (x) {
      if (x === '') return '<span></span>';
      return '<button type="button" data-k="' + x + '" aria-label="' + (x === '⌫' ? 'مسح' : x) + '">' + (x === '⌫' ? x : H(x)) + '</button>';
    }).join('');
    pad.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) key(b.dataset.k); });
    document.addEventListener('keydown', function (e) {
      if ($('#login').classList.contains('hide')) return;
      var k = C.toLatin(e.key);
      if (/^\d$/.test(k)) key(k); else if (e.key === 'Backspace') key('⌫');
    });
    if (API.demo) $('#lgDemo').hidden = false;
  }
  var logging = false;
  function lgWait(on) {
    logging = on;
    $('#lgWait').hidden = !on;
    $('#pad').classList.toggle('locked', on);
  }
  function paintDots() { $$('#dots i').forEach(function (d, i) { d.classList.toggle('f', i < entered.length); }); }
  function key(k) {
    if (logging) return;
    if (k === '⌫') entered = entered.slice(0, -1);
    else if (entered.length < 4) entered += k;
    paintDots(); $('#lgErr').textContent = '';
    if (entered.length === 4) tryLogin(entered);
  }
  function tryLogin(pin) {
    API.setPin(pin);
    lgWait(true);
    call('login').then(function (o) {
      S.pin = pin;
      try { sessionStorage.setItem('tadmur-pin', pin); } catch (e) {}
      return enterApp(o);
    }).then(function () { lgWait(false); }).catch(function (e) {
      lgWait(false);
      entered = ''; paintDots();
      $('#lgErr').textContent = H(e.message);
      var lg = $('#lg'); lg.classList.remove('shake'); void lg.offsetWidth; lg.classList.add('shake');
    });
  }
  function enterApp(pre) {
    /* إذا جاءت البيانات مع الدخول نستعملها مباشرة دون طلب ثانٍ */
    var p = pre && pre.students ? Promise.resolve(applyLoad(pre)) : load();
    return p.then(function () {
      $('#login').classList.add('hide');
      $('#app').hidden = false;
      $('#demoBanner').hidden = !API.demo;
      go(S.years.length ? 'home' : 'year', true);
      offerDraft();
      setTimeout(function () { needXlsx().catch(function () {}); }, 2000);
    }).catch(fail);
  }
  function logout() {
    try { sessionStorage.removeItem('tadmur-pin'); } catch (e) {}
    S.dirty = false;
    location.reload();
  }

  /* ===== التنقل ===== */
  var LABELS = { home: 'الرئيسية', students: 'الطالبات', grades: 'الدرجات', results: 'النتائج', stats: 'الإحصائيات', curve: 'الكيرف', reports: 'التقارير', settings: 'الإعدادات' };
  function initNav() {
    var nav = $('#nav');
    nav.insertAdjacentHTML('beforeend', Object.keys(LABELS).map(function (k) {
      return '<button type="button" data-go="' + k + '">' + icon(k) + LABELS[k] + '</button>';
    }).join('') + '<div class="foot">designed by OMAR INAAM</div>');
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-go]'); if (!b) return;
      e.preventDefault(); go(b.dataset.go);
    });
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-s]'); if (!b) return;
      if (!leaveOk()) return;
      S.sec = b.dataset.s; S.stuAll = false; S.draft = null; setAccent(S.sec); render();
    });
    window.addEventListener('beforeunload', function (e) { if (S.dirty) { e.preventDefault(); e.returnValue = ''; } });
  }
  function leaveOk() {
    if (!S.dirty) return true;
    if (window.confirm('عندك درجات لم تُحفظ بعد. هل تريدين تركها بدون حفظ؟')) { S.dirty = false; S.draft = null; clearDraft(); return true; }
    return false;
  }
  function go(view, force) {
    if (!force && view !== S.view && !leaveOk()) return;
    if (view !== 'grades') S.draft = null;
    S.view = view;
    /* نفرّغ الصفحات المخفية حتى لا يتكرر معرّف زر (مثل «الكل») في صفحتين فيُربط الضغط بالصفحة الخطأ */
    $$('.view').forEach(function (v) { var on = v.id === 'v-' + view; v.classList.toggle('on', on); if (!on) v.innerHTML = ''; });
    $$('#nav button').forEach(function (b) { b.classList.toggle('on', b.dataset.go === view || (view === 'year' && b.dataset.go === 'home')); });
    render();
    window.scrollTo(0, 0);
  }
  function render() {
    setAccent(S.sec);
    ({ home: rHome, year: rYear, students: rStudents, grades: rGrades, results: rResults, stats: rStats, curve: rCurve, reports: rReports, settings: rSettings })[S.view]();
  }

  function secBtns(withAll) {
    var all = withAll && S.stuAll;
    return '<div class="sec" data-sec>' + C.SECTIONS.map(function (s) {
      return '<button type="button" data-s="' + s + '" class="' + (s === S.sec && !all ? 'on' : '') + '">شعبة ' + s + '</button>';
    }).join('') + (withAll ? '<button type="button" id="sall" class="all' + (all ? ' on' : '') + '" title="جميع الطالبات في كل الشعب">الكل</button>' : '') + '</div>';
  }
  function yearPill() {
    if (!S.years.length) return '';
    return '<label class="pill">السنة <select class="ysel" id="ysel">' + S.years.slice().reverse().map(function (y) {
      return '<option value="' + esc(y) + '"' + (y === S.year ? ' selected' : '') + '>' + E(y) + '</option>';
    }).join('') + '</select></label>';
  }
  document.addEventListener('change', function (e) {
    if (e.target.id !== 'ysel') return;
    var y = e.target.value;
    if (!leaveOk()) { e.target.value = S.year; return; }
    load(y).then(render).catch(fail);
  });
  function noYear(view) {
    view.innerHTML = '<header class="top"><h1>' + LABELS[S.view] + '</h1></header><div class="panel empty"><h2>لا توجد سنة دراسية بعد</h2><p>ابدئي بإنشاء السنة ورفع أسماء الطالبات.</p><button class="btn" data-go="year">سنة دراسية جديدة</button></div>';
  }

  /* ===== الرئيسية ===== */
  function rHome() {
    var v = $('#v-home');
    if (!S.years.length) { noYear(v); return; }
    var cards = C.SECTIONS.map(function (s) {
      var act = activeIn(s).length, all = allIn(s).length;
      return '<div class="panel sc" style="color:' + SEC_COLOR[s] + '"><div class="tag" style="background:' + SEC_COLOR[s] + '">' + s + '</div>' +
        '<div class="lbl">شعبة ' + s + '</div><div class="big" style="color:var(--ink)">' + H(act) + ' <small>طالبة فعّالة</small></div>' +
        (all > act ? '<div class="steps-l"><span>' + H(all - act) + ' غير فعّالة</span></div>' : '') + '</div>';
    }).join('');

    var next = '';
    if (!S.students.length) {
      next = '<div class="panel next"><div class="t"><div>الخطوة التالية: رفع أسماء الطالبات</div><div class="muted" style="font-size:14px">السنة ' + E(S.year) + ' بلا طالبات بعد</div></div><button class="btn" data-go="year">رفع ملف Excel</button></div>';
    } else {
      var target = null;
      for (var i = 0; i < C.EXAMS.length && !target; i++) {
        var ex = C.EXAMS[i]; if (ex.opt) continue; /* الامتحان الثالث اختياري */
        var left = C.SECTIONS.filter(function (s) { var st = examState(s, ex.key); return st.n && !st.done; });
        if (left.length) target = { ex: ex, left: left };
      }
      if (target) {
        var doneS = C.SECTIONS.filter(function (s) { return activeIn(s).length && target.left.indexOf(s) < 0; });
        var sub = (doneS.length ? 'اكتملت ' + doneS.map(function (s) { return 'شعبة ' + s; }).join(' و') + '، وبقيت ' : 'بقيت ') + target.left.map(function (s) { return 'شعبة ' + s; }).join(' و');
        next = '<div class="panel next"><div class="t"><div>الخطوة التالية: درجات ' + target.ex.name + '</div><div class="muted" style="font-size:14px">' + sub + '</div></div><button class="btn" id="goNext" data-ex="' + target.ex.key + '" data-sec2="' + target.left[0] + '">إدخال الدرجات</button></div>';
      } else {
        next = '<div class="panel next"><div class="t"><div>اكتملت كل الدرجات لهذه السنة</div><div class="muted" style="font-size:14px">يمكنك مراجعة النتائج وطباعة التقارير</div></div><button class="btn" data-go="reports">التقارير</button></div>';
      }
    }

    var act = S.students.filter(function (s) { return s.active; });
    var res = act.map(result);
    var bars = [['الفصل الأول', 'f1', '--e1'], ['نصف السنة', 'mid', '--e2'], ['الفصل الثاني', 'f2', '--e3']].map(function (b) {
      var pr = C.passRate(res.map(function (r) { return r[b[1]]; }));
      return '<div class="pr"><div class="top"><span>' + b[0] + (pr.total ? ' <span class="muted" style="font-size:13px">(' + H(pr.pass) + ' من ' + H(pr.total) + ')</span>' : '') + '</span><b>' + (pr.pct === null ? '<span class="muted" style="font-weight:400">لا درجات بعد</span>' : H(pr.pct) + '٪') + '</b></div><div class="track"><i style="width:' + (pr.pct || 0) + '%;background:var(' + b[2] + ')"></i></div></div>';
    }).join('');

    v.innerHTML = '<header class="top"><h1>الرئيسية</h1>' + yearPill() + '<button class="btn ghost" data-go="year">سنة دراسية جديدة</button></header>' +
      '<div class="secs">' + cards + '</div>' + next +
      '<div class="charts"><div class="panel ch"><h3>نسبة النجاح في الصف</h3><p class="muted cs">من الطالبات الفعّالات اللواتي اكتملت درجاتهن</p>' + bars + '</div></div>';
    var gn = $('#goNext');
    if (gn) gn.addEventListener('click', function () { S.exam = gn.dataset.ex; S.sec = gn.dataset.sec2; go('grades'); });
  }

  /* ===== سنة جديدة ورفع Excel ===== */
  function yearOptions() {
    var opts = [], last = S.years[S.years.length - 1];
    var start;
    if (last) start = +last.slice(0, 4) + 1;
    else { var d = new Date(); start = d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1; }
    for (var i = 0; i < 2; i++) opts.push((start + i) + '-' + (start + i + 1));
    return opts;
  }
  function rYear() {
    var v = $('#v-year');
    var ny = S.newYear;
    var opts = yearOptions().map(function (y) { return '<option value="new:' + y + '">' + E(y) + ' (جديدة)</option>'; }).join('') +
      S.years.slice().reverse().map(function (y) { return '<option value="old:' + esc(y) + '"' + (ny === y ? ' selected' : '') + '>' + E(y) + ' (موجودة)</option>'; }).join('');
    var p = S.parsed;
    var prev = 'ستظهر هنا أعداد كل شعبة قبل الحفظ';
    if (p) {
      var cnt = {}; p.students.forEach(function (s) { cnt[s.section] = (cnt[s.section] || 0) + 1; });
      prev = 'في الملف ' + H(p.students.length) + ' طالبة' + (p.errors.length ? '، و' + H(p.errors.length) + ' صف فيه مشكلة' : '') +
        '<div class="prev-chips">' + C.SECTIONS.map(function (s) { return '<span style="background:' + SEC_COLOR[s] + '">شعبة ' + s + ': ' + H(cnt[s] || 0) + '</span>'; }).join('') + '</div>' +
        (p.errors.length ? '<ul class="ylist">' + p.errors.slice(0, 8).map(function (e) { return '<li>' + (e.row ? 'الصف ' + H(e.row) + ': ' : '') + esc(e.msg) + '</li>'; }).join('') + '</ul>' : '');
    }
    v.innerHTML = '<header class="top"><h1>سنة دراسية جديدة</h1>' + (S.years.length ? '<button class="btn ghost" data-go="home">رجوع</button>' : '') + '</header>' +
      '<div class="panel yr">' +
      '<div class="st"><span class="num">١</span><div class="t"><div>' + (ny ? 'السنة: ' + E(ny) : 'اختاري السنة الدراسية') + '</div><div class="muted" style="font-size:14px">السنوات السابقة تبقى محفوظة وتُفتح من قائمة السنة</div></div>' +
      (ny ? '<button class="btn ghost" id="ychange">تغيير</button>' : '<select class="big-sel" id="ypick">' + opts + '</select><button class="btn" id="ycreate">متابعة</button>') + '</div>' +
      '<div class="st' + (ny ? '' : ' dim') + '"><span class="num">٢</span><div class="t"><div>ارفعي ملف أسماء الطالبات</div><div class="muted" style="font-size:14px">أعمدة الملف: اسم الطالبة، الشعبة، الحالة، ملاحظة (مثل ملف طالبات الثاني المتوسط)</div></div>' +
      '<label class="drop"><input type="file" accept=".xlsx,.xls,.csv" hidden id="yfile"><span>' + (p ? 'اختيار ملف آخر' : 'اختيار ملف Excel') + '</span></label></div>' +
      '<div class="st' + (p ? '' : ' dim') + '"><span class="num">٣</span><div class="t"><div>راجعي ثم احفظي</div><div class="muted" style="font-size:14px" id="yprev">' + prev + '</div></div>' +
      '<button class="btn" id="ysave"' + (p && p.students.length ? '' : ' disabled') + '>حفظ الطالبات</button></div>' +
      '</div>';
    var yc = $('#ycreate');
    if (yc) yc.addEventListener('click', function () {
      var val = $('#ypick').value, y = val.slice(4);
      if (val.indexOf('old:') === 0) { S.newYear = y; S.parsed = null; load(y).then(rYear).catch(fail); return; }
      call('createYear', { year: y }, yc).then(function (o) {
        S.newYear = o.year; S.parsed = null; toast('أُنشئت السنة ' + o.year);
        return load(o.year);
      }).then(rYear).catch(fail);
    });
    var ch = $('#ychange'); if (ch) ch.addEventListener('click', function () { S.newYear = null; S.parsed = null; rYear(); });
    $('#yfile').addEventListener('change', function (e) {
      var f = e.target.files[0]; if (!f) return;
      readWorkbook(f).then(function (rows) { S.parsed = C.parseStudentRows(rows); rYear(); })
        .catch(function (er) { toast(er && er.code === 'XLSX' ? er.message : 'تعذّرت قراءة الملف. تأكدي أنه ملف Excel.', true); });
    });
    var sv = $('#ysave');
    sv.addEventListener('click', function () {
      if (!S.parsed) return;
      var y = S.newYear;
      call('importStudents', { year: y, students: S.parsed.students }, sv).then(function (o) {
        var msg = 'أُضيفت ' + H(o.added) + ' طالبة', mv = o.moved || [];
        if (o.skipped.length) msg += '، وتُركت ' + H(o.skipped.length) + ' مكررة';
        S.parsed = null; S.newYear = null;
        if (!mv.length) { toast(msg); return; }
        return askDlg('طالبات في شعبة أخرى', msg + '.<br>وهذه الأسماء مسجلة من قبل في شعبة أخرى:<br>' +
          mv.slice(0, 15).map(function (x) { return '<b>' + esc(x.name) + '</b> (من ' + esc(x.from) + ' إلى ' + esc(x.to) + ')'; }).join('<br>') +
          (mv.length > 15 ? '<br>و' + H(mv.length - 15) + ' غيرهن' : '') +
          '<br>هل تريدين نقلهن مع درجاتهن؟', 'نعم، انقليهن', 'لا، اتركيهن').then(function (yes) {
          if (!yes) { toast('بقيت ' + H(mv.length) + ' طالبة في شعبتها السابقة'); return; }
          return call('moveStudents', { items: mv.map(function (x) { return { id: x.id, to: x.to }; }) }).then(function () { toast('نُقلت ' + H(mv.length) + ' طالبة مع درجاتها'); });
        });
      }).then(function () { return load(y); }).then(function () { go('students', true); }).catch(fail);
    });
  }
  /* مكتبة Excel تُحمَّل بعد الدخول وليس مع شاشة الرمز */
  var xlsxP = null;
  function needXlsx() {
    if (window.XLSX) return Promise.resolve();
    if (!xlsxP) xlsxP = new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = 'assets/vendor/xlsx.full.min.js?v=0.20.3';
      s.onload = function () { res(); };
      s.onerror = function () { xlsxP = null; s.remove(); var e = new Error('تعذّر تحميل أداة Excel، تأكدي من الاتصال بالإنترنت'); e.code = 'XLSX'; rej(e); };
      document.head.appendChild(s);
    });
    return xlsxP;
  }
  function readWorkbook(file) {
    return needXlsx().then(function () { return readBook(file); });
  }
  function readBook(file) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onerror = rej;
      r.onload = function () {
        try {
          var wb = XLSX.read(new Uint8Array(r.result), { type: 'array' });
          var name = wb.SheetNames.indexOf('جميع الطالبات') >= 0 ? 'جميع الطالبات' : null;
          if (!name) {
            name = wb.SheetNames.filter(function (n) {
              var rows = XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: '' }).slice(0, 15);
              return rows.some(function (rw) { var t = rw.map(C.normName); return t.indexOf('الشعبة') >= 0; });
            })[0] || wb.SheetNames[0];
          }
          res(XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, defval: '' }));
        } catch (e) { rej(e); }
      };
      r.readAsArrayBuffer(file);
    });
  }
  // للاختبار
  window.__readRows = function (rows) { S.parsed = C.parseStudentRows(rows); rYear(); };

  /* ===== الطالبات ===== */
  function rStudents() {
    var v = $('#v-students');
    if (!S.years.length) { noYear(v); return; }
    var all = S.students.slice().sort(function (a, b) { return a.section === b.section ? coll.compare(a.name, b.name) : C.SECTIONS.indexOf(a.section) - C.SECTIONS.indexOf(b.section); });
    var per = {};
    v.innerHTML = '<header class="top"><h1>الطالبات</h1>' + yearPill() + '<button class="btn ghost" id="supload">رفع ملف Excel</button><button class="btn" id="sadd">إضافة طالبة</button></header>' +
      secBtns(true) +
      '<div class="tools"><label class="search">' + icon('search') + '<input id="ssearch" placeholder="ابحثي باسم الطالبة" value="' + esc(S.search) + '"></label><span class="pill" id="scount"></span></div>' +
      (all.length ? '<ul class="list panel" id="slist">' + all.map(function (s, i) {
        per[s.section] = (per[s.section] || 0) + 1;
        return '<li class="' + (s.active ? '' : 'off') + '" data-id="' + esc(s.id) + '" data-sec="' + esc(s.section) + '" data-n="' + esc(C.nameKey(s.name)) + '"><span class="n">' + H(S.stuAll ? i + 1 : per[s.section]) + '</span>' +
          '<span class="sb" style="background:' + (SEC_COLOR[s.section] || 'var(--soft)') + '">' + esc(s.section) + '</span><span class="nm">' + esc(s.name) + '</span>' +
          '<button type="button" class="iconbtn edit" aria-label="تعديل ' + esc(s.name) + '">' + icon('edit') + '</button>' +
          '<label class="tg" aria-label="فعّالة"><input type="checkbox"' + (s.active ? ' checked' : '') + '></label></li>';
      }).join('') + '</ul><div class="panel empty" id="snone" hidden><p>لا توجد طالبة بهذا الاسم في أي شعبة.</p></div>'
        : '<div class="panel empty"><h2>لا توجد طالبات في هذه السنة</h2><p>ارفعي ملف Excel أو أضيفي طالبة.</p></div>');
    filterList();
    $('#sall', $('#v-students')).addEventListener('click', function () { S.stuAll = true; rStudents(); });
    $('#ssearch').addEventListener('input', function (e) { S.search = e.target.value; filterList(); });
    $('#supload').addEventListener('click', function () { S.newYear = S.year; S.parsed = null; go('year'); });
    $('#sadd').addEventListener('click', function () { editSheet(null); });
    var ul = $('#slist'); if (!ul) return;
    ul.addEventListener('change', function (e) {
      var li = e.target.closest('li'), st = byId(li.dataset.id), val = e.target.checked;
      li.classList.toggle('off', !val);
      call('updateStudent', { id: st.id, active: val }).then(function () {
        st.active = val; toast(val ? 'صارت ' + st.name + ' فعّالة' : 'أُلغي تفعيل ' + st.name + '، ودرجاتها محفوظة');
        rStudents();
      }).catch(function (err) { e.target.checked = !val; li.classList.toggle('off', val); fail(err); });
    });
    ul.addEventListener('click', function (e) { var b = e.target.closest('.edit'); if (b) editSheet(byId(b.closest('li').dataset.id)); });
  }
  /* الاسم كاملاً على سطر واحد: يصغر الخط حتى يتسع الاسم بلا نقاط */
  function fitNames(root) {
    $$('.list .nm, .nmpill', root).forEach(function (el) {
      if (!el.offsetParent) return;
      el.style.fontSize = '';
      var fs = parseFloat(getComputedStyle(el).fontSize) || 16, n = 0;
      while (el.scrollWidth > el.clientWidth + 1 && fs > 10 && n++ < 40) { fs -= 0.5; el.style.fontSize = fs + 'px'; }
    });
  }
  var fitT;
  window.addEventListener('resize', function () { clearTimeout(fitT); fitT = setTimeout(function () { fitNames(document); }, 150); });
  function filterList() {
    var q = C.nameKey(S.search), ul = $('#slist'), shown = 0, act = 0;
    if (!ul) { var c0 = $('#scount'); if (c0) c0.textContent = ''; return; }
    ul.classList.toggle('wide', !!(S.stuAll || q));
    $$('#slist li').forEach(function (li) {
      var ok = (S.stuAll || q || li.dataset.sec === S.sec) && (!q || li.dataset.n.indexOf(q) >= 0);
      li.hidden = !ok;
      if (ok) { shown++; if (!li.classList.contains('off')) act++; }
    });
    ul.hidden = !shown; $('#snone').hidden = !!shown || !q;
    fitNames(ul);
    $('#scount').textContent = q ? H(shown) + ' نتيجة في جميع الشعب' : H(act) + ' فعّالة من ' + H(shown);
  }
  function byId(id) { return S.students.filter(function (s) { return s.id === id; })[0]; }
  function editSheet(st) {
    var bg = document.createElement('div');
    bg.className = 'sheet-bg';
    bg.innerHTML = '<form class="panel sheet" role="dialog" aria-modal="true"><h2>' + (st ? 'تعديل بيانات الطالبة' : 'إضافة طالبة إلى سنة ' + E(S.year)) + '</h2>' +
      '<label class="row">اسم الطالبة<input name="sname" required value="' + esc(st ? st.name : '') + '"></label>' +
      '<label class="row">الشعبة<select name="section">' + C.SECTIONS.map(function (s) { return '<option' + ((st ? st.section : S.sec) === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></label>' +
      '<label class="row">ملاحظة (مثل: معيدة)<input name="note" value="' + esc(st ? st.note : '') + '"></label>' +
      '<div class="err-txt" id="shErr"></div>' +
      '<div class="acts"><button class="btn" type="submit">حفظ</button><button class="btn ghost" type="button" data-x>إلغاء</button></div></form>';
    document.body.appendChild(bg);
    var form = $('form', bg);
    function close() { bg.remove(); document.removeEventListener('keydown', onKey); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);
    bg.addEventListener('click', function (e) { if (e.target === bg || e.target.closest('[data-x]')) close(); });
    $('[name=sname]', form).focus();
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = { name: $('[name=sname]', form).value, section: $('[name=section]', form).value, note: $('[name=note]', form).value };
      if (!C.normName(data.name)) { $('#shErr').textContent = 'اكتبي اسم الطالبة'; return; }
      var btn = $('button[type=submit]', form);
      var p = st ? call('updateStudent', Object.assign({ id: st.id }, data), btn) : call('addStudent', Object.assign({ year: S.year }, data), btn);
      p.then(function (o) {
        if (st) { st.name = C.normName(data.name); st.section = data.section; st.note = C.normName(data.note); }
        else S.students.push({ id: o.id, name: C.normName(data.name), section: data.section, note: C.normName(data.note), active: true });
        close();
        toast(st ? 'حُفظ التعديل' : 'أُضيفت الطالبة');
        if (data.section !== S.sec) { S.sec = data.section; }
        rStudents();
      }).catch(function (err) { $('#shErr').textContent = H(err.message); });
    });
  }

  /* على الموبايل: الامتحان المختار يبقى ظاهراً في شريط الامتحانات */
  function showTab(bar) {
    var on = $('.on', bar); if (!on) return;
    var a = bar.getBoundingClientRect(), b = on.getBoundingClientRect();
    bar.scrollLeft += (b.left + b.width / 2) - (a.left + a.width / 2);
  }

  /* ===== إدخال الدرجات ===== */
  function blankRec(ex) {
    var r = {}; ex.parts.forEach(function (p) { r[p.k] = null; if (p.status) r[p.k + 's'] = 'h'; }); return r;
  }
  function ensureDraft() {
    if (S.draft && S.draft.sec === S.sec && S.draft.exam === S.exam && S.draft.year === S.year) return;
    var ex = C.exam(S.exam), d = {};
    activeIn(S.sec).forEach(function (s) {
      var rec = (S.grades[s.id] || {})[S.exam];
      d[s.id] = rec ? JSON.parse(JSON.stringify(rec)) : blankRec(ex);
    });
    S.draft = { sec: S.sec, exam: S.exam, year: S.year, recs: d };
    S.dirty = false;
  }
  function rGrades() {
    var v = $('#v-grades');
    if (!S.years.length) { noYear(v); return; }
    ensureDraft();
    var ex = C.exam(S.exam), list = activeIn(S.sec);
    var tabs = '<div class="exams" id="exams">' + C.EXAMS.map(function (e) {
      var st = examState(S.sec, e.key);
      return '<button type="button" data-ex="' + e.key + '" class="' + (e.key === S.exam ? 'on' : '') + '">' + e.short + '<small>' + (e.work ? e.parts.slice(0, 2) : e.parts).map(function (p) { return p.label; }).join(' · ') + (e.opt ? ' · اختياري' : '') + (st.done ? ' · مكتمل' : '') + '</small></button>';
    }).join('') + '</div>';
    v.innerHTML = '<header class="top"><h1>إدخال الدرجات</h1>' + yearPill() + '</header>' + secBtns() + tabs +
      (ex.opt ? '<p class="muted" style="margin:0 0 14px;font-size:14px">يُحتسب أعلى امتحانين نظري من الثلاثة ويُترك الأقل. العملي والدفتر والمشاركة لا تتغير. اتركي الخانة فارغة لمن لم تمتحن.</p>' : '') +
      '<div class="tools" style="margin-top:0' + (ex.opt || ex.work ? ';display:none' : '') + '"><div class="seg" id="gf"><button type="button" data-f="all" class="' + (S.filter === 'all' ? 'on' : '') + '">كل الطالبات</button><button type="button" data-f="p" class="' + (S.filter === 'p' ? 'on' : '') + '">المؤجلات فقط</button></div></div>' +
      (list.length ? '<div class="cards" id="glist">' + list.map(function (s, i) { return gRow(s, i, ex); }).join('') + '</div>' +
        '<div class="panel empty" id="gnone" hidden><h2>لا توجد مؤجلات في هذا الامتحان</h2><p>كل طالبات شعبة ' + S.sec + ' لهن درجات أو حالة غائبة.</p></div>' +
        '<div class="savebar no-print"><div class="t" id="gsum"></div><button class="btn" id="gsave" type="button">حفظ درجات الشعبة</button></div>'
        : '<div class="panel empty"><h2>لا توجد طالبات فعّالات في شعبة ' + S.sec + '</h2><p>أضيفي الطالبات من صفحة الطالبات.</p><button class="btn" data-go="students">الطالبات</button></div>');
    applyFilter(); summary(); fitNames(v); showTab($('#exams'));
    $('#exams').addEventListener('click', function (e) {
      var b = e.target.closest('[data-ex]'); if (!b || b.dataset.ex === S.exam) return;
      if (!leaveOk()) return;
      S.exam = b.dataset.ex; S.draft = null; rGrades();
    });
    $('#gf').addEventListener('click', function (e) { var b = e.target.closest('[data-f]'); if (!b) return; S.filter = b.dataset.f; $$('#gf button').forEach(function (x) { x.classList.toggle('on', x === b); }); applyFilter(); });
    var gl = $('#glist'); if (!gl) return;
    gl.addEventListener('change', onStatus);
    gl.addEventListener('input', onInput);
    gl.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || !e.target.matches('input')) return;
      e.preventDefault();
      var all = $$('#glist .g:not(.hide) input'), i = all.indexOf(e.target);
      if (all[i + 1]) { all[i + 1].focus(); all[i + 1].select(); } else $('#gsave').focus();
    });
    $('#gsave').addEventListener('click', saveGrades);
  }
  /* بطاقة الامتحان الثالث: درجتا النظري للشهرين وبجانبهما خانة الثالث */
  function thirdInfo(id, ex) {
    var g = S.grades[id] || {}, a = C.theory(g[ex.sem[0]]), b = C.theory(g[ex.sem[1]]), x = C.theory(S.draft.recs[id]);
    var best = C.bestTheory(a, b, x);
    return { a: a, b: b, drop: best.drop, avg: best.avg };
  }
  function paintThird(card, id, ex) {
    var t = thirdInfo(id, ex), avg = $('.tot b', card);
    avg.innerHTML = t.avg === null ? '<span class="inc">غير مكتمل</span>' : F(t.avg);
    avg.classList.toggle('f', C.isNum(t.avg) && t.avg < 30);
    $$('[data-th]', card).forEach(function (f) {
      var off = t.drop === f.dataset.th, box = $('.ph', f);
      if (box) box.classList.toggle('drop', off);
      $('.drop-n', f).textContent = off ? 'متروكة' : '';
    });
  }
  function gRow3(s, i, ex) {
    var t = thirdInfo(s.id, ex), v = S.draft.recs[s.id].t;
    function old(k, label, val) { return '<div class="f" data-th="' + k + '"><span class="lb">' + label + '</span><span class="ph">' + (val === null ? '—' : F(val)) + '</span><span class="drop-n"></span></div>'; }
    var el = document.createElement('div');
    el.innerHTML = '<div class="g" data-id="' + esc(s.id) + '"><div class="who"><span class="nmpill"><span class="no">' + H(i + 1) + '</span>' + esc(s.name) + '</span>' +
      '<div class="tot"><span>معدل النظري</span><b></b></div></div>' +
      '<div class="fields c3">' + old('a', 'الشهر الأول', t.a) + old('b', 'الشهر الثاني', t.b) +
      '<div class="f" data-th="x"><span class="lb">الثالث</span><input inputmode="decimal" enterkeyhint="next" autocomplete="off" aria-label="' + esc('النظري الثالث ' + s.name) + '" data-k="t" data-m="60" value="' + (C.isNum(v) ? F(v) : '') + '"><span class="drop-n"></span></div></div></div>';
    paintThird(el.firstChild, s.id, ex);
    return el.innerHTML;
  }
  function gRow(s, i, ex) {
    if (ex.opt) return gRow3(s, i, ex);
    var rec = S.draft.recs[s.id];
    var t = C.examTotal(ex.key, rec);
    var cells = ex.parts.map(function (p) {
      var st = p.status ? rec[p.k + 's'] : 'h', v = rec[p.k], box;
      if (st === 'a') box = '<span class="ph a">غائبة · ٠</span>';
      else box = '<input inputmode="decimal" enterkeyhint="next" autocomplete="off" aria-label="' + esc(p.label + (ex.work ? ' ' + C.WORK_MONTHS[p.mon] : '') + ' ' + s.name) + '" data-k="' + p.k + '" data-m="' + p.max + '" class="' + (st === 'p' ? 'pp' : '') + '" placeholder="' + (st === 'p' ? 'بعد التأجيل' : '') + '" value="' + (C.isNum(v) ? F(v) : '') + '">';
      var sel = p.status ? '<select class="stsel ' + st + '" data-sk="' + p.k + '" aria-label="' + esc('حالة ' + p.label + ' ' + s.name) + '">' +
        [['h', 'حاضرة'], ['p', 'مؤجلة'], ['a', 'غائبة']].map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === st ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select>' : '';
      var note = st === 'p' && C.isNum(v) ? '<span class="done">امتُحنت لاحقاً ✓</span>' : '';
      if (C.isNum(rec[p.k + 'o']) && !C.isNum(v)) note += '<span class="oldg">السابقة ' + F(rec[p.k + 'o']) + ' من ' + H(20) + '</span>';
      return '<div class="f"><span class="lb">' + p.label + '</span>' + box + sel + note + '</div>';
    });
    if (ex.work) cells = C.WORK_MONTHS.map(function (m, k) { return '<div class="wm"><div class="wm-t">' + m + '</div>' + cells.filter(function (x, j) { return ex.parts[j].mon === k; }).join('') + '</div>'; });
    cells = cells.join('');
    return '<div class="g" data-id="' + esc(s.id) + '"><div class="who"><span class="nmpill"><span class="no">' + H(i + 1) + '</span>' + esc(s.name) + '</span>' +
      '<div class="tot"><span>المجموع</span><b class="' + (C.isFail(t) ? 'f' : '') + '">' + (t === null ? '<span class="inc">غير مكتمل</span>' : F(t)) + '</b></div></div>' +
      '<div class="fields ' + (ex.work ? 'work' : 'c' + ex.parts.length) + '">' + cells + '</div></div>';
  }
  function rowEl(id) { return $('#glist .g[data-id="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]'); }
  function redrawRow(id, focusKey) {
    var s = byId(id), list = activeIn(S.sec), el = rowEl(id);
    var tmp = document.createElement('div'); tmp.innerHTML = gRow(s, list.indexOf(s), C.exam(S.exam));
    var nu = tmp.firstChild; el.replaceWith(nu);
    nu.classList.toggle('hide', el.classList.contains('hide')); /* لا تختفي البطاقة أثناء الكتابة */
    fitNames(nu);
    if (focusKey) { var inp = $('input[data-k="' + focusKey + '"]', nu); if (inp) { inp.focus(); var l = inp.value.length; try { inp.setSelectionRange(l, l); } catch (e) {} } }
  }
  function onStatus(e) {
    var b = e.target; if (!b.matches || !b.matches('select[data-sk]')) return;
    var id = b.closest('.g').dataset.id, k = b.dataset.sk, rec = S.draft.recs[id], st = b.value;
    if (rec[k + 's'] === st) return;
    var before = rec[k + 's'];
    rec[k + 's'] = st;
    if (st === 'a') rec[k] = 0;
    else if (st === 'p' && before !== 'p') rec[k] = null;
    else if (before === 'a') rec[k] = null;
    S.dirty = true;
    redrawRow(id, st === 'a' ? null : k);
    summary(); keepDraft();
  }
  function onInput(e) {
    var inp = e.target; if (!inp.matches('input') || !inp.dataset.k) return;
    var raw = inp.value, n = C.parseNum(raw), max = +inp.dataset.m;
    var shown = H(C.toLatin(raw).replace(/\./g, '٫'));
    if (shown !== raw) { var pos = inp.selectionStart; inp.value = shown; try { inp.setSelectionRange(pos, pos); } catch (er) {} }
    var bad = n !== null && !C.validPart(n, max);
    inp.classList.toggle('bad', bad);
    var g = inp.closest('.g'), id = g.dataset.id, rec = S.draft.recs[id], k = inp.dataset.k;
    var wasNum = C.isNum(rec[k]);
    rec[k] = bad || n === null ? null : n;
    rec.__bad = rec.__bad || {}; rec.__bad[k] = bad;
    S.dirty = true;
    if (rec[k + 's'] === 'p' && wasNum !== C.isNum(rec[k])) { redrawRow(id, k); var ni = $('input[data-k="' + k + '"]', rowEl(id)); if (ni && bad) ni.classList.add('bad'); }
    else if (C.exam(S.exam).opt) paintThird(g, id, C.exam(S.exam));
    else {
      var t = C.examTotal(S.exam, rec), b = $('.tot b', g);
      b.innerHTML = t === null ? '<span class="inc">غير مكتمل</span>' : F(t);
      b.classList.toggle('f', C.isFail(t));
    }
    summary(); keepDraft();
  }
  function badCount() {
    var n = 0; Object.keys(S.draft.recs).forEach(function (id) { var b = S.draft.recs[id].__bad || {}; Object.keys(b).forEach(function (k) { if (b[k]) n++; }); }); return n;
  }
  function summary() {
    var el = $('#gsum'); if (!el) return;
    var recs = S.draft.recs, ids = Object.keys(recs), ex = C.exam(S.exam), comp = 0, pp = 0, ab = 0;
    ids.forEach(function (id) {
      if (C.examTotal(ex.key, recs[id]) !== null) comp++;
      ex.parts.forEach(function (p) { if (p.status) { if (recs[id][p.k + 's'] === 'p' && !C.isNum(recs[id][p.k])) pp++; if (recs[id][p.k + 's'] === 'a') ab++; } });
    });
    var bad = badCount();
    var vis = $$('#glist .g:not(.hide)').length;
    el.innerHTML = bad ? '<span class="bad-msg">' + H(bad) + ' درجة غير صحيحة</span>'
      : ex.opt ? '<b>' + H(comp) + '</b> ' + (comp === 1 ? 'طالبة لها' : 'طالبات لهن') + ' امتحان ثالث' + (S.dirty ? '<br><span style="color:var(--wait)">غير محفوظة</span>' : '')
      : S.filter === 'p' && !ex.work ? '<b>' + H(vis) + '</b> ' + (vis === 1 ? 'طالبة مؤجلة' : 'طالبات مؤجلات') + (S.dirty ? '<br><span style="color:var(--wait)">غير محفوظة</span>' : '')
      : '<b>' + H(comp) + ' من ' + H(ids.length) + '</b> مكتملة' + (pp ? ' · ' + H(pp) + ' مؤجل' : '') + (ab ? ' · ' + H(ab) + ' غائب' : '') + (S.dirty ? '<br><span style="color:var(--wait)">غير محفوظة</span>' : '');
    $('#gsave').disabled = bad > 0;
  }
  function applyFilter() {
    var shown = 0, onlyP = S.filter === 'p' && !C.exam(S.exam).opt && !C.exam(S.exam).work;
    $$('#glist .g').forEach(function (g) {
      var h = onlyP && !C.waitingPostponed(S.exam, S.draft.recs[g.dataset.id]);
      g.classList.toggle('hide', h); if (!h) shown++;
    });
    var none = $('#gnone'); if (none) none.hidden = !(onlyP && shown === 0);
    summary();
    fitNames($('#glist'));
  }
  /* po (العملي القديم) للتذكير فقط، ولا معنى له بعد كتابة الدرجة من ٤٠ */
  function clean(rec) { var o = {}; Object.keys(rec).forEach(function (k) { if (k !== '__bad' && !(k === 'po' && C.isNum(rec.p))) o[k] = rec[k]; }); return o; }
  function same(a, b) { return JSON.stringify(clean(a || {})) === JSON.stringify(clean(b || {})); }
  /* الصفوف التي تختلف عن المحفوظ في الخادم */
  function changedRows() {
    var d = S.draft, ex = C.exam(d.exam), rows = [];
    Object.keys(d.recs).forEach(function (id) {
      var rec = clean(d.recs[id]), old = (S.grades[id] || {})[d.exam];
      if (old ? same(old, rec) : same(blankRec(ex), rec)) return;
      rows.push(Object.assign({ id: id }, rec));
    });
    return rows;
  }

  /* ===== مسودة الدرجات: نسخة في هذا الجهاز لما لم يُحفظ بعد ===== */
  var DKEY = 'tadmur-draft' + (API.demo ? '-demo' : '');
  function clearDraft() { try { localStorage.removeItem(DKEY); } catch (e) {} }
  function keepDraft() {
    var d = S.draft; if (!d) return;
    var rows = changedRows().map(function (r) { return { rec: r, base: (S.grades[r.id] || {})[d.exam] || null }; });
    if (!rows.length) { clearDraft(); return; }
    try { localStorage.setItem(DKEY, JSON.stringify({ year: d.year, sec: d.sec, exam: d.exam, at: Date.now(), rows: rows })); } catch (e) {}
  }
  function noId(r) { var o = Object.assign({}, r); delete o.id; return o; }
  function offerDraft() {
    var d = null, ex;
    try { d = JSON.parse(localStorage.getItem(DKEY) || 'null'); ex = d && C.exam(d.exam); } catch (e) { d = null; }
    if (!d || !Array.isArray(d.rows) || S.years.indexOf(d.year) < 0 || C.SECTIONS.indexOf(d.sec) < 0) { clearDraft(); return; }
    /* مسودة كُتبت قبل التقسيم الجديد: العملي فيها من ٢٠ */
    d.rows.forEach(function (x) {
      if ('a' in x.rec) x.rec = Object.assign({ id: x.rec.id }, C.fromOld(x.rec));
      if (x.base && 'a' in x.base) x.base = C.fromOld(x.base);
    });
    var cur = function (id) { return (S.grades[id] || {})[d.exam]; };
    var left = function () { return d.rows.filter(function (x) { return !same(cur(x.rec.id), noId(x.rec)); }); };
    if (d.year === S.year && !left().length) { clearDraft(); return; } /* وصلت إلى الخادم فعلاً */
    askDlg('درجات لم تُحفظ', 'في هذا الجهاز درجات كُتبت ولم تُحفظ: <b>' + ex.name + '</b> لشعبة ' + d.sec + ' (' + H(d.rows.length) + ' طالبة). هل تريدين استرجاعها؟', 'نعم، استرجعيها', 'لا، احذفيها', true).then(function (yes) {
      if (!yes) { clearDraft(); return; }
      return (d.year === S.year ? Promise.resolve() : load(d.year)).then(function () {
        S.sec = d.sec; S.exam = d.exam; S.filter = 'all'; S.draft = null; ensureDraft();
        var lost = 0;
        left().forEach(function (x) {
          var id = x.rec.id, now = cur(id);
          /* لا نكتب فوق درجة تغيّرت في الخادم بعد المسودة */
          if (!S.draft.recs[id] || (now || x.base ? !same(now, x.base) : false)) { lost++; return; }
          S.draft.recs[id] = noId(x.rec); S.dirty = true;
        });
        go('grades', true); keepDraft();
        toast(S.dirty ? 'رجعت الدرجات. راجعيها ثم اضغطي حفظ.' + (lost ? ' (' + H(lost) + ' لم تُسترجع لأنها تغيّرت بعد ذلك)' : '') : 'لا توجد درجات تحتاج إلى استرجاع', !S.dirty && !!lost);
      });
    }).catch(fail);
  }

  /* أثناء الحفظ تُقفل الصفحة حتى يصل الرد */
  function lockPage(on) {
    $('#app').inert = on;
    var el = $('#saving');
    if (!on) { if (el) el.remove(); return; }
    if (el) return;
    el = document.createElement('div'); el.id = 'saving'; el.className = 'sheet-bg';
    el.innerHTML = '<div class="panel sheet ask" role="status"><div class="lgwait" style="margin:0"><div class="lgbar"><i></i></div><span>جاري حفظ الدرجات…</span></div></div>';
    document.body.appendChild(el);
  }
  function saveGrades() {
    if (badCount()) return;
    var year = S.year, sec = S.sec, exam = S.exam, ex = C.exam(exam), rows = changedRows();
    if (!rows.length) { S.dirty = false; clearDraft(); summary(); toast('لا توجد تغييرات للحفظ'); return; }
    var btn = $('#gsave');
    askDlg('حفظ الدرجات', 'سيتم حفظ درجات <b>' + ex.name + '</b> لشعبة ' + S.sec + ' (' + H(rows.length) + ' طالبة). هل تريدين المتابعة؟', 'نعم، احفظي').then(function (yes) {
    if (!yes) return;
    lockPage(true);
    call('saveGrades', { year: year, exam: exam, rows: rows }, btn).then(function (o) {
      lockPage(false);
      /* نستعمل الشهر والسنة وقت الضغط على الحفظ، لا المعروض الآن */
      if (S.year === year) rows.forEach(function (r) { var rec = noId(clean(r)); if (rec.ts === 'a') rec.t = 0; if (rec.ps === 'a') rec.p = 0; S.grades[r.id] = S.grades[r.id] || {}; S.grades[r.id][exam] = rec; });
      S.dirty = !!S.draft && changedRows().length > 0; keepDraft(); summary();
      toast('حُفظت درجات ' + H(o.saved) + ' طالبة في ' + ex.name + ' لشعبة ' + sec);
      $$('#exams button').forEach(function (b) { if (b.dataset.ex === S.exam && examState(S.sec, S.exam).done && b.querySelector('small').textContent.indexOf('مكتمل') < 0) b.querySelector('small').textContent += ' · مكتمل'; });
    }).catch(function (e) { lockPage(false); fail(e); });
    });
  }
  /* نافذة تأكيد داخل الموقع */
  function askDlg(title, html, okLabel, noLabel, must) {
    return new Promise(function (res) {
      var bg = document.createElement('div');
      bg.className = 'sheet-bg';
      bg.innerHTML = '<div class="panel sheet ask" role="alertdialog" aria-modal="true"><h2>' + title + '</h2><p>' + html + '</p>' +
        '<div class="acts"><button class="btn" type="button" data-ok>' + okLabel + '</button><button class="btn ghost" type="button" data-x>' + (noLabel || 'إلغاء') + '</button></div></div>';
      document.body.appendChild(bg);
      function end(v) { bg.remove(); document.removeEventListener('keydown', onKey); res(v); }
      function onKey(e) { if (e.key === 'Escape' && !must) end(false); }
      document.addEventListener('keydown', onKey);
      bg.addEventListener('click', function (e) { if (e.target.closest('[data-ok]')) end(true); else if ((e.target === bg && !must) || e.target.closest('[data-x]')) end(false); });
      $('[data-ok]', bg).focus();
    });
  }

  /* ===== النتائج ===== */
  function cellR(x, hasData) {
    if (C.isNum(x)) return C.isFail(x) ? '<span class="fl">' + F(x) + '</span>' : F(x);
    return hasData ? '<span class="wait">غير مكتمل</span>' : '<span class="muted">—</span>';
  }
  /* نتيجة الفصل: المئات الثلاث ثم المعدل */
  function semTable(list, key) {
    var sem = key === 'f2' ? 2 : 1, ks = sem === 2 ? ['m3', 'm4', 'w2'] : ['m1', 'm2', 'w1'], anyUp = false;
    if (!list.length) return '<div class="empty"><p>لا توجد طالبات فعّالات في هذه الشعبة.</p></div>';
    var rows = list.map(function (s, i) {
      var g = S.grades[s.id] || {}, p = C.semesterParts(g, sem);
      function c(x, k, up) { var h = cellR(x, !!g[k]); if (up) { anyUp = true; return '<span class="up">' + h + '</span>'; } return h; }
      return '<tr><td>' + H(i + 1) + '</td><td class="nm">' + esc(s.name) + '</td><td>' + c(p.a, ks[0], p.up === 'a') + '</td><td>' + c(p.b, ks[1], p.up === 'b') + '</td><td>' + c(p.w, ks[2]) + '</td>' +
        '<td class="avg">' + cellR(p.avg, ks.some(function (k) { return !!g[k]; })) + '</td></tr>';
    }).join('');
    return '<div class="rnd"><div class="t">معدل الفصل = (الشهر الأول + الشهر الثاني + الدفتر والمشاركة) ÷ ٣</div></div>' +
      (anyUp ? '<p class="muted" style="margin:10px 16px;font-size:13.5px">الشهر بالأخضر: احتُسب فيه النظري الثالث بدل النظري الأقل.</p>' : '') +
      '<div class="scroll"><table class="semt"><thead><tr><th>ت</th><th class="nm">اسم الطالبة</th><th>الشهر الأول</th><th>الشهر الثاني</th><th>الدفتر والمشاركة</th><th>المعدل</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }
  function rResults() {
    var v = $('#v-results');
    if (!S.years.length) { noYear(v); return; }
    var c = cfg(S.sec), list = activeIn(S.sec);
    var rv = S.rview || 'final';
    var rtabs = '<div class="seg rvw" id="rview">' + [['f1', 'الفصل الأول'], ['f2', 'الفصل الثاني'], ['final', 'النتائج النهائية']].map(function (x) { return '<button type="button" data-v="' + x[0] + '" class="' + (x[0] === rv ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>';
    function bindView() { $('#rview').addEventListener('click', function (e) { var b = e.target.closest('[data-v]'); if (!b) return; S.rview = b.dataset.v; rResults(); }); }
    if (rv !== 'final') {
      v.innerHTML = '<header class="top"><h1>النتائج</h1>' + yearPill() + '</header>' + secBtns() + rtabs + '<div class="panel" style="margin-top:14px">' + semTable(list, rv) + '</div>';
      bindView(); return;
    }
    var anyUp = false;
    function sem(x, up, has) { if (up) anyUp = true; return up ? '<span class="up">' + cellR(x, has) + '</span>' : cellR(x, has); }
    var rows = list.map(function (s, i) {
      var g = S.grades[s.id] || {}, r = result(s);
      var has = function (keys) { return keys.some(function (k) { return !!g[k]; }); };
      return '<tr><td>' + H(i + 1) + '</td><td class="nm">' + esc(s.name) + '</td>' +
        '<td>' + sem(r.f1, r.f1up, has(['m1', 'm2'])) + '</td><td>' + cellR(r.mid, has(['mid'])) + '</td><td>' + sem(r.f2, r.f2up, has(['m3', 'm4'])) + '</td>' +
        '<td>' + cellR(r.sai, has(['m1', 'm2', 'mid', 'm3', 'm4'])) + '</td><td>' + cellR(r.fin, has(['fin'])) + '</td>' +
        '<td>' + (r.curved ? '<span class="up">' + cellR(r.finCurved, true) + '</span>' : '<span class="muted">—</span>') + '</td>' +
        '<td>' + cellR(r.final, has(['fin'])) + '</td><td>' + (C.isNum(r.finalRounded) ? cellR(r.finalRounded, true) : '<span class="muted">—</span>') + '</td></tr>';
    }).join('');
    v.innerHTML = '<header class="top"><h1>النتائج</h1>' + yearPill() + '</header>' + secBtns() + rtabs +
      '<div class="panel" style="margin-top:14px">' +
      (c.curve ? '<div class="rnd"><div class="t">الكيرف مطبَّق: ' + F(c.curve) + ' درجات على ' + (c.curveWho === 'all' ? 'جميع الطالبات' : 'الراسبات') + ' في الامتحان النهائي</div><button class="btn ghost" data-go="curve" type="button">صفحة الكيرف</button></div>' : '') +
      '<div class="rnd"><div class="t">تقريب الدرجة النهائية لشعبة ' + S.sec + '<div class="muted" style="font-size:13.5px">الدرجة الأصلية تبقى محفوظة</div></div>' +
      '<div class="seg" id="rseg">' + [['none', 'بدون'], ['ceil', 'للأعلى'], ['floor', 'للأدنى']].map(function (x) { return '<button type="button" data-r="' + x[0] + '" class="' + (c.round === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div></div>' +
      (anyUp ? '<p class="muted" style="margin:10px 16px;font-size:13.5px">معدل الفصل بالأخضر: ارتفع بسبب الامتحان النظري الثالث.</p>' : '') +
      (list.length ? '<div class="scroll"><table><thead><tr><th>ت</th><th class="nm">اسم الطالبة</th><th>الفصل الأول</th><th>نصف السنة</th><th>الفصل الثاني</th><th>السعي</th><th>النهائي</th><th>النهائي بعد الكيرف</th><th>الدرجة النهائية</th><th>بعد التقريب</th></tr></thead><tbody>' + rows + '</tbody></table></div>'
        : '<div class="empty"><p>لا توجد طالبات فعّالات في هذه الشعبة.</p></div>') + '</div>';
    bindView();
    $('#rseg').addEventListener('click', function (e) {
      var b = e.target.closest('[data-r]'); if (!b || b.dataset.r === c.round) return;
      saveSec({ curve: c.curve, curveWho: c.curveWho, round: b.dataset.r }, null, b.dataset.r === 'none' ? 'أُلغي التقريب' : 'قُرّبت الدرجة النهائية ' + b.textContent, rResults);
    });
  }
  function saveSec(nc, btn, msg, then) {
    call('saveSection', Object.assign({ year: S.year, section: S.sec }, nc), btn).then(function (o) { S.sections = o.sections; toast(msg); then(); }).catch(fail);
  }

  /* ===== الكيرف (نهاية السنة) ===== */
  function rCurve() {
    var v = $('#v-curve');
    if (!S.years.length) { noYear(v); return; }
    var c = cfg(S.sec), list = activeIn(S.sec);
    var withFin = list.filter(function (s) { return C.isNum(result(s).fin); }).length;
    var head = '<header class="top"><h1>الكيرف</h1>' + yearPill() + '</header>' + secBtns();
    if (!list.length || !withFin) {
      v.innerHTML = head + '<div class="panel empty" style="margin-top:16px"><h2>الكيرف يُفتح بعد إدخال درجات الامتحان النهائي</h2><p>أدخلي درجات النهائي لشعبة ' + S.sec + '، فتُحسب الدرجة النهائية من السعي والنهائي، ثم قرّري هنا إن كان هناك كيرف.</p>' +
        (list.length ? '<button class="btn" type="button" id="toFin">إدخال درجات النهائي</button>' : '') + '</div>';
      var tf = $('#toFin'); if (tf) tf.addEventListener('click', function () { S.exam = 'fin'; S.draft = null; go('grades'); });
      return;
    }
    var who = c.curveWho || 'fail', pts = c.curve || 0;
    v.innerHTML = head +
      '<div class="panel" style="margin-top:16px">' +
      '<div class="rnd"><div class="t">درجات الكيرف تُضاف إلى درجة <b>الامتحان النهائي</b> فقط، ولا تتجاوز ١٠٠، ثم تُحسب الدرجة النهائية = (السعي + النهائي بعد الكيرف) ÷ ٢. الدرجات الأصلية تبقى محفوظة.' +
      (c.curve ? '<div style="color:var(--ok);margin-top:4px">المطبَّق الآن: ' + F(c.curve) + ' درجات على ' + (c.curveWho === 'all' ? 'جميع الطالبات' : 'الراسبات في النهائي') + '</div>' : '') + '</div></div>' +
      '<div class="rnd"><label class="f" style="flex-direction:row;align-items:center;gap:8px">عدد الدرجات<input id="cv" inputmode="decimal" placeholder="٠" value="' + (c.curve ? F(c.curve) : '') + '" style="width:76px;height:44px"></label>' +
      '<div class="seg" id="cwho"><button type="button" data-w="fail" class="' + (who !== 'all' ? 'on' : '') + '">الراسبات فقط</button><button type="button" data-w="all" class="' + (who === 'all' ? 'on' : '') + '">جميع الطالبات</button></div>' +
      '<button class="btn" id="capply" type="button">تطبيق الكيرف</button><button class="btn ghost" id="cclear" type="button"' + (c.curve ? '' : ' disabled') + '>إلغاء الكيرف</button></div>' +
      '<div class="cstats" id="cstats"></div>' +
      '<div class="scroll"><table><thead><tr><th>ت</th><th class="nm">اسم الطالبة</th><th>السعي</th><th>النهائي</th><th>النهائي بعد الكيرف</th><th>الدرجة النهائية</th></tr></thead><tbody id="cbody"></tbody></table></div></div>';
    function draw() {
      var cc = { curve: pts, curveWho: who, round: 'none' }, before = 0, after = 0, passMin = Infinity, up = [], preview = pts !== (c.curve || 0) || who !== (c.curveWho || 'fail');
      $('#cbody').innerHTML = list.map(function (s, i) {
        var g = S.grades[s.id] || {}, r0 = C.studentResult(g, { curve: 0, curveWho: 'fail', round: 'none' }), r = C.studentResult(g, cc);
        if (C.isNum(r0.final) && r0.final < 50) before++;
        if (C.isNum(r.final) && r.final < 50) after++;
        if (C.isNum(r.fin)) { if (r.fin >= 50) passMin = Math.min(passMin, r.finCurved); else if (r.curved) up.push(r.finCurved); }
        return '<tr><td>' + H(i + 1) + '</td><td class="nm">' + esc(s.name) + '</td><td>' + cellR(r.sai, true) + '</td><td>' + cellR(r.fin, !!g.fin) + '</td>' +
          '<td>' + (r.curved ? '<span class="up">' + cellR(r.finCurved, true) + '</span>' : '<span class="muted">—</span>') + '</td><td>' + cellR(r.final, !!g.fin) + '</td></tr>';
      }).join('');
      var over = up.filter(function (x) { return x > passMin; }).length;
      $('#cstats').innerHTML = '<span>الراسبات بالدرجة النهائية بدون كيرف: <b>' + H(before) + '</b></span>' + (pts ? '<span>بعد الكيرف: <b>' + H(after) + '</b></span>' : '') + (preview ? '<span class="wait">معاينة، اضغطي «تطبيق الكيرف» للحفظ</span>' : '') +
        (over ? '<span class="wait">تنبيه: ' + H(over) + (over === 1 ? ' راسبة ستصير درجتها' : ' راسبات ستصير درجاتهن') + ' في النهائي أعلى من طالبة ناجحة درجتها ' + F(passMin) + '</span>' : '');
    }
    draw();
    $('#cwho').addEventListener('click', function (e) { var b = e.target.closest('[data-w]'); if (!b) return; who = b.dataset.w; $$('#cwho button').forEach(function (x) { x.classList.toggle('on', x === b); }); draw(); });
    $('#cv').addEventListener('input', function (e) {
      var i = e.target, raw = i.value, sh = H(C.toLatin(raw).replace(/\./g, '٫')); if (sh !== raw) i.value = sh;
      var n = C.parseNum(i.value); pts = C.isNum(n) && n > 0 && n <= 100 ? n : 0; draw();
    });
    $('#capply').addEventListener('click', function (e) {
      var n = C.parseNum($('#cv').value);
      if (!C.isNum(n) || n <= 0 || n > 100) { toast('اكتبي عدد درجات الكيرف (من ١ إلى ١٠٠)', true); return; }
      saveSec({ curve: n, curveWho: who, round: c.round }, e.currentTarget, 'طُبِّق الكيرف ' + H(n) + ' درجات على ' + (who === 'all' ? 'جميع الطالبات' : 'الراسبات') + ' في شعبة ' + S.sec, rCurve);
    });
    $('#cclear').addEventListener('click', function (e) { saveSec({ curve: 0, curveWho: who, round: c.round }, e.currentTarget, 'أُلغي الكيرف', rCurve); });
  }

  /* ===== الإحصائيات =====
     كل شيء يُحسب في المتصفح من البيانات المحمّلة عند الدخول (بدون أي طلب جديد للخادم)،
     والرسوم SVG/HTML بسيطة تُرسم فقط عند فتح الصفحة. */
  var ST_KEYS = [
    ['m1', 'الفصل ١ الشهر ١', 'الشهر ١', 'ف١'], ['m2', 'الفصل ١ الشهر ٢', 'الشهر ٢', 'ف١'], ['w1', 'الفصل ١ الدفتر والمشاركة'], ['f1', 'معدل الفصل الأول'],
    ['mid', 'نصف السنة', 'نصف', 'السنة'], ['m3', 'الفصل ٢ الشهر ١', 'الشهر ١', 'ف٢'], ['m4', 'الفصل ٢ الشهر ٢', 'الشهر ٢', 'ف٢'], ['w2', 'الفصل ٢ الدفتر والمشاركة'], ['f2', 'معدل الفصل الثاني'],
    ['sai', 'السعي السنوي'], ['fin', 'الامتحان النهائي', 'النهائي', ''], ['final', 'الدرجة النهائية']
  ];
  var ST_TREND = ['m1', 'm2', 'mid', 'm3', 'm4', 'fin'];
  var BANDS = [[0, 50, 'أقل من ٥٠'], [50, 60, '٥٠–٥٩'], [60, 70, '٦٠–٦٩'], [70, 80, '٧٠–٧٩'], [80, 90, '٨٠–٨٩'], [90, 101, '٩٠–١٠٠']];
  function stName(k) { for (var i = 0; i < ST_KEYS.length; i++) if (ST_KEYS[i][0] === k) return ST_KEYS[i][1]; return k; }
  function stScore(st, r, k) {
    if (k === 'final') return cfg(st.section).round !== 'none' ? r.finalRounded : r.final;
    var x = r[k]; return C.isNum(x) ? x : null;
  }
  function f1d(x) { return F(Math.round(x * 10) / 10); }
  function stSummary(vals) {
    var n = vals.length, sum = 0, pass = 0, hi = -1, lo = 101;
    vals.forEach(function (x) { sum += x; if (x >= 50) pass++; if (x > hi) hi = x; if (x < lo) lo = x; });
    return { n: n, avg: n ? sum / n : null, pass: pass, pct: n ? Math.round(pass * 100 / n) : null, hi: n ? hi : null, lo: n ? lo : null };
  }
  function rStats() {
    var v = $('#v-stats');
    if (!S.years.length) { noYear(v); return; }
    var all = !!S.stuAll, act = S.students.filter(function (s) { return s.active; });
    var R = {}; act.forEach(function (s) { R[s.id] = result(s); });
    var scope = act.filter(function (s) { return all || s.section === S.sec; });
    function vals(list, k) { var o = []; list.forEach(function (s) { var x = stScore(s, R[s.id], k); if (x !== null) o.push(x); }); return o; }
    if (!S.stEx) { S.stEx = 'm1'; ST_KEYS.forEach(function (x) { if (vals(act, x[0]).length) S.stEx = x[0]; }); }
    var k = S.stEx, sv = vals(scope, k), sm = stSummary(sv), who = all ? 'الصف كله' : 'شعبة ' + S.sec;
    if (all) { v.style.setProperty('--accent', 'var(--deep)'); v.style.setProperty('--tint', SEC_TINT.all); }
    else { v.style.removeProperty('--accent'); v.style.removeProperty('--tint'); }

    var head = '<header class="top"><h1>الإحصائيات</h1>' + yearPill() +
      '<label class="pill">الامتحان <select class="ysel" id="stsel">' + ST_KEYS.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === k ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>' +
      (act.length ? '<div class="hbtns"><button class="btn" id="stPrint" type="button">' + icon('print') + ' طباعة / حفظ PDF</button><button class="btn ghost" id="stXls" type="button">' + icon('xls') + ' تصدير Excel</button></div>' : '') + '</header>' + secBtns(true);
    if (!act.length) { v.innerHTML = head + '<div class="panel empty" style="margin-top:16px"><p>لا توجد طالبات فعّالات بعد.</p></div>'; bindStats(); return; }

    /* بطاقات الأرقام */
    var tiles = '<div class="sttiles">' + [
      ['الممتحنات', sm.n ? H(sm.n) : '—', 'من ' + H(scope.length) + ' طالبة'],
      ['المعدل', sm.n ? f1d(sm.avg) : '—', stName(k)],
      ['نسبة النجاح', sm.n ? H(sm.pct) + '٪' : '—', sm.n ? H(sm.pass) + ' ناجحة · ' + H(sm.n - sm.pass) + ' راسبة' : 'لا درجات بعد'],
      ['أعلى / أدنى', sm.n ? F(sm.hi) + ' / ' + F(sm.lo) : '—', who]
    ].map(function (t) { return '<div class="panel stt"><div class="l">' + t[0] + '</div><div class="v">' + t[1] + '</div><div class="s">' + t[2] + '</div></div>'; }).join('') + '</div>';

    /* ١) نسبة النجاح حسب الشعبة */
    var rowsP = C.SECTIONS.map(function (s) { return [s, 'شعبة ' + s, SEC_COLOR[s], act.filter(function (x) { return x.section === s; })]; }).concat([['all', 'الصف كله', 'var(--deep)', act]]);
    var tblP = [];
    var passHtml = rowsP.map(function (row) {
      var m = stSummary(vals(row[3], k)), on = all ? row[0] === 'all' : row[0] === S.sec;
      tblP.push([row[1], m.n ? H(m.pct) + '٪' : '—', m.n ? H(m.pass) + ' من ' + H(m.n) : '—', m.n ? f1d(m.avg) : '—']);
      var tip = row[1] + ': ' + (m.n ? 'نجحت ' + H(m.pass) + ' من ' + H(m.n) + ' (' + H(m.pct) + '٪) · المعدل ' + f1d(m.avg) : 'لا درجات بعد');
      return '<div class="pbr' + (on ? ' on' : '') + '" data-tip="' + esc(tip) + '" tabindex="0"><div class="pl"><span class="dot" style="background:' + row[2] + '"></span>' + row[1] +
        '<small>' + (m.n ? 'المعدل ' + f1d(m.avg) : 'لا درجات') + '</small></div><div class="ptr">' + (m.n ? '<i style="width:' + Math.max(m.pct, 0.5) + '%;background:' + row[2] + '"></i>' : '') + '</div><b>' + (m.n ? H(m.pct) + '٪' : '—') + '</b></div>';
    }).join('');

    /* ٢) توزيع الدرجات */
    var cnt = BANDS.map(function (b) { return sv.filter(function (x) { return x >= b[0] && x < b[1]; }).length; });
    var mx = Math.max.apply(null, cnt.concat([1]));
    var histHtml = sm.n ? '<div class="hist">' + BANDS.map(function (b, i) {
      var pc = Math.round(cnt[i] * 100 / sm.n);
      return '<div class="hc" data-tip="' + esc(b[2] + ': ' + H(cnt[i]) + ' طالبة (' + H(pc) + '٪)') + '" tabindex="0"><span class="hv">' + H(cnt[i]) + '</span><i class="' + (i === 0 ? 'fl' : '') + '" style="height:' + (cnt[i] ? Math.max(2, cnt[i] * 100 / mx) : 0) + '%"></i><span class="hl">' + b[2] + '</span></div>';
    }).join('') + '</div>' : '<p class="muted stnone">لا توجد درجات لهذا الامتحان بعد.</p>';
    var tblH = BANDS.map(function (b, i) { return [b[2], H(cnt[i]), sm.n ? H(Math.round(cnt[i] * 100 / sm.n)) + '٪' : '—']; });

    /* ٣) تطور المعدل */
    var trend = ST_TREND.map(function (key) { var m = stSummary(vals(scope, key)); return { k: key, avg: m.avg, n: m.n }; });
    var tblT = trend.map(function (t) { return [stName(t.k), t.n ? f1d(t.avg) : '—', t.n ? H(t.n) : '—']; });

    /* ٤) طالبات يحتجن متابعة */
    var risk = [];
    scope.forEach(function (s) {
      var r = R[s.id], failed = [], seq = [];
      ST_TREND.forEach(function (key) { var x = r[key]; if (C.isNum(x)) { seq.push(x); if (x < 50) failed.push(key); } });
      var saiF = C.isNum(r.sai) && r.sai < 50, drop = seq.length > 1 ? seq[seq.length - 2] - seq[seq.length - 1] : 0;
      if (failed.length < 2 && !saiF && drop < 15) return;
      var why = [];
      if (failed.length) why.push('رسبت في ' + (failed.length === 1 ? 'امتحان واحد' : failed.length === 2 ? 'امتحانين' : H(failed.length) + ' امتحانات'));
      if (saiF) why.push('السعي ' + F(r.sai));
      if (drop >= 15) why.push('تراجعت ' + F(Math.round(drop * 10) / 10) + ' درجة');
      risk.push({ s: s, fk: failed, drop: drop, f: failed.length + (saiF ? 2 : 0), last: seq.length ? seq[seq.length - 1] : null, why: why, tip: failed.map(stName).join('، ') });
    });
    risk.sort(function (a, b) { return b.f - a.f || (a.last === null ? 101 : a.last) - (b.last === null ? 101 : b.last) || coll.compare(a.s.name, b.s.name); });
    var LIM = 8;
    var riskHtml = risk.length ? '<ul class="risk">' + risk.map(function (x, i) {
      return '<li' + (i >= LIM && !S.stRiskAll ? ' hidden' : '') + (x.tip ? ' data-tip="' + esc('رسبت في: ' + x.tip) + '"' : '') + '>' + (all ? '<span class="sb" style="background:' + SEC_COLOR[x.s.section] + '">' + x.s.section + '</span>' : '') +
        '<div class="rn"><div class="nm">' + esc(x.s.name) + '</div><div class="why">' + x.why.map(function (w) { return '<span>' + w + '</span>'; }).join('') + '</div></div>' +
        '<div class="rl"><small>آخر امتحان</small>' + (x.last === null ? '—' : pfl(x.last)) + '</div></li>';
    }).join('') + '</ul>' + (risk.length > LIM && !S.stRiskAll ? '<button class="btn ghost wide" id="riskAll" type="button">عرض الكل (' + H(risk.length) + ')</button>' : '')
      : '<p class="muted stnone">لا توجد طالبات بحاجة إلى متابعة حتى الآن.</p>';

    function tv(h, rows) {
      return '<details class="tv"><summary>عرض الأرقام كجدول</summary><div class="scroll"><table><thead><tr>' + h.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr></thead><tbody>' +
        rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div></details>';
    }
    v.innerHTML = head + tiles +
      '<div class="stgrid">' +
      '<div class="panel stc"><h3>نسبة النجاح حسب الشعبة</h3><p class="muted cs">' + stName(k) + ' · من الطالبات الفعّالات اللواتي اكتملت درجتهن</p><div class="pbars">' + passHtml + '</div>' + tv(['الشعبة', 'نسبة النجاح', 'الناجحات', 'المعدل'], tblP) + '</div>' +
      '<div class="panel stc"><h3>توزيع الدرجات</h3><p class="muted cs">' + stName(k) + ' · ' + who + ' · عدد الطالبات في كل فئة</p>' + histHtml + (sm.n ? tv(['الفئة', 'العدد', 'النسبة'], tblH) : '') + '</div>' +
      '<div class="panel stc"><h3>تطور المعدل خلال السنة</h3><p class="muted cs">' + who + ' · معدل كل امتحان من ١٠٠</p><div class="trend" id="trend"></div>' + tv(['الامتحان', 'المعدل', 'الممتحنات'], tblT) + '</div>' +
      '<div class="panel stc"><h3>طالبات يحتجن متابعة' + (risk.length ? ' <span class="cnt">' + H(risk.length) + '</span>' : '') + '</h3><p class="muted cs">' + who + ' · رسوب في امتحانين أو أكثر، أو سعي أقل من ٥٠، أو تراجع ١٥ درجة فأكثر في آخر امتحان</p>' + riskHtml + '</div>' +
      '</div>' + stBuild({ k: k, act: act, scope: scope, vals: vals, risk: risk, R: R, who: who });
    S.stTrend = trend;
    drawTrend();
    bindStats();
  }
  function bindStats() {
    var sel = $('#stsel'); if (sel) sel.addEventListener('change', function (e) { S.stEx = e.target.value; rStats(); });
    var sa = $('#sall', $('#v-stats')); if (sa) sa.addEventListener('click', function () { S.stuAll = true; rStats(); });
    var sp = $('#stPrint'); if (sp) sp.addEventListener('click', stPrint);
    var sx = $('#stXls'); if (sx) sx.addEventListener('click', stExcel);
    var ra = $('#riskAll'); if (ra) ra.addEventListener('click', function () { S.stRiskAll = true; $$('.risk li[hidden]').forEach(function (li) { li.hidden = false; }); ra.remove(); });
  }
  /* تقرير الإحصائيات للطباعة/PDF وExcel: جداول مرتبة من نفس الأرقام المعروضة */
  function stBuild(ctx) {
    var k = ctx.k, act = ctx.act, scope = ctx.scope, vals = ctx.vals, st = S.settings;
    var T = [];
    var sm = stSummary(vals(scope, k));
    T.push({ name: 'الملخص', sheet: 'الملخص', ex: 1, head: ['البيان', 'القيمة'], fmt: ['t', 't'], rows: [
      ['عدد الطالبات', scope.length], ['الممتحنات', sm.n], ['المعدل', sm.n ? Math.round(sm.avg * 10) / 10 : null],
      ['الناجحات', sm.n ? sm.pass : null], ['الراسبات', sm.n ? sm.n - sm.pass : null], ['نسبة النجاح ٪', sm.pct],
      ['أعلى درجة', sm.hi === null ? null : Math.round(sm.hi * 100) / 100], ['أدنى درجة', sm.lo === null ? null : Math.round(sm.lo * 100) / 100]
    ], cols: [26, 14] });
    var secRows = C.SECTIONS.map(function (s) { return ['شعبة ' + s, act.filter(function (x) { return x.section === s; })]; }).concat([['الصف كله', act]]);
    T.push({ name: 'نسبة النجاح حسب الشعبة', sheet: 'حسب الشعبة', ex: 1, head: ['الشعبة', 'عدد الطالبات', 'الممتحنات', 'الناجحات', 'الراسبات', 'نسبة النجاح ٪', 'المعدل', 'أعلى درجة', 'أدنى درجة'],
      fmt: ['t', 'i', 'i', 'i', 'i', 'p', 'a', 'n', 'g'], bold: 3,
      rows: secRows.map(function (r) { var m = stSummary(vals(r[1], k)); return [r[0], r[1].length, m.n, m.n ? m.pass : null, m.n ? m.n - m.pass : null, m.pct, m.avg, m.hi, m.lo]; }) });
    var sv = vals(scope, k);
    T.push({ name: 'توزيع الدرجات', sheet: 'توزيع الدرجات', ex: 1, head: ['فئة الدرجة', 'عدد الطالبات', 'النسبة ٪'], fmt: ['t', 'i', 'p'], bold: BANDS.length,
      rows: BANDS.map(function (b) { var c = sv.filter(function (x) { return x >= b[0] && x < b[1]; }).length; return [b[2], c, sm.n ? Math.round(c * 100 / sm.n) : null]; })
        .concat([['المجموع', sm.n, sm.n ? 100 : null]]) });
    T.push({ name: 'تطور المعدل خلال السنة', sheet: 'تطور المعدل', head: ['الامتحان', 'الممتحنات', 'المعدل', 'الناجحات', 'نسبة النجاح ٪'], fmt: ['t', 'i', 'a', 'i', 'p'],
      rows: ST_TREND.map(function (key) { var m = stSummary(vals(scope, key)); return [stName(key), m.n, m.avg, m.n ? m.pass : null, m.pct]; }) });
    var SH = { m1: 'ف١ ش١', m2: 'ف١ ش٢', mid: 'نصف السنة', m3: 'ف٢ ش١', m4: 'ف٢ ش٢', fin: 'النهائي' };
    T.push({ name: 'طالبات يحتجن متابعة', sheet: 'يحتجن متابعة', head: ['ت', 'اسم الطالبة', 'الشعبة', 'سبب المتابعة', 'السعي', 'آخر امتحان'],
      fmt: ['i', 'nm', 't', 'why', 'g', 'g'], cols: [5, 30, 8, 46, 8, 10],
      rows: ctx.risk.map(function (x, i) {
        var r = ctx.R[x.s.id], why = [];
        if (x.fk.length) why.push((x.fk.length === ST_TREND.length ? 'رسبت في كل الامتحانات' : 'رسبت في ' + x.fk.map(function (q) { return SH[q]; }).join('، ')));
        if (C.isNum(r.sai) && r.sai < 50) why.push('السعي أقل من ٥٠');
        if (x.drop >= 15) why.push('تراجعت ' + F(Math.round(x.drop * 10) / 10) + ' درجة في آخر امتحان');
        return [i + 1, x.s.name, x.s.section, why.join(' · '), C.isNum(r.sai) ? r.sai : null, x.last];
      }),
      empty: 'لا توجد طالبات بحاجة إلى متابعة حتى الآن.' });
    var X = { title: 'تقرير الإحصائيات', exam: stName(k), who: ctx.who, tables: T };
    S.stRep = X;
    function cell(v, f) {
      if (v === null || v === undefined || v === '') return '—';
      if (f === 'i') return H(v); if (f === 'p') return H(v) + '٪'; if (f === 'a') return f1d(v);
      if (f === 'n') return F(Math.round(v * 100) / 100); if (f === 'g') return pfl(Math.round(v * 100) / 100);
      return typeof v === 'number' ? H(v) : esc(String(v));
    }
    var html = '<h2>' + esc(st.school) + '</h2><div class="meta">مادة ' + esc(st.subject) + ' · الصف ' + esc(st.grade) + ' · <b>' + ctx.who + '</b><br>' + X.title + ' · ' + E(S.year) + '</div>' +
      T.map(function (t, ti) {
        var body = !t.rows.length ? '<p class="empty-p">' + t.empty + '</p>' : '<table><thead><tr>' + t.head.map(function (h, i) { return '<th' + (t.fmt[i] === 'nm' ? ' class="nm"' : '') + '>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' +
          t.rows.map(function (r, ri) { return '<tr' + (t.bold === ri ? ' class="tot"' : '') + '>' + r.map(function (v, i) { return '<td' + (t.fmt[i] === 'nm' || (ti === 0 && i === 0) ? ' class="nm"' : t.fmt[i] === 'why' ? ' class="why"' : '') + '>' + cell(v, t.fmt[i]) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
        return '<section class="sts' + (ti === 0 ? ' sum1' : '') + '"><h4>' + H(ti + 1) + '. ' + t.name + (t.ex ? ' · ' + X.exam : '') + (ti === 1 ? '' : ' · ' + ctx.who) + '</h4>' + body + '</section>';
      }).join('') +
      '<p class="stnote">الدرجات من ١٠٠، والنجاح من ٥٠. الطالبات اللواتي يحتجن متابعة: رسوب في امتحانين أو أكثر، أو سعي أقل من ٥٠، أو تراجع ١٥ درجة فأكثر في آخر امتحان.</p>' +
      '<div class="sign"><span>' + esc(st.teacher) + '</span><span>التوقيع: ..............</span></div>';
    return '<div class="paper stpaper" id="stpaper">' + html + '</div>';
  }
  function stPrint() {
    document.body.classList.add('pr-stats');
    var off = function () { document.body.classList.remove('pr-stats'); window.removeEventListener('afterprint', off); };
    window.addEventListener('afterprint', off);
    window.print();
  }
  function stExcel() {
    if (!window.XLSX) { needXlsx().then(stExcel, fail); return; }
    var X = S.stRep; if (!X) return;
    var st = S.settings, lat = C.getDigits() === 'latin';
    function tx(v) { return typeof v === 'string' && lat ? C.toLatin(v) : v; }
    var wb = XLSX.utils.book_new();
    X.tables.forEach(function (t) {
      var w = Math.max(t.head.length, 2);
      function line(s) { var a = [tx(s)]; while (a.length < w) a.push(''); return a; }
      var rows = t.rows.map(function (r) {
        return r.map(function (v, i) {
          if (v === null || v === undefined) return '';
          if (typeof v === 'number') return t.fmt[i] === 'a' ? Math.round(v * 10) / 10 : Math.round(v * 100) / 100;
          return tx(v);
        });
      });
      var aoa = [line(st.school), line('مادة ' + st.subject + ' · الصف ' + st.grade + ' · ' + X.who), line(X.title + ' · ' + t.name + (t.ex ? ' · ' + X.exam : '') + ' · ' + S.year), line(''), t.head.map(tx)]
        .concat(rows.length ? rows : [line(t.empty)]).concat([line(''), (function () { var a = line(st.teacher); a[w - 1] = 'التوقيع:'; return a; })()]);
      var ws = XLSX.utils.aoa_to_sheet(aoa);
      ws['!merges'] = [0, 1, 2].map(function (r) { return { s: { r: r, c: 0 }, e: { r: r, c: w - 1 } }; });
      ws['!cols'] = t.head.map(function (h, i) { return { wch: t.cols ? t.cols[i] : Math.max(12, String(h).length + 4) }; });
      ws['!views'] = [{ RTL: true }];
      XLSX.utils.book_append_sheet(wb, ws, t.sheet);
    });
    wb.Workbook = { Views: [{ RTL: true }] };
    var name = 'إحصائيات_' + (S.stuAll ? 'الصف_كله' : 'شعبة_' + S.sec) + '_' + C.toLatin(X.exam).replace(/\s+/g, '_') + '_' + C.toLatin(S.year) + '.xlsx';
    try { XLSX.writeFile(wb, name); toast('صُدِّر الملف ' + name); }
    catch (er) { toast('تعذّر تنزيل الملف في هذا المتصفح', true); }
  }
  /* خط تطور المعدل: يُقاس عرض المكان ويُرسم بنفس العرض حتى تبقى الكتابة بحجمها الطبيعي */
  function drawTrend() {
    var box = $('#trend'); if (!box || !S.stTrend) return;
    var t = S.stTrend, W = Math.max(280, box.clientWidth || 600), Hh = 230, pl = 30, pr = 40, pt = 18, pb = 44;
    var iw = W - pl - pr, ih = Hh - pt - pb, n = t.length;
    function X(i) { return W - pr - (n > 1 ? i * iw / (n - 1) : iw / 2); } /* من اليمين إلى اليسار */
    function Y(val) { return pt + ih - val * ih / 100; }
    var g = '';
    [0, 25, 50, 75, 100].forEach(function (y) {
      g += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + Y(y) + '" y2="' + Y(y) + '" class="gl"/><text x="' + (W - 4) + '" y="' + (Y(y) + 4) + '" class="ax" text-anchor="start">' + H(y) + '</text>';
    });
    g += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + Y(50) + '" y2="' + Y(50) + '" class="ref"/><text x="' + (pl - 24) + '" y="' + (Y(50) - 6) + '" class="ax" text-anchor="end">حد النجاح ' + H(50) + '</text>';
    var path = '', pts = '', last = -1;
    t.forEach(function (p, i) {
      var lab = ST_KEYS.filter(function (x) { return x[0] === p.k; })[0];
      g += '<text x="' + X(i) + '" y="' + (Hh - pb + 18) + '" class="ax" text-anchor="middle">' + lab[2] + '</text>' + (lab[3] ? '<text x="' + X(i) + '" y="' + (Hh - pb + 34) + '" class="ax2" text-anchor="middle">' + lab[3] + '</text>' : '');
      if (p.avg === null) return;
      path += (i - 1 === last && last >= 0 ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(p.avg).toFixed(1);
      last = i;
      var tip = stName(p.k) + ': المعدل ' + f1d(p.avg) + ' · ' + H(p.n) + ' طالبة';
      pts += '<g data-tip="' + esc(tip) + '" tabindex="0"><circle cx="' + X(i) + '" cy="' + Y(p.avg) + '" r="14" class="hit"/><circle cx="' + X(i) + '" cy="' + Y(p.avg) + '" r="5" class="pt' + (p.avg < 50 ? ' fl' : '') + '"/></g>';
    });
    var endLbl = '';
    if (last >= 0) endLbl = '<text x="' + X(last) + '" y="' + (Y(t[last].avg) - 12) + '" class="vl" text-anchor="middle">' + f1d(t[last].avg) + '</text>';
    box.innerHTML = last < 0 ? '<p class="muted stnone">لا توجد درجات بعد.</p>' :
      '<svg width="' + W + '" height="' + Hh + '" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="تطور المعدل عبر امتحانات السنة">' + g + '<path d="' + path + '" class="ln"/>' + pts + endLbl + '</svg>';
  }
  var trT;
  window.addEventListener('resize', function () { if (S.view !== 'stats') return; clearTimeout(trT); trT = setTimeout(drawTrend, 150); });
  /* تلميح عند المرور أو اللمس */
  (function () {
    var tip = null;
    function show(el) {
      if (!tip) { tip = document.createElement('div'); tip.className = 'sttip'; tip.setAttribute('role', 'tooltip'); document.body.appendChild(tip); }
      tip.textContent = el.getAttribute('data-tip'); tip.classList.add('on');
      var r = el.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
      var x = Math.min(window.innerWidth - tw - 8, Math.max(8, r.left + r.width / 2 - tw / 2)), y = r.top - th - 8;
      if (y < 8) y = r.bottom + 8;
      tip.style.left = x + 'px'; tip.style.top = y + 'px';
    }
    function hide() { if (tip) tip.classList.remove('on'); }
    document.addEventListener('pointerover', function (e) { var el = e.target.closest && e.target.closest('#v-stats [data-tip]'); if (el && e.pointerType === 'mouse') show(el); });
    document.addEventListener('pointerout', function (e) { if (e.pointerType === 'mouse' && e.target.closest && e.target.closest('#v-stats [data-tip]')) hide(); });
    document.addEventListener('click', function (e) { var el = e.target.closest && e.target.closest('#v-stats [data-tip]'); if (el) show(el); else hide(); });
    document.addEventListener('focusin', function (e) { var el = e.target.closest && e.target.closest('#v-stats [data-tip]'); if (el) show(el); });
    document.addEventListener('focusout', hide);
    window.addEventListener('scroll', hide, { passive: true });
  })();

  /* ===== التقارير ===== */
  function rReports() {
    var v = $('#v-reports');
    if (!S.years.length) { noYear(v); return; }
    var tabs = [];
    C.EXAMS.forEach(function (e) {
      tabs.push([e.key, e.short]);
      if (e.key === 'x1') tabs.push(['f1', 'معدل الفصل ١']);
      if (e.key === 'x2') tabs.push(['f2', 'معدل الفصل ٢']);
    });
    tabs.push(['final', 'النتائج النهائية']);
    v.innerHTML = '<header class="top"><h1>التقارير</h1>' + yearPill() + '<div class="hbtns"><button class="btn" id="printBtn" type="button">' + icon('print') + ' طباعة / حفظ PDF</button><button class="btn ghost" id="xlsBtn" type="button">' + icon('xls') + ' تصدير Excel</button></div></header>' +
      secBtns() + '<div class="exams" id="rexams" style="margin-top:12px">' + tabs.map(function (t) { return '<button type="button" data-rx="' + t[0] + '" class="' + (t[0] === S.rexam ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<div class="paper" id="paper">' + paper() + '</div>';
    showTab($('#rexams'));
    $('#rexams').addEventListener('click', function (e) { var b = e.target.closest('[data-rx]'); if (!b) return; S.rexam = b.dataset.rx; rReports(); });
    $('#printBtn').addEventListener('click', function () { document.body.classList.remove('pr-stats'); window.print(); });
    $('#xlsBtn').addEventListener('click', exportXlsx);
  }

  /* تصدير التقرير المعروض كملف Excel (الأرقام تُخزَّن أرقاماً عادية) */
  function exportXlsx() {
    if (!window.XLSX) { needXlsx().then(exportXlsx, fail); return; }
    var R = S.xrep;
    if (!R || !R.rows.length) { toast('لا توجد طالبات فعّالات في هذه الشعبة', true); return; }
    var st = S.settings, w = R.head.length;
    function line(t) { var a = [t]; while (a.length < w) a.push(''); return a; }
    var aoa = [line(st.school), line('مادة ' + st.subject + ' · الصف ' + st.grade + ' · شعبة ' + S.sec), line(R.title + ' · ' + H(S.year)), line(''), R.head]
      .concat(R.rows).concat([line('')]).concat(R.sums.map(function (x) { var a = [x[0], x[1]]; while (a.length < w) a.push(''); return a; }))
      .concat([line(''), (function () { var a = line(st.teacher); a[w - 1] = 'التوقيع:'; return a; })()]);
    var ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!merges'] = [0, 1, 2].map(function (r) { return { s: { r: r, c: 0 }, e: { r: r, c: w - 1 } }; });
    ws['!cols'] = R.head.map(function (h, i) { return { wch: i === 0 ? 5 : i === 1 ? 34 : Math.max(10, String(h).length + 3) }; });
    ws['!views'] = [{ RTL: true }];
    var wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'شعبة ' + S.sec);
    wb.Workbook = { Views: [{ RTL: true }] };
    var ex = S.rexam === 'final' ? 'النتائج_النهائية' : SEM_NAME[S.rexam] ? SEM_NAME[S.rexam].replace(/\s+/g, '_') : C.toLatin(C.exam(S.rexam).short).replace(/ (\d)/g, '$1').replace(/\s+/g, '_');
    var name = 'درجات_شعبة_' + S.sec + '_' + ex + '_' + C.toLatin(S.year) + '.xlsx';
    try { XLSX.writeFile(wb, name); toast('صُدِّر الملف ' + name); }
    catch (er) { toast('تعذّر تنزيل الملف في هذا المتصفح', true); }
  }
  function pfl(x) { return C.isFail(x) ? '<span class="fl">' + F(x) + '</span>' : F(x); }
  var SEM_NAME = { f1: 'نتيجة الفصل الأول', f2: 'نتيجة الفصل الثاني' };
  function paper() {
    var list = activeIn(S.sec), st = S.settings;
    var isFinal = S.rexam === 'final', isSem = SEM_NAME[S.rexam];
    var title = isFinal ? 'النتائج النهائية' : isSem || C.exam(S.rexam).name;
    var head = '<h2>' + esc(st.school) + '</h2><div class="meta">مادة ' + esc(st.subject) + ' · الصف ' + esc(st.grade) + ' · <b>شعبة ' + S.sec + '</b><br>' + title + ' · ' + E(S.year) + '</div>';
    var sign = '<div class="sign"><span>' + esc(st.teacher) + '</span><span>التوقيع: ..............</span></div>';
    if (!list.length) return head + '<p class="empty-p">لا توجد طالبات فعّالات في هذه الشعبة.</p>' + sign;
    var body, sum, X = { title: title, head: [], rows: [], sums: [] };
    S.xrep = X;
    function num(x) { return C.isNum(x) ? Math.round(x * 100) / 100 : ''; }
    if (isSem) {
      var sn = S.rexam === 'f2' ? 2 : 1, sp = 0, sf = 0, si = 0, sx = 0;
      X.head = ['ت', 'اسم الطالبة', 'الشهر الأول', 'الشهر الثاني', 'الدفتر والمشاركة', 'المعدل'];
      body = '<table class="tight"><thead><tr>' + X.head.map(function (h, i) { return '<th' + (i === 1 ? ' class="nm"' : '') + '>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + list.map(function (s, i) {
        var q = C.semesterParts(S.grades[s.id], sn), d = function (x) { return C.isNum(x) ? pfl(x) : '—'; };
        if (!C.isNum(q.avg)) si++; else if (q.avg < 50) sf++; else sp++;
        if (q.up) sx++;
        X.rows.push([i + 1, s.name, num(q.a), num(q.b), num(q.w), num(q.avg)]);
        return '<tr><td>' + H(i + 1) + '</td><td class="nm">' + esc(s.name) + '</td><td>' + d(q.a) + (q.up === 'a' ? ' *' : '') + '</td><td>' + d(q.b) + (q.up === 'b' ? ' *' : '') + '</td><td>' + d(q.w) + '</td><td>' + d(q.avg) + '</td></tr>';
      }).join('') + '</tbody></table>';
      X.sums = [['عدد الطالبات', list.length], ['الناجحات', sp], ['الراسبات', sf]].concat(si ? [['غير مكتملة', si]] : []);
      sum = '<span>عدد الطالبات: ' + H(list.length) + '</span><span>الناجحات: ' + H(sp) + '</span><span>الراسبات: ' + H(sf) + '</span>' + (si ? '<span>غير مكتملة: ' + H(si) + '</span>' : '') +
        '<span style="flex-basis:100%;text-align:center">المعدل = (الشهر الأول + الشهر الثاني + الدفتر والمشاركة) ÷ ٣' + (sx ? '<br>* احتُسب النظري الثالث بدل النظري الأقل' : '') + '</span>';
    } else if (!isFinal && C.exam(S.rexam).work) {
      var ew = C.exam(S.rexam), wi = 0;
      X.head = ['ت', 'اسم الطالبة'].concat(ew.parts.map(function (p) { return p.label + ' ' + C.WORK_MONTHS[p.mon]; })).concat(['المجموع']);
      body = '<table class="tight"><thead><tr><th rowspan="2">ت</th><th class="nm" rowspan="2">اسم الطالبة</th>' + C.WORK_MONTHS.map(function (m) { return '<th colspan="2">' + m + '</th>'; }).join('') + '<th rowspan="2">المجموع</th></tr><tr>' + ew.parts.map(function (p) { return '<th>' + p.label + '</th>'; }).join('') + '</tr></thead><tbody>' + list.map(function (s, i) {
        var rec = (S.grades[s.id] || {})[ew.key], t = C.examTotal(ew.key, rec);
        if (t === null) wi++;
        X.rows.push([i + 1, s.name].concat(ew.parts.map(function (p) { return rec ? num(rec[p.k]) : ''; })).concat([t === null ? (rec ? 'غير مكتمل' : '') : num(t)]));
        return '<tr><td>' + H(i + 1) + '</td><td class="nm">' + esc(s.name) + '</td>' + ew.parts.map(function (p) { return '<td>' + (rec && C.isNum(rec[p.k]) ? F(rec[p.k]) : '—') + '</td>'; }).join('') + '<td>' + (t === null ? (rec ? '<span class="pw">غير مكتمل</span>' : '—') : pfl(t)) + '</td></tr>';
      }).join('') + '</tbody></table>';
      X.sums = [['عدد الطالبات', list.length], ['غير مكتملة', wi]];
      sum = '<span>عدد الطالبات: ' + H(list.length) + '</span>' + (wi ? '<span>غير مكتملة: ' + H(wi) + '</span>' : '');
    } else if (!isFinal && C.exam(S.rexam).opt) {
      var e3 = C.exam(S.rexam), upN = 0;
      list = list.filter(function (s) { return C.theory((S.grades[s.id] || {})[e3.key]) !== null; });
      if (!list.length) return head + '<p class="empty-p">لا توجد درجات امتحان ثالث في هذه الشعبة.</p>' + sign;
      X.head = ['ت', 'اسم الطالبة', 'نظري الشهر الأول', 'نظري الشهر الثاني', 'النظري الثالث', 'معدل أعلى امتحانين'];
      body = '<table><thead><tr>' + X.head.map(function (h, i) { return '<th' + (i === 1 ? ' class="nm"' : '') + '>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + list.map(function (s, i) {
        var g = S.grades[s.id], a = C.theory(g[e3.sem[0]]), b = C.theory(g[e3.sem[1]]), x = C.theory(g[e3.key]), t = C.bestTheory(a, b, x);
        if (t.drop === 'a' || t.drop === 'b') upN++;
        X.rows.push([i + 1, s.name, num(a), num(b), num(x), num(t.avg)]);
        var c3 = function (v, k) { return '<td>' + (v === null ? '—' : t.drop === k ? '<s>' + F(v) + '</s>' : F(v)) + '</td>'; };
        return '<tr><td>' + H(i + 1) + '</td><td class="nm">' + esc(s.name) + '</td>' + c3(a, 'a') + c3(b, 'b') + c3(x, 'x') + '<td>' + (t.avg === null ? '—' : F(t.avg)) + '</td></tr>';
      }).join('') + '</tbody></table>';
      X.sums = [['الممتحنات', list.length], ['تحسّن معدلهن', upN]];
      sum = '<span>الممتحنات: ' + H(list.length) + '</span><span>تحسّن معدلهن: ' + H(upN) + '</span><span>الدرجات من ' + H(60) + '، والمشطوبة متروكة</span>';
    } else if (!isFinal) {
      var ex = C.exam(S.rexam), pass = 0, failN = 0, pp = 0, ab = 0, inc = 0;
      body = '<table><thead><tr><th>ت</th><th class="nm">اسم الطالبة</th>' + ex.parts.map(function (p) { return '<th>' + p.label + '</th>'; }).join('') + '<th>المجموع</th></tr></thead><tbody>' +
        list.map(function (s, i) {
          var rec = (S.grades[s.id] || {})[ex.key], t = C.examTotal(ex.key, rec);
          if (t === null) inc++; else if (t < 50) failN++; else pass++;
          if (C.waitingPostponed(ex.key, rec)) pp++;
          if (rec && ex.parts.some(function (p) { return p.status && rec[p.k + 's'] === 'a'; })) ab++;
          X.rows.push([i + 1, s.name].concat(ex.parts.map(function (p) {
            if (!rec) return '';
            var stt = p.status ? rec[p.k + 's'] : 'h', val = rec[p.k];
            if (stt === 'a') return 'غائبة';
            if (stt === 'p' && !C.isNum(val)) return 'مؤجلة';
            return num(val);
          })).concat([t === null ? (rec ? 'غير مكتمل' : '') : num(t)]));
          var cells = ex.parts.map(function (p) {
            if (!rec) return '<td>—</td>';
            var stt = p.status ? rec[p.k + 's'] : 'h', val = rec[p.k];
            if (stt === 'a') return '<td><span class="pa">غائبة</span></td>';
            if (stt === 'p' && !C.isNum(val)) return '<td><span class="pw">مؤجلة</span></td>';
            return '<td>' + (C.isNum(val) ? F(val) : '—') + (stt === 'p' ? '<span class="later">بعد التأجيل</span>' : '') + '</td>';
          }).join('');
          return '<tr><td>' + H(i + 1) + '</td><td class="nm">' + esc(s.name) + '</td>' + cells + '<td>' + (t === null ? (rec ? '<span class="pw">غير مكتمل</span>' : '—') : pfl(t)) + '</td></tr>';
        }).join('') + '</tbody></table>';
      X.head = ['ت', 'اسم الطالبة'].concat(ex.parts.map(function (p) { return p.label; })).concat(['المجموع']);
      X.sums = [['عدد الطالبات', list.length], ['الناجحات', pass], ['الراسبات', failN], ['المؤجلات', pp], ['الغائبات', ab]].concat(inc - pp > 0 ? [['غير مكتملة', inc]] : []);
      sum = '<span>عدد الطالبات: ' + H(list.length) + '</span><span>الناجحات: ' + H(pass) + '</span><span>الراسبات: ' + H(failN) + '</span><span>المؤجلات: ' + H(pp) + '</span><span>الغائبات: ' + H(ab) + '</span>' + (inc - pp > 0 ? '<span>غير مكتملة: ' + H(inc) + '</span>' : '');
    } else {
      var c = cfg(S.sec), showCurve = c.curve > 0, showRound = c.round !== 'none', ps = 0, fs = 0, ic = 0;
      body = '<table><thead><tr><th>ت</th><th class="nm">اسم الطالبة</th><th>الفصل الأول</th><th>نصف السنة</th><th>الفصل الثاني</th><th>السعي</th><th>النهائي</th>' + (showCurve ? '<th>بعد الكيرف</th>' : '') + '<th>الدرجة النهائية</th>' + (showRound ? '<th>بعد التقريب</th>' : '') + '</tr></thead><tbody>' +
        list.map(function (s, i) {
          var r = result(s), fin = showRound ? r.finalRounded : r.final;
          if (!C.isNum(fin)) ic++; else if (fin < 50) fs++; else ps++;
          var d = function (x) { return C.isNum(x) ? pfl(x) : '—'; };
          X.rows.push([i + 1, s.name, num(r.f1), num(r.mid), num(r.f2), num(r.sai), num(r.fin)].concat(showCurve ? [r.curved ? num(r.finCurved) : ''] : []).concat([num(r.final)]).concat(showRound ? [num(r.finalRounded)] : []));
          return '<tr><td>' + H(i + 1) + '</td><td class="nm">' + esc(s.name) + '</td><td>' + d(r.f1) + '</td><td>' + d(r.mid) + '</td><td>' + d(r.f2) + '</td><td>' + d(r.sai) + '</td><td>' + d(r.fin) + '</td>' +
            (showCurve ? '<td>' + (r.curved ? d(r.finCurved) : '—') + '</td>' : '') + '<td>' + d(r.final) + '</td>' + (showRound ? '<td>' + d(r.finalRounded) + '</td>' : '') + '</tr>';
        }).join('') + '</tbody></table>';
      X.head = ['ت', 'اسم الطالبة', 'الفصل الأول', 'نصف السنة', 'الفصل الثاني', 'السعي', 'النهائي'].concat(showCurve ? ['بعد الكيرف'] : []).concat(['الدرجة النهائية']).concat(showRound ? ['بعد التقريب'] : []);
      X.sums = [['عدد الطالبات', list.length], ['الناجحات', ps], ['الراسبات', fs]].concat(ic ? [['غير مكتملة', ic]] : []).concat(showCurve ? [['الكيرف', c.curve + ' على ' + (c.curveWho === 'all' ? 'الجميع' : 'الراسبات')]] : []);
      sum = '<span>عدد الطالبات: ' + H(list.length) + '</span><span>الناجحات: ' + H(ps) + '</span><span>الراسبات: ' + H(fs) + '</span>' + (ic ? '<span>غير مكتملة: ' + H(ic) + '</span>' : '') +
        (showCurve ? '<span>كيرف ' + F(c.curve) + ' على ' + (c.curveWho === 'all' ? 'الجميع' : 'الراسبات') + '</span>' : '');
    }
    return head + body + '<div class="sum">' + sum + '</div>' + sign;
  }

  /* ===== الإعدادات ===== */
  function rSettings() {
    var v = $('#v-settings'), st = S.settings;
    v.style.setProperty('--accent', 'var(--A)');
    v.style.setProperty('--tint', SEC_TINT['أ']);
    function head(ic, t, hint, msg) {
      return '<div class="sc-h"><span class="sc-ic">' + icon(ic) + '</span><div><h2>' + t + '</h2><p>' + hint + '</p></div></div>' + (msg ? '<div class="settings-msg" id="' + msg + '"></div>' : '');
    }
    v.innerHTML = '<header class="top"><h1>الإعدادات</h1></header><div class="setg">' +
      '<form class="sc" id="pinForm" autocomplete="off">' + head('lock', 'تغيير الرمز', 'رمز من ٤ أرقام يُطلب عند كل دخول', 'pinMsg') +
      ['الرمز الحالي', 'الرمز الجديد', 'تأكيد الرمز الجديد'].map(function (l, i) { return '<label class="sf">' + l + '<input name="p' + i + '" inputmode="numeric" maxlength="4" type="password" autocomplete="off" placeholder="••••"></label>'; }).join('') +
      '<button class="btn wide" type="submit">حفظ الرمز</button></form>' +
      '<form class="sc" id="infoForm">' + head('reports', 'بيانات التقارير', 'تظهر في رأس التقرير وأسفله', 'infoMsg') +
      '<label class="sf">اسم المدرسة<input name="school" value="' + esc(st.school) + '"></label>' +
      '<label class="sf">اسم المدرّسة<input name="teacher" value="' + esc(st.teacher) + '"></label>' +
      '<button class="btn wide" type="submit">حفظ البيانات</button></form>' +
      '<div class="sc">' + head('digits', 'الأرقام', 'طريقة كتابة الأرقام في كل الصفحات والتقارير', 'digMsg') +
      '<div class="seg big nodig" id="digSeg"><button type="button" data-d="hindi" class="' + (C.getDigits() === 'hindi' ? 'on' : '') + '">هندية ٠١٢٣</button><button type="button" data-d="latin" class="' + (C.getDigits() === 'latin' ? 'on' : '') + '">عربية 0123</button></div></div>' +
      '<div class="sc">' + head('logout', 'تسجيل الخروج', 'يُطلب الرمز مرة أخرى عند الدخول') +
      '<button class="btn ghost wide" id="logoutBtn" type="button">خروج</button></div>' +
      '</div>';
    var pf = $('#pinForm');
    $$('input', pf).forEach(function (i) { i.addEventListener('input', function () { i.value = H(C.toLatin(i.value).replace(/\D/g, '')); }); });
    pf.addEventListener('submit', function (e) {
      e.preventDefault();
      var a = C.toLatin($('[name=p0]', pf).value), b = C.toLatin($('[name=p1]', pf).value), c = C.toLatin($('[name=p2]', pf).value), m = $('#pinMsg');
      function say(t, ok) { m.textContent = t; m.className = 'settings-msg ' + (ok ? 'ok' : 'no'); }
      if (a !== S.pin) return say('الرمز الحالي غير صحيح');
      if (!/^\d{4}$/.test(b)) return say('الرمز الجديد ٤ أرقام');
      if (b !== c) return say('الرمز الجديد وتأكيده غير متطابقين');
      call('changePin', { newPin: b }, $('button', pf)).then(function () {
        S.pin = b; API.setPin(b); try { sessionStorage.setItem('tadmur-pin', b); } catch (er) {}
        pf.reset(); say('تغيّر الرمز. استعمليه في الدخول القادم.', true);
      }).catch(function (er) { say(er.message); });
    });
    var inf = $('#infoForm');
    inf.addEventListener('submit', function (e) {
      e.preventDefault();
      var m = $('#infoMsg');
      call('saveSettings', { school: $('[name=school]', inf).value, teacher: $('[name=teacher]', inf).value }, $('button', inf)).then(function () {
        S.settings.school = C.normName($('[name=school]', inf).value); S.settings.teacher = C.normName($('[name=teacher]', inf).value);
        $('#brandSchool').textContent = S.settings.school;
        m.textContent = 'حُفظت البيانات'; m.className = 'settings-msg ok';
      }).catch(function (er) { m.textContent = er.message; m.className = 'settings-msg no'; });
    });
    $('#digSeg').addEventListener('click', function (e) {
      var b = e.target.closest('[data-d]'); if (!b || b.classList.contains('on')) return;
      var d = b.dataset.d, m = $('#digMsg');
      call('saveDigits', { digits: d }, b).then(function () {
        S.settings.digits = d === 'latin' ? 'عربية' : 'هندية';
        applyDigits(d, true);
        render();
        $('#digMsg').textContent = 'حُفظ نوع الأرقام'; $('#digMsg').className = 'settings-msg ok';
      }).catch(function (er) { m.textContent = er.message; m.className = 'settings-msg no'; });
    });
    $('#logoutBtn').addEventListener('click', function () { if (leaveOk()) logout(); });
  }

  /* ===== نوع الأرقام: هندية أو عربية =====
     الدوال H و F تكتب الأرقام حسب الاختيار، وهذا المراقب يحوّل الأرقام الثابتة في النصوص */
  var digObs = null;
  function convNode(root, fn) {
    if (root.nodeType === 3) {
      var p = root.parentNode;
      if (p && !(p.closest && p.closest('.nodig, script, style'))) { var t = fn(root.nodeValue); if (t !== root.nodeValue) root.nodeValue = t; }
      return;
    }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1 && root.closest('.nodig, script, style')) return;
    var w = document.createTreeWalker(root, 4, null), n, list = [];
    while ((n = w.nextNode())) list.push(n);
    list.forEach(function (x) { convNode(x, fn); });
    var els = root.nodeType === 1 ? [root].concat([].slice.call(root.querySelectorAll('input, textarea'))) : [].slice.call(root.querySelectorAll('input, textarea'));
    els.forEach(function (el) {
      if (!el.matches || !el.matches('input, textarea') || el.type === 'password' || el.type === 'file') return;
      if (el.placeholder) { var ph = fn(el.placeholder); if (ph !== el.placeholder) el.placeholder = ph; }
      if (el.value) { var v = fn(el.value); if (v !== el.value) el.value = v; }
    });
  }
  function toHindiText(s) { return String(s).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.charAt(+d); }); }
  function applyDigits(d, full) {
    var was = C.getDigits();
    d = C.setDigits(d);
    try { localStorage.setItem('tadmur-digits', d); } catch (e) {}
    document.documentElement.classList.toggle('dig-latin', d === 'latin');
    if (d === 'latin') {
      convNode(document.body, C.toWestern);
      if (!digObs && window.MutationObserver) {
        digObs = new MutationObserver(function (ms) {
          if (C.getDigits() !== 'latin') return;
          ms.forEach(function (m) {
            if (m.type === 'characterData') convNode(m.target, C.toWestern);
            else [].forEach.call(m.addedNodes, function (n) { convNode(n, C.toWestern); });
          });
        });
        digObs.observe(document.body, { childList: true, subtree: true, characterData: true });
      }
    } else if (was === 'latin' || full) {
      convNode(document.body, toHindiText);
    }
  }
  try { if (localStorage.getItem('tadmur-digits') === 'latin') applyDigits('latin'); } catch (e) {}

  /* ===== البدء ===== */
  initLogin();
  initNav();
  var saved = '';
  try { saved = sessionStorage.getItem('tadmur-pin') || ''; } catch (e) {}
  if (saved) {
    API.setPin(saved);
    lgWait(true);
    call('login').then(function (o) { S.pin = saved; return enterApp(o); }).then(function () { lgWait(false); }).catch(function (e) {
      lgWait(false);
      $('#lgErr').textContent = H(e.message);
      /* نمسح الجلسة فقط إذا تغيّر الرمز، أما انقطاع الإنترنت فيكفي معه تحديث الصفحة */
      if (e.code === 'PIN') { try { sessionStorage.removeItem('tadmur-pin'); } catch (er) {} }
    });
  } else API.warm();
  window.__app = { S: S, go: go };
})();
