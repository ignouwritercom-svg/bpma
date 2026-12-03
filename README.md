This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Deploy on aaPanel

This is a Next.js server application backed by PostgreSQL, not a PHP or static site.
Use Node.js 24 (the locally verified major version), Nginx, and PM2. Install Node.js
and PM2 using aaPanel and make their commands available in your terminal.
Run the application under a dedicated site user with write access to this project.

BPMA uses port **7000** on aaPanel. Port 3000 is already occupied by the separate
`india-yoga` project on the server; leave that process running.

When aaPanel manages BPMA, install dependencies and build as described below, then
set its run script to **start:aapanel**, package manager to **npm**, project port to
**7000**, and run user to **www**. The script explicitly binds Next.js to
`0.0.0.0:7000`. Enable boot persistence, start BPMA through the panel, and set its
domain Mapping to the same port. Use **Project log** for startup errors.
Skip the manual PM2 start, startup, and restart commands below when aaPanel manages
the process; use the panel's service controls instead.

Keep the Nginx upstream at `http://127.0.0.1:7000`. The Node listener uses
`0.0.0.0` because Next.js normalizes a `127.0.0.1` request URL to `localhost`.
Clerk decorates a normal continuation with a rewrite to that normalized URL;
Next.js then treats it as external when the server's initial URL still contains
`127.0.0.1`, causing requests to proxy back to the same server repeatedly. The
explicit `0.0.0.0` hostname keeps that continuation internal. Keep port 7000 closed
to external traffic in the firewall; serve public requests through Nginx.

For aaPanel runtime errors, the log on this server is
`/www/wwwlogs/nodejs/bpma.log`. Nginx access and error logs are separate files.

### First deployment

In the aaPanel terminal, use your actual site folder in place of `/www/wwwroot/bpma`:

```bash
git clone https://github.com/ignouwritercom-svg/bpma.git /www/wwwroot/bpma
cd /www/wwwroot/bpma
cp .env.example .env
chmod 600 .env
```

Edit `.env` privately in aaPanel before building. Use the real domain for both
`NEXT_PUBLIC_APP_URL` and `NEXT_PUBLIC_SITE_URL`, and production credentials for
Clerk, Supabase, Razorpay, and Resend. Keep mock flags false. Public variables are
embedded during the build; rebuild after changing them. Do not upload `.env` to GitHub.

Keep the existing PostgreSQL/Supabase connection and storage configuration to keep
existing records and uploads. Do not run database reset, seed, or migrations on an
existing database without checking its migration history and taking a backup.
For a new empty database only, initialize the schema with `npx prisma migrate deploy`.
Prisma uses the root `.env` file for its connection settings.

```bash
npm ci --include=dev
npm run build
pm2 start ecosystem.config.cjs
pm2 save
curl -I http://127.0.0.1:7000
```

Run `pm2 startup` and execute the command it prints for your site user, then run
`pm2 save` again to restore the app after a server reboot. If PM2 is managed by
aaPanel, configure its equivalent boot persistence there. Use one process manager
for this app to avoid duplicate processes competing for port 7000.

### Domain and HTTPS

Follow the [aaPanel Node.js project guide](https://www.aapanel.com/docs/Function/Node.html)
or [reverse proxy guide](https://www.aapanel.com/docs/Function/proxy.html).
Create a domain site and proxy it to `http://127.0.0.1:7000`. The app is already
managed by PM2 above, so do not create a second Node process in the panel.

Set these directives in the site's existing Nginx proxy location, retaining the
panel's other required directives:

```nginx
proxy_pass http://127.0.0.1:7000;
proxy_http_version 1.1;
proxy_set_header Host $host;
proxy_set_header X-Forwarded-Host $host;
proxy_set_header X-Forwarded-Proto $scheme;
proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
proxy_buffering off;
proxy_read_timeout 120s;
```

Set `client_max_body_size 25m;` in the site's Nginx server block for document
uploads. Validate Nginx configuration through aaPanel before reloading.

Point the domain's DNS to the server, issue a Let's Encrypt certificate in aaPanel,
and enable HTTPS. Recreate the existing www-to-apex redirect in aaPanel if using
`bpma.org.in`; `netlify.toml` redirects do not apply to Nginx. Production session
cookies require HTTPS. Add the production domain to Clerk's allowed configuration
and check any payment or authentication callback URLs.

Verify home page, login, dashboard, a document upload, and certificate generation
over HTTPS before switching existing traffic. Verify `/api/debug-db` returns 404.

### Update after a GitHub push

```bash
cd /www/wwwroot/bpma
git pull --ff-only origin main
npm ci --include=dev
npm run build && pm2 restart ecosystem.config.cjs --update-env
pm2 save
pm2 status
```

Check build success before restarting. For logs, use `pm2 logs bpma --lines 100`.
Updates require a short maintenance window because the build replaces `.next` in
place; use separate release directories if uninterrupted deployments are required.

A Clerk secret was removed from a tracked helper script during deployment prep.
Rotate that key in Clerk and update the private server environment: removing it
from the latest commit does not remove it from earlier Git history.
