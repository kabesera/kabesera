# Kabesera 2027 New Year Countdown — Deployment Guide

## Folder structure
```
2027countdown/
├── index.html          ← Main landing page
├── success.html        ← After successful payment
├── failed.html         ← After failed/cancelled payment
└── api/
    └── create-invoice.js   ← Xendit serverless function
```

## Deploy to Vercel (recommended)

### Option A: GitHub
1. Create a new GitHub repository.
2. Upload the `2027countdown` folder contents.
3. In Vercel → **Add New Project** → import the repo.
4. Framework Preset: **Other**.
5. Root Directory: leave blank (or set to `2027countdown` if you uploaded the whole project).

### Option B: Vercel CLI
```bash
cd 2027countdown
vercel
```

## Environment variable
In Vercel → Project → Settings → Environment Variables:
- **Key**: `XENDIT_SECRET_KEY`
- **Value**: your Xendit secret key

## Connect subdomain
1. Vercel → Project → Settings → Domains
2. Add: `2027countdown.kabeseracafe.com`
3. At your domain registrar, add this DNS record:
   ```
   Type: CNAME
   Name: 2027countdown
   Value: cname.vercel-dns.com
   ```
4. Wait for DNS to propagate (usually 5–30 minutes).

## Update redirect URLs (if needed)
In `api/create-invoice.js`, confirm:
```js
success_redirect_url: 'https://2027countdown.kabeseracafe.com/success'
failure_redirect_url: 'https://2027countdown.kabeseracafe.com/failed'
```

## Test before going live
1. Set Xendit to **Test Mode**.
2. Open the live URL and complete a test booking.
3. Confirm you land on the success page.
4. Check that a row appears in your Google Sheet (if automation is set up).

## Go live
1. Switch Xendit to **Live Mode**.
2. Update the secret key in Vercel if needed.
3. Share the link.

---
Ready to publish.
