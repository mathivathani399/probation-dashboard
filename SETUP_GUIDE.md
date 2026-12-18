# Probation Dashboard - Complete Setup Guide

This guide will help you set up the Probation Management Dashboard from scratch.

## Prerequisites

Before you begin, ensure you have the following installed:

1. **Node.js (v18 or later)**: https://nodejs.org/
2. **MongoDB**: Either local installation or MongoDB Atlas account
3. **Google Cloud Console Account**: For OAuth setup
4. **Git**: For version control

## Step 1: Install Node.js

1. Visit https://nodejs.org/
2. Download and install the LTS version (18.x or later)
3. Verify installation:
   ```bash
   node --version
   npm --version
   ```

## Step 2: Setup MongoDB

### Option A: Local MongoDB

1. Download MongoDB Community Edition: https://www.mongodb.com/try/download/community
2. Install and start MongoDB:
   - Windows: Start MongoDB service from Services
   - Mac: `brew services start mongodb-community`
   - Linux: `sudo systemctl start mongod`

3. Verify MongoDB is running:
   ```bash
   mongo --version
   ```

### Option B: MongoDB Atlas (Cloud - Recommended)

1. Create account at https://www.mongodb.com/cloud/atlas
2. Create a new cluster (free tier available)
3. Create a database user
4. Whitelist your IP address (or use 0.0.0.0/0 for development)
5. Get your connection string (looks like: `mongodb+srv://username:password@cluster.mongodb.net/`)

## Step 3: Setup Google OAuth

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project (or select existing)
3. Enable Google+ API:
   - Go to "APIs & Services" > "Library"
   - Search for "Google+ API"
   - Click "Enable"

4. Create OAuth 2.0 credentials:
   - Go to "APIs & Services" > "Credentials"
   - Click "Create Credentials" > "OAuth client ID"
   - Select "Web application"
   - Add Authorized JavaScript origins:
     - `http://localhost:5173`
     - `http://localhost:3001` (optional for backend testing)
   - Add Authorized redirect URIs:
     - `http://localhost:5173`
     - `http://localhost:5173/auth/callback`
   - Click "Create"
   - Copy Client ID and Client Secret

5. Configure OAuth consent screen:
   - Go to "APIs & Services" > "OAuth consent screen"
   - Select "Internal" (for organization use)
   - Fill in app information:
     - App name: "Bizom Probation Dashboard"
     - User support email: your email
     - Developer contact: your email
   - Add authorized domains: `mobisy.com`
   - Save

## Step 4: Clone and Setup Project

```bash
# Navigate to your projects directory
cd Desktop

# The project is already in probation-dashboard folder
cd probation-dashboard

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

## Step 5: Configure Environment Variables

### Backend Configuration

Create `backend/.env` file:

```env
# MongoDB - Choose one:
# Local MongoDB:
MONGODB_URI=mongodb://localhost:27017/probation_dashboard

# OR MongoDB Atlas:
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/probation_dashboard

# Google OAuth (from Step 3)
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-google-client-secret

# JWT Secret (generate a random string)
JWT_SECRET=your-super-secret-jwt-key-at-least-32-characters-long
JWT_EXPIRES_IN=7d

# Server
PORT=3001
NODE_ENV=development

# Frontend URL
FRONTEND_URL=http://localhost:5173

# Organization Domain
ALLOWED_EMAIL_DOMAIN=mobisy.com

# Email Configuration (Optional - for notifications)
# If using Gmail:
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@mobisy.com
SMTP_PASS=your-app-password
```

**To generate JWT_SECRET:**
```bash
# In Node.js or browser console:
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

**Gmail App Password (if using email):**
1. Go to Google Account Settings
2. Security > 2-Step Verification (enable if not enabled)
3. App passwords > Select app: Mail, Select device: Other
4. Copy the generated password

### Frontend Configuration

Create `frontend/.env` file:

```env
VITE_API_URL=http://localhost:3001/api
VITE_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
VITE_ALLOWED_EMAIL_DOMAIN=mobisy.com
```

## Step 6: Run the Application

Open two terminal windows:

### Terminal 1 - Backend

```bash
cd backend
npm run dev
```

You should see:
```
✅ MongoDB connected successfully
🚀 Server running on port 3001
📱 Environment: development
⏰ Cron jobs started
```

### Terminal 2 - Frontend

```bash
cd frontend
npm run dev
```

