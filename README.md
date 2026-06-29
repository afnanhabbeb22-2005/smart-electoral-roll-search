# 🗳️ Smart Electoral Roll Search System (Hunsur 2002)

An AI-powered, full-stack electoral roll search platform developed to help government officers quickly search and retrieve voter information from the **Hunsur Taluk (Mysuru District) 2002 Electoral Roll**. The system uses **Agentic AI**, **phonetic matching**, and **fuzzy search algorithms** to accurately locate voter records even when names are entered with different English spellings.

---

## 📖 Overview

The Smart Electoral Roll Search System digitizes and simplifies the process of searching electoral records. Instead of manually browsing through electoral roll PDFs, officers can instantly search voter information using English spellings, EPIC numbers, house numbers, villages, booth numbers, and other details.

The application intelligently matches English search queries with Kannada voter names using phonetic normalization and fuzzy matching, providing fast and accurate search results.

---

## 🤖 Agentic AI Workflow

```
Officer Search Query
        │
        ▼
┌──────────────────────────┐
│      Agentic AI Layer    │
│ Understands User Intent  │
└─────────────┬────────────┘
              │
              ▼
┌──────────────────────────┐
│ Query Normalization      │
│ Phonetic Matching        │
│ Fuzzy Search Processing  │
└─────────────┬────────────┘
              │
              ▼
┌──────────────────────────┐
│ SQLite Database Search   │
│ Indexed Electoral Data   │
└─────────────┬────────────┘
              │
              ▼
┌──────────────────────────┐
│ Ranked Search Results    │
│ Complete Voter Details   │
└──────────────────────────┘
```

---

## 🚀 Features

* 🔍 Smart voter search using English spellings.
* 🤖 Agentic AI-assisted query processing.
* 🔤 Phonetic normalization for Kannada names.
* 🎯 Fuzzy matching using Levenshtein Distance.
* 👤 Search by:

  * Voter Name
  * Father's / Husband's Name
  * EPIC Number
  * House Number
  * Village
  * Booth Number
  * Part Number
* 📊 Analytics dashboard with elector statistics.
* 👥 Role-based access control:

  * Admin
  * Data Entry Operator
  * Search User
* 📄 CSV export and printable voter details.
* 📝 Audit logs for tracking user activity.
* ⚡ High-speed indexed SQLite search.

---

## 💡 Example Search

| User Search | Matched Kannada Name |
| ----------- | -------------------- |
| Puttagowda  | ಪುಟ್ಟಗೌಡ             |
| Puttagouda  | ಪುಟ್ಟಗೌಡ             |
| Puttagoda   | ಪುಟ್ಟಗೌಡ             |
| Puttagowda  | ಪುಟ್ಟಗೌಡ             |

The system automatically handles spelling variations and returns the correct voter record.

---

## 🏗️ System Architecture

```
React + TypeScript Frontend
            │
            ▼
Express REST API
            │
            ▼
Agentic AI Search Engine
            │
            ▼
Phonetic & Fuzzy Matching
            │
            ▼
SQLite Database
            │
            ▼
Search Results Dashboard
```

---

## 🛠️ Technology Stack

| Technology    | Purpose                     |
| ------------- | --------------------------- |
| React 19      | Frontend                    |
| TypeScript    | Type Safety                 |
| Tailwind CSS  | UI Styling                  |
| Express.js    | Backend API                 |
| SQLite        | Database                    |
| Google Gemini | AI Reasoning                |
| Agentic AI    | Intelligent Search Workflow |
| Multer        | File Handling               |
| Recharts      | Analytics Dashboard         |

---

## ⚡ Database Schema

### electors

* id
* serial_number
* house_number
* elector_name_kn
* elector_name_en
* elector_name_en_normalized
* father_husband_name_kn
* father_husband_name_en
* gender
* age
* epic_number
* village
* booth_number
* polling_station
* part_number

### search_history

* id
* query
* timestamp
* results_count

### audit_logs

* id
* action
* details
* user_role
* timestamp

---

## 🔌 REST API

### Public APIs

```
POST   /api/auth/login
GET    /api/electors
GET    /api/electors/suggestions
GET    /api/dashboard/stats
```

### Admin APIs

```
POST   /api/admin/electors
PUT    /api/admin/electors/:id
DELETE /api/admin/electors/:id
POST   /api/admin/detect-duplicates
GET    /api/admin/db-backup
```

---

## ⚡ Performance

* Search response time: **<30 ms**
* Indexed SQLite database
* Optimized fuzzy matching
* Fast phonetic search
* Lightweight full-stack architecture

---

## 🔒 Security

* Role-Based Access Control
* Admin Authentication
* Secure API Endpoints
* Audit Logging
* Input Validation

---

## 📂 Project Structure

```
smart-electoral-roll-search/

├── client/
├── server/
├── database/
├── routes/
├── controllers/
├── middleware/
├── services/
├── utils/
├── README.md
└── package.json
```

---

## ⚙️ Installation

### Clone Repository

```bash
git clone https://github.com/your-username/smart-electoral-roll-search.git
```

### Install Dependencies

```bash
npm install
```

### Configure Environment Variables

Create a `.env` file:

```env
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
```

### Run Development Server

```bash
npm run dev
```

Visit:

```
http://localhost:3000
```

### Production

```bash
npm run build
npm start
```

---

## 🚀 Future Enhancements

* Multi-language search support
* Advanced AI ranking
* District-wide electoral roll integration
* Cloud deployment
* OCR-based electoral roll import
* Voice-based voter search
* AI duplicate record detection improvements

---

## 👨‍💻 Developer

**Afnan Habeeb**

AI & ML Student
Maharaja Institute of Technology Mysore

---

## 📄 License

This project is developed for educational and research purposes.
