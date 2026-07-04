# 🎮 Steam Game Review Intelligence Dashboard

> An AI-powered full-stack web application that fetches real Steam game reviews via the official Steam Web API, performs NLP-based sentiment analysis using a trained Machine Learning model, and visualizes insights through an interactive gaming-themed React dashboard.

---

## 📌 Table of Contents
- [Abstract](#abstract)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [System Architecture](#system-architecture)
- [ML Pipeline](#ml-pipeline)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [API Endpoints](#api-endpoints)
- [Screenshots](#screenshots)

---

## 📄 Abstract

The **Steam Game Review Intelligence Dashboard** automates the complete lifecycle of collecting, cleaning, analyzing, and visualizing customer opinions from Steam — the world's largest PC gaming platform.

The system uses **Steam's official public Web API** to retrieve real player reviews for any game in real time. The collected reviews are cleaned through a multi-stage **NLP preprocessing pipeline** (stop-word removal, lemmatization, emoji-to-word translation) and passed through a trained **Logistic Regression classifier** using **TF-IDF features** to predict sentiment as *Positive*, *Neutral*, or *Negative* with a confidence score.

A unique **Mismatch Detector** identifies reviews where the Steam user's explicit recommendation (Thumbs Up/Down) conflicts with the ML model's predicted text sentiment — serving as a proxy for detecting **sarcastic or ironical reviews**.

All results are stored in a relational database and visualized through an interactive **React.js dashboard** featuring Recharts-powered analytics, keyword word clouds, game comparisons, and CSV export.

---

## ✨ Features

| Feature | Description |
|---|---|
| 🔍 **Live Game Search** | Autocomplete search bar with real-time Steam game suggestions and cover thumbnails |
| 🌐 **Real Steam Reviews** | Fetches 100–500 genuine player reviews per game via Steam's official API |
| 🤖 **ML Sentiment Analysis** | Logistic Regression model trained on 60,000 balanced Steam reviews (85.08% accuracy) |
| ⚠️ **Mismatch Detector** | Flags reviews where user vote conflicts with ML-predicted text sentiment (sarcasm proxy) |
| ⏳ **Playtime Tracking** | Displays reviewer playtime in hours as a credibility signal |
| 📊 **Interactive Charts** | Pie, Bar, Area charts for sentiment trends, Steam recommendations, and game comparisons |
| 💬 **Keyword Analysis** | Top frequently mentioned words extracted from cleaned review text |
| 📝 **Review Explorer** | Searchable, filterable review table with sentiment, vote, playtime, and mismatch filters |
| ⬇️ **CSV Export** | One-click export of filtered reviews to CSV |
| 🗑️ **Data Management** | Delete individual reviews or entire game datasets from the dashboard |

---

## 🛠️ Tech Stack

### Frontend
| Technology | Purpose |
|---|---|
| React.js (Vite) | Frontend framework |
| Recharts | Interactive data visualization |
| Axios | HTTP API client |
| Bootstrap 5 | Layout utilities |
| Vanilla CSS | Custom glassmorphism gaming theme |

### Backend
| Technology | Purpose |
|---|---|
| Flask | REST API framework |
| Flask-SQLAlchemy | ORM and database management |
| Flask-CORS | Cross-origin request handling |
| Requests | Steam Web API HTTP calls |

### Machine Learning & NLP
| Technology | Purpose |
|---|---|
| Scikit-learn | Logistic Regression classifier |
| TF-IDF Vectorizer | Text feature extraction (5000 features, bigrams) |
| NLTK | Tokenization, stop-word removal, lemmatization |
| Pandas / NumPy | Dataset manipulation and balancing |

### Database
| Technology | Purpose |
|---|---|
| SQLite (default) | Local lightweight database |
| MySQL (optional) | Production database via `.env` config |

---

## 🏗️ System Architecture

```
User (Browser)
     │
     ▼
React.js Dashboard (Vite — localhost:5173)
     │  Axios HTTP Requests
     ▼
Flask REST API (localhost:5000)
     │
     ├──► Steam Web API (search, game details, reviews)
     │
     ├──► NLP Pipeline
     │         ├── Emoji → Word Translation
     │         ├── Lowercase + URL/HTML Removal
     │         ├── Tokenization
     │         ├── Stop-word Removal (NLTK)
     │         └── WordNet Lemmatization
     │
     ├──► TF-IDF Vectorizer (.pkl)
     │
     ├──► Logistic Regression Model (.pkl)
     │         └── Predicts: Positive / Neutral / Negative + Confidence %
     │
     └──► SQLite / MySQL Database
               ├── games table
               ├── reviews table
               └── sentiments table
```

---

## 🤖 ML Pipeline

```
Steam Dataset (730,945 reviews)
         │
         ▼
Sample Balanced Subset (60,000 reviews — 30K pos, 30K neg)
         │
         ▼
Text Preprocessing (Emoji → Words → Lowercase → Tokenize → Lemmatize)
         │
         ▼
TF-IDF Feature Extraction (5,000 features, unigram + bigram)
         │
         ▼
Train / Test Split (80% / 20%)
         │
         ▼
Logistic Regression Training
         │
         ▼
Model Evaluation
  ├── Accuracy:  85.08%
  ├── Precision: 0.85 (avg)
  ├── Recall:    0.85 (avg)
  └── F1-Score:  0.85 (avg)
         │
         ▼
Save sentiment_model.pkl + tfidf_vectorizer.pkl
```

---

## 📁 Project Structure

```
Steam-Game-Review-Intelligence-Dashboard/
│
├── backend/
│   ├── app.py               # Flask app factory
│   ├── config.py            # Database config (SQLite / MySQL)
│   ├── models.py            # SQLAlchemy schemas (Game, Review, Sentiment)
│   ├── steam_api.py         # Steam Web API client (search, details, reviews)
│   ├── nlp.py               # Text preprocessing + ML inference
│   ├── train_model.py       # Model training pipeline
│   ├── routes.py            # All REST API endpoints
│   └── requirements.txt     # Python dependencies
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   ├── GameSearch.jsx     # Live search with thumbnail dropdown
│   │   │   ├── GameCard.jsx       # Game metadata display
│   │   │   ├── GameSelector.jsx   # Analyzed games pill selector
│   │   │   ├── StatCard.jsx       # KPI metric cards
│   │   │   ├── Dashboard.jsx      # Main analytics dashboard
│   │   │   ├── Analytics.jsx      # Recharts visualization page
│   │   │   └── ReviewsList.jsx    # Filterable review explorer
│   │   ├── utils/
│   │   │   └── api.js             # Axios API utility
│   │   ├── App.jsx                # Root component with tab routing
│   │   └── index.css              # Gaming dark theme design system
│   ├── index.html
│   └── package.json
│
├── run.py                   # Flask entry point
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites
- Python 3.10+
- Node.js 18+
- pip

### 1. Clone the Repository
```bash
git clone https://github.com/Anbarasu-21/Steam-Game-Review-Intelligence-Dashboard.git
cd Steam-Game-Review-Intelligence-Dashboard
```

### 2. Setup the Backend
```bash
pip install -r backend/requirements.txt
```

### 3. Train the Model
> Download a Steam reviews dataset from Kaggle and place it in `backend/dataset.csv/`. Then run:
```bash
python backend/train_model.py
```

### 4. Start the Flask Backend
```bash
python run.py
# → Running on http://127.0.0.1:5000
```

### 5. Setup and Start the React Frontend
```bash
cd frontend
npm install
npm run dev
# → Running on http://localhost:5173
```

### 6. Open in Browser
Navigate to **http://localhost:5173** and search for any Steam game!

---

### Optional: Switch to MySQL
Create a `.env` file inside the `backend/` folder:
```env
DATABASE_URL=mysql+mysqlconnector://username:password@localhost:3306/steam_dashboard
```

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/search?q=elden+ring` | Live Steam game search |
| `POST` | `/api/fetch_reviews` | Fetch + analyze reviews for a game |
| `GET` | `/api/games` | List all analyzed games |
| `GET` | `/api/reviews` | Filtered review list |
| `GET` | `/api/dashboard` | KPI statistics |
| `GET` | `/api/analytics` | Chart data |
| `DELETE` | `/api/games/<appid>` | Delete game + all reviews |
| `DELETE` | `/api/reviews/<id>` | Delete single review |

---

## 👨‍💻 Author

**Anbarasu**
- GitHub: [@Anbarasu-21](https://github.com/Anbarasu-21)