You should see:
```
  VITE v5.x.x  ready in xxx ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

## Step 7: Access the Application

1. Open your browser and go to: http://localhost:5173
2. You'll see the login page
3. Click "Sign in with Google"
4. Select your @mobisy.com email
5. After successful login, you'll be redirected to the dashboard

## Step 8: Initial Setup (First Time)

### Create First HR User

Since this is the first time, your user will be created as an EMPLOYEE by default. You need to manually promote yourself to HR:

**Option 1: Using MongoDB Compass (GUI)**
1. Download MongoDB Compass: https://www.mongodb.com/try/download/compass
2. Connect to your MongoDB
3. Find the `users` collection
4. Find your user document
5. Edit the `role` field from `EMPLOYEE` to `HR`
6. Save

**Option 2: Using Mongo Shell**
```bash
# Connect to MongoDB
mongo
# or if using Atlas:
# mongo "mongodb+srv://cluster.mongodb.net" --username youruser

# Switch to database
use probation_dashboard

# Update your user role (replace with your email)
db.users.updateOne(
  { email: "your-email@mobisy.com" },
  { $set: { role: "HR" } }
)

# Verify
db.users.findOne({ email: "your-email@mobisy.com" })
```

**Option 3: Create a temporary API endpoint (for initial setup only)**

Add this to `backend/src/server.ts` temporarily (remove after setup):

```typescript
// Temporary endpoint - REMOVE AFTER FIRST HR USER CREATION
app.post('/api/make-me-hr', async (req, res) => {
  const { email } = req.body;
  const User = (await import('./models/User')).default;
  const user = await User.findOneAndUpdate(
    { email },
    { role: 'HR' },
    { new: true }
  );
  res.json(user);
});
```

Then use curl or Postman:
```bash
curl -X POST http://localhost:3001/api/make-me-hr \
  -H "Content-Type: application/json" \
  -d '{"email":"your-email@mobisy.com"}'
```

After promoting yourself to HR, log out and log back in to see the HR dashboard.

## Troubleshooting

### MongoDB Connection Issues

**Error: MongoServerError: bad auth**
- Check your MongoDB username and password
- Ensure the user has read/write permissions
- For Atlas: check IP whitelist

**Error: connect ECONNREFUSED**
- MongoDB service is not running
- Start MongoDB: `brew services start mongodb-community` (Mac) or start the service (Windows)

### Google OAuth Issues

**Error: redirect_uri_mismatch**
- Check that `http://localhost:5173` is in Authorized JavaScript origins
- Check redirect URIs match exactly
- Clear browser cache and try again

**Error: Only mobisy.com emails are allowed**
- You're trying to sign in with a non-organization email
- Use your @mobisy.com email

### Port Already in Use

**Backend port 3001 in use:**
```bash
# Find and kill process
# Windows:
netstat -ano | findstr :3001
taskkill /PID <PID> /F

# Mac/Linux:
lsof -ti:3001 | xargs kill -9
```

**Frontend port 5173 in use:**
```bash
# Same process as above but for port 5173
```

## Project Structure

```
probation-dashboard/
├── backend/
│   ├── src/
│   │   ├── config/        # Database & Google OAuth config
│   │   ├── models/        # MongoDB models
│   │   ├── controllers/   # Request handlers
│   │   ├── routes/        # API routes
│   │   ├── services/      # Business logic
│   │   ├── middleware/    # Auth & error handling
│   │   ├── utils/         # Helper functions
│   │   └── server.ts      # Entry point
│   ├── uploads/           # Temporary file storage
│   ├── .env               # Environment variables (create this)
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── pages/         # Page components
│   │   ├── services/      # API services
│   │   ├── stores/        # State management (Zustand)
│   │   ├── types/         # TypeScript types
│   │   ├── App.tsx        # Main app component
│   │   └── main.tsx       # Entry point
│   ├── .env               # Environment variables (create this)
│   └── package.json
└── README.md
```

## Next Steps

After successful setup:

1. **Add more users**: Other team members can sign in with their @mobisy.com emails
2. **Assign roles**: HR can assign Manager roles to team leads
3. **Create KPI templates**: Import or create templates for different roles
4. **Add employees**: HR can start adding employees on probation
5. **Configure email**: Set up SMTP for automated notifications

## Production Deployment

For production deployment:

### Backend
- Deploy to platforms like Heroku, Railway, AWS, or DigitalOcean
- Use MongoDB Atlas for production database
- Update Google OAuth authorized origins to your production domain
- Set strong JWT_SECRET
- Enable HTTPS

### Frontend
- Deploy to Vercel, Netlify, or AWS S3/CloudFront
- Update VITE_API_URL to point to production backend
- Update Google OAuth origins

## Support

For issues or questions:
- Check the troubleshooting section above
- Review MongoDB and Google OAuth documentation
- Check server logs in the terminal

## Security Notes

- Never commit `.env` files to git
- Keep your JWT_SECRET secure
- Use strong passwords for MongoDB
- Enable 2FA for Google Cloud Console
- Regularly update dependencies
- Review access logs periodically
