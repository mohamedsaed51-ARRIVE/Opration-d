# Changelog

## [Unreleased] — ربط العملاء بالكود (تاب CUSTOMER_CODES) بدل الاسم
### Added
- `Code.gs`: تاب `CUSTOMER_CODES` في ملف Q4 (الأعمدة: كود العميل | اسم العميل المعتمد | أسماء أخرى مفصولة بـ `|`). كل اسم راسل في الشيتات الخام يُستبدل بالاسم المعتمد لكوده وقت بناء الملخص، فلو تغيّر اسم العميل لا يظهر «جديد» ولا «متوقف». الدوال: `customerMasterBuild_` / `customerMasterResolve_` / `summaryLoadCustomerMaster_` وقائمة `Customer Codes: Create tab` (`setupCustomerCodesTab`) التي تنشئ التاب وتملأ أسماء الراسلين الحاليين لتكتب أكوادها.
- `dataQuality`: `unmappedClients` / `unmappedClientsCount` / `customerMasterOk` / `customerMasterConflicts`. الاسم غير الموجود في التاب لا يُخمَّن له كود ويبقى كما هو.
- `index.html`: تحذير أعلى صفحات «العملاء الجدد/المتوقفون/المقارنة» (تاب غير موجود، ملخصات قديمة بلا أكواد، أسماء غير مسجلة، تعارض أكواد) وكارت في «جودة البيانات».
- `tests/test_customer_codes.js`.
- **كود الراسل من رقم البوليصة:** بداية رقم البوليصة = كود الراسل (حروف + 4–6 أرقام) ثم رقم تسلسلي (مثال `AV134311999` = `AV1343`). `customerCodesFromAwb_` تطابقه مع أكواد التاب، وله الأولوية على الاسم، فيحسم الاسم المكرر بين كودين.
- **قرار: لا دمج بين أكواد مختلفة.** الاسم المرتبط بأكثر من كود ولا يحسمه رقم البوليصة يبقى غير مُعرَّف (`ambiguous`) ويظهر في التحذير. أما تنبيه «برجاء الرجوع للحسابات» (بأشكاله المقطوعة) فيُتجاهل عند المطابقة فيتوحد الاسمان تحت نفس الكود.
- `setupCustomerCodesTab` يقرأ أسماء الراسلين من Q1–Q4.
- **الاسم المعروض بدون «برجاء الرجوع للحسابات…»** (`customerStripNote_` في `Code.gs` و`custStripNote` في الواجهة)؛ الشيت الأصلي لا يتغير.
- **كاش المتصفح:** `cachedSummaryIsOutdated` يقارن `generatedAt` المخزَّن بـ `?action=summaryStatus` (طلب خفيف يُحفظ دقيقة)، فلو أُعيد بناء الملخص على السيرفر بعد حفظ نسخة المتصفح تُسحب نسخة جديدة بدل انتظار 6 ساعات. فشل الفحص لا يُلغي الكاش.
- **كود مُستنتج للراسل غير المسجل:** الجزء الثابت في أول بوليصاته (`customerInferCode_`/`customerLcp_`) يُحفظ في `dataQuality.unmappedClients` (`inferredCode`/`inferredSure`). الواجهة (`custMapOf`) تعتبر الاسمين بنفس الكود المؤكد عميلاً واحداً في العملاء الجدد/المتوقفين؛ المؤكد = 20 شحنة فأكثر وبداية = حروف + 4–6 أرقام، وغيره يُحسب بالاسم. لا دمج تلقائي في غير ذلك.
- **يلزم:** نشر `Code.gs` (New version) ثم «Rebuild ALL Summaries» — الملخصات المحفوظة قبل ذلك لا تحمل الربط. لم يُختبر داخل Apps Script الحقيقي.

## [Unreleased] — تشخيص تنبيه «شهور مبنية بإعدادات سابقة»
### Added
- `Code.gs`: فحص للقراءة فقط `?action=summaryStatus` (ومن المحرر `logSummaryStatus`): لكل شهر هل له ملخص محفوظ، متى بُني، وهل يطابق الإعدادات المحفوظة في نفس مشروع Apps Script، مع سبب عدم المطابقة بالتحديد و`scriptId`.
### Fixed
- `index.html`: تحميل إعدادات SLA المحفوظة يُعاد حتى 3 مرات. إذا فشل، كانت اللوحة ترسل الإعدادات الافتراضية فيظهر تنبيه «مبنية بإعدادات سابقة» لكل الشهور بلا سبب حقيقي؛ الآن يظهر نص يوضح أن الإعدادات لم تُحمَّل بدل طلب إعادة البناء.

## [Unreleased] — حفظ الملخصات: لا يضيع ملخص شهر عند انقطاع التحديث
### Fixed
- `saveMonthSummary_` و`ageSaveSnapshot_`: الملخص الجديد يُكتب أولًا ثم يُحذف القديم (كان العكس)؛ خطأ من Google Sheets أو انتهاء وقت التنفيذ في منتصف الحفظ لا يترك الشهر «بدون ملخص محفوظ». القراءة (`getSavedMonthSummary_` / `ageGetSnapshot_`) تأخذ أحدث مجموعة محفوظة.
- حذف صفوف الشهر القديمة صار بكتل متصلة (استدعاء واحد بدل استدعاء لكل صف) مع إعادة المحاولة عند «Those rows are out of bounds».
- `buildAllDashboardSummaries` («Update All 12 Month Summaries») و`buildMissingMonthSnapshots` (`buildMissingSummaries`): لا تبدآن شهرًا جديدًا بعد 200 ثانية من بدء التنفيذ، وترجعان `notReached` و`complete` — شغّل الدالة مرة أخرى للباقي. كانتا بلا حد زمني فتُقطعان عند 6 دقائق في منتصف شهر.
- رسائل نهاية التنفيذ (`rebuildAllSummaries` وغيرها) صارت إشعارًا غير حاجب (toast) بدل نافذة `alert`؛ النافذة كانت تُبقي التنفيذ منتظرًا حتى «Exceeded maximum execution time» بعد اكتمال العمل.
- اختبار جديد: `tests/test_summary_save_safety.js`.
- **يلزم نشر `Code.gs` (New version) ليعمل الإصلاح.**

