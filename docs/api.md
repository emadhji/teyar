# واجهات البرمجة

المسار الأساسي المحلي `http://127.0.0.1:3100/api`. يعرض Swagger في `/api/docs` نماذج الطلبات. لتجربة المسارات المحمية سجّل الدخول ثم الصق قيمة `accessToken` في Authorize. تستمر صلاحية رمز الوصول 15 دقيقة والجلسة سبعة أيام. يعيد التجديد زوجاً جديداً من الرموز ويلغي الجلسة السابقة. يلغي تسجيل الخروج كل جلسات المستخدم.

| الطريقة | المسار بعد /api | النطاق |
|---|---|---|
| GET | /health | فحص قاعدة البيانات |
| POST | /auth/login و /auth/refresh | البريد وكلمة المرور أو رمز التجديد |
| GET | /auth/me | المستخدم الحالي |
| POST | /auth/logout | جميع جلسات الحساب الحالي |
| GET | /users و /audit-logs | المدير |
| GET | /areas و /subscribers و /meters | ملكية المشترك أو منطقة المحاسب أو جميع المناطق للمدير |
| GET | /meters/{number}/readings | أحدث 366 قراءة ضمن النطاق |
| GET | /meters/{number}/estimate/{cycle} | تقدير حتى آخر قراءة مع حالة اكتمال البيانات |
| GET | /cycles و /tariffs | جميع المستخدمين المسجلين |
| GET | /invoices و /payments | حسب الصلاحية والمنطقة، وتختفي المسودات عن المشترك |
| POST | /invoices/{id}/review | المحاسب ضمن منطقته أو المدير، تحويل REVIEW إلى DRAFT مع ملاحظة داخلية note من 5 إلى 1000 محرف |
| POST | /objections/{id}/start | المحاسب ضمن منطقته أو المدير، من OPEN إلى IN_PROGRESS |
| POST | /objections/{id}/decide | من IN_PROGRESS فقط، مع password وreason من 5 إلى 1000 محرف وaction بقيمة RESOLVE أو REJECT أو REFUND |
| POST | /invoices/{id}/approve | المحاسب ضمن منطقته أو المدير، للمسودات فقط |
| GET | /wallet | محفظة المشترك وآخر 100 حركة |
| POST | /wallet/topups | المشترك، مبلغ صحيح من 1 إلى مليون وطلب UUID فريد |
| POST | /invoices/{id}/pay | المشترك المالك، يحدّد الخادم القيمة |
| GET و POST | /faults | المشترك يرسل ويستعرض بلاغاته والمدير يقرأ الكل |
| GET و POST | /objections | المشترك يرسل ويستعرض اعتراضاته ويقرأ الموظف ضمن نطاقه |
| GET | /notifications | آخر 100 إشعار للمستخدم |
| GET | /account و /account/sessions | بيانات الحساب والجلسات النشطة للمشترك |
| POST | /account/contact و /account/password | الحقول email وphone أو next مع password الحالية |
| POST | /account/preferences | قيمتان منطقيتان notifyFinance وnotifySupport |
| POST | /account/meters/{number}/budget | amount بالليرة، والصفر لإلغاء التنبيه |
| POST | /account/sessions/{id}/revoke | إنهاء جلسة أخرى للمشترك |
| POST | /account/notifications/{id}/read | صفر لتحديد الكل كمقروء |
| GET | /objections/{id}/attachment | تنزيل مرفق الاعتراض المصرح به |
| GET | /reports | المحاسب ضمن منطقته أو المدير |

## تجربة بيانات فعلية عبر Swagger

1. سجّل الدخول بحساب المحاسب واطلب `GET /invoices`. اختر مسودة العداد 100234 للدورة 2026-06 واحتفظ بمعرّف الفاتورة.
2. نفذ `POST /invoices/{id}/approve`. يصدر النظام إشعاراً للمشترك ويسجّل الاعتماد.
3. سجّل الدخول بحساب `user01@teyar.test` واستبدل رمز الوصول في Authorize. تحقّق من الإشعار والفاتورة وقيمتها 36,000 ليرة تجريبية.
4. اشحن المحفظة عبر `POST /wallet/topups` بالطلب التالي. استخدم UUID جديداً لكل شحنة مختلفة.

