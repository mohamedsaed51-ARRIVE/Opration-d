// Run: node tests/test_customer_diagnosis.js — mgmtDiagnoseDelivery: كل مساهمات العملاء تجمع إلى فرق نسبة التسليم الكلية بالضبط.
const fs = require('fs'), vm = require('vm'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const a = html.indexOf('const MGMT_DIAG_TARGET'), b = html.indexOf('/* ---------- Controls ---------- */');
const sb = {}; vm.createContext(sb);
vm.runInContext(html.slice(a, b) + '\nthis.f = mgmtDiagnoseDelivery; this.T = MGMT_DIAG_TARGET;', sb);
let pass = 0, fail = 0;
const check = (n, c, x) => { if (c) { pass++; console.log('PASS -', n); } else { fail++; console.log('FAIL -', n, x === undefined ? '' : JSON.stringify(x)); } };
const m = (count, delivered, returned = 0, rejected = 0) => ({ count, delivered, returned, rejected });
const entries = [
  { name: 'قديم ثابت',      byMonth: { 'Oct': m(500, 450, 20), 'Nov': m(500, 450, 20), 'Dec': m(500, 450, 20) } },
  { name: 'قديم نسبته نزلت', byMonth: { 'Oct': m(300, 270, 10), 'Nov': m(300, 270, 10), 'Dec': m(300, 195, 60) } },
  { name: 'قديم قلّل شغله',  byMonth: { 'Oct': m(400, 380, 5),  'Nov': m(400, 380, 5),  'Dec': m(100, 95, 1) } },
  { name: 'جديد ضعيف',      byMonth: { 'Dec': m(200, 80, 90) } },
  { name: 'متوقف',          byMonth: { 'Oct': m(100, 50, 30), 'Nov': m(100, 50, 30) } },
];
const d = sb.f(entries, ['Oct', 'Nov', 'Dec']);
const sum = d.rows.reduce((s, r) => s + r.total, 0);
check('مجموع الأثر = فرق النسبة الكلية', Math.abs(sum - d.delta) < 1e-9, { sum, delta: d.delta });
check('مجموع الأسباب الأربعة = الفرق', Math.abs(d.parts.reduce((s, x) => s + x.v, 0) - d.delta) < 1e-9);
const by = n => d.rows.find(r => r.name === n);
check('القديم الثابت أثره صفر تقريبًا في النسبة', Math.abs(by('قديم ثابت').rateEffect) < 1e-9);
check('الجديد الضعيف حالته جديد وأثره سالب', by('جديد ضعيف').status === 'جديد' && by('جديد ضعيف').total < 0);
check('الجديد أقل من الهدف في القراءة', /أقل من الهدف/.test(by('جديد ضعيف').note), by('جديد ضعيف').note);
check('المتوقف حالته متوقف', by('متوقف').status === 'متوقف');
check('تراجع النسبة يظهر في القراءة', /تراجعت نسبته الخاصة/.test(by('قديم نسبته نزلت').note), by('قديم نسبته نزلت').note);
check('قلّل الشغل يظهر في القراءة', /قلّل حجم شغله/.test(by('قديم قلّل شغله').note), by('قديم قلّل شغله').note);
check('أثر النسبة للعميل اللي نسبته نزلت سالب', by('قديم نسبته نزلت').rateEffect < 0);
check('شهر واحد => null', sb.f(entries, ['Dec']) === null);
console.log('delta', d.delta.toFixed(3), 'causes', JSON.stringify(d.parts.map(x => [x.key, +x.v.toFixed(3)])), 'main', d.main && d.main.label);
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