## [Unreleased] — تقرير عمر الشحنة (Word) بتخطيط التقرير المعتمد
### Changed
- `exportAgeDocx` في `index.html`: ملف Word صار بنفس شكل التقرير المرجعي — إطار أسود للصفحة، ترويسة بيضاء (العنوان والفترة وتاريخ القياس/الإصدار في المنتصف وشعار ARRIVE المربع)، عناوين أقسام مرقّمة بخط سفلي أخضر، كروت فاتحة (القيمة/البند/التفصيل)، جداول بترويسة كحلية `1F3A5F` وصفوف متبادلة وصف إجمالي مظلل، فقرة خلاصة مظللة في قسمي الفروع والمفتوحة، الخط Arial.
- رسوم التقرير (Word فقط) بأسلوب المرجع: عنوان + سطر توضيحي + شرائط ملخص ملوّنة (أخضر/برتقالي/أحمر) + مفتاح علوي + عدد الشحنات تحت اسم كل فرع (`ageBuildDocCharts`). رسوم الشاشة لم تتغير.
- جدول «المفتوح حسب المجموعة»: عدد المتجاوز (بالأحمر) والنسبة تحته في نفس الخانة. أعمدة/كروت «مرتجع معلق» تظهر فقط إذا وُجدت شحنات معلقة في الفترة.
- الملخص التنفيذي في Word: 4 كروت للتسليم و4 للمرتجعات (كارت متوسط مدة التسليم وصف كروت المفتوحة حُذفا من الملخص؛ أرقام المفتوحة باقية في قسمها). حُذف شريط «نهاية التقرير»، والتذييل صار رقم الصفحة فقط.
- لا تغيير في أي حساب أو في `Code.gs`.

## [Unreleased] — استبعاد يوم الجمعة من حساب «محاولة التسليم»
### Changed
- الجمعة إجازة ولا تُحسب كيوم عند تصنيف المحاولة (أولى/ثانية/باقي): بيك أب الخميس واتسلم السبت = محاولة أولى. المعادلة: (فرق التواريخ) − (عدد أيام الجمعة بعد يوم البيك أب حتى يوم آخر حالة).
- مطبّقة في `index.html` (`classifyAttempt` + `countFridaysBetween`) وفي `Code.gs` (`summaryCountFridaysBetween_`). لا تؤثر على حساب SLA التسليم (`slaDays`).
- **مهم:** الملخصات/الـ cube المحفوظة قبل التعديل تحتوي التصنيف القديم؛ نفّذ «Rebuild ALL Summaries» بعد نشر `Code.gs`.

## [Unreleased] — كروت الداشبورد الثمانية وتصنيف الحالات الجديد
### Changed
- الكروت: إجمالي الشحنات · التسليمات · المرتجعات المغلقة · المفتوحة · المعلقة · أوردرات الرفض · قيد التشغيل · غير مصنف (يظهر فقط إن وُجد). كل كارت نسبة من الإجمالي + العدد.
- مصدر التصنيف: كل البنود من عمود «حالة الشحنة» عدا أوردرات الرفض فمن «الحالة النهائية» (أي قيمة فيها «رفض»؛ تُحسب مرة واحدة وتسبق حالة الشحنة). الدوال `summaryClassifyKind` / `summaryEffectiveStatus_` والثوابت `SUMMARY_RETURN_*` و`SUMMARY_FINAL_REJECT_KEYWORDS` و`SUMMARY_REJECT_FALLBACK_TO_STATUS` في `Code.gs`.
- الحالة الغريبة في المرتجعات (مثل «مرتجع بالفرع») لا تُخمَّن: تذهب إلى «غير مصنف».
- الرسم الدائري وتبويب الإعدادات (تصنيف الحالات) وتقرير عمر الشحنة (المعلق يُعمَّر كالمفتوح) على نفس التصنيف.
- `listStatusNames` تعرض أيضًا قيم «الحالة النهائية» وهل تُحسب رفض.
- ملخصات محفوظة قديمة: تظهر ملاحظة تطلب «تحديث الداش بورد» (تقسيم المرتجعات غير معروف فيها)؛ ملخص عمر الشحنة صار بنسخة 2 ويُعاد بناؤه.
- اختبارات: `tests/test_status_cards.js` (تكامل: live + cube + دمج الشهور).
- دالتان جديدتان في القائمة: `clearAllSummaries` («Clear ALL Summaries» — تمسح DASHBOARD_SUMMARY و AGE_SUMMARY في ملفات Q1–Q4 وتصفّر التقدم وتبطل الكاش؛ الشيتات الخام لا تُمس) و`rebuildAllSummaries` («Rebuild ALL Summaries» — دفعات قابلة للاستكمال تبني ملخص الداشبورد وعمر الشحنة لكل الشهور).

