# Instatime Landing Page + Admin Panel (Cloudflare Worker)

Files:
- worker.js     -> poora code (landing page + admin panel)
- home.jpg      -> ready image, admin panel se upload kar sakte ho
- wrangler.toml -> sirf laptop/CLI deploy ke liye (optional)

## Setup (phone se, Cloudflare dashboard)

### Step 1: Domain Cloudflare mein
1. dash.cloudflare.com -> Add a domain -> `instatime.online` -> Free plan.
2. Cloudflare 2 nameservers dega. Jahan se domain kharida wahan (registrar) jaake
   purane nameservers hata ke ye 2 daal do.
3. Cloudflare par "Active" hone tak wait karo (kuch minute se kuch ghante).

### Step 2: KV banao
Workers & Pages -> KV -> Create namespace -> naam: `instatime-kv`.

### Step 3: Worker banao
1. Workers & Pages -> Create -> Create Worker -> naam: `instatime` -> Deploy.
2. Edit code -> sab purana code delete -> `worker.js` ka poora code paste -> Deploy.

### Step 4: KV jodo
Worker -> Settings -> Bindings -> Add -> KV namespace
- Variable name: `KV`  (bilkul yahi, capital mein)
- Namespace: `instatime-kv`
Save/Deploy.

### Step 5: Password
Worker -> Settings -> Variables and Secrets -> Add
- Type: Secret
- Name: `ADMIN_PASSWORD`
- Value: apna strong password
Deploy.

### Step 6: Domain jodo
Worker -> Settings -> Domains & Routes -> Add -> Custom domain
- `instatime.online`
- (optional) `www.instatime.online`

### Step 7: Admin panel
1. `https://instatime.online/admin` kholo, password daalo.
2. Bot link, channel link, support link, title, text wagairah bharo -> Save.
3. Image: "Choose file" se `home.jpg` (ya koi bhi photo) upload karo.
4. `https://instatime.online` kholo, page check karo.

## Notes
- Password badalna ho to secret edit karo, purane logins khud logout ho jayenge.
- 5 galat password ke baad 15 min ka lock lagta hai.
- Channel/Support link khali chhodoge to wo hissa page se hide ho jata hai.
- Free plan kaafi hai (100k requests/day).

## Problems
- "KV binding missing"        -> Step 4 mein variable name `KV` hona chahiye.
- "Setup adhura hai"          -> Step 5 (ADMIN_PASSWORD secret) nahi hua.
- Domain nahi khul raha       -> Step 1 mein domain Active hai ya nahi dekho.
- Save ke baad page purana    -> 30 second wait karo (cache), phir refresh.
