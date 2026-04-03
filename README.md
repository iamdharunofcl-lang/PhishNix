<p align="center">
  <img src="extension/icons/phishnix-logo.svg" alt="PhishNix Logo" width="120" height="120">
</p>

<h1 align="center">PhishNix</h1>
<p align="center">
  <strong>AI-Powered Anti-Phishing Cybersecurity Platform</strong>
</p>
<p align="center">
  <img src="https://img.shields.io/badge/version-1.0.0-6C63FF?style=flat-square" alt="Version">
  <img src="https://img.shields.io/badge/license-MIT-00D68F?style=flat-square" alt="License">
  <img src="https://img.shields.io/badge/python-3.11-3776AB?style=flat-square&logo=python" alt="Python">
  <img src="https://img.shields.io/badge/react-18-61DAFB?style=flat-square&logo=react" alt="React">
  <img src="https://img.shields.io/badge/manifest-v3-4285F4?style=flat-square&logo=googlechrome" alt="Manifest V3">
</p>

---

## 📋 Overview

**PhishNix** is a comprehensive anti-phishing cybersecurity platform that combines machine learning, real-time URL analysis, and browser-level protection to defend users against phishing attacks. It consists of three integrated components:

1. **Flask Backend API** — RESTful API with JWT authentication and Random Forest ML model
2. **React Dashboard** — Premium dark-themed analytics dashboard with glassmorphism UI
3. **Chrome Extension** — Manifest V3 browser extension for real-time URL interception

---

## ✨ Features

### 🔒 Security & Detection
- **ML-Powered Analysis** — Random Forest classifier with 15 engineered URL features
- **Real-Time Scanning** — Instant URL analysis via API or browser extension
- **Rule-Based Fallback** — Local heuristic analysis when ML model is unavailable
- **Blacklist/Whitelist** — Manual domain management with CRUD operations
- **JWT Authentication** — Secure token-based auth with bcrypt password hashing

### 📊 Analytics Dashboard
- **Threat Trend Charts** — 30/60/90 day trend visualization
- **Threat Type Distribution** — Donut chart breakdown by attack type
- **Activity Heatmap** — Scan activity by day and hour
- **Top Targeted Brands** — Most impersonated brands ranking
- **Real-Time Stats** — Total scans, threats blocked, safe URLs

### 🌐 Browser Extension
- **Page Interception** — Blocks phishing pages before they load
- **Link Badges** — Safety indicators on all page links
- **Popup Dashboard** — Quick scan and protection status
- **Configurable Protection** — Low, Medium, High sensitivity levels
- **Notification Alerts** — Browser notifications for threats

### 🎨 UI/UX
- **Glassmorphism Design** — Premium dark theme with glass effects
- **Responsive Layout** — Mobile-first with collapsible sidebar
- **Animated Transitions** — Framer Motion page and component animations
- **Toast Notifications** — Real-time feedback for all actions
- **Form Validation** — Client-side validation with visual error states

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        USER                                      │
│                                                                   │
│  ┌──────────────┐    ┌──────────────────┐    ┌────────────────┐  │
│  │   Chrome      │    │  React Dashboard  │    │    Mobile      │  │
│  │   Extension   │    │  (Vite + React)   │    │    Browser     │  │
│  │   MV3         │    │  Port: 5173       │    │                │  │
│  └──────┬───────┘    └────────┬─────────┘    └───────┬────────┘  │
│         │                     │                       │           │
└─────────┼─────────────────────┼───────────────────────┼───────────┘
          │                     │                       │
          ▼                     ▼                       ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Flask REST API (Port: 5000)                    │
│                                                                   │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────────┐ │
│  │   Auth   │  │   Scan   │  │  Stats   │  │   Blacklist/     │ │
│  │  Routes  │  │  Routes  │  │  Routes  │  │   Whitelist      │ │
│  └──────────┘  └────┬─────┘  └──────────┘  └──────────────────┘ │
│                     │                                             │
│              ┌──────▼──────┐                                      │
│              │  URL        │                                      │
│              │  Analyzer   │                                      │
│              └──────┬──────┘                                      │
│                     │                                             │
│    ┌────────────────┼────────────────┐                            │
│    │                │                │                            │
│    ▼                ▼                ▼                            │
│ ┌──────┐     ┌──────────┐    ┌──────────┐                       │
│ │  ML  │     │ Feature  │    │ External │                       │
│ │Model │     │Extractor │    │  APIs    │                       │
│ │(RF)  │     │(15 feat) │    │ (stubs)  │                       │
│ └──────┘     └──────────┘    └──────────┘                       │
│                                                                   │
└───────────────────────────┬───────────────────────────────────────┘
                            │
                            ▼
                   ┌─────────────────┐
                   │    MongoDB      │
                   │   Port: 27017   │
                   │                 │
                   │  Collections:   │
                   │  - users        │
                   │  - scans        │
                   │  - blacklist    │
                   │  - whitelist    │
                   │  - settings     │
                   │  - reports      │
                   └─────────────────┘
