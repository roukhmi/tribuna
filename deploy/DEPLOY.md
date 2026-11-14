# Put the site online (free)

Three free services:

| What              | Service                   | Why                                                            |
| ----------------- | ------------------------- | -------------------------------------------------------------- |
| The website       | **Netlify**               | Free plan allows commercial sites, runs Next.js 16             |
| The database      | **Supabase**              | Free PostgreSQL; you create the tables by pasting one SQL file |
| Emails (optional) | **Brevo** (or your Gmail) | Sends the confirmation, password and "how to pay" emails       |

**Without email** (the default in `deploy/production.env`): accounts are signed in right after
sign-up, with no confirmation link. A customer who forgets their password contacts you, and you set
a new one (see "A customer forgot their password" below).

> Why not drag the folder onto Netlify like a simple site? This site has a server (sign-in, orders,
> emails). Drag-and-drop only works for static sites. Instead you run **one command** from the
> project folder, and Netlify builds and uploads everything.

You do steps 1 to 5 once. After that, step 6 is the only thing to repeat.

---

## 1. Database (Supabase)

1. Go to <https://supabase.com>, sign in, **New project**.
   - Name: `tribuna`. Choose a strong **database password** and keep it.
   - Region: **East US (Ohio)** (close to Netlify's servers, so pages load faster).
2. When the project is ready: **SQL Editor** → **New query**.
3. Open `deploy/schema.sql` from the project folder, copy **everything**, paste, click **Run**.
   You should see "Success". This creates the 24 tables, the roles, your 4 prices and the FAQ.
4. Create your admin account. In the project folder, run (with your name, email and a password of
   12+ characters):

   ```bash
   npm run deploy:admin -- "Your Name" you@example.com "a-long-password-here"
   ```

   It prints some SQL. Copy it, paste it in a **New query** in Supabase, **Run**.
   (Your password is not in that SQL: only its encrypted form.)

5. **Connect** (top of the project page) → **Session pooler** → copy the connection string.
   Replace `[YOUR-PASSWORD]` with your database password. This is your `DATABASE_URL`.

## 2. Emails (optional — skip this step to run without email)

1. Go to <https://www.brevo.com>, create a free account (300 emails per day).
2. **Senders, domains** → add the address your emails will come from (for example your Gmail or
   `contact@your-domain.com`) and confirm it from the email Brevo sends you.
3. **SMTP & API** → **SMTP** → note the **login** and create an **SMTP key**.

Using Gmail instead is possible (see "Option B" in `deploy/production.env.example`): you need
2-step verification and an _App password_.

## 3. Secret keys

In the project folder:

```bash
npm run deploy:secrets
```

It prints 4 lines (`BETTER_AUTH_SECRET`, `ENCRYPTION_KEY`, `CRON_SECRET`, `ADMIN_PATH`). Keep them.
`ADMIN_PATH` is the secret address of your admin area.

## 4. Fill in the settings

1. Copy `deploy/production.env.example` to `deploy/production.env` (this copy is never shared or
   committed).
2. Fill it in: `DATABASE_URL` (step 1), the 4 secrets (step 3), and
   if you use email, the Brevo login and SMTP key (step 2). Leave `APP_URL` as it is for now.

## 5. First upload (Netlify)

In the project folder:

```bash
npx netlify-cli login
npx netlify-cli sites:create --name tribuna-yourname
npx netlify-cli env:import deploy/production.env
npx netlify-cli deploy --build --prod
```

- `login` opens your browser to sign in to Netlify (free account).
- `sites:create` creates the site; its address is `https://tribuna-yourname.netlify.app`.
- `env:import` sends your settings to Netlify.
- `deploy --build --prod` builds the site on your computer and uploads it (a few minutes).

Then put the real address in `APP_URL` (in `deploy/production.env`), and run again:

```bash
npx netlify-cli env:import deploy/production.env
npx netlify-cli deploy --build --prod
```

### Or: deploy from GitHub (automatic updates)

The code is in your private GitHub repository `roukhmi/tribuna`. Instead of the commands above,
Netlify can build the site itself every time you push:

1. Netlify → **Add new project** → **Import an existing project** → **GitHub** → allow Netlify to
   see `roukhmi/tribuna` (only this repository is enough).
2. **Branch to deploy**: the branch that holds the version to put online (`main` once the work is
   merged into it). Build settings come from `netlify.toml`; leave them as they are.
3. **Environment variables** → **Import from a .env file** → paste the content of
   `deploy/production.env` → **Deploy**.
4. Set `APP_URL` to the address Netlify gives you, then **Deploys** → **Trigger deploy**.

From then on, every `git push` to that branch updates the site.

## 6. Check, and update later

- Open the site, **Create an account** with your real email. With email on, the confirmation
  email arrives in your inbox (look in spam the first time); without email, you are signed in
  straight away.
- Admin: sign in with your admin account, then open `https://your-site.netlify.app/<ADMIN_PATH>`.
- After any change to the site: `npx netlify-cli deploy --build --prod` (or just `git push` if Netlify
  deploys from GitHub).
- After a change to the database structure (a new folder in `prisma/migrations`), apply only the
  new part: set `DATABASE_URL` to your Supabase string, then run `npx prisma migrate deploy`.

## A customer forgot their password (site without email)

1. The customer writes to you (contact form, WhatsApp…). Check it is really them.
2. In the project folder, run (their email, and a new password of 10+ characters):

   ```bash
   npm run deploy:password -- customer@example.com "their-new-password"
   ```

3. Copy the printed SQL into Supabase → **SQL Editor** → **New query** → **Run**.
4. Give the customer the new password; they can sign in straight away.

Contact-form messages are saved in the database: Supabase → **Table Editor** →
`support_tickets` and `support_messages` (the admin screens come in a later phase).

## Good to know

- **Turning email on later**: fill in the email lines in `deploy/production.env`, import it into
  Netlify again and redeploy. Sign-up then sends a confirmation link.
- **Local emails**: on your computer, emails go to the test mailbox Mailpit
  (<http://localhost:8025>, while Docker runs), never to real inboxes. To receive real emails while
  testing locally, put the Brevo settings in your local `.env` too.
- **Free plans have limits** (traffic, emails per day). A free Supabase project is paused after a
  week without visits; you can resume it from the Supabase dashboard. Check each service's pricing
  page before launch.
- **Payment**: with `PAYMENT_PROVIDERS` empty, the site runs and checkout says that ordering
  opens soon. Bank transfer is ready to switch on (`PAYMENT_PROVIDERS=bank_transfer` plus the
  `BANK_TRANSFER_*` lines). Card payment needs a contract with a payment provider
  (see `docs/payments/cmi.md`).
- Never share `deploy/production.env`: it contains the keys to your site and database.
