# ប្រព័ន្ធបញ្ចូលទិន្នន័យមន្ត្រីរាជការ — មន្ទីរវប្បធម៌ និងវិចិត្រសិល្បៈ ខេត្តកំពង់ឆ្នាំង

ប្រព័ន្ធនេះរៀបចំសម្រាប់បង្ហោះលើ **Cloudflare Pages + Pages Functions** ដោយភ្ជាប់ជាមួយ **Telegram Bot Group** និង **Neon PostgreSQL**។

## រចនាសម្ព័ន្ធគម្រោង
- `public/` — គេហទំព័រ Frontend (`index.html`, `css/styles.css`, `js/app.js`)
- `functions/api/` — Cloudflare Pages Functions API (`/api/submit-staff`, `/api/telegram-status`, `/api/test-telegram`)
- `functions/_shared/` — មុខងាររួមសម្រាប់ផ្ញើ Telegram និងរក្សាទុកចូល Neon PostgreSQL
- `wrangler.toml` — ការកំណត់ Cloudflare Pages (`pages_build_output_dir = "public"`)
- `schema.sql` — តារាង `staff_records` សម្រាប់ Neon PostgreSQL (ប្រព័ន្ធក៏បង្កើតស្វ័យប្រវត្តិពេលភ្ជាប់ `DATABASE_URL`)
- `server.js` — សម្រាប់តេស្តដំណើរការលើកុំព្យូទ័រផ្ទាល់ (`npm start`)

## របៀបបង្ហោះលើ Cloudflare Pages
### វិធីទី ១៖ តាម GitHub + Cloudflare Pages Dashboard
1. Push កូដនេះឡើង GitHub Repository (`.env` និង `.dev.vars` ត្រូវបានការពារដោយ `.gitignore` មិនឡើង Git ទេ)។
2. ចូល Cloudflare Dashboard -> **Workers & Pages** -> **+ Create application** -> ចុចផ្ទាំង **Pages** (កុំចុច Workers) -> **Import an existing Git repository** -> ជ្រើសរើស Repository របស់អ្នក។
3. កំណត់ Build settings៖
   - **Framework preset**: `None`
   - **Build command**: `npm run build` *(ឬទុកទទេ)*
   - **Build output directory**: `public`
4. ចូល **Settings -> Environment variables** រួចបន្ថែម៖
   - `TELEGRAM_BOT_TOKEN` = Token របស់ `@Culturewebsitebot`
   - `TELEGRAM_CHAT_ID` = `-1006098306677`
   - `DATABASE_URL` = *(ដាក់ Connection String ពី Neon PostgreSQL ប្រសិនបើចង់រក្សាទុកក្នុង Database ផង)*
5. ចុច **Save and Deploy** ជាការស្រេច!

### វិធីទី ២៖ Deploy ផ្ទាល់តាម Wrangler CLI
```bash
npm install
npx wrangler pages deploy public
```
បន្ទាប់មកកំណត់ Secrets លើ Cloudflare៖
```bash
npx wrangler pages secret put TELEGRAM_BOT_TOKEN
npx wrangler pages secret put TELEGRAM_CHAT_ID
npx wrangler pages secret put DATABASE_URL
```

## តេស្តលើកុំព្យូទ័រផ្ទាល់
```bash
npm start
# ឬតេស្តបែប Cloudflare Pages:
npm run cf:dev
```
