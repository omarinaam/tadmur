/* الاتصال بخادم Google Apps Script (أو النسخة التجريبية في المتصفح) */
var API = (function () {
  'use strict';
  var url = (window.APP_CONFIG && window.APP_CONFIG.API_URL || '').trim();
  var demo = !url || /[?&]demo\b/.test(location.search);
  var pin = '';

  function setPin(p) { pin = p; }

  function call(action, data) {
    var body = JSON.stringify(Object.assign({ pin: pin, action: action, v: Calc.SPLIT }, data || {}));
    var p;
    if (demo) {
      p = new Promise(function (res) { setTimeout(function () { res(DemoServer.post(body)); }, 120); });
    } else {
      /* إذا لم يصل رد خلال دقيقة نوقف الانتظار */
      var ctl = window.AbortController ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 60000);
      p = fetch(url, {
        method: 'POST',
        signal: ctl ? ctl.signal : undefined,
        headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // بدون preflight
        body: body,
        redirect: 'follow'
      }).then(function (r) {
        if (!r.ok) throw new Error('net');
        return r.json();
      }).then(function (o) { clearTimeout(timer); return o; }, function (e) {
        clearTimeout(timer);
        var err = new Error('تعذّر الاتصال بالخادم. تأكدي من الإنترنت ثم حاولي مرة أخرى.');
        err.code = 'NET';
        throw err;
      });
    }
    return p.then(function (o) {
      if (!o || !o.ok) {
        var err = new Error((o && o.error) || 'حدث خطأ غير متوقع');
        err.code = o && o.code;
        throw err;
      }
      return o;
    });
  }

  /* عند فتح الصفحة: الخادم يقرأ البيانات ويجهّزها أثناء كتابة الرمز */
  function warm() {
    if (demo) return;
    try { fetch(url, { method: 'GET', mode: 'no-cors', cache: 'no-store' }).catch(function () {}); } catch (e) {}
  }

  return { call: call, setPin: setPin, demo: demo, warm: warm };
})();
