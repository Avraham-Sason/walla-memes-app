# משימות לשיפור מקצועיות הפרויקט

סקירה בוצעה על כל המונורפו: `client`, `server`, סקריפטים, Docker, תיעוד ובדיקות.

בדיקות שהורצו:

- `pnpm verify` - עבר, אבל מציג אזהרות engine בגלל חוסר התאמה לגרסת Node.
- `pnpm test:e2e -- --runInBand` - עבר בסביבה המקומית הנוכחית.

## P1 - חשוב לתקן לפני הגשה

- [x] ✅ ליישר את גרסת Node בין ההגדרות, סביבת הריצה וה־types
  - הבעיה: `package.json` דורש `node >=20 <21`, אבל ההרצה המקומית בוצעה עם Node 24 ולכן כל שלב ב־`pnpm verify` מדפיס אזהרת engine. בנוסף, `server/package.json` משתמש ב־`@types/node ^24` למרות שהפרויקט מצהיר על Node 20.
  - קבצים רלוונטיים: `package.json`, `.nvmrc`, `server/package.json`, `pnpm-lock.yaml`.
  - קריטריון סיום: `pnpm verify` רץ בלי אזהרות engine, ו־`@types/node` תואם לגרסת ה־Node המוצהרת.


- [x] ✅ להפוך את בדיקות ה־e2e לעצמאיות מסביבת Mongo מקומית
  - הבעיה: `server/test/app.e2e-spec.ts` נופל לברירת מחדל של `mongodb://127.0.0.1:27017/...`. הבדיקות עברו כאן כי Mongo היה זמין, אבל בסביבה נקייה של מראיין הן עלולות להיכשל בלי הודעה ברורה.
  - קבצים רלוונטיים: `server/test/app.e2e-spec.ts`, `docker-compose.yml`, `package.json`.
  - קריטריון סיום: e2e מריץ Mongo כחלק מהתהליך, או משתמש בפתרון בדיקות מבודד, או לפחות נכשל עם הודעת prerequisite ברורה ופקודת setup חד-משמעית.


- [x] ✅ לתקן את חוסר ההתאמה בין `CLIENT_ORIGIN` לבין פורט ה־Next dev server
  - הבעיה: `README.md` אומר שהלקוח רץ לפי הפורט שמוגדר ב־`CLIENT_ORIGIN`, אבל `client/package.json` מריץ `next dev` בלי `-p`, ולכן בפועל Next יעלה על 3000 כברירת מחדל. שינוי `CLIENT_ORIGIN` עלול ליצור CORS/config mismatch.
  - קבצים רלוונטיים: `README.md`, `client/package.json`, `server/.env.example`, `scripts/setup-dev.mjs`.
  - קריטריון סיום: או שהסקריפט באמת גוזר את פורט הלקוח מ־`CLIENT_ORIGIN`, או שהתיעוד מצהיר ש־Next רץ על 3000 ומגדירים את CORS בהתאם.

## P2 - שיפור מקצועיות ועמידות

- [x] ✅ להפריד בין URL ציבורי ל־URL פנימי לקריאות API מה־Server Components
  - הבעיה: `client/lib/api.ts` משתמש רק ב־`NEXT_PUBLIC_API_URL`, גם לקריאה שמתבצעת מתוך Server Component ב־`client/components/MemeList/index.tsx`. בפריסה אמיתית URL ציבורי של הדפדפן ו־URL פנימי של השרת לא תמיד זהים.
  - קבצים רלוונטיים: `client/lib/api.ts`, `client/components/MemeList/index.tsx`, `client/.env.local.example`, `README.md`.
  - קריטריון סיום: יש למשל `API_INTERNAL_URL` לקריאות SSR ו־`NEXT_PUBLIC_API_URL` לקריאות דפדפן, עם תיעוד ודיפולטים מקומיים ברורים.

- [x] ✅ לחזק ולידציית ENV
  - הבעיה: `server/src/config/configuration.ts` בודק שהמשתנים קיימים, אבל לא מאמת ש־`MONGO_URI`, `IMGFLIP_API_URL` ו־`CLIENT_ORIGIN` הם URLs תקינים ומתאימים. טעות ENV תתגלה מאוחר יותר ובצורה פחות ברורה.
  - קבצים רלוונטיים: `server/src/config/configuration.ts`, `server/.env.example`.
  - קריטריון סיום: ENV לא תקין נכשל בעלייה עם הודעת שגיאה מפורשת, ויש בדיקות ל־URL חסר/לא תקין.

- [x] ✅ להוסיף fallback מקומי ל־seed במקום תלות מלאה ב־Imgflip בזמן setup
  - הבעיה: `pnpm setup:dev` תלוי בקריאה חיצונית ל־`https://api.imgflip.com/get_memes`. אם אין אינטרנט, השירות איטי, או ה־API משתנה, setup של המראיין יכול להיכשל למרות שהקוד עצמו תקין.
  - קבצים רלוונטיים: `server/src/memes/memes.seed.service.ts`, `scripts/setup-dev.mjs`, `README.md`.
  - קריטריון סיום: יש fixture מקומי או cache fallback ל־seed, עם retry/timeout ברור ובדיקה שמכסה תגובת Imgflip לא תקינה.

