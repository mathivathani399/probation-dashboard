# Probation Management Dashboard

A comprehensive web application for managing employee probation periods, KPIs, and monthly reviews at Bizom.

## Features

- **Google SSO Authentication**: Secure login using organization email (@mobisy.com)
- **HR Dashboard**: Overview of all probation cases with metrics and filters
- **KPI Template Management**: Import, create, and version role-based KPI templates
- **Employee Tracking**: Track individual employee progress through 3-month probation
- **Monthly Reviews**: Structured review process with documentation
- **Role-Based Access**: HR, Manager, and Employee views with appropriate permissions
- **Notifications**: Automated reminders for KPI setup, reviews, and probation decisions

## Tech Stack

### Frontend
- React 18 with TypeScript
- Tailwind CSS for styling
- React Router for navigation
- Axios for API calls
- React Query for state management
- Recharts for data visualization
- **Google OAuth 2.0** for authentication

### Backend
- Node.js with Express
- TypeScript
- **MongoDB** (NoSQL database)
- **Mongoose** ODM
- **Google OAuth 2.0** for authentication
- Node-cron for automated reminders
- Nodemailer for email notifications

## Project Structure

```
probation-dashboard/
├── backend/
│   ├── src/
│   │   ├── config/          # Configuration files
│   │   ├── controllers/     # Route controllers
│   │   ├── middleware/      # Auth, validation middleware
│   │   ├── models/          # Mongoose models
│   │   ├── routes/          # API routes
│   │   ├── services/        # Business logic
│   │   ├── utils/           # Utility functions
│   │   └── server.ts        # Entry point
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── pages/           # Page components
│   │   ├── services/        # API services
│   │   ├── hooks/           # Custom React hooks
│   │   ├── types/           # TypeScript types
│   │   ├── utils/           # Utility functions
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
└── README.md
```

## Prerequisites

- Node.js 18+ and npm
- MongoDB (local or MongoDB Atlas)
- Google Cloud Console account for OAuth setup
- Git

## Setup Instructions

### 1. Install Node.js
Download and install from https://nodejs.org/

### 2. Setup MongoDB

**Option A: Local MongoDB**
```bash
# Download from https://www.mongodb.com/try/download/community
# Start MongoDB service
mongod
```

**Option B: MongoDB Atlas (Cloud)**
1. Create account at https://www.mongodb.com/cloud/atlas
2. Create a free cluster
3. Get connection string

### 3. Setup Google OAuth

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable Google+ API
4. Create OAuth 2.0 credentials:
   - Application type: Web application
   - Authorized JavaScript origins: `http://localhost:5173`
   - Authorized redirect URIs: `http://localhost:5173/auth/callback`
5. Copy Client ID and Client Secret
6. Configure OAuth consent screen
7. Add `mobisy.com` to authorized domains

### 4. Install Dependencies

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 5. Environment Variables

Create `.env` file in **backend** folder:

```env
# MongoDB
MONGODB_URI=mongodb://localhost:27017/probation_dashboard
# Or for MongoDB Atlas:
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/probation_dashboard

# Google OAuth
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-google-client-secret

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d

# Server
PORT=3001
NODE_ENV=development

# Frontend URL
FRONTEND_URL=http://localhost:5173

# Organization Domain (only emails from this domain can sign in)
ALLOWED_EMAIL_DOMAIN=mobisy.com

# Email Configuration (for notifications)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@mobisy.com
SMTP_PASS=your-app-password
```

Create `.env` file in **frontend** folder:

```env
VITE_API_URL=http://localhost:3001/api
VITE_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
VITE_ALLOWED_EMAIL_DOMAIN=mobisy.com
```

### 6. Run the Application

```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

Access the application at http://localhost:5173

## Google Sign-In Flow

1. User clicks "Sign in with Google"
2. Google OAuth popup opens
3. User selects their @mobisy.com email
4. Backend validates email domain
5. User profile created/updated in MongoDB
6. JWT token issued
7. User redirected to dashboard

## Key Workflows

### 1. Add New Joiner
HR adds employee details → System calculates review dates and probation end date

### 2. KPI Setup
HR selects template → Manager customizes KPIs → Publishes plan → Employee receives notification

### 3. Monthly Progress Tracking
Employee updates progress → Manager provides feedback → System tracks completion

### 4. Monthly Review
HR/Manager/Employee meet → Record outcomes and action items → Mark review complete

### 5. Probation Closure
Manager recommends decision → HR records final outcome → Case moved to history

## User Roles

- **HR/Admin**: Full access to all features
- **Manager**: View and manage assigned employees only
- **Employee**: View own probation details only

Role assignment is managed by HR through the admin panel.

## Development

```bash
# Backend
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server

# Frontend
npm run dev          # Start development server
npm run build        # Build for production
npm run preview      # Preview production build
```

## Deployment

### Backend
- Deploy to Heroku, Railway, or AWS
- Use MongoDB Atlas for production database
- Set all environment variables
- Configure Google OAuth redirect URIs for production domain

### Frontend
- Deploy to Vercel, Netlify, or AWS S3
- Update VITE_API_URL to production backend URL
- Update Google OAuth origins for production domain

## Security Features

- Google SSO authentication only
- Organization email domain validation
- JWT token-based authorization
- Role-based access control (RBAC)
- Secure HTTP headers (helmet)
- Request rate limiting
- Input validation and sanitization

## License

Internal use only - Bizom/Mobisy Technologies
