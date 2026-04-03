# PhishNix - Setup Guide

> Complete step-by-step guide for setting up PhishNix from scratch.

---

## Table of Contents

1. [Prerequisites](#1-prerequisites)
2. [Quick Start (Docker)](#2-quick-start-docker)
3. [Manual Setup](#3-manual-setup)
4. [Training the ML Model](#4-training-the-ml-model)
5. [Loading the Chrome Extension](#5-loading-the-chrome-extension)
6. [Connecting Extension to Backend](#6-connecting-extension-to-backend)
7. [Testing the Full Flow](#7-testing-the-full-flow)
8. [Common Errors and Fixes](#8-common-errors-and-fixes)

---

## 1. Prerequisites

Before you begin, make sure you have the following installed:

| Software | Version | Download |
|----------|---------|----------|
| Python | 3.11+ | [python.org](https://www.python.org/downloads/) |
| Node.js | 18+ | [nodejs.org](https://nodejs.org/) |
| MongoDB | 7.0+ | [mongodb.com](https://www.mongodb.com/try/download/community) |
| Google Chrome | Latest | [google.com/chrome](https://www.google.com/chrome/) |
| Git | Latest | [git-scm.com](https://git-scm.com/) |
| Docker *(optional)* | Latest | [docker.com](https://www.docker.com/get-started/) |

### Verify Installations

```bash
python --version      # Should show 3.11+
node --version        # Should show 18+
npm --version         # Should show 9+
mongod --version      # Should show 7.0+
git --version         # Should show 2.0+
docker --version      # (Optional) Should show 20+
```

---

## 2. Quick Start (Docker)

The fastest way to run PhishNix is with Docker Compose.

### Step 1: Clone the Repository

```bash
git clone https://github.com/your-username/PhishNix.git
cd PhishNix
```

### Step 2: Start All Services

```bash
docker-compose up --build
```

This will:
- Start **MongoDB** on port `27017`
- Build and start the **Flask Backend** on port `5000`
- Auto-train the **ML model** on first run
- Build and start the **React Dashboard** on port `5173`

### Step 3: Access the Application

| Service | URL |
|---------|-----|
| Dashboard | http://localhost:5173 |
| Backend API | http://localhost:5000/api/v1 |
| MongoDB | mongodb://localhost:27017 |

### Step 4: Create an Account

1. Open http://localhost:5173
2. Click **Create account**
3. Fill in your details and register
4. You'll be redirected to the dashboard

### Stop Services

```bash
docker-compose down          # Stop all
docker-compose down -v       # Stop + delete volumes (data)
```

---

## 3. Manual Setup

### 3.1 Start MongoDB

**Option A: Local MongoDB**

```bash
# macOS (Homebrew)
brew services start mongodb-community

# Windows (Service)
net start MongoDB

# Linux
sudo systemctl start mongod
```

**Option B: Docker MongoDB Only**

```bash
docker run -d --name phishnix-mongo \
  -p 27017:27017 \
  -v phishnix_data:/data/db \
  mongo:7.0
```

### 3.2 Setup Backend

```bash
# Navigate to backend
cd backend

# Create Python virtual environment
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Setup environment variables
cp .env.example .env
# Edit .env and set your JWT_SECRET_KEY and SECRET_KEY
```

### 3.3 Train the ML Model

```bash
# From the backend directory, with venv activated
python -m app.ml.train_model
```

Expected output:
```
🧠 Generating synthetic training dataset...
📊 Generated 10000 samples (5000 phishing, 5000 safe)
🔧 Extracting features...
🏋️ Training Random Forest model...
✅ Model trained successfully!
   Accuracy:  0.9650
   Precision: 0.9623
   Recall:    0.9678
   F1 Score:  0.9650
💾 Model saved to ml_models/phishing_model.pkl
```

### 3.4 Start the Backend

```bash
python run.py
```

Expected output:
```
 * Running on http://0.0.0.0:5000
 * Debug mode: on
```

Verify it's working:
```bash
curl http://localhost:5000/api/v1/health
# Should return: {"status": "healthy", "version": "1.0.0"}
```

### 3.5 Setup Dashboard

```bash
# Open a new terminal
cd dashboard

# Install dependencies
npm install

# Start development server
npm run dev
```

Expected output:
```
VITE v8.x.x  ready in XXX ms
  ➜  Local:   http://localhost:5173/
```

---

## 4. Training the ML Model

### How It Works

The ML model uses a **Random Forest Classifier** trained on 15 URL features:

| # | Feature | Description |
|---|---------|-------------|
| 1 | `url_length` | Total character count |
| 2 | `has_ip` | URL contains IP address |
| 3 | `num_dots` | Number of dots in URL |
| 4 | `has_at_symbol` | Contains @ symbol |
| 5 | `has_hyphen` | Contains hyphens in domain |
| 6 | `has_https` | Uses HTTPS protocol |
| 7 | `url_depth` | Number of path segments |
| 8 | `num_subdomains` | Number of subdomains |
| 9 | `is_shortened` | Known URL shortener |
| 10 | `special_char_count` | Special characters count |
| 11 | `suspicious_keywords` | Known phishing keywords |
| 12 | `is_free_domain` | Free domain TLD (.tk, .ml) |
| 13 | `double_slash_redirect` | Contains // redirect |
| 14 | `domain_age_days` | Domain registration age |
| 15 | `has_number_replacement` | Letters replaced with numbers |

### Re-Training

To retrain with new data:

```bash
cd backend
python -m app.ml.train_model
```

The model file is saved as `backend/ml_models/phishing_model.pkl`.

### Using Custom Data

To train on your own dataset:

1. Create a CSV with columns: `url`, `label` (0=safe, 1=phishing)
2. Place it in `backend/data/custom_dataset.csv`
3. Modify `train_model.py` to load your CSV instead of synthetic data
4. Run the training command

---

## 5. Loading the Chrome Extension

### Step 1: Open Extension Manager

1. Open Google Chrome
2. Navigate to `chrome://extensions/`
3. Toggle **Developer mode** ON (top-right corner)

### Step 2: Load the Extension

1. Click **Load unpacked**
2. Navigate to `PhishNix/extension/`
3. Select the `extension` folder and click **Select Folder**

### Step 3: Verify Installation

- The **PhishNix shield icon** should appear in the Chrome toolbar
- Click on it to open the popup
- The popup should show "Protection Active" status

### Step 4: Pin the Extension

1. Click the **puzzle piece** icon in Chrome toolbar
2. Find **PhishNix** in the list
3. Click the **pin icon** to pin it to the toolbar

---

## 6. Connecting Extension to Backend

### Step 1: Open Extension Settings

1. Click the PhishNix icon in the toolbar
2. Click the **Settings** (gear) icon, OR
3. Right-click the PhishNix icon → **Extension options**

### Step 2: Configure API URL

1. In the **API Configuration** section:
   - **API URL**: `http://localhost:5000` (or your backend URL)
2. Click **Test Connection**
3. You should see a ✅ "Connected successfully" message

### Step 3: Authenticate

1. Enter your PhishNix account **email** and **password**
2. Click **Connect**
3. The extension will store the JWT token

### Step 4: Verify Integration

1. Navigate to any website
2. The PhishNix icon badge should show:
   - **Green ✓** — Safe URL
   - **Yellow !** — Suspicious URL  
   - **Red ✗** — Phishing URL blocked

---

## 7. Testing the Full Flow

### Test 1: Dashboard URL Scan

1. Open http://localhost:5173
2. Login with your credentials
3. Go to **URL Scanner**
4. Enter: `https://google.com` → Should show **Safe** (green)
5. Enter: `http://evil-phishing.tk/login` → Should show **Phishing** (red)

### Test 2: Extension Scan

1. Open Chrome with the extension loaded
2. Navigate to `https://www.google.com`
3. The extension badge should show green ✓
4. Hover over links on the page to see safety badges

### Test 3: Blacklist

1. Go to **Blacklist Manager** in the dashboard
2. Add domain: `test-phishing.tk`
3. The extension will now block URLs containing this domain

### Test 4: Analytics

1. Perform several scans (dashboard + extension)
2. Go to **Threat Analytics**
3. Verify charts show scan data

---

## 8. Common Errors and Fixes

### ❌ MongoDB Connection Failed

```
Error: Could not connect to MongoDB
```

**Fix:**
- Ensure MongoDB is running: `mongod --dbpath /data/db`
- Check `MONGO_URI` in `.env` matches your MongoDB address
- If using Docker: `docker ps` to verify the container is running

---

### ❌ ML Model Not Found

```
Error: Model file not found at ml_models/phishing_model.pkl
```

**Fix:**
- Train the model first: `python -m app.ml.train_model`
- Verify the file exists: `ls backend/ml_models/`
- The backend will use rule-based fallback if the model is missing

---

### ❌ CORS Errors in Dashboard

```
Access to XMLHttpRequest blocked by CORS policy
```

**Fix:**
- Check `CORS_ORIGINS` in `.env` includes your dashboard URL
- Default should be: `http://localhost:5173`
- Restart the backend after changing `.env`

---

### ❌ Extension "Service Worker Not Registered"

**Fix:**
1. Go to `chrome://extensions/`
2. Click **Remove** on PhishNix
3. Click **Load unpacked** again
4. Select the `extension/` folder
5. Check for errors in the extension's "Errors" panel

---

### ❌ JWT Token Expired

```
Error: Token has expired (401 Unauthorized)
```

**Fix:**
- The dashboard auto-redirects to login on 401
- The extension automatically attempts token refresh
- If persistent: Clear browser storage and re-login

---

### ❌ Dashboard Blank Page

**Fix:**
- Check the browser console for errors (F12)
- Ensure `npm install` completed successfully
- Delete `node_modules` and reinstall: `rm -rf node_modules && npm install`
- Verify `npm run dev` starts without compile errors

---

### ❌ Docker Build Fails

**Fix:**
- Ensure Docker daemon is running
- Try cache-busting: `docker-compose build --no-cache`
- Check Dockerfile paths are correct relative to docker-compose.yml
- Ensure port 5000, 5173, 27017 are not in use

---

### ❌ "Cannot find module" Errors

**Fix:**
```bash
# Backend
pip install -r requirements.txt

# Dashboard
npm install

# If using specific versions
pip install flask==3.0.0 flask-jwt-extended==4.6.0
```

---

## Need Help?

- Check the [README.md](README.md) for API documentation
- Review the `backend/app/` source code for implementation details
- Open an issue on GitHub for bugs or feature requests

---

<p align="center">
  <strong>Happy scanning! 🛡️</strong>
</p>