```json
{"password": "<كلمة مرور المشترك>", "amount": 50000, "requestId": "a66ae3ed-6495-4db4-b134-fd0468934fb1"}
```

5. ادفع الفاتورة عبر `POST /invoices/{id}/pay` مع جسم الطلب `{"password":"<كلمة مرور المشترك>"}`. إذا كان الرصيد الابتدائي صفراً يصبح 14,000 ليرة. تحقق من الإيصال عبر `GET /payments`.

تغيّر هذه التجربة بيانات التطوير. للاختبار القابل للتكرار استخدم `pnpm test` على المخطط المعزول.

## جلسات المتصفح

يستخدم عميل React المسار النسبي `/api` والترويسة `X-Teyar-Client: web`. يمرر Vite الطلبات إلى الخادم على المنفذ المحدد في ملف البيئة. يتطلب النشر الفعلي توجيه المسار من الأصل نفسه واستخدام HTTPS.

- `POST /auth/browser` يقبل البريد وكلمة المرور ويضبط ملف تعريف ارتباط HttpOnly وSameSite=Strict ضمن مسار API. يُفعّل Secure في الإنتاج.
- `GET /auth/browser` يعيد المستخدم الحالي أو قيمة فارغة دون إرسال رمز للجافاسكربت.
- يتحقق الخادم من صلاحية الجلسة ومن تفعيل الحساب ودوره في كل طلب محمي. تبقى آلية Bearer متاحة لعملاء API.
- `POST /auth/logout` يبطل جلسات الحساب ويمسح ملف تعريف الارتباط. يُمسح مخزن استعلامات البيانات عند تبديل الحساب.

## التسجيل والربط والملف

- GET /auth/areas وPOST /auth/register متاحان للتسجيل الذاتي بدور المشترك فقط.
- GET /meter-links للمدير ولصاحب الطلب وPOST /meter-links للمشترك.
- POST /meter-links/:id/approve وPOST /meter-links/:id/reject للمدير فقط.
- GET /customers/:id للمدير وصاحب الحساب والمحاسب ضمن نطاق منطقته.

## صيانة الاتصال

يُرجع GET /meters سجلات صيانة العداد ضمن faults وفق نطاق المستخدم. يستخدم المدير POST /admin/meters/:number/maintenance ويرسل action وfaultId وnote. تتسلسل الإجراءات من record ثم start ثم result إلى restore. يبدأ العداد المنقطع سابقاً من start. استخدم faultId بقيمة صفر لإنشاء بلاغ عند التسجيل أو بدء صيانة قديمة، وإلا أرسل رقم البلاغ. يلزم وصف من 3 إلى 500 محرف حتى خطوة التأكيد التي تقبل وصفاً فارغاً. يحدّث الخادم حالة البلاغ والعداد والإشعار والتدقيق في معاملة واحدة.

## إدارة الارتباط والتحصيل

- `GET /unlinks` يعرض طلبات المشترك نفسه أو جميع الطلبات للمدير.
- `POST /assignments/:id/unlink` يتطلب `reason` و`password` من المشترك الحالي. استخدم معرّف الفترة من `assignments[0].id` في سجل العداد.
- `POST /unlinks/:id` للمدير يقبل `state` بقيمة `APPROVED` أو `REJECTED` و`decision` بنص سبب الرفض أو سلسلة فارغة عند الموافقة. تعارض الحالة يعيد 409.
- `GET /admin/registrations` يعرض بيانات التسجيل للمدير.
- `POST /invoices/:id/remind` للمدير أو محاسب المنطقة وفق تفضيل الإشعارات المالية وفاصل 24 ساعة.
- يقبل الشحن التجريبي الحقل الاختياري `method` بقيمة `wallet` أو `card` أو `voucher`. لا تُرسل أرقام بطاقات أو بيانات مصرفية.
