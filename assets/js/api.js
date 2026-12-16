/* الاتصال بخادم Google Apps Script (أو النسخة التجريبية في المتصفح) */
var API = (function () {
  'use strict';
  var url = (window.APP_CONFIG && window.APP_CONFIG.API_URL || '').trim();
  var demo = !url || /[?&]demo\b/.test(location.search);
  var pin = '';

  function setPin(p) { pin = p; }

  function call(action, data) {
    var body = JSON.stringify(Object.assign({ pin: pin, action: action }, data || {}));
    var p;
    if (demo) {
      p = new Promise(function (res) { setTimeout(function () { res(DemoServer.post(body)); }, 120); });
    } else {
      p = fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // بدون preflight
        body: body,
        redirect: 'follow'
      }).then(function (r) {
        if (!r.ok) throw new Error('net');
        return r.json();
      }).catch(function (e) {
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

  /* إيقاظ السكربت مبكراً أثناء كتابة الرمز حتى يكون جاهزاً عند الدخول */
  function warm() {
    if (demo) return;
    try { fetch(url, { method: 'GET', mode: 'no-cors', cache: 'no-store' }).catch(function () {}); } catch (e) {}
  }

  return { call: call, setPin: setPin, demo: demo, warm: warm };
})();