## [Unreleased] — تبويب «عمر الشحنة» (التقرير الإداري والرقابي الموحد للتسليم والمرتجع)
### Added
- `Code.gs`: action جديد `?action=ageReport&dateFrom=YYYY-MM-DD&dateTo=YYYY-MM-DD&asOf=YYYY-MM-DD[&standards=JSON][&refresh=1]` (دالة `getAgeReport`). تجميع على السيرفر من شيتات الشهور الخام (بدون المرور على الـ snapshots أو فلاتر اللوحة)، مع حذف تكرار رقم البوليصة، وتخزين مؤقت 10 دقائق.
- ثوابت قابلة للتعديل: `AGE_REPORT_GROUPS` (الفروع الداخلة في كل مجموعة جغرافية + معايير السوق/الشركة/المرتجع)، `AGE_RETURN_CLOSED_STATUSES`، `AGE_RETURN_OPEN_KEYWORDS`.
- `index.html`: تبويب «عمر الشحنة» في القائمة الجانبية: كروت الملخص التنفيذي (تسليمات / مرتجعات / مفتوحة)، تحليل المجموعات الثلاث، جداول الفروع (تسليم ومرتجع)، الشحنات المفتوحة وأعلى 5 فروع وقائمة الشحنات، الملاحظات الرقابية وجودة البيانات، المنهجية. تصدير Excel (6 شيتات RTL) وطباعة/PDF.
- `tests/test_age_report.js`: اختبارات منطق الحساب (`node tests/test_age_report.js`).

### Added (تصدير Word)
- زر «تصدير التقرير (Word)»: ملف .docx بنفس تخطيط التقرير المعتمد (ترويسة بالشعار، أقسام مرقّمة، كروت، جداول بترويسة كحلية، رسوم بيانية، تذييل بترقيم الصفحات). المكتبة `docx` تُحمَّل عند أول تصدير فقط.
- رسوم بيانية (Chart.js) في التبويب والتصدير: توزيع التسليم حسب اليوم لكل مجموعة، التسليم حسب الفرع، المرتجعات المغلقة حسب الفرع، المفتوحة المتجاوزة.
- `Code.gs`: `ageReport` يرجّع الآن `dist` (توزيع أيام التسليم) و`minOpenReturnAge/maxOpenReturnAge`.

### Added (ملخص عمر الشحنة المحفوظ في الشيتات)
- تبويب `AGE_SUMMARY` داخل كل Spreadsheet ربع سنوي (يُنشأ تلقائيًا) يخزّن ملخصًا مضغوطًا لكل شهر؛ التقرير يقرأه بدل إعادة قراءة الشيتات الخام (يشتغل في ثوانٍ حتى مع «كل الشهور»).
- دوال القائمة `ARRIVE Dashboard`: `updateCurrentQuarterAgeSnapshots` · `buildMissingAgeSnapshots` · `buildAllAgeSnapshots` (+ `buildAgeSnapshot(month)` وaction `buildAgeSnapshot&sheet=October`).
- الاستثناءات: فلتر تاريخ أو `live=1` يقرآن الشيت الخام؛ الشهر بلا ملخص يُقرأ مباشرة. تاريخ القياس والمعايير وتصنيف المجموعات تُطبَّق وقت القراءة (لا حاجة لإعادة البناء).
- دالة `listStatusNames` (قائمة ARRIVE Dashboard ← List Status Names): تكتب تبويب `STATUS_NAMES` بكل أسماء الحالات المكتوبة في شهور الملف المفتوح وعدد شحناتها وتصنيفها في الداشبورد وفي تقرير عمر الشحنة (لكشف «غير مصنف»).
- `tests/test_age_snapshot.js`: نتائج الملخص = نتائج القراءة المباشرة.
- زر «تحديث الداش بورد» في تبويب الإعدادات يبني الملخصات المحفوظة على السيرفر (`action=buildSummary` للشهر المختار، أو لكل الشهور المتاحة تحت «كل الشهور» بالتتابع مع عرض التقدم) ثم يعيد تحميل البيانات — بدل فتح Google Sheets وتشغيل القائمة. زر «تحديث الآن» العلوي يبقى تحديثًا سريعًا من الملخص المحفوظ.
- تحديث ملخص الداشبورد الأصلي (`buildAndSaveMonthSummary`: قائمة Update Current Quarter / Update All 12 / Batch / `action=buildSummary`) صار يحدّث ملخص عمر الشحنة معه تلقائيًا؛ فشله لا يفشل التحديث الأصلي ويظهر في `ageSnapshot` بنتيجة التحديث، ولا يبدأ بعد 215 ثانية من بدء التنفيذ (يُستكمل بـ Build Missing Months Summary).

### لم يتغير
- لا تغيير في أي دالة حساب/فلترة/SLA/snapshot قائمة. تبويب «عمر الشحنة» مستقل عن فلاتر اللوحة واختيار الشهر.

