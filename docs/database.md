# قاعدة البيانات

راجع [المخطط الكامل](../apps/api/prisma/schema.prisma) و[ترحيل PostgreSQL الأول](../apps/api/prisma/migrations/20260101000000_init/migration.sql). يضيف [ترحيل المشترك](../apps/api/prisma/migrations/20260702000000_subscriber/migration.sql) جدول المرفقات وحقول الميزانية والتواصل والتفضيلات. يحفظ PostgreSQL تغييرات الحالة والقرار في سجل JSONB لكل اعتراض وبلاغ.

```mermaid
erDiagram
  areas o|--o{ users : staff
  users ||--o{ sessions : authenticates
  users ||--o| subscribers : profile
  users ||--o{ notifications : receives
  users ||--o{ audit_logs : performs
  users o|--o{ invoices : approves
  users ||--o{ wallet_transactions : initiates
  areas ||--o{ meters : contains
  subscribers ||--o{ meters : owns
  meters ||--o{ meter_readings : measures
  tariffs ||--o{ meters : prices
  tariffs ||--o{ tariff_tiers : defines
  billing_cycles ||--o{ invoices : groups
  meters ||--o{ invoices : billed
  meter_readings ||--o{ invoices : opening
  meter_readings ||--o{ invoices : closing
  invoices ||--o{ invoice_items : contains
  invoices ||--o| payments : settles
  subscribers ||--o| wallets : holds
  wallets ||--o{ wallet_transactions : records
  wallet_transactions ||--o| payments : funds
  payments ||--o| refunds : reversed
  wallet_transactions ||--o| refunds : credits
  objections ||--o| refunds : authorizes
  invoices ||--o{ objections : disputed
  objections ||--o| objection_files : includes
  meters ||--o{ fault_reports : concerns
```

- تخزّن القراءات بالكيلوواط الساعي بدقة ثلاث منازل عشرية. تُحسب المبالغ بالليرة السورية ويقرّب كل بند إلى أقرب ليرة.
- تجمع المفاتيح الأجنبية المركبة رقم العداد مع معرف قراءة البداية والنهاية. يقيّد مفتاح فريد كل عداد بفاتورة واحدة للدورة نفسها.
- لا يتكرر توقيت القياس للعداد نفسه. غياب قراءة الحد يمنع التهيئة من إنشاء فاتورة ناقصة.
- يمنع PostgreSQL الرصيد السالب والمبالغ السالبة وتكرار دفعة الفاتورة. ترفض مشغلات قاعدة البيانات تعديل أو حذف صفوف سجل المحفظة وسجل التدقيق.
- يتبع الاعتراض مالك الفاتورة والبلاغ مالك العداد. نقل ملكية العدادات مستبعد من هذه المرحلة ويتطلب حفظ تاريخ الاشتراك قبل دعمه.
- يربط [ترحيل المحاسب](../apps/api/prisma/migrations/20260703000000_accountant/migration.sql) كل استرداد بدفعة واعتراض وحركة ائتمان فريدة. يمنع مشغّل قاعدة البيانات حذف الاسترداد أو تعديله. يحفظ الترحيل ملاحظة المراجعة الداخلية وتاريخها في الفاتورة.
