// node tests/test_customer_codes.js — منطق ربط العميل بالكود (CUSTOMER_CODES) بالدوال الحقيقية من Code.gs
const fs = require('fs'), assert = require('assert');
const src = fs.readFileSync(__dirname + '/../Code.gs', 'utf8');
function grab(name){ const i = src.indexOf('function ' + name + '('); assert(i >= 0, name); let d = 0, j = src.indexOf('{', i);
  for(let k = j; k < src.length; k++){ if(src[k]==='{') d++; else if(src[k]==='}'){ d--; if(!d) return src.slice(i, k+1); } } }
const noteDecl = src.match(/var CUSTOMER_NAME_NOTE_RE_ = [^\n]*/)[0];
const ctx = noteDecl + '\n' + ['summaryNormText','summaryNormalizeArabicForMatch_','customerMasterKey_','customerMasterBuild_','customerMasterResolve_','customerCodesFromAwb_','customerInferCode_','customerLcp_','customerStripNote_'].map(grab).join('\n');
const api = new Function(ctx + '\nreturn {customerMasterBuild_, customerMasterResolve_, customerInferCode_, customerLcp_, customerStripNote_};')();

const H = ['كود العميل','اسم العميل','أسماء أخرى (اختياري — افصل بينها بـ |)'];
const m = api.customerMasterBuild_([H,
  ['C100','Noula - نولا','نولا القديم | Noula Fashion'],
  ['C200','Twear - تي وير',''],
  ['C100','Noula New',''],            // نفس الكود باسم جديد → اسم إضافي لنفس العميل، المعتمد يبقى الأول
  ['C300','HOMIFY',''],
  ['C400','Twear - تي وير','']        // نفس الاسم بكود مختلف → لا يُدمج ولا يُنسب لأي كود (يظهر تحذير)
]);
assert(m.ok); assert.strictEqual(m.codes, 4);
assert.deepStrictEqual(m.conflicts.map(c=>c.name), ['Twear - تي وير']);
const tw = api.customerMasterResolve_(m, 'Twear - تي وير');
assert.deepStrictEqual([tw.mapped, tw.code, tw.ambiguous], [false, '', true]);

// تغيّر الاسم لا يغيّر هوية العميل
const a = api.customerMasterResolve_(m, 'Noula - نولا'), b = api.customerMasterResolve_(m, 'Noula New'), c = api.customerMasterResolve_(m, 'نولا القديم');
assert.deepStrictEqual([a.code,b.code,c.code], ['C100','C100','C100']);
assert.deepStrictEqual([a.client,b.client,c.client], ['Noula - نولا','Noula - نولا','Noula - نولا']);
// مسافات وحروف عربية متشابهة وحالة الأحرف لا تكسر المطابقة
assert.strictEqual(api.customerMasterResolve_(m, '  homify ').code, 'C300');
// اسم غير موجود → لا يُخمَّن له كود ويبقى كما هو
const u = api.customerMasterResolve_(m, 'عميل غير مسجل');
assert.deepStrictEqual(u, { client: 'عميل غير مسجل', code: '', mapped: false });
// التاب غير موجود/فاضي → لا استبدال
assert.strictEqual(api.customerMasterBuild_([H]).ok, false);
assert.deepStrictEqual(api.customerMasterResolve_({ok:false}, ' X '), { client: 'X', code: '', mapped: false });
// تنبيه «برجاء الرجوع للحسابات» (بكل أشكاله المقطوعة) لا يفصل العميل عن اسمه
const m2 = api.customerMasterBuild_([H, ['C500','دالاس',''], ['C600','Gen-V','']]);
['دالاس برجاء الرجوع للحسابات قبل التعامل','دالاس برجاء الرجوع ل','دالاس(برجاء الرجوع للحسابات','دالاس الرجوع للحسابات قبل التعامل'].forEach(n=>assert.strictEqual(api.customerMasterResolve_(m2, n).code,'C500', n));
assert.strictEqual(api.customerMasterResolve_(m2, 'Gen-V برجاء الرجوع للحسابات قبل التعامل').client, 'Gen-V');
assert.strictEqual(api.customerMasterResolve_(m2, 'اسم فيه رجوع عادي').mapped, false);
// كود الراسل في بداية رقم البوليصة: يحسم الاسم المكرر بين كودين، ويثبت لو الاسم تغيّر، ويقبل كود بـ4 أو 5 أرقام
const m3 = api.customerMasterBuild_([H, ['ARV0291','Wallet',''], ['AV9577','Wallet',''], ['ARV61589','Noula',''], ['AV1343','Soter - سوتير','']]);
assert.strictEqual(api.customerMasterResolve_(m3,'Wallet','ARV029112345').code,'ARV0291');
assert.strictEqual(api.customerMasterResolve_(m3,'Wallet','AV957711999').code,'AV9577');
assert.strictEqual(api.customerMasterResolve_(m3,'Wallet','').ambiguous,true);
assert.strictEqual(api.customerMasterResolve_(m3,'اسم جديد خالص','ARV6158984680').client,'Noula');
assert.strictEqual(api.customerMasterResolve_(m3,'Soter - سوتير','AV134311999').code,'AV1343');
assert.strictEqual(api.customerMasterResolve_(m3,'غريب','XYZ999912345').mapped,false);
// استنتاج كود راسل جديد من الجزء الثابت في بوليصاته
const awbs=[]; for(let i=0;i<30;i++) awbs.push('ARV630311'+(100+i*7)); // كود ARV6303 + تسلسل متغير
let l=awbs[0]; awbs.forEach(a=>l=api.customerLcp_(l,a));
const inf=api.customerInferCode_(l, awbs.length);
assert.strictEqual(inf.sure,true); assert(inf.code.startsWith('ARV6303'));
assert.strictEqual(api.customerInferCode_('ARV6303',5).sure,false);   // شحنات قليلة → غير مؤكد
assert.strictEqual(api.customerInferCode_('ARV630311243',50).code,''); // بداية طويلة جداً (نطاق ضيق) → لا استنتاج
assert.strictEqual(api.customerInferCode_('XX12',50).code,'');
assert.strictEqual(api.customerStripNote_('شربيني اكاديمي برجاء الرجوع للحسابات قبل التعامل'),'شربيني اكاديمي');
assert.strictEqual(api.customerStripNote_('Hair Tools Master (HTM) برجاء الرجوع للحسابات'),'Hair Tools Master (HTM)');
assert.strictEqual(api.customerStripNote_('Wallet'),'Wallet');
assert.strictEqual(api.customerMasterResolve_(api.customerMasterBuild_([H,['ARV6338','شربيني اكاديمي برجاء الرجوع للحسابات قبل التعامل','']]),'x','ARV633812345').client,'شربيني اكاديمي');
['Ladys secrets - ليديز سيكريت برجاء الرجوع','Malaz - ملاذ برجاء الرجوع الحسابات قبل التعامل'].forEach(n=>assert(!/الرجوع/.test(api.customerStripNote_(n)), n));
assert.strictEqual(api.customerStripNote_('Malaz - ملاذ برجاء الرجوع الحسابات قبل التعامل'),'Malaz - ملاذ');
console.log('customer codes: all assertions passed');