## [Unreleased] — إعادة تصميم الواجهة والتقارير بهوية ARRIVE (UI فقط)
### Added
- `design-system/` — نظام تصميم مركزي: `arrive-tokens.css` (الألوان/الخطوط/المسافات — مصدر واحد)، `arrive-components.css`، `arrive-dashboard.css`، `arrive-ds.js` (ألوان الرسوم وPDF تُقرأ من الـ tokens)، `logos.js` (الشعار المعتمد)، `build.py` (يدمج كل شيء داخل `index.html` لأن النشر ملف واحد).
- Sidebar يمين + Header (شعار، اسم النظام، آخر تحديث، الإعدادات، طباعة) + لوحة فلاتر مع شرائح الفلاتر النشطة وزر إعادة التعيين.
- بطاقات KPI موحدة بأيقونات؛ شارة الحالة (مطابق / يحتاج متابعة / مخالفة-حرجة) تظهر فقط للمؤشرات التي لها حدود أصلية (نسبة التسليم، SLA، S.R).
- Management Attention: تصنيف الفروع حرج / يحتاج انتباه / تحت السيطرة من حدود SLA الموجودة أصلًا (<70 / 70–90 / ≥90) للفروع ذات 10 شحنات فأكثر.
- جداول: بحث، ترقيم صفحات، رأس ثابت، حالة فارغة موحدة. Skeleton / Empty / Error states. طباعة A4 أفقي برأس ARRIVE.
- تقرير PDF: بانر ARRIVE Blue بالشعار المعتمد، رؤوس أقسام وجداول بألوان الـ tokens، جدول التوصيات (المشكلة | التأثير | الإجراء | المسؤول | الأولوية | الحالة)، صفحة ختام، ترقيم صفحات.

### Changed (عرض فقط)
- ترجمة التسميات الإنجليزية الظاهرة (Delivery Rate، Return Rate، TOTAL SHIPMENTS…) إلى العربية.
- ألوان الرسوم من ARRIVE (أزرق/تركواز/نيلي)، محور الفئات RTL، الشريحة الرابعة في الدونات = «قيد التنفيذ» أزرق.
- إزالة الإيموجي من الواجهة واستبدالها بأيقونات Font Awesome.

### لم يتغير
- `Code.gs` مطابق بايت-ببايت للأصل. لم تتغير أي دالة حساب/فلترة/SLA/صلاحيات/تصدير.

### فجوات معروفة
- خط Cairo غير مضمّن في PDF (يُستخدم Noto Naskh المضمّن) — يحتاج ملف TTF.
- SheetJS CE لا يدعم تنسيق خلايا Excel.
- الشعار PNG وليس Vector.
- أعمدة «التأثير/المسؤول/الحالة» في جدول التوصيات «غير محدد بالمصدر» لأن اللوحة لا تنتجها.
- لا توجد مقارنة بالفترة السابقة على بطاقات KPI الرئيسية (غير موجودة في المنطق الأصلي).

## [Unreleased] — تنظيم الأرشيف + فحص شامل (بدون تعديل كود)
### Added
- `README.md`, `CHANGELOG.md`, `docs/audit.md`.
- مجلد `archive/` يحوي 15 نسخة ZIP تاريخية (AllMonths, AllMonths-Fix, MgmtFix, MgmtReport, PdfImageFix, Reports-Rebuild, Arabic-Reports, Excel-Rotated, PDF-Arabic-Fix, PDF-RTL-Fix, PDF-Arabic-VERIFIED, Filters-V2-CompatFix, AllMonths-CompatFix, LiveFallback-Fix, Perf-Hotfix2).

### Changed
- لا شيء في `Code.gs` أو `index.html` — تم التأكد (MD5) أن نسخة الجذر مطابقة تماماً لآخر نسخة (`LiveFallback-Fix`)، وهي المعتمدة كما هي.

### Verified via code review (بدون تشغيل فعلي)
- White screen / error handling، Apps Script routing، listSheets caching، All Months live-fallback، Cache/Snapshot compatibility check، Filter AND/OR logic، Filter Cube compatibility، Topbar min/max date، PDF/Excel Arabic RTL support.
  انظر `docs/audit.md` للتفاصيل والأدلة (رقم السطر/الدالة لكل بند).

### Not verified (يتطلب بيئة حقيقية)
- التشغيل الفعلي على Google Apps Script المنشور، واختبارات 1–13 المطلوبة على بيانات حية.

## [Unreleased] — Production Debug: 3 إصلاحات حقيقية (انظر docs/production-debug-fixes.md)
### Fixed
- **Bug #1 (White Screen):** `init()` في `index.html` — كل استدعاء init*Handler أصبح معزولاً بـ try/catch، و`bootDashboard()` محمي بـ try/catch يستدعي `showGsheetError()` عند أي استثناء غير متوقع.
- **Bug #2 (Stale cache بدون تحذير):** إضافة `SUMMARY_CACHE_TTL_MS` (6 ساعات) و `isCacheFresh()`. `ensureMonthSummaryCached()` يعيد التحقق الحي عند تجاوز 6 ساعات (لأي شهر فردي أو All Months)، ويعرض تحذير `'stale'` واضح عند فشل التحقق الحي والاعتماد على كاش قديم.
- **Bug #3 (listSheets بدون قفل تزامن):** `listSheetsPayload()` في `Code.gs` أصبح يستخدم `LockService.getScriptLock()` عند Cache Miss، مع إعادة فحص الكاش بعد الحصول على القفل، و`buildSheetsListAndCache_()` الجديدة تحمل منطق البناء نفسه دون تغيير.

### Verified (Code-level tests فقط — انظر التقرير للتفاصيل)
TEST 1–8 كلها PASSED (منطق منسوخ حرفياً من الملفات الحقيقية + Mocks لـ Node.js)، بالإضافة إلى Syntax Check لكلا الملفين.

