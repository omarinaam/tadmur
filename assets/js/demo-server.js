/* النسخة التجريبية: كود الخادم نفسه يعمل في المتصفح على أوراق محفوظة في localStorage. ملف مولَّد، لا تعدّليه. */
var DemoServer = (function () {
  var KEY = 'tadmur-demo-v1';
  var store = {};
  try { store = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { store = {}; }
  function Range(sh, r, c, nr, nc) { this.sh = sh; this.r = r; this.c = c; this.nr = nr; this.nc = nc; }
  Range.prototype.getValues = function () {
    var out = [];
    for (var i = 0; i < this.nr; i++) { var row = []; for (var j = 0; j < this.nc; j++) { var v = (this.sh.d[this.r - 1 + i] || [])[this.c - 1 + j]; row.push(v === undefined || v === null ? '' : v); } out.push(row); }
    return out;
  };
  Range.prototype.setValues = function (v) {
    for (var i = 0; i < this.nr; i++) { var ri = this.r - 1 + i; this.sh.d[ri] = this.sh.d[ri] || []; for (var j = 0; j < this.nc; j++) this.sh.d[ri][this.c - 1 + j] = v[i][j]; }
    return this;
  };
  Range.prototype.setValue = function (v) { return this.setValues([[v]]); };
  Range.prototype.setNumberFormat = Range.prototype.setBackground = Range.prototype.setFontColor = function () { return this; };
  function Sheet(d) { this.d = d; }
  Sheet.prototype.getLastRow = function () { var n = 0; this.d.forEach(function (r, i) { if (r && r.some(function (v) { return v !== '' && v != null; })) n = i + 1; }); return n; };
  Sheet.prototype.getLastColumn = function () { var n = 0; this.d.forEach(function (r) { (r || []).forEach(function (v, j) { if (v !== '' && v != null) n = Math.max(n, j + 1); }); }); return n; };
  Sheet.prototype.getRange = function (r, c, nr, nc) { return new Range(this, r, c, nr || 1, nc || 1); };
  Sheet.prototype.setFrozenRows = Sheet.prototype.setRightToLeft = Sheet.prototype.insertRowsAfter = Sheet.prototype.insertColumnsAfter = function () {};
  Sheet.prototype.getName = function () { return ''; };
  Sheet.prototype.getMaxRows = function () { return 100000; };
  Sheet.prototype.getMaxColumns = function () { return 200; };
  var ss = {
    getSheetByName: function (n) { return store[n] ? new Sheet(store[n]) : null; },
    insertSheet: function (n) { store[n] = []; return new Sheet(store[n]); }
  };
  var SpreadsheetApp = { getActiveSpreadsheet: function () { return ss; } };
  var ContentService = { MimeType: { JSON: 'json' }, createTextOutput: function (s) { return { s: s, setMimeType: function () { return this; } }; } };
  var LockService = { getScriptLock: function () { return { tryLock: function () { return true; }, waitLock: function () {}, releaseLock: function () {} }; } };
  var cache = {};
  var CacheService = { getScriptCache: function () { return { get: function (k) { return cache[k] || null; }, put: function (k, v) { cache[k] = v; }, remove: function (k) { delete cache[k]; } }; } };
  var Utilities = { formatDate: function (d) { return d.toISOString().slice(0, 10); } };
  /* ===================================================================
     نظام درجات الحاسوب — ثانوية تدمر للبنات
     الخادم (Google Apps Script). يُنشر كـ Web App ويستقبل طلبات الموقع.
     designed by OMAR INAAM
     =================================================================== */
  
  var SH = { settings: 'الإعدادات', years: 'السنوات', students: 'الطالبات', grades: 'الدرجات', sections: 'الشعب' };
  /* عدد الأعمدة النصية في بداية كل ورقة (حتى لا يحوّل Sheets السنة أو الاسم أو الرمز إلى رقم أو تاريخ) */
  var TEXT_COLS = { 'الإعدادات': 2, 'السنوات': 2, 'الطالبات': 6, 'الشعب': 2, 'الدرجات': 4 };
  
  var SETTING_ROWS = [
    ['pin', 'الرمز', '1234'],
    ['school', 'اسم المدرسة', 'ثانوية تدمر للبنات'],
    ['teacher', 'اسم المدرّسة', 'الست ايلاف هشام'],
    ['subject', 'المادة', 'الحاسوب'],
    ['grade', 'الصف', 'الثاني المتوسط'],
    ['currentYear', 'السنة الحالية', ''],
    ['digits', 'الأرقام', 'هندية']
  ];
  
  var ST_HEAD = ['المعرف', 'السنة', 'الشعبة', 'اسم الطالبة', 'الحالة', 'ملاحظة'];
  var YR_HEAD = ['السنة', 'تاريخ الإنشاء'];
  var SEC_HEAD = ['السنة', 'الشعبة', 'الكيرف', 'الكيرف على', 'التقريب'];
  var COMPUTED = [['f1', 'الفصل الأول'], ['f2', 'الفصل الثاني'], ['sai', 'السعي'], ['finCurved', 'النهائي بعد الكيرف'], ['final', 'الدرجة النهائية'], ['finalRounded', 'بعد التقريب']];
  var WORD_TO_ST = { 'حاضرة': 'h', 'مؤجلة': 'p', 'غائبة': 'a' };
  var WHO_WORD = { fail: 'الراسبات', all: 'الجميع' };
  var ROUND_WORD = { none: 'بدون', ceil: 'للأعلى', floor: 'للأدنى' };
  
  /* ترتيب أعمدة ورقة الدرجات */
  function gradeLayout_() {
    var head = ['المعرف', 'السنة', 'الشعبة', 'اسم الطالبة'];
    var map = {};
    Calc.EXAMS.forEach(function (e) {
      map[e.key] = {};
      e.parts.forEach(function (p) {
        map[e.key][p.k] = head.length; head.push(e.name + ' - ' + p.label);
        if (p.status) { map[e.key][p.k + 's'] = head.length; head.push(e.name + ' - حالة ' + p.label); }
      });
      map[e.key].total = head.length; head.push(e.name + ' - المجموع');
    });
    var comp = {};
    COMPUTED.forEach(function (c) { comp[c[0]] = head.length; head.push(c[1]); });
    return { head: head, map: map, comp: comp };
  }
  
  /* ===== نقاط الدخول ===== */
  function doGet() {
    return json_({ ok: true, msg: 'خادم نظام الدرجات يعمل. افتحي الموقع لاستخدامه.' });
  }
  
  function doPost(e) {
    var req;
    try { req = JSON.parse((e && e.postData && e.postData.contents) || '{}'); }
    catch (err) { return json_({ ok: false, error: 'طلب غير مفهوم' }); }
    try {
      return json_(handle_(req));
    } catch (err) {
      return json_({ ok: false, error: String(err && err.message || err), code: (err && err.code) || '' });
    }
  }
  
  function json_(o) {
    return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  }
  
  function handle_(req) {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    /* فحص الأوراق مرة كل ٦ ساعات فقط بدل كل طلب (للسرعة) */
    var cache = CacheService.getScriptCache();
    if (!cache.get('sheetsOk')) { ensureSheets_(ss); cache.put('sheetsOk', '1', 21600); }
    checkPin_(ss, req.pin);
    var a = req.action;
    var readOnly = { login: 1, load: 1 };
    if (readOnly[a]) return ACTIONS[a](ss, req);
    if (!ACTIONS[a]) throw new Error('عملية غير معروفة');
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(20000)) throw codeErr_('النظام مشغول بحفظ آخر. انتظري لحظات ثم أعيدي الحفظ.', 'BUSY');
    try { return ACTIONS[a](ss, req); }
    finally { lock.releaseLock(); }
  }
  
  /* ===== الرمز مع منع التخمين ===== */
  function checkPin_(ss, pin) {
    var cache = CacheService.getScriptCache();
    var fails = Number(cache.get('pinFails') || 0);
    if (fails >= 10) throw codeErr_('محاولات كثيرة خاطئة. انتظري ١٠ دقائق ثم حاولي مرة أخرى.', 'LOCK');
    var real = String(getSettings_(ss).pin);
    if (String(pin == null ? '' : pin) !== real) {
      cache.put('pinFails', String(fails + 1), 600);
      throw codeErr_('الرمز غير صحيح', 'PIN');
    }
  }
  function codeErr_(msg, code) { var e = new Error(msg); e.message = msg; e.code = code; return e; }
  
  /* ===== إنشاء الأوراق ===== */
  function setup() {
    ensureSheets_(SpreadsheetApp.getActiveSpreadsheet());
  }
  
  function ensureSheets_(ss) {
    var made = false;
    function sheet(name, head, textCols) {
      var sh = ss.getSheetByName(name);
      if (!sh) { sh = ss.insertSheet(name); made = true; }
      if (sh.getLastRow() === 0) {
        fit_(sh, 1, head.length);
        if (textCols) sh.getRange(1, 1, sh.getMaxRows(), textCols).setNumberFormat('@');
        put_(sh, 1, 1, [head]);
        try { sh.setFrozenRows(1); sh.setRightToLeft(true); sh.getRange(1, 1, 1, head.length).setBackground('#13306b').setFontColor('#ffffff'); } catch (e) {}
      }
      return sh;
    }
    var st = sheet(SH.settings, ['البند', 'القيمة'], 2);
    if (st.getLastRow() < 2) {
      put_(st, 2, 1, SETTING_ROWS.map(function (r) { return [r[1], r[2]]; }));
    }
    sheet(SH.years, YR_HEAD, 2);
    sheet(SH.students, ST_HEAD, 6);
    sheet(SH.sections, SEC_HEAD, 2);
    sheet(SH.grades, gradeLayout_().head, 4);
    return made;
  }
  
  /* ===== قراءة/كتابة مساعدة ===== */
  function rows_(sh) {
    var n = sh.getLastRow(), c = sh.getLastColumn();
    if (n < 2) return [];
    return sh.getRange(2, 1, n - 1, c).getValues();
  }
  /* الكتابة مع توسيع الورقة إذا لزم (الورقة الجديدة ١٠٠٠ صف و٢٦ عموداً فقط) */
  function fit_(sh, rows, cols) {
    var mr = sh.getMaxRows(), mc = sh.getMaxColumns();
    if (rows > mr) {
      var add = rows - mr + 200;
      sh.insertRowsAfter(mr, add);
      var tc = TEXT_COLS[sh.getName()];
      if (tc) sh.getRange(mr + 1, 1, add, tc).setNumberFormat('@');
    }
    if (cols > mc) sh.insertColumnsAfter(mc, cols - mc);
  }
  function put_(sh, r, c, values) {
    if (!values.length) return;
    fit_(sh, r + values.length - 1, c + values[0].length - 1);
    sh.getRange(r, c, values.length, values[0].length).setValues(values);
  }
  function str_(v) { return v == null ? '' : String(v).trim(); }
  
  function getSettings_(ss) {
    var sh = ss.getSheetByName(SH.settings);
    var vals = rows_(sh), byLabel = {};
    vals.forEach(function (r) { byLabel[str_(r[0])] = r[1]; });
    var o = {};
    SETTING_ROWS.forEach(function (d) { o[d[0]] = byLabel[d[1]] === undefined || byLabel[d[1]] === '' ? (d[0] === 'currentYear' ? '' : d[2]) : str_(byLabel[d[1]]); });
    return o;
  }
  function setSetting_(ss, key, value) {
    var def = SETTING_ROWS.filter(function (d) { return d[0] === key; })[0];
    var sh = ss.getSheetByName(SH.settings);
    var vals = rows_(sh);
    for (var i = 0; i < vals.length; i++) {
      if (str_(vals[i][0]) === def[1]) { put_(sh, i + 2, 2, [[String(value)]]); return; }
    }
    put_(sh, sh.getLastRow() + 1, 1, [[def[1], String(value)]]);
  }
  
  function years_(ss) {
    return rows_(ss.getSheetByName(SH.years)).map(function (r) { return str_(r[0]); }).filter(String).sort();
  }
  
  function sectionCfg_(ss, year) {
    var o = {};
    Calc.SECTIONS.forEach(function (s) { o[s] = { curve: 0, curveWho: 'fail', round: 'none' }; });
    rows_(ss.getSheetByName(SH.sections)).forEach(function (r) {
      if (str_(r[0]) !== year || !o[str_(r[1])]) return;
      o[str_(r[1])] = {
        curve: Number(r[2]) || 0,
        curveWho: str_(r[3]) === WHO_WORD.all ? 'all' : 'fail',
        round: str_(r[4]) === ROUND_WORD.ceil ? 'ceil' : str_(r[4]) === ROUND_WORD.floor ? 'floor' : 'none'
      };
    });
    return o;
  }
  
  function cellNum_(v) {
    if (v === '' || v == null) return null;
    var n = Number(v);
    return isFinite(n) ? n : null;
  }
  
  /* صف من ورقة الدرجات → {m1:{t,ts,...}, ...} */
  function rowToGrades_(row, L) {
    var g = {};
    Calc.EXAMS.forEach(function (e) {
      var rec = {}, any = false;
      e.parts.forEach(function (p) {
        var v = cellNum_(row[L.map[e.key][p.k]]);
        rec[p.k] = v; if (v !== null) any = true;
        if (p.status) {
          var w = str_(row[L.map[e.key][p.k + 's']]);
          rec[p.k + 's'] = WORD_TO_ST[w] || 'h';
          if (w) any = true;
        }
      });
      if (any) g[e.key] = rec;
    });
    return g;
  }
  
  function writeComputed_(row, L, cfg) {
    var res = Calc.studentResult(rowToGrades_(row, L), cfg);
    Calc.EXAMS.forEach(function (e) { row[L.map[e.key].total] = res[e.key] === null ? '' : res[e.key]; });
    COMPUTED.forEach(function (c) { row[L.comp[c[0]]] = res[c[0]] === null || res[c[0]] === undefined ? '' : res[c[0]]; });
  }
  
  function requireYear_(ss, year) {
    year = str_(year);
    if (years_(ss).indexOf(year) < 0) throw new Error('السنة الدراسية غير موجودة');
    return year;
  }
  function requireSection_(s) {
    if (Calc.SECTIONS.indexOf(s) < 0) throw new Error('شعبة غير معروفة');
    return s;
  }
  
  /* ===== العمليات ===== */
  var ACTIONS = {
    /* الدخول يعيد البيانات مباشرة بطلب واحد بدل طلبين */
    login: function (ss, req) {
      CacheService.getScriptCache().remove('pinFails');
      return ACTIONS.load(ss, req);
    },
  
    load: function (ss, req) {
      var settings = getSettings_(ss); delete settings.pin;
      var years = years_(ss);
      var year = str_(req.year) || settings.currentYear || years[years.length - 1] || '';
      if (year && years.indexOf(year) < 0) year = years[years.length - 1] || '';
      var students = [], grades = {};
      if (year) {
        rows_(ss.getSheetByName(SH.students)).forEach(function (r) {
          if (str_(r[1]) !== year) return;
          students.push({ id: str_(r[0]), section: str_(r[2]), name: str_(r[3]), active: str_(r[4]) !== 'غير فعالة', note: str_(r[5]) });
        });
        var L = gradeLayout_();
        rows_(ss.getSheetByName(SH.grades)).forEach(function (r) {
          if (str_(r[1]) === year) grades[str_(r[0])] = rowToGrades_(r, L);
        });
      }
      return { ok: true, settings: settings, years: years, year: year, students: students, grades: grades, sections: year ? sectionCfg_(ss, year) : {} };
    },
  
    createYear: function (ss, req) {
      var y = Calc.toLatin(str_(req.year));
      var m = /^(\d{4})-(\d{4})$/.exec(y);
      if (!m || Number(m[2]) !== Number(m[1]) + 1) throw new Error('اكتبي السنة بهذا الشكل: ٢٠٢٦-٢٠٢٧');
      if (years_(ss).indexOf(y) >= 0) throw new Error('هذه السنة موجودة من قبل');
      var sh = ss.getSheetByName(SH.years);
      put_(sh, sh.getLastRow() + 1, 1, [[y, Utilities.formatDate(new Date(), 'Asia/Baghdad', 'yyyy-MM-dd')]]);
      setSetting_(ss, 'currentYear', y);
      return { ok: true, year: y, years: years_(ss) };
    },
  
    importStudents: function (ss, req) {
      var year = requireYear_(ss, req.year);
      var list = req.students || [];
      if (!list.length) throw new Error('الملف لا يحتوي أسماء');
      var sh = ss.getSheetByName(SH.students);
      var existing = rows_(sh);
      var seen = {}, maxId = 0;
      existing.forEach(function (r) {
        maxId = Math.max(maxId, Number(r[0]) || 0);
        if (str_(r[1]) === year) seen[str_(r[2]) + '|' + Calc.nameKey(r[3])] = 1;
      });
      var add = [], skipped = [];
      list.forEach(function (s) {
        var name = Calc.normName(s.name), sec = Calc.normSection(s.section);
        if (!name || !sec) return;
        var k = sec + '|' + Calc.nameKey(name);
        if (seen[k]) { skipped.push(name + ' (' + sec + ')'); return; }
        seen[k] = 1;
        add.push([String(++maxId), year, sec, name, s.active === false ? 'غير فعالة' : 'فعالة', Calc.normName(s.note || '')]);
      });
      if (add.length) put_(sh, sh.getLastRow() + 1, 1, add);
      return { ok: true, added: add.length, skipped: skipped };
    },
  
    addStudent: function (ss, req) {
      var year = requireYear_(ss, req.year);
      var sec = requireSection_(req.section);
      var name = Calc.normName(req.name);
      if (!name) throw new Error('اكتبي اسم الطالبة');
      var r = ACTIONS.importStudents(ss, { year: year, students: [{ name: name, section: sec, note: req.note, active: true }] });
      if (!r.added) throw new Error('هذا الاسم موجود في الشعبة نفسها');
      var sh = ss.getSheetByName(SH.students);
      return { ok: true, id: str_(sh.getRange(sh.getLastRow(), 1, 1, 1).getValues()[0][0]) };
    },
  
    updateStudent: function (ss, req) {
      var sh = ss.getSheetByName(SH.students);
      var vals = rows_(sh), id = str_(req.id);
      for (var i = 0; i < vals.length; i++) {
        if (str_(vals[i][0]) !== id) continue;
        var r = vals[i].slice(0, ST_HEAD.length);
        if (req.name !== undefined) { var n = Calc.normName(req.name); if (!n) throw new Error('اكتبي اسم الطالبة'); r[3] = n; }
        if (req.section !== undefined) r[2] = requireSection_(req.section);
        if (req.active !== undefined) r[4] = req.active ? 'فعالة' : 'غير فعالة';
        if (req.note !== undefined) r[5] = Calc.normName(req.note);
        put_(sh, i + 2, 1, [r]);
        // تحديث الاسم والشعبة في ورقة الدرجات
        var gs = ss.getSheetByName(SH.grades), gv = rows_(gs);
        for (var j = 0; j < gv.length; j++) {
          if (str_(gv[j][0]) === id) { put_(gs, j + 2, 3, [[r[2], r[3]]]); break; }
        }
        if (req.section !== undefined) recompute_(ss, str_(r[1]), r[2]);
        return { ok: true };
      }
      throw new Error('الطالبة غير موجودة');
    },
  
    saveGrades: function (ss, req) {
      var year = requireYear_(ss, req.year);
      var ex = Calc.exam(req.exam);
      var L = gradeLayout_();
      var stud = {};
      rows_(ss.getSheetByName(SH.students)).forEach(function (r) { if (str_(r[1]) === year) stud[str_(r[0])] = r; });
      var gs = ss.getSheetByName(SH.grades);
      var all = rows_(gs).map(function (r) { while (r.length < L.head.length) r.push(''); return r.slice(0, L.head.length); });
      var idx = {};
      all.forEach(function (r, i) { if (str_(r[1]) === year) idx[str_(r[0])] = i; });
      var cfgs = sectionCfg_(ss, year);
      var saved = 0;
      (req.rows || []).forEach(function (row) {
        var id = str_(row.id), s = stud[id];
        if (!s) throw new Error('طالبة غير موجودة في هذه السنة');
        var vals = {};
        ex.parts.forEach(function (p) {
          var st = p.status ? (row[p.k + 's'] || 'h') : 'h';
          if (!Calc.STATUS_WORD[st]) throw new Error('حالة غير صحيحة');
          var v = row[p.k];
          if (st === 'a') v = 0;
          else if (v === null || v === undefined || v === '') v = '';
          else {
            v = Number(v);
            if (!Calc.validPart(v, p.max)) throw new Error('درجة غير صحيحة للطالبة ' + str_(s[3]) + ' في ' + p.label);
          }
          vals[p.k] = v;
          if (p.status) vals[p.k + 's'] = Calc.STATUS_WORD[st];
        });
        var i = idx[id];
        if (i === undefined) {
          var nr = []; for (var c = 0; c < L.head.length; c++) nr.push('');
          nr[0] = id; nr[1] = year; nr[2] = str_(s[2]); nr[3] = str_(s[3]);
          all.push(nr); i = idx[id] = all.length - 1;
        }
        var r = all[i];
        r[2] = str_(s[2]); r[3] = str_(s[3]);
        Object.keys(vals).forEach(function (k) { r[L.map[ex.key][k]] = vals[k]; });
        writeComputed_(r, L, cfgs[str_(s[2])]);
        saved++;
      });
      if (all.length) put_(gs, 2, 1, all);
      return { ok: true, saved: saved };
    },
  
    saveSection: function (ss, req) {
      var year = requireYear_(ss, req.year);
      var sec = requireSection_(req.section);
      var curve = Number(Calc.toLatin(req.curve == null ? 0 : req.curve)) || 0;
      if (curve < 0 || curve > 100) throw new Error('عدد درجات الكيرف بين ٠ و١٠٠');
      var who = req.curveWho === 'all' ? 'all' : 'fail';
      var round = ROUND_WORD[req.round] ? req.round : 'none';
      var sh = ss.getSheetByName(SH.sections), vals = rows_(sh);
      var line = [year, sec, curve, WHO_WORD[who], ROUND_WORD[round]];
      var done = false;
      for (var i = 0; i < vals.length; i++) {
        if (str_(vals[i][0]) === year && str_(vals[i][1]) === sec) { put_(sh, i + 2, 1, [line]); done = true; break; }
      }
      if (!done) put_(sh, sh.getLastRow() + 1, 1, [line]);
      recompute_(ss, year, sec);
      return { ok: true, sections: sectionCfg_(ss, year) };
    },
  
    saveSettings: function (ss, req) {
      var school = Calc.normName(req.school), teacher = Calc.normName(req.teacher);
      if (!school || !teacher) throw new Error('اكتبي اسم المدرسة واسم المدرّسة');
      if (school.length > 80 || teacher.length > 80) throw new Error('الاسم طويل جداً');
      setSetting_(ss, 'school', school);
      setSetting_(ss, 'teacher', teacher);
      return { ok: true };
    },
  
    saveDigits: function (ss, req) {
      var d = str_(req.digits);
      if (d !== 'hindi' && d !== 'latin') throw new Error('نوع الأرقام غير معروف');
      setSetting_(ss, 'digits', d === 'latin' ? 'عربية' : 'هندية');
      return { ok: true };
    },
  
    changePin: function (ss, req) {
      var p = Calc.toLatin(str_(req.newPin));
      if (!/^\d{4}$/.test(p)) throw new Error('الرمز الجديد ٤ أرقام');
      setSetting_(ss, 'pin', p);
      return { ok: true };
    },
  
    setYear: function (ss, req) {
      setSetting_(ss, 'currentYear', requireYear_(ss, req.year));
      return { ok: true };
    }
  };
  
  /* إعادة حساب الأعمدة المحسوبة لشعبة */
  function recompute_(ss, year, sec) {
    var L = gradeLayout_(), gs = ss.getSheetByName(SH.grades);
    var all = rows_(gs);
    if (!all.length) return;
    var cfg = sectionCfg_(ss, year)[sec];
    var changed = false;
    all = all.map(function (r) {
      while (r.length < L.head.length) r.push('');
      r = r.slice(0, L.head.length);
      if (str_(r[1]) === year && str_(r[2]) === sec) { writeComputed_(r, L, cfg); changed = true; }
      return r;
    });
    if (changed) put_(gs, 2, 1, all);
  }
  
  return {
    post: function (body) {
      var out = JSON.parse(doPost({ postData: { contents: body } }).s);
      try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {}
      return out;
    },
    reset: function () { store = {}; try { localStorage.removeItem(KEY); } catch (e) {} }
  };
})();