```

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Backend** | Python 3.11, Flask | REST API framework |
| **ML** | Scikit-learn | Random Forest phishing classifier |
| **Database** | MongoDB 7.0 | Document storage |
| **Frontend** | React 18 + Vite | Dashboard SPA |
| **Styling** | Tailwind CSS 3 | Utility-first CSS |
| **Charts** | Recharts | Data visualization |
| **Animation** | Framer Motion | UI animations |
| **Auth** | Flask-JWT-Extended | JWT token management |
| **Extension** | Manifest V3 | Chrome browser extension |
| **Container** | Docker + Docker Compose | Deployment |

---

## 📁 Folder Structure

```
PhishNix/
├── backend/                    # Flask Backend API
│   ├── app/
│   │   ├── __init__.py         # App factory
│   │   ├── config.py           # Configuration
│   │   ├── models/             # MongoDB data models
│   │   │   ├── user.py         
│   │   │   ├── scan.py         
│   │   │   ├── blacklist.py    
│   │   │   ├── whitelist.py    
│   │   │   ├── settings.py     
│   │   │   └── report.py       
│   │   ├── routes/             # API route blueprints
│   │   │   ├── auth.py         # Login, Register, Profile
│   │   │   ├── scan.py         # URL scanning
│   │   │   ├── history.py      # Scan history
│   │   │   ├── stats.py        # Dashboard statistics
│   │   │   ├── blacklist.py    
│   │   │   ├── whitelist.py    
│   │   │   ├── settings.py     
│   │   │   └── report.py       
│   │   ├── ml/                 # Machine Learning
│   │   │   ├── feature_extractor.py  # 15 URL features
│   │   │   ├── train_model.py        # Model training
│   │   │   └── model.py              # Model wrapper
│   │   ├── services/           # Business logic
│   │   │   ├── url_analyzer.py 
│   │   │   └── external_api.py 
│   │   └── utils/              # Helpers & decorators
│   │       ├── helpers.py      
│   │       └── decorators.py   
│   ├── ml_models/              # Trained model storage
│   ├── requirements.txt        
│   ├── run.py                  # Entry point
│   ├── Dockerfile              
│   └── .env.example            
│
├── dashboard/                  # React Dashboard
│   ├── public/
│   │   └── favicon.svg         
│   ├── src/
│   │   ├── api/axios.js        # Axios with JWT interceptors
│   │   ├── context/
│   │   │   ├── AuthContext.jsx  # Auth state management
│   │   │   └── ToastContext.jsx # Toast notification system
│   │   ├── components/
│   │   │   ├── common/         # GlassCard, StatCard, RiskGauge, etc.
│   │   │   ├── charts/         # ThreatTrend, Donut, Bar, Heatmap
│   │   │   └── layout/         # Sidebar, Header, Layout
│   │   ├── pages/              # 12 dashboard pages
│   │   ├── utils/helpers.js    # Formatting & mock data
│   │   ├── App.jsx             # Routes + protected guards
│   │   ├── main.jsx            # Entry point
│   │   └── index.css           # Global styles + Tailwind
│   ├── tailwind.config.js      
│   ├── postcss.config.js       
│   ├── vite.config.js          
│   ├── package.json            
│   └── Dockerfile              
│
├── extension/                  # Chrome Extension (MV3)
│   ├── manifest.json           # Manifest V3 config
│   ├── background/             # Service worker
│   ├── popup/                  # Extension popup (HTML/CSS/JS)
│   ├── content/                # Content script + styles
│   ├── blocked/                # Phishing warning page
│   ├── settings/               # Extension options page
│   └── icons/                  # Extension icons + SVG logo
│
├── docker-compose.yml          # Full stack orchestration
├── SETUP_GUIDE.md              # Detailed setup instructions
├── README.md                   # This file
└── LICENSE                     # MIT License
```

---

## 🚀 Installation

### Prerequisites

- **Python** 3.11+
- **Node.js** 18+
- **MongoDB** 7.0+ (or Docker)
- **Google Chrome** (for extension)

### Option 1: Docker (Recommended)

```bash
# Clone the repository
git clone https://github.com/your-username/PhishNix.git
cd PhishNix

# Start all services
docker-compose up --build

# Access:
# Dashboard: http://localhost:5173
# Backend:   http://localhost:5000
# MongoDB:   mongodb://localhost:27017
```

### Option 2: Manual Setup

#### Backend

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate          # Linux/Mac
# venv\Scripts\activate           # Windows

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env with your settings

# Train ML model
python -m app.ml.train_model

# Start server
python run.py
```

#### Dashboard

```bash
cd dashboard

# Install dependencies
npm install

# Start development server
npm run dev
```

#### Chrome Extension

