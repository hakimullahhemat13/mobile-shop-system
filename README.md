# Hemat Mobile Shop System

د موبایل خرڅلو دوکان لپاره Advance سیسټم — Offline + Online، په ډېرو څانګو کې.
برانډ: **Hemat Software House**

## اوس څه لري (v0.1)

- ډیټابېس `mobile_shop_db`: ۳۳ جدولونه او ۳ Views (`database/schema.sql`)
- Backend: Node.js + Express، port **5001**
- Frontend: React + TypeScript، port **5174**
- لومړی Admin جوړول، Login، Dashboard لنډیز
- پښتو / دري / انګلیسي

## چلول

1. ډیټابېس جوړ کړه:
   `mysql -u root -p -e "SOURCE database/schema.sql"`
2. `Setup-Mobile-Shop.bat` وچلوه.
3. په `server/.env` کې `DB_PASSWORD` او `JWT_SECRET` ولیکه.
4. `Start-Mobile-Shop.bat` وچلوه.
5. براوزر کې `http://localhost:5174` خلاص کړه او لومړی Admin جوړ کړه.

Health check: `http://localhost:5001/api/health`

## بل پړاوونه

موبایلونه او سټاک (IMEI)، خرڅلاو، قسطونه، Trade-in، ترمیم، وارنټي،
راپورونه، Backup، او مرکزي سرور ته Sync.
