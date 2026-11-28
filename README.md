# Online Registration / Application Form

A small full-stack demo: HTML + CSS + JavaScript + jQuery on the front end, PHP on the back end. The visitor fills in the form, clicks **Submit application**, and a styled confirmation receipt (with reference number and formatted details) appears on the same page — without a reload.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Form markup and receipt container |
| `css/styles.css` | Layout, form styling, receipt styling, print styles |
| `js/app.js` | jQuery validation, AJAX submit, receipt rendering |
| `vendor/jquery-3.7.1.min.js` | Local jQuery copy (no CDN dependency) |
| `submit.php` | Server-side validation, sanitising, JSON response, optional JSONL storage |
| `config.php` | Allowed option lists and storage settings |
| `data/` | Writable folder for saved submissions (blocked from web access) |
| `Dockerfile`, `docker-compose.yml` | Container setup |
| `render.yaml`, `fly.toml` | Cloud deployment configs |

## Run locally

### With PHP installed

```powershell
cd "C:\Users\cse\Documents\Default Project"
php -S localhost:8000
```

Open <http://localhost:8000>.

### With Docker (no local PHP needed)

```powershell
docker compose up --build
```

Open <http://localhost:8080>.

Make sure `data/` is writable by the web server; otherwise the app still shows the receipt but reports that the record was not saved to disk.

## How it works

1. jQuery validates required fields, email, phone, date and checkboxes in the browser.
2. `submit.php` receives the POST, validates again, sanitises every value, and returns JSON.
3. On success, JavaScript builds the styled receipt with the reference number, submitted date, contact details, program, skills chips and the optional message.
4. **Print / save as PDF** uses a print-specific stylesheet; **Submit another application** resets the form.

Submissions are appended to `data/applications.jsonl` as one JSON object per line. To change this, edit `config.php`:

```php
'save_applications' => false,
```

## Deploy to a cloud platform

### GitHub + Render (easiest with this repo)

1. Create an **empty public** GitHub repository (no README, no `.gitignore`, no license — this folder already has them).
2. Push this folder:

   ```powershell
   cd "C:\Users\cse\Documents\Default Project"
   git init
   git add .
   git commit -m "Initial commit: online registration app"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<repo-name>.git
   git push -u origin main
   ```

3. In Render, choose **New → Blueprint**, connect GitHub, and select that repository.
4. `render.yaml` detects the `Dockerfile`, builds the image and starts the web service.
5. Open the generated `https://<service>.onrender.com` URL.

> GitHub Pages will not work for this app — it only serves static files and cannot run `submit.php`. You need a PHP host such as Render, Railway or Fly.io.

### Railway

1. **New Project → Deploy from GitHub repo** and pick the repository.
2. Railway detects the `Dockerfile` automatically.
3. Go to **Settings → Networking → Generate Domain** to get a public URL.

### Fly.io

```powershell
fly launch
# edit the "app" name in fly.toml if needed
fly deploy
```

The generated `https://<app>.fly.dev` URL serves the app.

### Shared PHP hosting (cPanel, InfinityFree, 000webhost, etc.)

1. Upload all files into `public_html` (keep `data/` inside it).
2. Ensure `data/` is writable (typically `755`, or `777` on strict hosts).
3. Point your domain at that document root and visit it.

For nginx, protect the data directory explicitly:

```nginx
location /data/ { deny all; }
```

## Production notes

- Cloud containers often have **ephemeral filesystems**: saved JSONL records disappear on restart. For real use, connect MySQL/PostgreSQL (e.g. Render Postgres, Railway Postgres, Fly Postgres) and replace the `file_put_contents` block in `submit.php`.
- Keep HTTPS enabled, add a CSRF token and rate limiting, and consider a CAPTCHA for public forms.
- The option lists in `config.php` must match the `<select>`/checkbox values in `index.html`.
