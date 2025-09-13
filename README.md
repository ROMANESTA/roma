# SinJim — سين/جيم (Discord Activity)
لعبة أسئلة وأجوبة تعمل كـ Discord Activity. تدعم:
- وضع الشاشة المشتركة (بدون أونلاين): المضيف يضغط والآخرون يشاهدون داخل القناة الصوتية.
- وضع الأونلاين (اختياري) عبر Supabase Realtime: كل لاعب يختار الإجابة من جهازه ويتم احتساب النقاط تلقائيًا.

## الإعداد السريع
1) ضع `CLIENT_ID` في `sdk.js` (مضبوط لك هنا).
2) (اختياري) لتفعيل الأونلاين: حرّر `env.js` وأدخل `SUPABASE_URL` و`SUPABASE_ANON_KEY`.
3) ارفع المجلد إلى GitHub Pages وخذ الرابط العام (مثل: `https://USERNAME.github.io/sinjim/`).
4) في Discord Developer Portal → Activities:
   - Settings: فعّل Enable Activities.
   - URL Mappings: PREFIX `/` , TARGET رابط GitHub Pages.
5) Installation: Install to Server، ثم شغّل اللعبة من App Launcher في القناة الصوتية.

## بنك الأسئلة
- عدّل `questions.json` لإضافة أسئلة جديدة (صيغة: نص السؤال، 4 اختيارات، مؤشر الإجابة الصحيحة).
