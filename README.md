# TaskFlow — Project Management App

A full-stack project management application with role-based access control.

## 🏗️ Tech Stack

- **Frontend**: React 18 + React Router + Vite
- **Backend**: Node.js + Express
- **Database**: SQLite (better-sqlite3) — swap to PostgreSQL easily
- **Auth**: JWT (7-day expiry)
- **RBAC**: Global Admin/Member + per-project Admin/Member roles

## ✨ Features

- **Authentication**: Signup/Login with JWT, persistent sessions
- **Role-Based Access**:
  - Global Admin: full access, manage all projects/users, change user roles
  - Global Member: access own projects, create projects (becomes project admin)
  - Project Admin: manage tasks, add/remove members, edit/delete project
  - Project Member: view & create tasks, update task status
- **Projects**: Create, edit, delete projects; board & list views
- **Tasks**: Create, assign, set priority/status/due date, inline status updates
- **Dashboard**: Task stats, progress bar, overdue tracking, recent activity
- **Members**: Add by email, manage roles, remove from project
- **Comments**: Per-task comment threads

## 🚀 Local Development

```bash
# 1. Install dependencies
cd server && npm install
cd ../client && npm install

# 2. Create server/.env
cp .env.example server/.env
# Edit JWT_SECRET and DB_PATH

# 3. Run both (in separate terminals)
cd server && npm run dev
cd client && npm run dev

# App runs at: http://localhost:5173
# API runs at: http://localhost:5000
```

## 🌐 Deploy to Railway

### Step 1: Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USER/taskflow.git
git push -u origin main
```

### Step 2: Create Railway Project

1. Go to [railway.app](https://railway.app) and sign in
2. Click **New Project** → **Deploy from GitHub repo**
3. Select your `taskflow` repository
4. Railway auto-detects `nixpacks.toml` and builds the app

### Step 3: Set Environment Variables

In Railway dashboard → your service → **Variables**:

```
JWT_SECRET=your_super_secret_random_string_here_min_32_chars
NODE_ENV=production
PORT=5000
DB_PATH=/data/taskflow.db
```

### Step 4: Add Persistent Volume (for SQLite)

1. Railway dashboard → your service → **Volumes**
2. Add volume, mount path: `/data`
3. This persists your database across deployments

### Step 5: Deploy

Railway triggers auto-deploy. Visit the generated URL (e.g., `https://taskflow-production.up.railway.app`).

## 📡 API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/signup | Register user |
| POST | /api/auth/login | Login |
| GET | /api/auth/me | Current user |

### Projects
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | /api/projects | User | List user's projects |
| POST | /api/projects | User | Create project |
| GET | /api/projects/:id | Member | Get project |
| PUT | /api/projects/:id | Project Admin | Update project |
| DELETE | /api/projects/:id | Project Admin | Delete project |
| GET | /api/projects/:id/members | Member | List members |
| POST | /api/projects/:id/members | Project Admin | Add member by email |
| DELETE | /api/projects/:id/members/:uid | Project Admin | Remove member |

### Tasks
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | /api/tasks | User | All accessible tasks |
| GET | /api/tasks/dashboard | User | Dashboard stats |
| GET | /api/tasks/project/:id | Member | Project tasks |
| POST | /api/tasks | Member | Create task |
| GET | /api/tasks/:id | User | Task detail + comments |
| PUT | /api/tasks/:id | User | Update task |
| DELETE | /api/tasks/:id | Creator/Admin | Delete task |
| POST | /api/tasks/:id/comments | Member | Add comment |

### Users (Admin only)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/users | List all users |
| GET | /api/users/search?q= | Search users |
| PUT | /api/users/:id/role | Change global role |

## 🔒 Security Notes

- Change `JWT_SECRET` to a strong random string in production
- SQLite is suitable for small-medium workloads; for high concurrency switch to PostgreSQL
- All routes validate input with express-validator
- Passwords hashed with bcrypt (10 rounds)

## 📦 Switching to PostgreSQL

1. Replace `better-sqlite3` with `pg`
2. Update `db/database.js` to use `pg.Pool`
3. Change SQL syntax for auto-increment: `SERIAL PRIMARY KEY`
4. Add `DATABASE_URL` to Railway environment variables
