# Production Deployment Guide: Render + Vercel + Supabase

## ✅ Pre-Deployment Checklist

### Code Quality
- ✅ No TypeScript errors
- ✅ No console.log/debug statements in source code
- ✅ All hardcoded values properly externalized to environment variables
- ✅ No secrets committed to Git (`.env` files properly ignored)

---

## 🚀 Backend Deployment (NestJS on Render)

### 1. Create Render Service
1. Go to [render.com](https://render.com)
2. Create a new **Web Service**
3. Connect your GitHub repository: `SebastianVargas92/catan-app`
4. Set build & start commands:
   - **Build Command:** `cd catan-app-backend && npm ci && npm run build`
   - **Start Command:** `cd catan-app-backend && npm run start:prod`

### 2. Environment Variables (in Render Dashboard)
Add these in the Service → Environment tab:

```
# Database (from Supabase)
DB_HOST=<your-supabase-db-host>
DB_PORT=5432
DB_USER=postgres.<your-project-ref>
DB_PASSWORD=<your-supabase-db-password>
DB_NAME=postgres

# Supabase Auth
SUPABASE_URL=https://<your-project-ref>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>

# App Config
PORT=3000
NODE_ENV=production
ALLOWED_ORIGINS=https://<your-vercel-frontend-url>,https://www.<your-domain>
```

**Where to find these values:**
- Go to Supabase dashboard → Project Settings → Database
- Copy `DB_HOST`, `DB_USER`, `DB_PASSWORD`
- Go to API Settings → Copy `SUPABASE_URL` and `Service Role Key`

### 3. Build Logs & Health Check
- Render will automatically deploy on git push
- Monitor build logs in Render dashboard
- Once deployed, note your Render URL: `https://your-app-name.onrender.com`

---

## 🎨 Frontend Deployment (React + Vite on Vercel)

### 1. Create Vercel Project
1. Go to [vercel.com](https://vercel.com)
2. Import the repository: `SebastianVargas92/catan-app`
3. Set framework to **Other** (custom build)
4. Configure build:
   - **Build Command:** `cd catan-app-frontend && npm run build`
   - **Output Directory:** `catan-app-frontend/dist`
   - **Install Command:** `npm install`

### 2. Environment Variables (in Vercel Project Settings)
Add these under Settings → Environment Variables:

```
VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<your-anon-key>
```

**Where to find these values:**
- Go to Supabase dashboard → API Settings
- Copy `Project URL` and `Anon Key` (not the service role key!)

### 3. Update vercel.json
Update `catan-app-frontend/vercel.json` with your Render backend URL:

```json
{
  "rewrites": [
    {
      "source": "/api/:path*",
      "destination": "https://your-app-name.onrender.com/api/:path*"
    },
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

Replace `https://your-app-name.onrender.com` with your actual Render URL.

### 4. Deploy
- Push to GitHub → Vercel auto-deploys
- Once deployed, note your Vercel URL: `https://your-app-name.vercel.app`

### 5. Update Backend CORS
Update `ALLOWED_ORIGINS` in Render environment to include your Vercel URL:
```
ALLOWED_ORIGINS=https://your-app-name.vercel.app,https://www.your-domain.com
```

---

## 🔐 Supabase Configuration

### 1. Database
- ✅ Already using TypeORM with proper entity migrations
- Ensure migrations are run: `npm run migration:run`

### 2. Authentication
- ✅ Frontend uses Supabase Auth (email/password)
- ✅ Backend validates tokens via service role key
- Ensure email verification is enabled in Supabase Dashboard → Authentication → Providers

### 3. CORS Configuration
In Supabase Dashboard → Authentication → URL Configuration:
- Add your Vercel URL: `https://your-app-name.vercel.app`
- Add your custom domain if applicable

---

## 📋 Deployment Order

1. **Deploy Backend First** (Render)
   - Get the Render URL
   
2. **Update vercel.json** with Render URL
   
3. **Deploy Frontend** (Vercel)
   - Vercel will auto-rewrite `/api/*` to your Render backend
   
4. **Update Backend CORS** with Vercel URL
   
5. **Test end-to-end** in production

---

## 🧪 Post-Deployment Testing

### Backend
```bash
curl https://your-render-url/api/health
```

### Frontend
1. Visit `https://your-vercel-app.vercel.app`
2. Test auth flow (sign up, login, logout)
3. Test API calls (games, tournaments, users)
4. Check browser console for CORS errors
5. Check Supabase logs for auth errors

### Common Issues

| Issue | Solution |
|-------|----------|
| CORS errors | Update `ALLOWED_ORIGINS` in Render |
| Auth not working | Check SUPABASE_SERVICE_ROLE_KEY |
| API returning 404 | Check `vercel.json` destination URL |
| Blank page on Vercel | Check build logs, ensure `dist` folder is created |

---

## 🔄 Continuous Deployment

- **Backend:** Push to `main` → Render auto-deploys
- **Frontend:** Push to `main` → Vercel auto-deploys
- Both services watch the same GitHub branch

---

## 📚 Environment Variables Summary

### Backend (.env)
| Variable | Source | Production Value |
|----------|--------|------------------|
| `DB_HOST` | Supabase → Settings | `aws-0-us-west-2.pooler.supabase.com` |
| `DB_USER` | Supabase → Settings | `postgres.xxxx` |
| `DB_PASSWORD` | Supabase → Settings | `[password]` |
| `DB_NAME` | Supabase → Settings | `postgres` |
| `SUPABASE_URL` | Supabase → API | `https://xxxx.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → API | `sb_service_xxxx` |
| `PORT` | Fixed | `3000` |
| `NODE_ENV` | Fixed | `production` |
| `ALLOWED_ORIGINS` | Your URLs | `https://app.vercel.app` |

### Frontend (.env)
| Variable | Source | Production Value |
|----------|--------|------------------|
| `VITE_SUPABASE_URL` | Supabase → API | `https://xxxx.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Supabase → API | `eyJ...` (JWT) |

---

## 🛡️ Security Checklist

- ✅ No secrets in Git history (confirmed)
- ✅ Using `.gitignore` for `.env` files
- ✅ Backend validates all auth tokens
- ✅ Frontend uses relative `/api` paths (no hardcoded URLs)
- ✅ CORS properly configured
- ✅ Service role key only on backend
- ✅ Anon key only on frontend

---

## 📞 Support

- **Render Issues:** Check build logs in Render dashboard
- **Vercel Issues:** Check deployment logs in Vercel dashboard
- **Supabase Issues:** Check logs in Supabase dashboard → Logs
- **CORS Issues:** Check browser Network tab and Supabase API settings