- [x] ✅ לעדכן את `docs/api-contract.md` כך שישקף את גוף השגיאה האמיתי
  - הבעיה: התיעוד מציג ערכי `error` כמו `BadRequestException`, `NotFoundException`, ו־`ConflictException`, אבל Nest built-in exceptions בדרך כלל מחזירים `Bad Request`, `Not Found`, ו־`Conflict` דרך `getResponse()`. פער כזה נראה לא מקצועי כי חוזה API אמור להיות מדויק.
  - קבצים רלוונטיים: `docs/api-contract.md`, `server/src/common/filters/http-exception.filter.ts`, `server/test/app.e2e-spec.ts`.
  - קריטריון סיום: בדיקות e2e מאמתות גם bodies של שגיאות מרכזיות, והתיעוד תואם בפועל.

- [x] ✅ להחליט בין infinite scroll לבין כפתור `Load more`, או להגדיר fallback ברור
  - הבעיה: `MemeList` מציג גם sentinel ל־IntersectionObserver וגם כפתור טעינה ידני כאשר `hasMore` אמיתי. זה לא שבור, אבל נראה פחות מלוטש כי יש שתי דרכי טעינה במקביל.
  - קבצים רלוונטיים: `client/components/MemeList/hooks.ts`, `client/components/MemeList/components.tsx`, `client/hooks/useInfiniteMemes.ts`.
  - קריטריון סיום: בדפדפנים שתומכים ב־IntersectionObserver יש infinite scroll או כפתור, לא שניהם; בדפדפנים ללא תמיכה יש fallback ידני ברור.

- [x] ✅ לשפר נגישות וטקסטים במודל עריכת meme
  - הבעיה: כפתור הסגירה העליון וכפתור הביטול משתמשים באותו label נגיש (`Cancel`/`ביטול`), ולכן לקורא מסך יש שתי פעולות עם אותו שם אך התנהגות/מיקום שונים. בנוסף, אין תווית ייעודית כמו `Close dialog`.
  - קבצים רלוונטיים: `client/components/EditMemeModal/components.tsx`, `client/lib/i18n.ts`, `client/components/MemeList/MemeListClient.test.tsx`.
  - קריטריון סיום: לכפתור הסגירה יש label נפרד בשתי השפות, והבדיקות מחפשות פעולות לפי accessible name ייחודי.

## P3 - פוליש נוסף

- [x] ✅ להוסיף בדיקות לנתיבי כשל שלא מכוסים מספיק
  - הבעיה: יש בדיקות טובות ל־happy path, אבל חסרים כיסויים לכשלי seed, ENV לא תקין, race/abort בזמן חיפוש, וכפתור fallback כשאין IntersectionObserver.
  - קבצים רלוונטיים: `server/src/memes/memes.seed.service.spec.ts`, `client/components/MemeList/MemeListClient.test.tsx`, `client/hooks/useInfiniteMemes.ts`.
  - קריטריון סיום: יש בדיקות שמוכיחות שהמערכת מתנהגת טוב גם כש־Imgflip מחזיר payload לא צפוי, כשמשנים חיפוש מהר, וכשהדפדפן לא תומך ב־IntersectionObserver.

- [x] ✅ לאחד מדיניות formatting בין client ו־server
  - הבעיה: ב־server יש `format` ו־Prettier דרך ESLint, אבל ב־client אין סקריפט format מקביל ואין סקריפט root אחיד. זה לא שובר build, אבל במטלת בית זה מוריד תחושת אחידות.
  - קבצים רלוונטיים: `package.json`, `client/package.json`, `server/package.json`, `client/eslint.config.mjs`, `server/eslint.config.mjs`.
  - קריטריון סיום: יש `pnpm format` או `pnpm format:check` ברמת root, והוא מכסה את שני הצדדים בצורה עקבית.

- [x] ✅ להוסיף תיעוד קצר על מגבלות production מכוונות
  - הבעיה: `PATCH /api/memes/:id` לא דורש authentication, וזה מוסבר ב־README, אבל כדאי לרכז גם רשימת production gaps מפורשת כדי שמראיין יבין שזה tradeoff מודע ולא שכחה.
  - קבצים רלוונטיים: `README.md`, `docs/api-contract.md`, `server/src/memes/memes.controller.ts`.
  - קריטריון סיום: יש סעיף קצר שמפריד בין scope של מטלת הבית לבין מה שהיה נוסף בפרודקשן: auth, הרשאות, audit log, rate limits לפי משתמש, ו־CSRF/credentials אם מוסיפים cookies.
