/* حسابات نظام درجات الحاسوب — ثانوية تدمر للبنات
   الملف نفسه يعمل في المتصفح وفي Apps Script وفي Node (للاختبارات). */
var Calc = (function () {
  'use strict';

  var SECTIONS = ['أ', 'ب', 'ج'];
  /* رقم تقسيم الدرجات. الموقع والخادم يتأكدان أنهما على التقسيم نفسه */
  var SPLIT = 2;

  function monthParts() {
    return [
      { k: 't', label: 'نظري', max: 60, status: true },
      { k: 'p', label: 'عملي', max: 40, status: true }
    ];
  }
  /* المئة الثالثة للفصل: دفتر ٢٠ ومشاركة ٣٠ لكل شهر. mon: الشهر الذي يتبعه الجزء */
  var WORK_MONTHS = ['الشهر الأول', 'الشهر الثاني'];
  function workParts() {
    return [
      { k: 'd1', label: 'دفتر', max: 20, status: false, mon: 0 },
      { k: 's1', label: 'مشاركة', max: 30, status: false, mon: 0 },
      { k: 'd2', label: 'دفتر', max: 20, status: false, mon: 1 },
      { k: 's2', label: 'مشاركة', max: 30, status: false, mon: 1 }
    ];
  }
  function bigParts() {
    return [
      { k: 't', label: 'نظري', max: 60, status: true },
      { k: 'p', label: 'عملي', max: 40, status: true }
    ];
  }

  /* opt: امتحان نظري ثالث اختياري للفصل. يُحتسب أعلى امتحانين نظري من الثلاثة ويُترك الأقل.
     sem: شهرا الفصل اللذان يدخل معهما */
  function thirdParts() { return [{ k: 't', label: 'نظري', max: 60, status: false }]; }

  var EXAMS = [
    { key: 'm1', name: 'الفصل الأول · الشهر الأول', short: 'الفصل ١ الشهر ١', parts: monthParts() },
    { key: 'm2', name: 'الفصل الأول · الشهر الثاني', short: 'الفصل ١ الشهر ٢', parts: monthParts() },
    { key: 'w1', name: 'الفصل الأول · الدفتر والمشاركة', short: 'الفصل ١ الدفتر والمشاركة', parts: workParts(), work: true },
    { key: 'x1', name: 'الفصل الأول · الامتحان النظري الثالث', short: 'الفصل ١ الثالث', parts: thirdParts(), opt: true, sem: ['m1', 'm2'] },
    { key: 'mid', name: 'امتحان نصف السنة', short: 'نصف السنة', parts: bigParts() },
    { key: 'm3', name: 'الفصل الثاني · الشهر الأول', short: 'الفصل ٢ الشهر ١', parts: monthParts() },
    { key: 'm4', name: 'الفصل الثاني · الشهر الثاني', short: 'الفصل ٢ الشهر ٢', parts: monthParts() },
    { key: 'w2', name: 'الفصل الثاني · الدفتر والمشاركة', short: 'الفصل ٢ الدفتر والمشاركة', parts: workParts(), work: true },
    { key: 'x2', name: 'الفصل الثاني · الامتحان النظري الثالث', short: 'الفصل ٢ الثالث', parts: thirdParts(), opt: true, sem: ['m3', 'm4'] },
    { key: 'fin', name: 'الامتحان النهائي', short: 'النهائي', parts: bigParts() }
  ];

  var STATUS_WORD = { h: 'حاضرة', p: 'مؤجلة', a: 'غائبة' };

  function exam(key) {
    for (var i = 0; i < EXAMS.length; i++) if (EXAMS[i].key === key) return EXAMS[i];
    throw new Error('امتحان غير معروف: ' + key);
  }

  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  function present(v) { return v !== null && v !== undefined && v !== ''; }

  /* مجموع الامتحان، أو null إذا كان غير مكتمل */
  function examTotal(examKey, rec) {
    if (!rec) return null;
    var parts = exam(examKey).parts, sum = 0;
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      var st = p.status ? (rec[p.k + 's'] || 'h') : 'h';
      if (st === 'a') continue; // الجزء الغائب = صفر
      var v = rec[p.k];
      if (!present(v)) return null; // فارغ أو مؤجل لم تُدخل درجته
      v = Number(v);
      if (!isFinite(v)) return null;
      sum += v;
    }
    return round2(sum);
  }

  /* هل عند الطالبة جزء مؤجل (ممتحن بعده أو لا) */
  function hasPostponed(examKey, rec) {
    if (!rec) return false;
    return exam(examKey).parts.some(function (p) { return p.status && rec[p.k + 's'] === 'p'; });
  }
  function waitingPostponed(examKey, rec) {
    if (!rec) return false;
    return exam(examKey).parts.some(function (p) { return p.status && rec[p.k + 's'] === 'p' && !present(rec[p.k]); });
  }

  function round2(x) { return Math.round(x * 100 + 1e-9 * (x >= 0 ? 1 : -1)) / 100; }
  function roundHalfUp(x) { return Math.floor(x + 0.5 + 1e-9); }

  /* معدل الفصل = (الشهر الأول + الشهر الثاني + الدفتر والمشاركة) ÷ ٣ */
  function semester(a, b, w) { return isNum(a) && isNum(b) && isNum(w) ? round2((a + b + w) / 3) : null; }
  /* درجة النظري في امتحان: الغائبة صفر، والفارغة أو المؤجلة null */
  function theory(rec) {
    if (!rec) return null;
    if (rec.ts === 'a') return 0;
    return present(rec.t) && isFinite(Number(rec.t)) ? Number(rec.t) : null;
  }
  /* أعلى امتحانين من ثلاثة. drop: المتروك ('a' الشهر الأول، 'b' الشهر الثاني، 'x' الثالث)، avg: معدل المحتسب من ٦٠ */
  function bestTheory(a, b, x) {
    if (!isNum(a) || !isNum(b)) return { drop: null, avg: null };
    if (!isNum(x)) return { drop: null, avg: round2((a + b) / 2) };
    var drop = Math.min(a, b) >= x ? 'x' : a <= b ? 'a' : 'b';
    return { drop: drop, avg: round2((a + b + x - Math.min(a, b, x)) / 2) };
  }
  /* سجل شهر من التقسيم القديم (عملي من ٢٠ ونشاط من ٢٠) → السجل الجديد.
     الحالة تنتقل، ودرجة العملي القديمة تبقى للتذكير في po ولا تُحتسب. */
  function fromOld(rec) {
    var ps = rec.ps || 'h', o = { t: present(rec.t) ? rec.t : null, ts: rec.ts || 'h', p: ps === 'a' ? 0 : null, ps: ps };
    if (ps !== 'a' && present(rec.p)) o.po = rec.p;
    return o;
  }
  /* المئات الثلاث كما تُحتسب في المعدل. إذا كان النظري الثالث أعلى من أقل الشهرين يحل محله في مجموع ذلك الشهر.
     up: الشهر الذي ارتفع ('a' الأول، 'b' الثاني) أو null */
  function semesterParts(g, sem) {
    g = g || {};
    var k = sem === 2 ? ['m3', 'm4', 'w2', 'x2'] : ['m1', 'm2', 'w1', 'x1'];
    var a = examTotal(k[0], g[k[0]]), b = examTotal(k[1], g[k[1]]), w = examTotal(k[2], g[k[2]]);
    var ta = theory(g[k[0]]), tb = theory(g[k[1]]), x = theory(g[k[3]]), up = null;
    if (isNum(a) && isNum(b) && isNum(x)) {
      var d = bestTheory(ta, tb, x).drop;
      if (d === 'a') { a = round2(a - ta + x); up = 'a'; }
      if (d === 'b') { b = round2(b - tb + x); up = 'b'; }
    }
    return { a: a, b: b, w: w, up: up, avg: semester(a, b, w) };
  }
  function sai(f1, mid, f2) {
    return isNum(f1) && isNum(mid) && isNum(f2) ? roundHalfUp((f1 + mid + f2) / 3) : null;
  }
  function isFail(x) { return isNum(x) && x < 50; }
  function curve(fin, points, who) {
    if (!isNum(fin)) return null;
    points = Number(points) || 0;
    if (points <= 0) return fin;
    if (who !== 'all' && !isFail(fin)) return fin;
    return Math.min(100, round2(fin + points));
  }
  function finalGrade(s, finCurved) { return isNum(s) && isNum(finCurved) ? round2((s + finCurved) / 2) : null; }
  function applyRound(x, mode) {
    if (!isNum(x)) return null;
    if (mode === 'ceil') return Math.ceil(x - 1e-9);
    if (mode === 'floor') return Math.floor(x + 1e-9);
    return null;
  }

  /* نتيجة الطالبة كاملة. grades = {m1:rec, ...}, cfg = {curve, curveWho, round} */
  function studentResult(grades, cfg) {
    grades = grades || {}; cfg = cfg || {};
    var r = {};
    EXAMS.forEach(function (e) { r[e.key] = examTotal(e.key, grades[e.key]); });
    var s1 = semesterParts(grades, 1), s2 = semesterParts(grades, 2);
    r.f1 = s1.avg; r.f2 = s2.avg;
    r.f1up = isNum(r.f1) && !!s1.up; /* ارتفع بسبب الامتحان الثالث */
    r.f2up = isNum(r.f2) && !!s2.up;
    r.sai = sai(r.f1, r.mid, r.f2);
    r.finCurved = curve(r.fin, cfg.curve, cfg.curveWho);
    r.curved = isNum(r.fin) && r.finCurved !== r.fin;
    r.final = finalGrade(r.sai, r.finCurved);
    r.finalRounded = applyRound(r.final, cfg.round);
    return r;
  }

  /* ===== الأرقام الهندية ===== */
  var HD = '٠١٢٣٤٥٦٧٨٩';
  var PD = '۰۱۲۳۴۵۶۷۸۹';
  /* نوع الأرقام في العرض: هندية (٠-٩) أو عربية (0-9) */
  var DIG = 'hindi';
  function setDigits(m) { DIG = m === 'latin' ? 'latin' : 'hindi'; return DIG; }
  function getDigits() { return DIG; }
  function toWestern(s) {
    return String(s).replace(/[٠-٩]/g, function (d) { return String(HD.indexOf(d)); })
      .replace(/([0-9])٫(?=[0-9])/g, '$1.');
  }
  function toHindi(s) {
    if (DIG === 'latin') return toWestern(s);
    return String(s).replace(/[0-9]/g, function (d) { return HD.charAt(+d); })
      .replace(/([٠-٩])\.(?=[٠-٩])/g, '$1٫');
  }
  function toLatin(s) {
    return String(s == null ? '' : s)
      .replace(/[٠-٩]/g, function (d) { return String(HD.indexOf(d)); })
      .replace(/[۰-۹]/g, function (d) { return String(PD.indexOf(d)); })
      .replace(/[٫,،]/g, '.');
  }
  /* يرجع رقماً، أو null إذا فارغ، أو NaN إذا غير صالح */
  function parseNum(s) {
    var t = toLatin(s).replace(/\s+/g, '');
    if (t === '') return null;
    if (!/^\d+(\.\d+)?$|^\.\d+$/.test(t)) return NaN;
    return Number(t);
  }
  function fmt(n) {
    if (!isNum(n)) return '';
    var t = String(round2(n));
    return toHindi(t);
  }
  function validPart(v, max) {
    return isNum(v) && v >= 0 && v <= max && Math.abs(v * 2 - Math.round(v * 2)) < 1e-9;
  }

  /* ===== قراءة ملف الطالبات ===== */
  function normName(s) {
    return String(s == null ? '' : s)
      .replace(/[​-‏‪-‮ ]/g, ' ')
      .replace(/ـ/g, '')
      .replace(/\s+/g, ' ').trim();
  }
  /* للمقارنة فقط (اكتشاف التكرار) */
  function nameKey(s) {
    return normName(s).replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s/g, '');
  }
  function normSection(s) {
    var t = normName(s).replace(/^شعبة\s*/, '').replace(/[()]/g, '').trim();
    if (/^(أ|ا|إ|آ|a|A|1|١)$/.test(t)) return 'أ';
    if (/^(ب|b|B|2|٢)$/.test(t)) return 'ب';
    if (/^(ج|c|C|3|٣)$/.test(t)) return 'ج';
    return null;
  }
  function parseStudentRows(rows) {
    var out = { students: [], errors: [] };
    rows = rows || [];
    var h = -1, cName = -1, cSec = -1, cNote = -1, cStat = -1;
    for (var i = 0; i < Math.min(rows.length, 15); i++) {
      var row = (rows[i] || []).map(normName);
      var n = row.indexOf('اسم الطالبة'); if (n < 0) n = row.indexOf('الاسم');
      var s = row.indexOf('الشعبة');
      if (n >= 0 && s >= 0) { h = i; cName = n; cSec = s; cNote = row.indexOf('ملاحظة'); if (cNote < 0) cNote = row.indexOf('الملاحظة'); cStat = row.indexOf('الحالة'); break; }
    }
    if (h < 0) { out.errors.push({ row: 0, msg: 'لم أجد عمودي "اسم الطالبة" و"الشعبة" في الصف الأول من الملف' }); return out; }
    for (var r = h + 1; r < rows.length; r++) {
      var rw = rows[r] || [];
      var name = normName(rw[cName]);
      if (!name) continue;
      var sec = normSection(rw[cSec]);
      if (!sec) { out.errors.push({ row: r + 1, msg: 'شعبة غير معروفة للطالبة ' + name }); continue; }
      var stat = cStat >= 0 ? normName(rw[cStat]) : '';
      out.students.push({
        name: name,
        section: sec,
        active: !/غير/.test(stat),
        note: cNote >= 0 ? normName(rw[cNote]) : ''
      });
    }
    return out;
  }

  function passRate(values) {
    var total = 0, pass = 0;
    (values || []).forEach(function (v) { if (isNum(v)) { total++; if (v >= 50) pass++; } });
    return { pct: total ? Math.round(pass * 100 / total) : null, pass: pass, total: total };
  }

  return {
    SPLIT: SPLIT, fromOld: fromOld, SECTIONS: SECTIONS, EXAMS: EXAMS, STATUS_WORD: STATUS_WORD, exam: exam,
    examTotal: examTotal, hasPostponed: hasPostponed, waitingPostponed: waitingPostponed,
    round2: round2, roundHalfUp: roundHalfUp, semester: semester, semesterParts: semesterParts, WORK_MONTHS: WORK_MONTHS, theory: theory, bestTheory: bestTheory, sai: sai, isFail: isFail,
    curve: curve, finalGrade: finalGrade, applyRound: applyRound, studentResult: studentResult,
    toHindi: toHindi, toLatin: toLatin, toWestern: toWestern, setDigits: setDigits, getDigits: getDigits, parseNum: parseNum, fmt: fmt, validPart: validPart,
    normName: normName, nameKey: nameKey, normSection: normSection, parseStudentRows: parseStudentRows,
    passRate: passRate, isNum: isNum, present: present
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Calc;