### Not verified
- لا يوجد Live Apps Script Validation ولا اختبار متصفح حقيقي — انظر قسم "ما لم أستطع اختباره" في `docs/production-debug-fixes.md` والخطوات المطلوبة من Mohamed هناك.

## [Unreleased] — Bug #4: تعامل الفلاتر الفارغة (`branch:[""]`) كفلتر حقيقي (انظر docs/production-debug-fixes.md)
### Fixed
- **Bug #4 (مؤكَّد بـ Diagnostic إنتاج فعلي):** `summaryParseFilters()` في `Code.gs` أصبحت تُعيد `sanitizeFilters_(filters)` بدل `filters` الخام. دالة جديدة `sanitizeFilters_()` تحذف من كل بُعد القيم `""`/فراغ فقط/`null`/`undefined` (مع الحفاظ على `0`/`false`/أي قيمة حقيقية أخرى كما هي). إصلاح جانبي: فحص `hasServerFilters` للمُعامل القديم `params.branch` أصبح يستخدم `summaryNormText(params.branch)` بدل القيمة الخام. هذه نقطة عنق واحدة تغطي تلقائياً: `hasServerFilters` في كلا الدالتين، Filter Cube، `summaryRowMatchesFilters`، ومسار All Months المفلتر لكل شهر.

### Verified (Code-level — نُفِّذت فعلياً بالكود الحقيقي المنسوخ من Code.gs)
- كل أمثلة التطبيع الثمانية من الطلب + الاختبارات الثلاثة المطلوبة (Request A مقابل B، فلاتر متعددة فارغة، فلتر مختلط Cairo) + اختبار عدم-Regression لـ `dateFrom` — كلها PASSED. Syntax Check PASSED.

### Not verified
- لا يوجد Live Google Validation لرقم `total` الفعلي (870509) — يتطلب تنفيذ Mohamed لنفس أداة التشخيص بعد رفع `Code.gs`.
- لم يُعثر على مسار Frontend حالي يُنتج فعلياً `filters:{branch:[""]}` (كل المسارات المفحوصة محمية بالفعل) — لم يُعدَّل أي شيء في `index.html` لعدم وجود دليل.

## [Unreleased] — Bug #5: أداء August (aggregatePassMs) — انظر docs/production-debug-fixes.md
### Fixed
- **Bug #5 (أداء، مؤكَّد بحساب رياضي من القياس الفعلي):** `getMonthDashboardSummary()` في `Code.gs` — دالة جديدة `formatDayKeyCached(d)` تحفظ نتيجة `Utilities.formatDate` بمفتاح "ساعة UTC" بدل استدعائها لكل صف. استبدال استدعاءي `Utilities.formatDate` داخل حلقة الـ aggregate (لـ `dayKey` و `cubeDayKey`) بالدالة الجديدة. لا تغيير في أي رقم Summary/KPI/فلتر/All Months.

### Verified (Code-level — بمنسّق توقيت Intl حقيقي على Africa/Cairo، وليس Mock مبسّط)
- 106,767 صف اختبار (شاملة نافذة 22:00–24:00 UTC الحرجة) → صفر اختلاف في القيمة الناتجة، وانخفاض استدعاءات `Utilities.formatDate` الحقيقية من 106,767 إلى 744 (99.30%-). اكتُشف وأُصلح Bug حقيقي في محاولة أولى بنسخة Cache يومية (بدل الساعة) أثناء هذا الاختبار نفسه، قبل وصولها لملف الإنتاج.
- كل اختبارات Bug #1–#4 السابقة أُعيد تشغيلها: لا Regression.

### Not verified
- الرقم الفعلي الحقيقي لـ `aggregatePassMs` بعد الإصلاح على August — يتطلب رفع الكود وتشغيل نفس أداة التشخيص. September–December: لا تغيير، بناءً على توجيه صريح بحصر النطاق في August فقط.

## [Unreleased] — Bug #6: كاش All Months قديم + بناء Snapshots April-August + تمييز الشهور الفارغة (انظر docs/production-debug-fixes.md)
### Fixed
- **Cache Invalidation:** `getSnapshotGenerationStamp_()`/`bumpSnapshotGenerationStamp_()` [جديدتان] في `Code.gs` — طابع نسخة يُخزَّن في PropertiesService، يُحدَّث مرة واحدة داخل `saveMonthSummary_()` بعد كل حفظ ناجح، ويدخل الآن في مفتاح الكاش لكل من `getMonthDashboardSummary` و `getAllMonthsDashboardSummary`. بناء أي Snapshot جديد يُبطل تلقائياً كل نتيجة مخزَّنة سابقاً، بدل انتظار انتهاء TTL (5 دقائق).
- **`buildMissingMonthSnapshots()` [جديدة]:** تبني فقط الشهور بلا Snapshot متوافق (أبريل-أغسطس حالياً)، تتخطى يناير-مارس تماماً. تعيد استخدام `buildAndSaveMonthSummary()` الموجودة أصلاً بدون أي بنية موازية. متاحة عبر قائمة الشيت وعبر `action=buildMissingSummaries`.
- **`renderAllMonthsCompletenessWarning()` في `index.html`:** أصبحت تُميّز شهراً فارغاً (رسالة محايدة رمادية، بدون ⚠، تُحسب ديناميكياً من آخر شهر متضمن) عن شهر فاشل فعلياً (نفس التحذير الكهرماني ⚠ كما كان).

