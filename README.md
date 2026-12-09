# GLOBAL E-AUCTION — Enterprise Industrial Marketplace

यह industrial B2B marketplace है। Buyers scrap, surplus equipment, machinery, vehicles और अन्य industrial assets खोज सकते हैं, listings की तुलना कर सकते हैं, sellers को enquiry भेज सकते हैं और auction workflows इस्तेमाल कर सकते हैं। Sellers listings और inventory संभालते हैं। Admin users, verification, categories, auctions, reports, deposits और payment configuration संभालता है।

## प्रोजेक्ट का नक्शा

| हिस्सा | फ़ाइलें और काम |
| --- | --- |
| Browser app | `src/main.tsx` React शुरू करता है। `src/App.tsx` public routes और protected dashboards तय करता है। |
| Public pages | `src/pages/public/` में homepage, marketplace, listing details, seller profile, category directory, comparison, live/upcoming auctions, bulk upload, pricing, contact, sell-through और logistics pages हैं। `src/pages/product/` में auction details और bid UI हैं। |
| Accounts और dashboards | `src/pages/auth/` में login और registration हैं। Buyer, seller और admin dashboards उनके नाम वाले folders में हैं। `src/pages/portal/` में dual-role portal है। |
| Shared UI और state | `src/components/` में cards, filters, pagination, modals, dashboards और bid charts हैं। `src/context/AuthContext.tsx` और `MarketplaceContext.tsx` session और marketplace state संभालते हैं। Watchlist, compare IDs, recent/saved searches, registrations और price alerts जैसी client state browser के `localStorage` में भी रहती है। |
| API client और types | `src/services/apiClient.ts` Axios से `/api` पर requests भेजता है। `src/services/` में feature-specific clients हैं। `src/types/index.ts` में shared data shape और `src/utils/rbac.ts` में frontend permissions helpers हैं। |
| Server | `server.ts` Express routes, Vite development middleware, static uploads, production frontend, health endpoint और source export संभालता है। |
| Authentication | `server/middleware/auth.ts` password hashing, session token, cookie और role checks संभालता है। Server permissions अलग से लागू करता है। |
| Persistence | `server/config/env.ts` environment पढ़ता है। `server/db/store.ts` backend data operations और startup seed संभालता है। `server/db/postgresStore.ts` PostgreSQL connection और transactions चलाता है। `server/models/mongooseModels.ts` MongoDB mode की schemas रखता है। |
| Seed data और files | `src/data/` में bundled sample accounts, auctions, listings और categories हैं। `server/data/store.json` optional local runtime snapshot है। `uploads/` में runtime attachments होते हैं। `src/assets/images/` में site की bundled images हैं। |
| Build | React, TypeScript, Vite, Tailwind CSS, Lucide, Axios और Express। `package.json` scripts/dependencies बताता है। `tsconfig.json` compiler config है और `vite.config.ts` frontend build config है। |

## Backend API

सभी नीचे दिए हुए paths के आगे `/api` लगता है। Method और पूरा payload संबंधित route फ़ाइल में देखें।

| Route file | मुख्य काम |
| --- | --- |
| `authRoutes.ts` | `/auth/register`, `/auth/login`, `/auth/me`, logout, profile update, seller directory |
| `listingRoutes.ts` | `/listings`, listing detail, create/edit/delete/renew, bulk upload और listing reports |
| `auctionRoutes.ts` | `/auctions`, auction create/status/delete, bidder registration और bids |
| `inquiryRoutes.ts` | Listing enquiries और buyer/seller enquiries का status/reply |
| `adminRoutes.ts` | Users, roles, categories, settings, EMD, bid audit, reports और recycle bin |
| `catalogueRoutes.ts` | Catalogue import, review, publish, deletion और linked records |
| `contactRoutes.ts` | Public contact settings, business enquiries और admin follow-ups |
| `enterpriseRoutes.ts` | Auction leads, logistics, verification, quotations और purchase requirements |
| `monetizationRoutes.ts` | Subscription plans, payments, listing orders, ads और platform revenue |
| `ecosystemRoutes.ts` | Ecosystem workflows, notifications और admin operations |
| `uploadRoutes.ts` | Upload endpoints और local file storage |

Catalogue parsing `server/services/catalogueParser.ts` में है। Excel, PDF और Word parsing की dependencies शामिल हैं। Gemini और Razorpay credentials optional server-side configuration हैं। उन्हें तभी भरें जब संबंधित feature का उपयोग करना हो।

## 1. Windows पर प्रोजेक्ट खोलें

PowerShell में उस directory पर जाएँ जहाँ `package.json` और `server.ts` हैं। इस workspace में path है।

```powershell
Set-Location -LiteralPath 'C:\website\Global E-Marketplace\GLOBAL-E-AUCTION-ENTERPRISE-INDUSTRIAL-MARKETPLACE-09-main'
node --version
npm.cmd --version
git --version
npm.cmd install
Copy-Item -LiteralPath '.env.example' -Destination '.env'
```

