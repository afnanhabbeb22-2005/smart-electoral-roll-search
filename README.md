# Smart Electoral Roll Search System (Hunsur 2002)

An advanced, full-stack government electoral roll processing and search portal built to help officers quickly search, manage, and translate voter names from scanned Kannada electoral roll PDFs using English phonetic and fuzzy matching.

---

## 🏛️ System Overview

This system allows searching the **Hunsur Taluk (Mysuru District) 2002 Electoral Roll**. The original data is in Kannada, but government officers can query records in English. The application automatically matches English spelling queries to Kannada names using phonetics and fuzzy matching (Levenshtein Distance).

### 🔄 The OCR & Translation Pipeline

```
┌────────────────────────┐      ┌─────────────────────────┐      ┌────────────────────────┐
│   Upload Kannada PDF   │ ───> │  Gemini 2.5 Visual OCR  │ ───> │  Translate & Structure │
│  (Scanned Image/File)  │      │  (Read Kannada Text)    │      │  (JSON Array Output)   │
└────────────────────────┘      └─────────────────────────┘      └────────────────────────┘
                                                                              │
                                                                              ▼
┌────────────────────────┐      ┌─────────────────────────┐      ┌────────────────────────┐
│  Rank Search Results   │ <─── │   Query Processing      │ <─── │  Store in SQLite DB   │
│  (Lev-Distance & Phon) │      │   (Fuzzy / Phonetic)    │      │  (Indexed Fields)      │
└────────────────────────┘      └─────────────────────────┘      └────────────────────────┘
```

---

## 🚀 Key Features

1. **Smart Transliterated Search**
   - Fuzzy spelling tolerance (e.g., query `Puttagoda`, `Puttagowda` or `Puttagouda` all match `ಪುಟ್ಟಗೌಡ`).
   - Standard prefix, suffix, and substring searches across names, father names, EPIC cards, and village.
   - Built-in phonetic normalization.

2. **Advanced AI OCR Import**
   - Drag-and-drop zone for uploading scanned Kannada electoral roll sheets.
   - Automatically uses Gemini 2.5-flash to read handwritten or low-resolution Kannada text, preserve page layout, structure tables, and generate high-fidelity English transliterations.

3. **Analytics Dashboard**
   - Visual charts (Recharts) detailing demographics, gender split ratios, and elector distribution by village.
   - Real-time audit log tracking database actions and officer log-ins.

4. **Multi-Role Officers Panel**
   - **Admin**: Full access (PDF import, manual entry editing, deletions, DB backup download, run AI duplicate verification).
   - **Data Entry Operator**: Edit and insert records manually.
   - **Search User**: Fast read-only search operations.

5. **Aesthetic Document Export**
   - Instant voter slip printing with side-by-side Kannada and English profiles.
   - Export filtered results directly to CSV or print view.

---

## 📁 Technical Architecture

- **Frontend**: React (v19), TypeScript, Tailwind CSS (v4), Lucide Icons, Recharts (Visual graphs)
- **Backend**: Express (NodeJS), Multer (Multipart file streams)
- **Database**: SQLite (Highly-indexed file storage for fast responses `< 30ms`)
- **AI Engine**: Google Gemini API via `@google/genai` TypeScript SDK (OCR extraction, transliteration, duplicate detection)

---

## ⚡ Database Schema

Our SQLite database includes the following tables:

### 1. `electors`
Stores structured elector profiles. Highly indexed for speed.
- `id`: INTEGER PRIMARY KEY AUTOINCREMENT
- `serial_number`: INTEGER (Original roll index)
- `house_number`: TEXT
- `elector_name_kn`: TEXT (Original Kannada)
- `elector_name_en`: TEXT (Transliterated English)
- `elector_name_en_normalized`: TEXT (Phonetic key for fast fuzzy match)
- `father_husband_name_kn`: TEXT
- `father_husband_name_en`: TEXT
- `gender`: TEXT
- `age`: INTEGER
- `epic_number`: TEXT UNIQUE
- `village`: TEXT
- `booth_number`: INTEGER
- `polling_station`: TEXT
- `part_number`: INTEGER

### 2. `search_history`
- `id`: INTEGER PRIMARY KEY AUTOINCREMENT
- `query`: TEXT
- `timestamp`: DATETIME
- `results_count`: INTEGER

### 3. `audit_logs`
- `id`: INTEGER PRIMARY KEY AUTOINCREMENT
- `action`: TEXT
- `details`: TEXT
- `user_role`: TEXT
- `timestamp`: DATETIME

---

## 🔌 API Route Documentation

### 🔓 Public Routes
- `POST /api/auth/login`
  - Body: `{ username, password }`
  - Logs user in and yields a role configuration.
- `GET /api/electors`
  - Parameters: `query`, `village`, `booth`, `part`, `gender`, `age_min`, `age_max`, `house_number`, `epic_number`, `limit`, `offset`
  - Returns paginated search matches.
- `GET /api/electors/suggestions`
  - Parameters: `query`
  - Returns phonetic autocomplete list.
- `GET /api/dashboard/stats`
  - Returns chart data points, gender ratios, total electors, and audit trails.

### 🔒 Secured Admin Routes
- `POST /api/admin/upload-file` (requires scanned PDF/Image multipart upload)
  - Processes visual OCR and populates records.
- `POST /api/admin/electors`
  - Manually registers an elector.
- `PUT /api/admin/electors/:id`
  - Modifies voter data.
- `DELETE /api/admin/electors/:id`
  - Removes voter records.
- `POST /api/admin/detect-duplicates`
  - Triggers Gemini analysis to list duplicate records.
- `GET /api/admin/db-backup`
  - Downloads the sqlite DB file.

---

## 🔧 Installation & Setup

1. **Clone the Repository**
2. **Configure Environment Variables**
   Create a `.env` file at the root:
   ```env
   GEMINI_API_KEY="YOUR_GOOGLE_GEMINI_API_KEY"
   ```
3. **Install Dependencies**
   ```bash
   npm install
   ```
4. **Run in Development Mode**
   ```bash
   npm run dev
   ```
   *The server mounts Vite in middleware mode. Go to `http://localhost:3000` to interact with the full-stack portal.*

5. **Compile for Production Build**
   ```bash
   npm run build
   npm start
   ```