### Verified (Code-level)
- منطق تصنيف emptyMonths/missingSnapshotMonths/partial في `getAllMonthsDashboardSummary` **لم يتغيّر** — تحقّقت بمحاكاة الحالة المطلوبة (Jan-Aug snapshot، Sep-Dec empty) أنه يُنتج `includedMonths=[Jan..Aug], emptyMonths=[Sep..Dec], partial=false` بالضبط، أي أنه كان صحيحاً من الأساس.
- اختبارات Cache-Invalidation، buildMissingMonthSnapshots، والبانر — كلها PASSED (Code-level، Mocks). Syntax Check PASSED. لا Regression على اختبارات Bug #1-#5.

### Not verified
- الرقم الفعلي الحقيقي (870509) والأداء الفعلي بعد بناء الـ Snapshots — يتطلب تنفيذ Mohamed لخطوات النشر والبناء الموثّقة في production-debug-fixes.md.

## [Unreleased] — ميزة جديدة: تنبيهات نشاط العملاء ومخاطر انخفاض الطلبات (PDF) — انظر docs/production-debug-fixes.md
### Added
- صفحة PDF جديدة "تنبيهات نشاط العملاء ومخاطر انخفاض الطلبات" داخل `mgmtGenerateExecutivePdfReport()` (بعد صفحة "حركة العملاء" الموجودة، قبل "التوصيات الإدارية").
- `mgmtClassifyCustomerRisk()`, `mgmtPreviousCalendarMonth()` [دالتان جديدتان، منطق خالص قابل للاختبار بمعزل عن jsPDF/DOM]، `CUSTOMER_ALERT_MIN_PREVIOUS_ORDERS` [ثابت جديد = 20].
- يقارن الشهر الحالي (آخر شهر في فترة تقرير الإدارة) مقابل الشهر التقويمي السابق مباشرة (يُحمَّل عند الحاجة عبر `mgmtEnsureMonthsLoaded()` الموجودة أصلاً)، يعيد استخدام `mgmtBuildSeries('client', ...)` الموجودة أصلاً — بدون أي تعديل في `Code.gs`.

### Verified (Code-level — 21 تأكيداً)
- كل حدود الشرائح (Stopped/Mild/Significant/Critical) مُختبرة بدقة عند القيم الحدّية بالضبط (10%، 25%، 50%). عميل جديد مُستبعَد تماماً، عميل تحت الحد الأدنى مُستبعَد حتى لو توقف، لا احتساب مزدوج، الفرز صحيح. Syntax Check PASSED. لا Regression على Bug #1-#6.

### Not verified
- لا اختبار بصري فعلي لملف PDF الناتج ولا اختبار على بيانات حقيقية — يتطلب تشغيل Mohamed للتقرير من الداشبورد الفعلي.

## [Unreleased] — Audit شامل: June + SLA End-Date Priority + Unknown Status Breakdown + Arabic Normalization (انظر docs/production-debug-fixes.md)
### Fixed
- **Bug #7:** `unknownStatusBreakdown` [حقل جديد] — تفاصيل كل حالة غير مصنفة (عدد + نسبة)، بدل رقم إجمالي مبهم.
- **Bug #8:** `summaryNormalizeArabicForMatch_()` [جديدة] — تطبيع فروق إملائية عربية (أ/إ/آ، ى، ة) عند مقارنة/تصنيف الحالة فقط، بدون تغيير القيمة المعروضة أو اختراع Mapping جديد.
- **Bug #9:** أولوية `Delivery Date` على `Last Status Date` في حساب SLA (Fallback فقط لو الشحنة Delivered وبلا Delivery Date). عمود `delivery` أُضيف كـ Alias تجريبي يحتاج تأكيد الاسم الحقيقي. عداد `missingSlaData` جديد.
- **تصحيح ذاتي حرج:** أول محاولة لـ Bug #9 كسرت `attemptCat` (ميزة Attempt Category الموجودة، تُطبَّق على كل الصفوف) عن طريق الخطأ. اكتُشف وأُصلح قبل التسليم — `attemptDays`/`attemptCat` الآن منفصلان تماماً عن `slaDays` الجديد.
- تحسين `diagnoseMonth` ليشمل حالة الـ Snapshot المباشرة (موجود/فارغ/متوافق) لأي شهر.
- SLA Explanation Tooltip مُضاف أعلى تبويب SLA بالواجهة (Section 9).

### Verified (Code-level)
- All Months Weighted Calculation (Section 11): تحقّقت أنه صحيح أصلاً، بدون تعديل.
- Hardcoded Month List (Section 12): تحقّقت أنه لا يوجد Bug عملي (12 شهراً كاملة مُعرَّفة دائماً).
- اختبار مخصص أثبت أن `attemptCat` غير متأثر إطلاقاً بإصلاح SLA (القيمة نفسها في كل السيناريوهات قبل/بعد). كل اختبارات Bug #1-#6 السابقة: لا Regression.

### Not verified
- **سبب مشكلة June تحديداً** — لم يُعثر على كود خاص بـ June نفسه؛ يتطلب تشغيل `?action=diagnose&sheet=June` من Mohamed لتأكيد حالة الـ Snapshot الفعلية. اسم عمود Delivery Date الحقيقي غير مؤكَّد.