मौजूदा `.env` को बनाए रखें और उसमें नई setting जोड़ें। इस project के लिए Node.js 24 और npm से शुरुआत करें। `package-lock.json` वाली clean checkout पर `npm.cmd ci` इस्तेमाल करें। `npm.cmd` PowerShell के `npm.ps1` execution-policy conflict से बचाता है।

## 2. pgAdmin में PostgreSQL server खोलें

pgAdmin client है। PostgreSQL Windows service database चलाती है। App और pgAdmin दोनों उसी PostgreSQL server से अलग-अलग जुड़ते हैं।

1. pgAdmin में पहले से मौजूद PostgreSQL 18 server खोलें। पहली बार हो तो `Servers → Register → Server` खोलें।
2. General में Name `PostgreSQL 18 Local` रखें।
3. Connection में Host `127.0.0.1`, Port `5432`, Maintenance database `postgres` और Username `postgres` भरें। PostgreSQL install करते समय सेट किया हुआ database password दें।
4. Save करें। Server के नीचे `Databases → postgres` पर right-click करके `Query Tool` खोलें।
5. नीचे के statements **एक-एक करके** चलाएँ। दूसरे statement के समय Query Tool में auto-commit चालू रखें।

```sql
CREATE ROLE marketplace_app LOGIN PASSWORD 'REPLACE_WITH_YOUR_OWN_PASSWORD';
```

```sql
CREATE DATABASE global_e_marketplace OWNER marketplace_app;
```

Database बना हुआ हो तो उसे refresh करके देखें। उसी database का उपयोग तभी करें जब वह इसी project के लिए बना हो और app role को आवश्यक access हो। इसी नाम का role पहले से हो तो उसका मौजूद login/password इस्तेमाल करें।

