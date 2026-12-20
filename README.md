# tableForm

برنامه‌ای فارسی و راست‌چین برای تبدیل جدول‌های Word به کد HTML سازگار با قالب رسمی.

## استفاده

- یک فایل DOCX را باز کنید یا جدول را مستقیماً از Word کپی و جای‌گذاری کنید.
- سند اصلی را در ستون ورودی و متن کامل سند با کد HTML در محل جدول‌ها را در ستون خروجی ببینید. فایل جدید را می‌توانید در هر قسمت ستون ورودی رها کنید.
- با دکمه تنظیمات کنار هر جدول، جهت متن، سطرهای عنوان و جمع و سبک HTML همان جدول را تغییر دهید.
- با دکمه «کپی کل سند»، همه متن و کد جدول‌ها را یکجا کپی کنید یا فایل TXT دانلود کنید. خروجی HTML کامل، قطعه کد HTML و پیش‌نمایش نیز در دسترس هستند.
- برای اسناد مختلف می‌توانید چند برگه باز کنید. اسناد در مرورگر همان دستگاه ذخیره می‌شوند.

فایل‌های DOCX، HTML و TXT پشتیبانی می‌شوند. فایل‌های DOC قدیمی را ابتدا در Word به DOCX تبدیل کنید. تمرکز برنامه بر متن و جدول‌های بدنه سند است؛ از تصاویر، پاورقی‌ها و اشیای پیچیده Word خروجی کامل ایجاد نمی‌کند.

## Development

```powershell
npm install
npm run dev
```

Production / offline testing:

```powershell
npm run build
npm start
```

Open http://localhost:3000. The production build generates a static site in `out/` and an automatically versioned service worker. Once the app finishes caching, install it using Chrome or Edge's install button. It can then open and process files offline.

## Vercel

Import the repository into Vercel, selecting this project folder as the root directory if needed. The `vercel.json` configuration selects the **Other** framework preset, runs `npm run build`, and serves the static `out` directory. No backend, API keys, or environment variables are required. The deployed HTTPS site supports PWA installation.