## [Unreleased] — حسم نهائي: أداة تشخيص June كاملة + تأكيد قطعي بعدم وجود عمود Delivery Date
### Fixed/Added
- `diagnoseMonth` أصبحت تُرجع تقريراً كاملاً: Raw Data (rowCount) + Snapshot (exists/empty/compatible) + Summary (total/delivered/deliveryRate) + All Months (included/source/reason) — وعند غياب Snapshot متوافق، تُنفِّذ فعلياً نفس Live Fallback الذي تنفّذه All Months بدل التخمين.
- حُسم نهائياً: لا يوجد عمود "تاريخ التسليم" منفصل في بيانات المشروع — مؤكَّد بنص موجود مسبقاً في index.html (شرح SLA بالإعدادات) يسبق هذه الجلسة، ومؤكَّد إضافياً بفحص SUMMARY_COLUMN_ALIASES/COLUMN_ALIASES المستقلين. SLA End Date الحقيقي دائماً = Last Status Date للشحنات Delivered فقط.

### Not verified
- الأرقام الفعلية الحية (June Total, All Months Total, SLA...) — لا يوجد اتصال شبكي من بيئتي؛ أداة diagnoseMonth المُحسَّنة تعطي Mohamed الإجابة الكاملة بضغطة واحدة بعد الرفع.

## [Unreleased] — Customer Activity Alerts: فصل عدّاد Significant عن Critical (فحص فعلي مؤكِّد لا تغيير في تعريف الشهر)
### Verified (no change needed)
- alertCurrentMonth = آخر شهر فعلي في فترة التقرير، alertPreviousMonth = الشهر التقويمي قبله مباشرة — كان صحيحاً بالفعل ومؤكَّد بكود واختبار فعليين جديدين هذه الجولة.

### Fixed
- `mgmtClassifyCustomerRisk()`: فصل `significantDeclineCount` (Significant فقط الآن) عن `criticalDeclineCount` [حقل جديد] بدل دمجهما.
- `mgmtGenerateExecutivePdfReport()`: بطاقة KPI رابعة "تراجع حرج (Critical)" أُضيفت لصف ملخص الصفحة.

### Not modified
- Code.gs: صفر تعديل. كل منطق الشهر/الحدود/الحد الأدنى/عدم التكرار: بدون تغيير (كان صحيحاً).

### Verified (Code-level — استخراج فعلي جديد من index.html الحالي)
14 حالة اختبار حرفية من رسالة المستخدم، كلها PASSED. صفر Regression على كل اختبارات الجلسة.

## [Unreleased] — Bug #10: أداة تشخيص June (diagnoseJuneStatuses) — بانتظار تشغيل حقيقي
### Added
- `diagnoseStatusBreakdown(sheetName)` [عامة، بدون أي فرع خاص بأي شهر] + `diagnoseJuneStatuses()` [Wrapper بسطر واحد] في Code.gs. مساران HTTP: action=diagnoseStatuses، action=diagnoseJuneStatuses.
- تُرجع: عمود الحالة المُكتشَف، كل القيم الخام بعددها ونوعها، القيم بعد التطبيع، توزيع البواكت، والقيم الخام بالضبط المسؤولة عن Unknown (مرتبة تنازلياً).

### Root Cause الأرجح (لم يُؤكَّد بعد بلا بيانات حية)
`SUMMARY_STATUS_MAP.delivered` يحتوي نصاً عربياً واحداً فقط ("تسليم ناجح") — أي فرق (بما فيه نص إنجليزي "Delivered") يفشل المطابقة بالكامل. يفسر النمط المُلاحَظ (delivered=0, unknown ضخم, returned/rejected سليمتان).

### Fixed
- بق صغير ذاتي: عند إضافة الدالة الجديدة حذفت بالخطأ تعليق "// 9. JSON RESPONSE"، اكتُشف وأُصلح فوراً في نفس الجولة.

### Not modified
- SUMMARY_STATUS_MAP: صفر تعديل (لا قيم مُخمَّنة، كما طُلِب صراحة).

### Verified (Code-level فقط — يختبر الأداة، وليس بيانات June الحقيقية)
اختبار بشيت وهمي يحاكي النمط المُلاحَظ (delivered=0 بسبب نص إنجليزي/عربي مختلف) — الأداة حدّدت المصدر بدقة 100%. Syntax Check PASSED. صفر Regression على كل اختبارات الجلسة.

### Not verified — يتطلب تشغيلك الفعلي
كل الرقم/القيم الحقيقية لـ June، وبالتالي: تحديث SUMMARY_STATUS_MAP الفعلي، إعادة بناء June Snapshot، ومقارنة May/July — كلها بانتظار نتيجة `?action=diagnoseJuneStatuses` منك.

## [Unreleased] — تحسين Executive PDF: ملخص تنفيذي حقيقي + فترة بالسنة + دمج حساب مكرر
### Added
- `pdfMonthDataYear(monthName)` [جديدة] — سنة حقيقية من بيانات الشهر، وليست افتراضاً.
- ملخص تنفيذي تحليلي حقيقي في Page 1 (بنود 1-9 من الطلب): إجمالي+نسب، أبرز نتيجة إيجابية، أبرز مخاطرة (نفس ترتيب أولوية صفحة التوصيات)، مقارنة شهرية حقيقية (جديد كلياً)، ملخص Customer Risk، أهم توصية.
- "فترة التقرير" بصيغة تحتوي السنة + جملة التأطير المطلوبة حرفياً.

