# Quick Start Guide

## Prerequisites Checklist

- [ ] Node.js 18+ installed
- [ ] MongoDB running (local or Atlas)
- [ ] Google OAuth credentials created
- [ ] Gmail App Password (optional, for emails)

## 5-Minute Setup

### 1. Install Dependencies

```bash
# Root level (optional - for running both simultaneously)
npm install

# Or install separately:
cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure Backend

Create `backend/.env`:
```env
MONGODB_URI=mongodb://localhost:27017/probation_dashboard
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-client-secret
JWT_SECRET=generate-a-long-random-string-here
JWT_EXPIRES_IN=7d
PORT=3001
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
ALLOWED_EMAIL_DOMAIN=mobisy.com
```

### 3. Configure Frontend

Create `frontend/.env`:
```env
VITE_API_URL=http://localhost:3001/api
VITE_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
VITE_ALLOWED_EMAIL_DOMAIN=mobisy.com
```

### 4. Start Servers

**Option A - Both at once:**
```bash
npm run dev
```

**Option B - Separate terminals:**
```bash
# Terminal 1
cd backend && npm run dev

# Terminal 2
cd frontend && npm run dev
```

### 5. Access Application

Open browser: http://localhost:5173

## First Time Login

1. Sign in with your @mobisy.com Google account
2. You'll be created as EMPLOYEE role by default
3. Promote yourself to HR using MongoDB:

```javascript
// In MongoDB Shell or Compass
db.users.updateOne(
  { email: "your-email@mobisy.com" },
  { $set: { role: "HR" } }
)
```

4. Log out and log back in to see HR dashboard

## Common Commands

```bash
# Install all dependencies
npm run install-all

# Run development (both backend + frontend)
npm run dev

# Backend only
cd backend && npm run dev

# Frontend only
cd frontend && npm run dev

# Build for production
npm run build

# Run backend in production
cd backend && npm start
```

## Default Ports

- **Frontend**: http://localhost:5173
- **Backend**: http://localhost:3001
- **MongoDB**: localhost:27017 (default)

## API Health Check

```bash
curl http://localhost:3001/health
```

Should return:
```json
{
  "status": "OK",
  "timestamp": "2024-01-..."
}
```

## Troubleshooting Quick Fixes

### MongoDB Connection Failed
```bash
# Start MongoDB service
# Windows: Check Services app
# Mac: brew services start mongodb-community
# Linux: sudo systemctl start mongod
```

### Port Already in Use
```bash
# Kill process on port 3001
npx kill-port 3001

# Kill process on port 5173
npx kill-port 5173
```

### Google OAuth Error
- Check client ID in both .env files match
- Verify redirect URIs in Google Console
- Clear browser cache

### Cannot Sign In
- Ensure you're using @mobisy.com email
- Check ALLOWED_EMAIL_DOMAIN in backend .env
- Check backend logs for errors

## File Structure Overview

```
probation-dashboard/
├── backend/           # Node.js API
│   ├── src/
│   │   ├── models/    # Database models
│   │   ├── routes/    # API endpoints
│   │   └── server.ts  # Main server
│   └── .env           # Backend config (create this)
├── frontend/          # React app
│   ├── src/
│   │   ├── pages/     # Dashboard pages
│   │   └── App.tsx    # Main app
│   └── .env           # Frontend config (create this)
└── README.md
```

## Important URLs

- **Login**: http://localhost:5173/login
- **Dashboard**: http://localhost:5173/
- **API Docs**: http://localhost:3001/health
- **MongoDB**: mongodb://localhost:27017

## Need More Help?

1. Read SETUP_GUIDE.md for detailed instructions
2. Check PROJECT_SUMMARY.md for complete overview
3. Review backend logs in terminal
4. Check browser console for frontend errors

## Quick Test

After setup, test with:

1. ✅ Backend running: `curl http://localhost:3001/health`
2. ✅ Frontend running: Open http://localhost:5173
3. ✅ MongoDB connected: Check backend terminal for "MongoDB connected"
4. ✅ Google login works: Click "Sign in with Google"
5. ✅ Dashboard loads: After login, see dashboard

---

**All set? Start coding! 🚀**

For detailed setup: See SETUP_GUIDE.md  
For project overview: See PROJECT_SUMMARY.md  
For requirements: See README.md
