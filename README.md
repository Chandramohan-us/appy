# AI Behavioral Risk Interview Assistant

A forensic-grade behavioral analysis web application powered by Google Gemini AI.

## ⚠️ Advisory
This is NOT a lie detector. It is a behavioral risk analysis assistant that identifies linguistic patterns, stress indicators, and cognitive inconsistencies in interview responses.

## Folder Structure
```
ai-behavioral-risk-interview/
├── public/
│   ├── index.html      # Frontend HTML
│   ├── style.css       # Styling
│   └── app.js          # Frontend JavaScript
├── server.js           # Express backend
├── package.json
├── .env                # Your API key (create from .env.example)
└── .env.example        # Template
```

## Prerequisites
- Node.js v18+ installed
- A free Google Gemini API key

## Getting Your Gemini API Key (FREE)
1. Go to https://aistudio.google.com/app/apikey
2. Sign in with your Google account
3. Click "Create API Key"
4. Copy the key

## Setup Instructions

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
```
Edit `.env` and replace `your_gemini_api_key_here` with your actual Gemini API key:
```
GEMINI_API_KEY=AIza...your_key_here
PORT=3000
```

### 3. Run the app
```bash
npm start
```

Open your browser at: **http://localhost:3000**

## How It Works
1. **Start** → Creates a session with 4 structured questions
2. **Interview** → User answers each question one at a time
3. **Analysis** → Each response is analyzed by Gemini for:
   - Linguistic risk
   - Stress indicators
   - Cognitive load
   - Deception probability estimate
4. **Comparison** → Response 1 & 3 are compared for inconsistencies
5. **Risk Score** → Final score calculated:
   `(avg linguistic * 0.4) + (contradiction * 0.3) + (avg stress * 0.2) + (avg cognitive * 0.1)`
6. **Results Dashboard** → Shows full breakdown and AI reasoning

## Risk Levels
- **0–30**: Low Risk
- **31–60**: Moderate Risk  
- **61–100**: High Risk

## Tech Stack
- **Backend**: Node.js + Express
- **AI**: Google Gemini 1.5 Flash (free tier)
- **Frontend**: Vanilla HTML/CSS/JS
- **Storage**: In-memory (sessions reset on server restart)
