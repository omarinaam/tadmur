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
  Sheet.prototype.getDataRange = function () { return new Range(this, 1, 1, Math.max(1, this.getLastRow()), Math.max(1, this.getLastColumn())); };
  Sheet.prototype.copyTo = function () { var d = JSON.parse(JSON.stringify(this.d)); return { setName: function (n) { store[n] = d; return this; } }; };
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
  var Utilities = { sleep: function () {}, formatDate: function (d) { return d.toISOString().slice(0, 10); } };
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
  
  var BACKUP = 'الدرجات قبل التقسيم الجديد';
  var OLD_P = ' (القديم من ٢٠)', OLD_A = ' (القديم)';
  
  /* ترتيب أعمدة ورقة الدرجات.
     الأعمدة الموجودة قبل التقسيم الجديد لا تتحرك: العملي من ٢٠ والنشاط يبقيان في مكانهما للرجوع إليهما ولا يُحسبان.
     العملي من ٤٠ والدفتر والمشاركة أعمدة جديدة في آخر الورقة. */
  function gradeLayout_() {
    var head = ['المعرف', 'السنة', 'الشعبة', 'اسم الطالبة'];
    var map = {}, old = {}, names = {};
    function add(h) { head.push(h); return head.length - 1; }
    Calc.EXAMS.forEach(function (e) {
      var m = map[e.key] = {};
      if (e.opt || e.work) return;
      m.t = add(e.name + ' - نظري'); m.ts = add(e.name + ' - حالة نظري');
      if (/^m/.test(e.key) && e.key !== 'mid') {
        var o = old[e.key] = {};
        o.p = add(e.name + ' - عملي' + OLD_P); names[o.p] = e.name + ' - عملي';
        o.ps = add(e.name + ' - حالة عملي' + OLD_P); names[o.ps] = e.name + ' - حالة عملي';
        o.a = add(e.name + ' - النشاط' + OLD_A); names[o.a] = e.name + ' - النشاط';
      } else { m.p = add(e.name + ' - عملي'); m.ps = add(e.name + ' - حالة عملي'); }
      m.total = add(e.name + ' - المجموع');
    });
    var comp = {};
    COMPUTED.forEach(function (c) { comp[c[0]] = add(c[1]); });
    Calc.EXAMS.forEach(function (e) { if (e.opt) map[e.key].t = add(e.name); });
    Object.keys(old).forEach(function (k) {
      var n = Calc.exam(k).name;
      map[k].p = add(n + ' - عملي من ٤٠'); map[k].ps = add(n + ' - حالة عملي من ٤٠');
    });
    Calc.EXAMS.forEach(function (e) {
      if (!e.work) return;
      e.parts.forEach(function (p) { map[e.key][p.k] = add(e.name + ' - ' + p.label + ' ' + Calc.WORK_MONTHS[p.mon]); });
      map[e.key].total = add(e.name + ' - المجموع');
    });
    /* old: أعمدة التقسيم القديم. names: عناوينها قبل التغيير */
    return { head: head, map: map, comp: comp, old: old, names: names };
  }
  
  /* ===== الانتقال إلى التقسيم الجديد =====
     يعمل مرة واحدة على ورقة فيها درجات من قبل: نسخة كاملة من الورقة أولاً، ثم الأعمدة الجديدة في آخرها.
     إذا انقطع في الوسط يُكمل في المرة التالية، ولا يستبدل النسخة المحفوظة. */
  function upgrade_(ss) {
    var gs = sheet_(ss, SH.grades), L = gradeLayout_(), n = gs.getLastColumn();
    if (n >= L.head.length) return false;
    /* عمود أضافه أحد بعد الأعمدة الأصلية: نتوقف قبل أن نكتب فوقه */
    var first = L.map.m1.p;
    if (n > first && gs.getDataRange().getValues().some(function (r) { return r.slice(first).some(function (v, i) { return str_(v) !== '' && str_(v) !== L.head[first + i]; }); })) {
      throw codeErr_('في ورقة «الدرجات» أعمدة مضافة بعد الأعمدة الأصلية. انقليها إلى ورقة أخرى ثم أعيدي المحاولة، حتى لا يُكتب فوقها.', 'SHEET');
    }
    if (gs.getLastRow() > 1 && !ss.getSheetByName(BACKUP)) gs.copyTo(ss).setName(BACKUP);
    fit_(gs, 1, L.head.length);
    /* الأعمدة المحسوبة أولاً، والعناوين في آخر خطوة لأنها علامة اكتمال الانتقال */
    var cfgs = {}, all = rows_(gs).map(function (r) {
      r = full_(r, L);
      var y = str_(r[1]), c = cfgs[y] = cfgs[y] || sectionCfg_(ss, y);
      writeComputed_(r, L, c[str_(r[2])]);
      return r;
    });
    if (all.length) put_(gs, 2, 1, all);
    var was = gs.getRange(1, 1, 1, L.head.length).getValues()[0];
    put_(gs, 1, 1, [L.head.map(function (h, i) { return str_(was[i]) === '' || str_(was[i]) === L.names[i] ? h : was[i]; })]);
    try { gs.getRange(1, 1, 1, L.head.length).setBackground('#13306b').setFontColor('#ffffff'); } catch (e) {}
    return true;
  }
  function full_(r, L) { while (r.length < L.head.length) r.push(''); return r.slice(0, L.head.length); }
  
  /* ===== نقاط الدخول ===== */
  /* الموقع يستدعي هذا الرابط عند فتح الصفحة: نقرأ البيانات ونجهّزها أثناء كتابة الرمز.
     لا يُعاد أي شيء من البيانات هنا. */
  function doGet() {
    try { prepare_(); } catch (e) {}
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
    var a = req.action;
    /* صفحة قديمة ما زالت مفتوحة أو لم تُرفع ملفاتها: لا نقبل منها درجات على التقسيم القديم */
    if (Number(req.v) !== Calc.SPLIT) throw codeErr_('هذه صفحة قديمة من الموقع. حدّثي الصفحة. إذا بقيت الرسالة فملفات الموقع الجديدة لم تُرفع بعد.', 'VER');
    if (a === 'login') return login_(req);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var settings = getSettings_(ss);
    checkPin_(settings.pin, req.pin);
    if (a === 'load') return load_(ss, req.year, settings);
    if (!ACTIONS.hasOwnProperty(a)) throw new Error('عملية غير معروفة');
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(20000)) throw codeErr_('النظام مشغول بحفظ آخر. انتظري لحظات ثم أعيدي الحفظ.', 'BUSY');
    try { upgrade_(ss); return ACTIONS[a](ss, req); }
    finally { newVersion_(); lock.releaseLock(); }
  }
  
  /* ===== تسريع الدخول =====
     عند فتح الصفحة تُقرأ الأوراق وتوضع النتيجة في الذاكرة المؤقتة، فيجدها الدخول جاهزة.
     تُستعمل مرة واحدة فقط، وتنتهي بعد ١٠ دقائق، ويلغيها أي حفظ (رقم النسخة). */
  function snapKey_() { return 'snap' + Calc.SPLIT + '-' + (CacheService.getScriptCache().get('ver') || '0'); }
  function newVersion_() { CacheService.getScriptCache().put('ver', String(Date.now()) + Math.random(), 21600); }
  function readAll_() {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var settings = getSettings_(ss);
    return { pin: settings.pin, data: load_(ss, '', settings) };
  }
  function prepare_() {
    var cache = CacheService.getScriptCache(), key = snapKey_();
    cache.put('busy', '1', 15);
    try { snapPut_(cache, key, JSON.stringify(readAll_())); }
    finally { cache.remove('busy'); }
  }
  /* الذاكرة المؤقتة لا تقبل قيمة أكبر من ١٠٠ كيلوبايت، فنقسم البيانات إلى أجزاء */
  var SNAP_PART = 30000;
  function snapPut_(cache, key, str) {
    var n = Math.ceil(str.length / SNAP_PART);
    for (var i = 0; i < n; i++) cache.put(key + '-' + i, str.substr(i * SNAP_PART, SNAP_PART), 600);
    cache.put(key, String(n), 590);
  }
  function snapGet_(cache, key) {
    var n = Number(cache.get(key) || 0), out = '';
    for (var i = 0; i < n; i++) {
      var part = cache.get(key + '-' + i);
      if (!part) return null;
      out += part;
    }
    return out || null;
  }
  /* الدخول يعيد البيانات مباشرة بطلب واحد */
  function login_(req) {
    var cache = CacheService.getScriptCache(), key = snapKey_(), hit = snapGet_(cache, key);
    /* الرمز كُتب بسرعة والتجهيز ما زال يعمل: ننتظر نتيجته بدل قراءة الأوراق من البداية */
    for (var i = 0; !hit && i < 20 && cache.get('busy'); i++) { Utilities.sleep(150); hit = snapGet_(cache, key); }
    if (!hit) hit = snapGet_(cache, key);
    var all = hit ? JSON.parse(hit) : readAll_();
    checkPin_(all.pin, req.pin);
    cache.remove('pinFails');
    if (hit) cache.remove(key);
    return all.data;
  }
  
  /* ===== الرمز مع منع التخمين ===== */
  function checkPin_(real, pin) {
    var cache = CacheService.getScriptCache();
    var fails = Number(cache.get('pinFails') || 0);
    if (fails >= 10) throw codeErr_('محاولات كثيرة خاطئة. انتظري ١٠ دقائق ثم حاولي مرة أخرى.', 'LOCK');
    if (String(pin == null ? '' : pin) !== String(real)) {
      cache.put('pinFails', String(fails + 1), 600);
      throw codeErr_('الرمز غير صحيح', 'PIN');
    }
  }
  function codeErr_(msg, code) { var e = new Error(msg); e.message = msg; e.code = code; return e; }
  
  /* ===== إنشاء الأوراق ===== */
  function setup() {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    ensureSheets_(ss);
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(20000)) throw new Error('النظام مشغول بحفظ درجات. انتظر لحظات ثم شغّل setup مرة أخرى.');
    try { upgrade_(ss); }
    finally { newVersion_(); lock.releaseLock(); }
  }
  
  /* الورقة بالاسم. إذا لم توجد: أول تشغيل ننشئها، وإلا نطلب إرجاعها حتى لا تُستبدل بورقة فارغة */
  function sheet_(ss, name) {
    var sh = ss.getSheetByName(name);
    if (sh) return sh;
    ensureSheets_(ss);
    return ss.getSheetByName(name);
  }
  
  function ensureSheets_(ss) {
    var missing = [], hasData = false;
    Object.keys(SH).forEach(function (k) {
      var s = ss.getSheetByName(SH[k]);
      if (!s) missing.push(SH[k]);
      else if (k !== 'settings' && s.getLastRow() > 1) hasData = true;
    });
    if (missing.length && hasData) {
      throw codeErr_('الورقة «' + missing.join('» و«') + '» غير موجودة في ملف Google Sheet. ربما تغيّر اسمها أو حُذفت. أرجعي الاسم كما كان، أو استرجعيها من سجل الإصدارات في الملف.', 'SHEET');
    }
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
    return sh.getDataRange().getValues().slice(1);
  }
  /* إضافة صفوف في آخر الورقة */
  function append_(sh, values) { put_(sh, Math.max(sh.getLastRow(), 1) + 1, 1, values); }
  /* كتابة الصفوف المتغيرة فقط (من أول صف تغيّر إلى آخر صف تغيّر) بدل الورقة كلها */
  function putChanged_(sh, all, changed) {
    if (!changed.length) return;
    var a = Math.min.apply(null, changed), b = Math.max.apply(null, changed);
    put_(sh, a + 2, 1, all.slice(a, b + 1));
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
    var sh = sheet_(ss, SH.settings);
    var vals = rows_(sh), byLabel = {};
    vals.forEach(function (r) { byLabel[str_(r[0])] = r[1]; });
    var o = {};
    SETTING_ROWS.forEach(function (d) { o[d[0]] = byLabel[d[1]] === undefined || byLabel[d[1]] === '' ? (d[0] === 'currentYear' ? '' : d[2]) : str_(byLabel[d[1]]); });
    return o;
  }
  function setSetting_(ss, key, value) {
    var def = SETTING_ROWS.filter(function (d) { return d[0] === key; })[0];
    var sh = sheet_(ss, SH.settings);
    var vals = rows_(sh);
    for (var i = 0; i < vals.length; i++) {
      if (str_(vals[i][0]) === def[1]) { put_(sh, i + 2, 2, [[String(value)]]); return; }
    }
    append_(sh, [[def[1], String(value)]]);
  }
  
  function years_(ss) {
    return rows_(sheet_(ss, SH.years)).map(function (r) { return str_(r[0]); }).filter(String).sort();
  }
  
  function sectionCfg_(ss, year) {
    var o = {};
    Calc.SECTIONS.forEach(function (s) { o[s] = { curve: 0, curveWho: 'fail', round: 'none' }; });
    rows_(sheet_(ss, SH.sections)).forEach(function (r) {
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
      var rec = {}, any = false, m = L.map[e.key], o = L.old[e.key];
      e.parts.forEach(function (p) {
        var v = cellNum_(row[m[p.k]]);
        rec[p.k] = v; if (v !== null) any = true;
        if (p.status) {
          var w = str_(row[m[p.k + 's']]);
          rec[p.k + 's'] = WORD_TO_ST[w] || 'h';
          if (w) any = true;
        }
      });
      /* عملي هذا الشهر لم يُدخل بعد من ٤٠: نأخذ حالته القديمة، ونُظهر درجته القديمة للتذكير فقط */
      if (o && rec.p === null) {
        var was = Calc.fromOld({ t: rec.t, ts: rec.ts, p: cellNum_(row[o.p]), ps: WORD_TO_ST[str_(row[o.ps])] || 'h' });
        if (was.po !== undefined || str_(row[o.ps])) any = true;
        if (!str_(row[m.ps])) { rec.p = was.p; rec.ps = was.ps; }
        if (rec.p === null && was.po !== undefined) rec.po = was.po;
      }
      if (any) g[e.key] = rec;
    });
    return g;
  }
  
  function writeComputed_(row, L, cfg) {
    var res = Calc.studentResult(rowToGrades_(row, L), cfg);
    Calc.EXAMS.forEach(function (e) { if (!e.opt) row[L.map[e.key].total] = res[e.key] === null ? '' : res[e.key]; });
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
  function load_(ss, wanted, all) {
    var settings = {};
    Object.keys(all).forEach(function (k) { if (k !== 'pin') settings[k] = all[k]; });
    var years = years_(ss);
    var year = str_(wanted) || settings.currentYear || years[years.length - 1] || '';
    if (year && years.indexOf(year) < 0) year = years[years.length - 1] || '';
    var students = [], grades = {};
    if (year) {
      rows_(sheet_(ss, SH.students)).forEach(function (r) {
        if (str_(r[1]) !== year) return;
        students.push({ id: str_(r[0]), section: str_(r[2]), name: str_(r[3]), active: str_(r[4]) !== 'غير فعالة', note: str_(r[5]) });
      });
      var L = gradeLayout_();
      rows_(sheet_(ss, SH.grades)).forEach(function (r) {
        if (str_(r[1]) === year) grades[str_(r[0])] = rowToGrades_(r, L);
      });
    }
    return { ok: true, split: Calc.SPLIT, settings: settings, years: years, year: year, students: students, grades: grades, sections: year ? sectionCfg_(ss, year) : {} };
  }
  
  var ACTIONS = {
    createYear: function (ss, req) {
      var y = Calc.toLatin(str_(req.year));
      var m = /^(\d{4})-(\d{4})$/.exec(y);
      if (!m || Number(m[2]) !== Number(m[1]) + 1) throw new Error('اكتبي السنة بهذا الشكل: ٢٠٢٦-٢٠٢٧');
      if (years_(ss).indexOf(y) >= 0) throw new Error('هذه السنة موجودة من قبل');
      var sh = sheet_(ss, SH.years);
      append_(sh, [[y, Utilities.formatDate(new Date(), 'Asia/Baghdad', 'yyyy-MM-dd')]]);
      setSetting_(ss, 'currentYear', y);
      return { ok: true, year: y, years: years_(ss) };
    },
  
    importStudents: function (ss, req) {
      var year = requireYear_(ss, req.year);
      var list = req.students || [];
      if (!list.length) throw new Error('الملف لا يحتوي أسماء');
      var sh = sheet_(ss, SH.students);
      var seen = {}, byName = {}, inFile = {}, maxId = 0;
      rows_(sh).forEach(function (r) {
        maxId = Math.max(maxId, Number(r[0]) || 0);
        if (str_(r[1]) !== year) return;
        var nk = Calc.nameKey(r[3]);
        seen[str_(r[2]) + '|' + nk] = 1;
        (byName[nk] = byName[nk] || []).push({ id: str_(r[0]), section: str_(r[2]) });
      });
      /* لا نعيد استعمال رقم طالبة محذوفة ما زالت درجاتها في ورقة الدرجات */
      rows_(sheet_(ss, SH.grades)).forEach(function (r) { maxId = Math.max(maxId, Number(r[0]) || 0); });
      list.forEach(function (s) { inFile[Calc.normSection(s.section) + '|' + Calc.nameKey(s.name)] = 1; });
      var add = [], skipped = [], moved = [];
      list.forEach(function (s) {
        var name = Calc.normName(s.name), sec = Calc.normSection(s.section);
        if (!name || !sec) return;
        var nk = Calc.nameKey(name), k = sec + '|' + nk;
        if (seen[k]) { skipped.push(name + ' (' + sec + ')'); return; }
        seen[k] = 1;
        /* مسجلة في شعبة أخرى، والملف لم يعد يذكرها هناك: طالبة منقولة وليست جديدة */
        var old = req.sameNameOk ? null : (byName[nk] || []).filter(function (x) { return !x.used && !inFile[x.section + '|' + nk]; })[0];
        if (old) { old.used = true; moved.push({ id: old.id, name: name, from: old.section, to: sec }); return; }
        add.push([String(++maxId), year, sec, name, s.active === false ? 'غير فعالة' : 'فعالة', Calc.normName(s.note || '')]);
      });
      if (add.length) append_(sh, add);
      return { ok: true, added: add.length, skipped: skipped, moved: moved };
    },
  
    /* نقل طالبات إلى شعب أخرى مع درجاتهن (بعد موافقة المدرّسة عند رفع الملف) */
    moveStudents: function (ss, req) {
      (req.items || []).forEach(function (x) { ACTIONS.updateStudent(ss, { id: x.id, section: x.to }); });
      return { ok: true, moved: (req.items || []).length };
    },
  
    addStudent: function (ss, req) {
      var year = requireYear_(ss, req.year);
      var sec = requireSection_(req.section);
      var name = Calc.normName(req.name);
      if (!name) throw new Error('اكتبي اسم الطالبة');
      var r = ACTIONS.importStudents(ss, { year: year, sameNameOk: true, students: [{ name: name, section: sec, note: req.note, active: true }] });
      if (!r.added) throw new Error('هذا الاسم موجود في الشعبة نفسها');
      var sh = sheet_(ss, SH.students);
      return { ok: true, id: str_(sh.getRange(sh.getLastRow(), 1, 1, 1).getValues()[0][0]) };
    },
  
    updateStudent: function (ss, req) {
      var sh = sheet_(ss, SH.students);
      var vals = rows_(sh), id = str_(req.id);
      for (var i = 0; i < vals.length; i++) {
        if (str_(vals[i][0]) !== id) continue;
        var r = vals[i].slice(0, ST_HEAD.length), before = str_(r[2]) + '|' + Calc.nameKey(r[3]);
        if (req.name !== undefined) { var n = Calc.normName(req.name); if (!n) throw new Error('اكتبي اسم الطالبة'); r[3] = n; }
        if (req.section !== undefined) r[2] = requireSection_(req.section);
        if (req.active !== undefined) r[4] = req.active ? 'فعالة' : 'غير فعالة';
        if (req.note !== undefined) r[5] = Calc.normName(req.note);
        var after = str_(r[2]) + '|' + Calc.nameKey(r[3]);
        if (after !== before && vals.some(function (v, n) { return n !== i && str_(v[1]) === str_(r[1]) && str_(v[2]) + '|' + Calc.nameKey(v[3]) === after; })) {
          throw new Error('يوجد اسم ' + str_(r[3]) + ' في شعبة ' + str_(r[2]) + ' من قبل');
        }
        put_(sh, i + 2, 1, [r]);
        // تحديث الاسم والشعبة في ورقة الدرجات
        var gs = sheet_(ss, SH.grades), gv = rows_(gs);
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
      rows_(sheet_(ss, SH.students)).forEach(function (r) { if (str_(r[1]) === year) stud[str_(r[0])] = r; });
      var gs = sheet_(ss, SH.grades);
      var all = rows_(gs).map(function (r) { return full_(r, L); });
      var idx = {};
      all.forEach(function (r, i) { if (str_(r[1]) === year) idx[str_(r[0])] = i; });
      var cfgs = sectionCfg_(ss, year);
      var changed = [];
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
        changed.push(i);
      });
      putChanged_(gs, all, changed);
      return { ok: true, saved: changed.length };
    },
  
    saveSection: function (ss, req) {
      var year = requireYear_(ss, req.year);
      var sec = requireSection_(req.section);
      var curve = Number(Calc.toLatin(req.curve == null ? 0 : req.curve)) || 0;
      if (curve < 0 || curve > 100) throw new Error('عدد درجات الكيرف بين ٠ و١٠٠');
      var who = req.curveWho === 'all' ? 'all' : 'fail';
      var round = ROUND_WORD[req.round] ? req.round : 'none';
      var sh = sheet_(ss, SH.sections), vals = rows_(sh);
      var line = [year, sec, curve, WHO_WORD[who], ROUND_WORD[round]];
      var done = false;
      for (var i = 0; i < vals.length; i++) {
        if (str_(vals[i][0]) === year && str_(vals[i][1]) === sec) { put_(sh, i + 2, 1, [line]); done = true; break; }
      }
      if (!done) append_(sh, [line]);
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
    var L = gradeLayout_(), gs = sheet_(ss, SH.grades);
    var all = rows_(gs);
    if (!all.length) return;
    var cfg = sectionCfg_(ss, year)[sec];
    var changed = [];
    all = all.map(function (r, i) {
      r = full_(r, L);
      if (str_(r[1]) === year && str_(r[2]) === sec) { writeComputed_(r, L, cfg); changed.push(i); }
      return r;
    });
    putChanged_(gs, all, changed);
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