- [pgAdmin में server connection](https://www.pgadmin.org/docs/pgadmin4/latest/connecting.html)
- [PostgreSQL में database बनाना](https://www.postgresql.org/docs/18/manage-ag-createdb.html)

## 3. App की .env सेट करें

`.env` को source folder में खोलें और अपने environment के अनुसार इन values को सेट करें।

```dotenv
DATABASE_URL="postgresql://marketplace_app:REPLACE_WITH_YOUR_OWN_PASSWORD@127.0.0.1:5432/global_e_marketplace"
MONGODB_URI=
VITE_API_BASE_URL="/api"
PORT=3000
FREE_MARKETPLACE_LAUNCH=true
ALLOW_DEMO_AUTH=true
```

URL में password के special characters percent-encode करें। उदाहरण के लिए `@` की जगह `%40`, `#` की जगह `%23` और `%` की जगह `%25`। pgAdmin के password box में मूल password डालें। स्थिर session signing के लिए अपनी local `.env` में randomly generated `JWT_SECRET` रखें। बिना secret के app restart पर पुराने sessions expire हो जाते हैं।

`DATABASE_URL` दी हो तो server PostgreSQL इस्तेमाल करता है और connection error startup में दिखाता है। यह खाली हो तो `MONGODB_URI` कॉन्फ़िगर होने पर MongoDB की कोशिश होती है। दोनों खाली हों, या MongoDB connection fail हो, तो JSON mode चलता है।

## 4. App चलाएँ और verify करें

पहली PowerShell window में चलाएँ।

```powershell
npm.cmd run dev
```

Browser में [स्थानीय वेबसाइट](http://localhost:3000/) और [health endpoint](http://localhost:3000/api/health) खोलें। दूसरी PowerShell window में जाँचें।

```powershell
(Invoke-RestMethod 'http://127.0.0.1:3000/api/health').dbMode
Invoke-RestMethod 'http://127.0.0.1:3000/api/listings' | Get-Member -MemberType NoteProperty
```

Health में `postgresql` दिखना चाहिए। `local-store` दिखने पर `.env` की location, variable spelling और वरना current PowerShell environment में inherited variable देखें। Setting बदलने के बाद app restart करें।

### pgAdmin से data की जाँच

`global_e_marketplace` पर Query Tool खोलें। पहली सफल app startup `public.marketplace_store` बनाती है। pgAdmin tree में `Schemas → public → Tables` को refresh करें। App पहली startup पर bundled `store.json` को मौजूदा normalization के साथ लेती है। फाइल उपलब्ध न होने पर source में मौजूद sample seed इस्तेमाल होता है। PostgreSQL की row बन जाने के बाद आगे वही data source बनती है।

```sql
SELECT current_database(), current_user;

SELECT
  updated_at,
  jsonb_array_length(state->'users') AS users,
  jsonb_array_length(state->'listings') AS listings,
  jsonb_array_length(state->'auctions') AS auctions,
  jsonb_array_length(state->'categories') AS categories
FROM public.marketplace_store
WHERE id = 1;

SELECT listing->>'listingCode' AS code,
       listing->>'title' AS title,
       listing->>'status' AS status
FROM public.marketplace_store AS store
CROSS JOIN LATERAL jsonb_array_elements(store.state->'listings') AS item(listing)
WHERE store.id = 1
LIMIT 10;
```

Persistence की जाँच के लिए `/register` से एक local test buyer बनाएँ, count query फिर चलाएँ, और app को बंद करके दोबारा शुरू करें। नया count और account database में रहने चाहिए। Browser की local preferences का अलग test करें।

### Data model

PostgreSQL में यह local development integration एक `jsonb` row में मौजूदा data model रखती है। Store operation एक transaction में row पढ़ता है और mutation होने पर snapshot update करता है। इससे existing API और nested data shape बनी रहती है। Table-level access वाला role पूरा snapshot पढ़ सकता है। Query results शेयर करते समय केवल आवश्यक fields चुनें। एक row lock सभी store operations को क्रम में चलाता है। बड़े deployment में अलग domain tables, constraints और indexes की अलग migration लगेगी।

| समूह | JSONB keys |
| --- | --- |
| Users और access | `users`, `verificationRequests`, `activityLogs`, `notifications` |
| Marketplace | `categories`, `listings`, `inquiries`, `listingReports`, `businessInquiries` |
| Auctions | `auctions`, `auctionLeads`, `catalogues`, `emdRecords`, `transactions` |
| Enterprise | `purchaseRequirements`, `quotations`, `logisticsRequests` |
| Monetization | `subscriptionPlans`, `planRequests`, `listingOrders`, `adCampaigns`, `revenueTransactions` |
| Settings | `monetizationSettings`, `paymentConfig`, `contactInfo` |

`auctions` में bid history nested है। Listings में seller ID और category slug हैं। EMD buyer की auction deposit entry है। Runtime files disk के `uploads/` folder में रहती हैं। Database backup में उन attachments को अलग से सुरक्षित रखें। pgAdmin में database पर right-click करके `Backup` से PostgreSQL backup निकाल सकते हैं।

इस workspace में मिली JSON snapshot में 12 users, 17 listings, 5 auctions, 25 categories, 3 EMD entries, 2 transaction records, 27 activity logs, 17 subscription plans, 3 listing orders, 2 ad campaigns, 10 revenue records और 3 notifications थे। ये counts snapshot की हैं। नई checkout का source seed और बाद में बनाई गई records अलग counts दिखा सकते हैं।

### सामान्य errors

| Error | क्या जाँचें |
| --- | --- |
| `ECONNREFUSED 127.0.0.1:5432` | `Get-Service postgresql-x64-18` और `Test-NetConnection 127.0.0.1 -Port 5432` चलाएँ। pgAdmin के host और port से मिलाएँ। |
| `password authentication failed` | App role का password, username और URL encoding जाँचें। pgAdmin का master password अलग होता है। |
| `database ... does not exist` | pgAdmin में database का spelling और app URL के आखिरी हिस्से को मिलाएँ। |
| `permission denied for schema public` | Verify करें कि `marketplace_app` database का owner है। |
| `relation marketplace_store does not exist` | App startup सफल होने दें और Query Tool में सही database चुनें। |
| `EADDRINUSE` | `.env` में `PORT=3001` रखें और app URLs का port भी बदलें। |
| App चलता है, नया data query में नहीं है | Health में `postgresql` जाँचें, फिर pgAdmin में database और test record की query जाँचें। |
| npm package conflict | इस checkout में npm lockfile और `npm.cmd ci` का इस्तेमाल करें। `npm.cmd run lint` और `npm.cmd run build` से जाँचें। |

## 5. GitHub पर code डालें

GitHub में **New repository** चुनें। अपनी visibility चुनें और खाली repository बनाएँ। README, license और .gitignore initialization खाली छोड़ें ताकि पहले push पर अलग histories न बनें। Repository का HTTPS URL कॉपी करें। [GitHub की local code upload guide](https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github)

उसी project folder में PowerShell से चलाएँ।

```powershell
git init -b main
git add .
git status --short
git diff --cached --stat
```

Staged files देखें। `.env`, `server/data/store.json` और `uploads/` runtime files हैं और ignore किए गए हैं। `.env.example` और `package-lock.json` source में रखें। Git backup की जगह PostgreSQL backup और uploads backup इस्तेमाल करें।

```powershell
git commit -m "Initial marketplace code with PostgreSQL setup"
git remote add origin https://github.com/YOUR-USERNAME/global-e-marketplace.git
git remote -v
git push -u origin main
```

अपना actual URL इस्तेमाल करें। Git Credential Manager sign-in खोले तो GitHub account में authenticate करें। अगर Git identity माँगे तो `git config user.name "Your Name"` और `git config user.email "Your GitHub email"` चलाएँ। आगे की updates के लिए `git add .`, `git commit -m "Describe the change"` और `git push` चलाएँ।

### Build check

```powershell
npm.cmd run lint
npm.cmd run build
```

GitHub में push से source repository बनती है। Live website के लिए Express/Node backend, frontend build और PostgreSQL host चाहिए। Production environment में `ALLOW_DEMO_AUTH=false`, stable `JWT_SECRET` और server-only database credentials configure करें।