### Changed
- `mgmtClassifyCustomerRisk()` أصبحت تُحسَب مرة واحدة مبكراً (بدل مرتين) ويُعاد استخدام نفس النتيجة في الملخص التنفيذي وصفحة Customer Alerts — الدالة نفسها بدون أي تعديل.

### Not modified
- Code.gs: صفر تعديل. `mgmtClassifyCustomerRisk`/`mgmtComputeFindings`/`mgmtCombineKpis` وكل حسابات KPI: بدون تغيير منطقي، فقط إعادة استخدام النتائج.
- ترتيب الصفحات: راُجع ووُجد مطابقاً للمطلوب بالفعل — لم يُعَد ترتيبه.
- ثوابت التنسيق العامة (pdfKpiGrid/pdfDrawTable): لم تُمَس — تصغيرها بدون معاينة بصرية فعلية يحمل خطر قطع نص لا يمكن تأكيده من هذه البيئة.

### Verified (Code-level)
استخراج السنة الحقيقية (بما فيها اختبار قيمتين مختلفتين للتأكد من عدم التثبيت)، صيغ فترة التقرير للحالتين، حساب المقارنة الشهرية، ترتيب الأولوية. Syntax Check PASSED. صفر Regression.

### Not verified
لا معاينة بصرية فعلية للـ PDF الناتج (لا متصفح/محرك jsPDF في بيئتي) — عدد الصفحات وجودة القراءة الفعلية يتطلبان تشغيل Mohamed للتقرير من الداشبورد الفعلي.

## [Unreleased] — إصلاح فراغات فعلية في PDF (بدليل من ملف PDF حقيقي راجعته)
### Fixed
- أُزيلت `doc.addPage()` الإجبارية بين "تحليل أداء الفروع"←"حركة الفروع" وبين "تحليل أداء العملاء"←"حركة العملاء" — كانتا تسببان صفحتين شبه فارغتين (6 أسطر فقط لكل منهما) في الـ PDF الفعلي المُرسَل. الآن يكمل المحتوى في نفس الصفحة عند توفر مساحة (نفس آلية pdfCheckPageBreak الموجودة أصلاً).
- عدد addPage() الصريح: 9 → 7.

### Not modified
- Code.gs: صفر تعديل. كل الجداول/الحسابات/النصوص: بدون تغيير — فقط إزالة فاصل صفحة إجباري غير ضروري.

### Observed (not fixed — outside this request's scope)
فرع "غير محدد" يهيمن على جداول الأسوأ (21,422 شحنة، 99.9% مرتجعة) — يبدو بيانات حقيقية بحقل فرع فارغ، وليس Bug كود. يحتاج قراراً منفصلاً من Mohamed إن أراد التحقيق فيه.

### Verified
Syntax Check PASSED (يؤكد ضمنياً توازن الأقواس بعد التعديل). صفر Regression على كل اختبارات الجلسة.

## [Unreleased] — إصلاح جذري للفراغات: Smart Layout بدل Page Break إجباري
### Root Cause
كل قسم رئيسي في الـ PDF كان يفرض doc.addPage() بشكل غير مشروط، بغض النظر عن المساحة المتبقية — والقسم السابق غالباً يفيض بالفعل لصفحة تالية، فيهدر addPage() الإجباري أي مساحة متبقية على تلك الصفحة الفائضة.

### Fixed
- `pdfSectionStart(doc, font, y, title, minContentHeight)` [دالة جديدة] — تتحقق من وجود مساحة للعنوان + جزء معقول من المحتوى قبل تقرير الحاجة لصفحة جديدة، بدل الإجبار غير المشروط.
- استُبدلت كل الـ 5 مواضع المتبقية من doc.addPage() الإجباري بها. عدد addPage() الصريح: 9 → 3 (الباقي فقط "عند الحاجة الفعلية").

### Not modified
- Code.gs: صفر تعديل. الألوان/الخطوط/الترتيب/المحتوى/الحسابات: بدون أي تغيير — فقط توقيت بدء صفحة جديدة.

### Verified (Code-level — محاكاة jsPDF)
4 سيناريوهات (مساحة كافية/غير كافية للمحتوى/معدومة/الحد الفاصل بالضبط) — كلها PASSED. Syntax Check PASSED. صفر Regression.

## [Unreleased] — فترة تقرير حقيقية دائماً + جداول أكثر إحكاماً
### Fixed
- `periodLabelWithYear`: أزيلت حالة "All Months" الخاصة التي كانت تعرض النص العام "كل الشهور" بدل الفترة الفعلية — الآن تعرض دائماً الفترة الحقيقية بالسنة (مثال: "يناير 2026 – أغسطس 2026")، محسوبة من `months` الفعلية.
- `pdfDrawTable`: `rowH` 15→13، `headerH` 18→16 (الخط 7.3pt لم يتغيّر؛ تحقّقت رياضياً أن لا خطر تداخل نص).

### Not modified
- `pdfKpiGrid`'s `boxH`: تم فحصه ولكن لم يُعدَّل — نص مُكدَّس بمواضع مطلقة داخله، وتصغيره بدون معاينة بصرية يحمل خطر تراكب حقيقي.
- Code.gs: صفر تعديل. كل حسابات KPI/Customer Risk/Findings: بدون تغيير.

### Verified (Code-level)
الفترة الحقيقية تظهر بدل النص العام (بما فيها حالة All Months تحديداً). ارتفاعات الجداول الجديدة آمنة رياضياً. Syntax Check PASSED. صفر Regression.