1. Open Chrome → `chrome://extensions/`
2. Enable **Developer mode** (top right)
3. Click **Load unpacked**
4. Select the `extension/` folder
5. The PhishNix icon appears in the toolbar

---

## 📡 API Endpoints

### Authentication

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `POST` | `/api/v1/auth/register` | Create new account | ❌ |
| `POST` | `/api/v1/auth/login` | Login & get JWT token | ❌ |
| `POST` | `/api/v1/auth/logout` | Invalidate token | ✅ |
| `GET` | `/api/v1/auth/profile` | Get user profile | ✅ |
| `PUT` | `/api/v1/auth/profile` | Update profile | ✅ |
| `PUT` | `/api/v1/auth/password` | Change password | ✅ |

### URL Scanning

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `POST` | `/api/v1/scan` | Scan single URL | ✅ |
| `POST` | `/api/v1/scan/bulk` | Scan multiple URLs | ✅ |
| `GET` | `/api/v1/history` | Get scan history | ✅ |
| `DELETE` | `/api/v1/history/:id` | Delete scan record | ✅ |

### Statistics

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/v1/stats` | Dashboard statistics | ✅ |
| `GET` | `/api/v1/stats/chart` | Chart data (trend, types) | ✅ |

### Domain Lists

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/v1/blacklist` | Get blacklisted domains | ✅ |
| `POST` | `/api/v1/blacklist` | Add domain to blacklist | ✅ |
| `DELETE` | `/api/v1/blacklist/:id` | Remove from blacklist | ✅ |
| `POST` | `/api/v1/blacklist/import` | Bulk import | ✅ |
| `GET` | `/api/v1/whitelist` | Get whitelisted domains | ✅ |
| `POST` | `/api/v1/whitelist` | Add domain to whitelist | ✅ |
| `DELETE` | `/api/v1/whitelist/:id` | Remove from whitelist | ✅ |

### Settings & Reports

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/v1/settings` | Get user settings | ✅ |
| `PUT` | `/api/v1/settings` | Update settings | ✅ |
| `GET` | `/api/v1/report` | List reports | ✅ |
| `POST` | `/api/v1/report` | Generate new report | ✅ |
| `GET` | `/api/v1/report/:id` | Download report | ✅ |
| `DELETE` | `/api/v1/report/:id` | Delete report | ✅ |

---

## 🔑 Environment Variables

### Backend (`backend/.env`)

| Variable | Default | Description |
|----------|---------|-------------|
| `FLASK_ENV` | `development` | Flask environment |
| `SECRET_KEY` | — | Flask secret key |
| `MONGO_URI` | `mongodb://localhost:27017/phishnix` | MongoDB connection |
| `JWT_SECRET_KEY` | — | JWT signing key |
| `JWT_ACCESS_TOKEN_EXPIRES` | `86400` | Token TTL (seconds) |
| `CORS_ORIGINS` | `http://localhost:5173` | Allowed origins |
| `MODEL_PATH` | `ml_models/phishing_model.pkl` | ML model file path |
| `MODEL_THRESHOLD` | `0.5` | Classification threshold |
| `GOOGLE_SAFE_BROWSING_API_KEY` | — | Google API key (optional) |
| `WHOIS_API_KEY` | — | WHOIS API key (optional) |

### Dashboard (`dashboard/.env`)

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_URL` | `http://localhost:5000/api/v1` | Backend API URL |

---

## 📸 Screenshots

<details>
<summary>Click to view screenshots</summary>

### Login Page
> Dark glassmorphism login with PhishNix branding, email/password fields, OAuth stubs

### Dashboard Home
> Stat cards, threat trend chart, donut distribution, recent scan activity table

### URL Scanner
> URL input with risk gauge, feature analysis breakdown, risk indicators

### Scan History
> Sortable table with status filters, pagination, search, export to CSV

### Threat Analytics
> Multi-chart analytics: trend lines, donut, bar chart, branded target ranking, heatmap

### Blacklist Manager
> Domain management with add/import/export, hit count tracking

### Chrome Extension Popup
> Protection status, quick scan, daily stats, scan history preview

### Blocked Page Warning
> Full-screen phishing warning with risk details and double-confirm proceed

</details>

---

## 🤝 Contributing

Contributions are welcome! Follow these steps:

1. **Fork** the repository
2. **Create** a feature branch: `git checkout -b feature/amazing-feature`
3. **Commit** your changes: `git commit -m 'Add amazing feature'`
4. **Push** to the branch: `git push origin feature/amazing-feature`
5. **Open** a Pull Request

### Development Guidelines

- Follow the existing code style and naming conventions
- Add comments for complex logic
- Test your changes before submitting
- Update documentation if needed
- Use conventional commit messages

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

```
MIT License

Copyright (c) 2024 PhishNix

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

<p align="center">
  Made with 🛡️ by the <strong>PhishNix</strong> team
</p>
