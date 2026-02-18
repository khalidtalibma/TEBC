# نشر المشروع بعد التنظيف

هذا الملف تم توليده تلقائيًا بعد تنظيف الأرشيف.

## ماذا تم تنظيفه؟
- حذف مجلد `app/` (نسخة مكررة كانت تسبب لخبطة)
- حذف ملف `app.tar.gz` (أرشيف داخلي غير مطلوب)
- حذف ملفات macOS مثل `.DS_Store` و `__MACOSX` إن وجدت

## هيكل المشروع المتوقع
- `apps/api` : خادم Node/Express
- `apps/web` : واجهة
- `apps/pocketbase` : PocketBase (يحتاج تخزين دائم Volume/Disk)

## Railway (نشر API فقط - الأسهل)
1) اربط GitHub ثم Deploy repo
2) Settings → Root Directory: `apps/api`
3) Build: `npm install`
4) Start: `npm start`
5) أضف Environment Variables اللازمة (JWT_SECRET وغيرها)

## ملاحظة مهمة
لا ترفع ملفات `.env` إلى GitHub. ضعها كمتغيرات بيئية داخل منصة الاستضافة.
