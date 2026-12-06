# BK Movie — Hausa & Indian films

Next.js 14 · Neon Postgres · Cloudflare R2 (posters + videos) · Paystack · Vercel

A film unlocks ONLY after Paystack's webhook confirms the payment (signature checked, then double-checked with Paystack's verify API, amount matched).

---

## Yadda za a sa shi (Setup) — kusan minti 30

### 1. Neon (database)
1. Shiga https://neon.tech, ka ƙirƙiri project.
2. Je **SQL Editor**, ka liƙa duk abin da ke cikin `schema.sql`, ka danna **Run**.
3. Kwafi **Connection string** (pooled) — shi ne `DATABASE_URL`.

### 2. Cloudflare R2 (wurin ajiye film da poster)
1. Shiga https://dash.cloudflare.com → **R2** → **Create bucket**, sunan: `bk-movie`.
2. Bucket → **Settings** → **Public access** → kunna **r2.dev subdomain** (ko ka haɗa domain ɗinka). Kwafi adireshin — shi ne `R2_PUBLIC_URL`.
3. Bucket → **Settings** → **CORS policy** → liƙa abin da ke cikin `r2-cors.json` (canza adireshin site ɗinka).
4. R2 → **Manage API tokens** → **Create API token** → *Object Read & Write* → kwafi `Access Key ID`, `Secret Access Key`, da `Account ID`.

### 3. Paystack
1. https://dashboard.paystack.com → **Settings → API Keys & Webhooks**.
2. Kwafi **Secret Key** (`sk_live_...`; don gwaji yi amfani da `sk_test_...`).
3. Bayan ka sa site a Vercel, sa **Webhook URL**: `https://SITE-ƊINKA/api/paystack/webhook`
4. **Callback URL** ba sai ka sa ba — code ɗin yana aikawa da kansa.

### 4. Vercel
1. Sa wannan folder a GitHub (ko `npx vercel` daga kwamfuta).
2. https://vercel.com → **Add New Project** → zaɓi repo.
3. **Environment Variables**: sa duk abin da ke cikin `.env.example` da ainihin bayananka.
4. **Deploy**. Bayan ya gama, sa `SITE_URL` zuwa adireshin site ɗin, ka sake deploy.

### 5. Ka zama admin
1. Buɗe site, ka yi **Register** da lambarka.
2. A Neon SQL Editor:
   `UPDATE users SET is_admin = TRUE WHERE phone = '08100704760';`
3. Fita ka sake shiga. Za ka ga maɓallin **Admin** — a nan za ka ɗora film, poster da bidiyo.

---

## Yadda biyan kuɗi ke aiki
1. User ya danna **Pay ₦200** → server ya ƙirƙiri `payments` (pending) → Paystack checkout.
2. User ya biya (card, transfer, USSD).
3. Paystack ya aika **webhook** → mun tabbatar da sa hannu (HMAC SHA-512) → mun sake tambayar Paystack (verify) → kuɗin ya dace → `purchases` → film ya buɗe.
4. Shafin `/payment/callback` yana jira kawai har webhook ya tabbatar; ba ya buɗe film da kansa.

VIP: Weekly ₦1,000 (kwana 7), Monthly ₦3,500 (kwana 30). Canza farashi a `lib/config.js`.

## Gwaji (test) kafin live
Yi amfani da `sk_test_...` da test card na Paystack. Don gwada webhook a kwamfuta, ka sa site a Vercel (preview) kuma ka sa webhook URL ɗin preview a Paystack test mode.

## Shawarwari
- Ka matsa bidiyo zuwa MP4 (H.264) 720p kafin ɗorawa — zai yi sauri a data, kuma ya rage ajiya.
- Adireshin bidiyo na R2 a buɗe yake ga wanda ya samu link ɗin. Daga baya za a iya ƙara signed URLs don ƙarin kariya.
- Vercel Hobby (kyauta) na amfanin kai ne; idan site ya fara samun kuɗi, duba Vercel Pro.
