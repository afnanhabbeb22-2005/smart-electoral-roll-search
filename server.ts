import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import multer from 'multer';
import dotenv from 'dotenv';
import { initDb, db, normalizePhonetically } from './server/db.js';
import { searchElectors, getSuggestions } from './server/search.js';
import { processRollOCR, transliterateKannadaToEnglish, detectDuplicatesAI, processAgentCommand } from './server/gemini.js';

// Load environment variables
dotenv.config();

const _filename = typeof import.meta?.url !== 'undefined'
  ? fileURLToPath(import.meta.url)
  : (typeof __filename !== 'undefined' ? __filename : '');
const _dirname = typeof import.meta?.url !== 'undefined'
  ? path.dirname(_filename)
  : (typeof __dirname !== 'undefined' ? __dirname : '');

const app = express();
const PORT = 3000;

// Configure Multer for PDF/Image uploads
const uploadDir = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

app.use(express.json());

// API: Authentication Login
app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;
  try {
    const user = await db.get('SELECT * FROM users WHERE username = ? AND password = ?', username, password);
    if (user) {
      // Log login event
      await db.run(
        'INSERT INTO audit_logs (action, details, user_role) VALUES (?, ?, ?)',
        'User Login',
        `User ${user.name} logged in successfully with role ${user.role}.`,
        user.role
      );
      res.json({
        success: true,
        user: {
          username: user.username,
          role: user.role,
          name: user.name
        }
      });
    } else {
      res.status(401).json({ success: false, message: 'Invalid username or password' });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Database error during authentication' });
  }
});

// API: Search Electors (with pagination and sorting)
app.get('/api/electors', async (req, res) => {
  const {
    query,
    village,
    booth,
    part,
    gender,
    age_min,
    age_max,
    house_number,
    epic_number,
    limit,
    offset,
    sort_by,
    sort_order
  } = req.query;

  try {
    const filters = {
      query: query ? String(query) : undefined,
      village: village ? String(village) : undefined,
      booth_number: booth ? parseInt(String(booth)) : undefined,
      part_number: part ? parseInt(String(part)) : undefined,
      gender: gender ? String(gender) : undefined,
      age_min: age_min ? parseInt(String(age_min)) : undefined,
      age_max: age_max ? parseInt(String(age_max)) : undefined,
      house_number: house_number ? String(house_number) : undefined,
      epic_number: epic_number ? String(epic_number) : undefined,
      limit: limit ? parseInt(String(limit)) : 20,
      offset: offset ? parseInt(String(offset)) : 0
    };

    // Save search history
    if (filters.query) {
      await db.run(
        'INSERT INTO search_history (query, results_count) VALUES (?, ?)',
        filters.query,
        0 // Temp count, will update if needed or just leave as is
      );
    }

    const result = await searchElectors(filters);

    // Apply Sorting if requested
    if (sort_by) {
      const field = String(sort_by);
      const isAsc = String(sort_order).toLowerCase() === 'asc';
      result.data.sort((a: any, b: any) => {
        let valA = a[field];
        let valB = b[field];

        if (typeof valA === 'string') {
          return isAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
        } else {
          return isAsc ? valA - valB : valB - valA;
        }
      });
    }

    res.json(result);
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ success: false, message: 'Failed to search electors database.' });
  }
});

// API: Get Autocomplete Suggestions
app.get('/api/electors/suggestions', async (req, res) => {
  const { query } = req.query;
  try {
    const suggestions = await getSuggestions(query ? String(query) : '');
    res.json(suggestions);
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to get search suggestions.' });
  }
});

// API: Get Dashboard Stats
app.get('/api/dashboard/stats', async (req, res) => {
  try {
    const totalCount = await db.get('SELECT COUNT(*) as count FROM electors');
    const maleCount = await db.get("SELECT COUNT(*) as count FROM electors WHERE gender = 'Male'");
    const femaleCount = await db.get("SELECT COUNT(*) as count FROM electors WHERE gender = 'Female'");
    
    const boothsResult = await db.all('SELECT DISTINCT booth_number FROM electors');
    const villagesResult = await db.all('SELECT DISTINCT village FROM electors');
    const partsResult = await db.all('SELECT DISTINCT part_number FROM electors');

    // Get today's searches count
    const todaySearches = await db.get("SELECT COUNT(*) as count FROM search_history WHERE timestamp >= date('now')");

    // Fetch breakdown of voters by village for visual charts
    const villageStats = await db.all('SELECT village, COUNT(*) as count FROM electors GROUP BY village');

    // Recent 5 uploads/audit actions
    const recentActions = await db.all('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 5');

    // Age distribution statistics
    const ageStats = await db.all(`
      SELECT 
        CASE 
          WHEN age < 30 THEN '18-29'
          WHEN age >= 30 AND age < 45 THEN '30-44'
          WHEN age >= 45 AND age < 60 THEN '45-59'
          ELSE '60+' 
        END as ageGroup,
        COUNT(*) as count
      FROM electors
      GROUP BY ageGroup
    `);

    res.json({
      totalElectors: totalCount?.count || 0,
      male: maleCount?.count || 0,
      female: femaleCount?.count || 0,
      totalBooths: boothsResult.length,
      totalVillages: villagesResult.length,
      totalParts: partsResult.length,
      todaySearches: todaySearches?.count || 0,
      villageStats,
      ageStats,
      recentActions
    });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch dashboard metrics' });
  }
});

// API: PDF/Image Upload with Gemini OCR & Structured Parsing
app.post('/api/admin/upload-file', upload.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No electoral roll file uploaded.' });
  }

  const userRole = req.body.role || 'Admin';
  const userName = req.body.userName || 'Admin User';

  try {
    const fileBuffer = req.file.buffer;
    const mimeType = req.file.mimetype;

    // Call Gemini OCR Pipeline
    const extractedElectors = await processRollOCR(fileBuffer, mimeType);

    // Save extracted electors into SQLite
    const stmt = await db.prepare(`
      INSERT INTO electors (
        serial_number, house_number, elector_name_kn, elector_name_en, elector_name_en_normalized,
        father_husband_name_kn, father_husband_name_en, father_husband_name_en_normalized,
        gender, age, epic_number, village, booth_number, polling_station, part_number
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    let importedCount = 0;
    for (const e of extractedElectors) {
      try {
        await stmt.run(
          e.serial_number,
          e.house_number,
          e.elector_name_kn,
          e.elector_name_en,
          normalizePhonetically(e.elector_name_en),
          e.father_husband_name_kn,
          e.father_husband_name_en,
          normalizePhonetically(e.father_husband_name_en),
          e.gender,
          e.age,
          e.epic_number || `KA/02/GEN-${Math.floor(Math.random() * 1000000)}`,
          e.village || 'Hunsur Town',
          e.booth_number || 1,
          e.polling_station || 'Government School, Hunsur',
          e.part_number || 1
        );
        importedCount++;
      } catch (err) {
        // Skip duplicates in EPIC number safely
        console.warn('Skipping duplicate or error record:', e.epic_number);
      }
    }
    await stmt.finalize();

    // Log the action
    await db.run(
      'INSERT INTO audit_logs (action, details, user_role) VALUES (?, ?, ?)',
      'OCR Roll Imported',
      `Uploaded file "${req.file.originalname}". Successfully extracted, translated, and imported ${importedCount} electors via Gemini AI.`,
      userRole
    );

    res.json({
      success: true,
      message: `Successfully processed file! Extracted and stored ${importedCount} elector records.`,
      recordsCount: importedCount
    });
  } catch (error: any) {
    console.error('File processing failed:', error);
    res.status(500).json({
      success: false,
      message: 'OCR processing failed. Ensure your GEMINI_API_KEY is correct and the file is an image or small PDF.',
      error: error.message
    });
  }
});

// API: Manual Add Elector Record
app.post('/api/admin/electors', async (req, res) => {
  const elector = req.body;
  const userRole = req.headers['x-user-role'] || 'Admin';

  try {
    // Automatically translate English name if Kannada is provided and English is blank
    if (elector.elector_name_kn && !elector.elector_name_en) {
      elector.elector_name_en = await transliterateKannadaToEnglish(elector.elector_name_kn);
    }
    if (elector.father_husband_name_kn && !elector.father_husband_name_en) {
      elector.father_husband_name_en = await transliterateKannadaToEnglish(elector.father_husband_name_kn);
    }

    const normalizedName = normalizePhonetically(elector.elector_name_en);
    const normalizedFather = normalizePhonetically(elector.father_husband_name_en);

    const result = await db.run(`
      INSERT INTO electors (
        serial_number, house_number, elector_name_kn, elector_name_en, elector_name_en_normalized,
        father_husband_name_kn, father_husband_name_en, father_husband_name_en_normalized,
        gender, age, epic_number, village, booth_number, polling_station, part_number
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
      elector.serial_number,
      elector.house_number,
      elector.elector_name_kn,
      elector.elector_name_en,
      normalizedName,
      elector.father_husband_name_kn,
      elector.father_husband_name_en,
      normalizedFather,
      elector.gender,
      elector.age,
      elector.epic_number,
      elector.village,
      elector.booth_number,
      elector.polling_station,
      elector.part_number
    );

    await db.run(
      'INSERT INTO audit_logs (action, details, user_role) VALUES (?, ?, ?)',
      'Elector Added',
      `Manually added voter record "${elector.elector_name_en}" (EPIC: ${elector.epic_number}).`,
      String(userRole)
    );

    res.json({ success: true, id: result.lastID });
  } catch (error: any) {
    console.error('Error adding elector:', error);
    res.status(500).json({ success: false, message: 'Failed to insert elector. EPIC number must be unique.' });
  }
});

// API: Edit Elector Record
app.put('/api/admin/electors/:id', async (req, res) => {
  const { id } = req.params;
  const elector = req.body;
  const userRole = req.headers['x-user-role'] || 'Admin';

  try {
    const normalizedName = normalizePhonetically(elector.elector_name_en);
    const normalizedFather = normalizePhonetically(elector.father_husband_name_en);

    await db.run(`
      UPDATE electors SET 
        serial_number = ?,
        house_number = ?,
        elector_name_kn = ?,
        elector_name_en = ?,
        elector_name_en_normalized = ?,
        father_husband_name_kn = ?,
        father_husband_name_en = ?,
        father_husband_name_en_normalized = ?,
        gender = ?,
        age = ?,
        epic_number = ?,
        village = ?,
        booth_number = ?,
        polling_station = ?,
        part_number = ?
      WHERE id = ?
    `,
      elector.serial_number,
      elector.house_number,
      elector.elector_name_kn,
      elector.elector_name_en,
      normalizedName,
      elector.father_husband_name_kn,
      elector.father_husband_name_en,
      normalizedFather,
      elector.gender,
      elector.age,
      elector.epic_number,
      elector.village,
      elector.booth_number,
      elector.polling_station,
      elector.part_number,
      id
    );

    await db.run(
      'INSERT INTO audit_logs (action, details, user_role) VALUES (?, ?, ?)',
      'Elector Edited',
      `Updated voter record "${elector.elector_name_en}" (ID: ${id}, EPIC: ${elector.epic_number}).`,
      String(userRole)
    );

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update voter record.' });
  }
});

// API: Delete Elector Record
app.delete('/api/admin/electors/:id', async (req, res) => {
  const { id } = req.params;
  const userRole = req.headers['x-user-role'] || 'Admin';

  try {
    const elector = await db.get('SELECT elector_name_en, epic_number FROM electors WHERE id = ?', id);
    if (!elector) {
      return res.status(404).json({ success: false, message: 'Record not found.' });
    }

    await db.run('DELETE FROM electors WHERE id = ?', id);

    await db.run(
      'INSERT INTO audit_logs (action, details, user_role) VALUES (?, ?, ?)',
      'Elector Deleted',
      `Deleted voter record "${elector.elector_name_en}" (EPIC: ${elector.epic_number}).`,
      String(userRole)
    );

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete elector.' });
  }
});

// API: Manage Favorites (Toggle Favorite)
app.post('/api/favorites/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const favorite = await db.get('SELECT * FROM favorites WHERE elector_id = ?', id);
    if (favorite) {
      await db.run('DELETE FROM favorites WHERE elector_id = ?', id);
      res.json({ success: true, favorited: false });
    } else {
      await db.run('INSERT INTO favorites (elector_id) VALUES (?)', id);
      res.json({ success: true, favorited: true });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to toggle favorite record.' });
  }
});

// API: Get Favorites List
app.get('/api/favorites', async (req, res) => {
  try {
    const favorites = await db.all(`
      SELECT e.* FROM electors e 
      JOIN favorites f ON e.id = f.elector_id
    `);
    res.json(favorites);
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load favorite list.' });
  }
});

// API: Get Audit Logs
app.get('/api/audit-logs', async (req, res) => {
  try {
    const logs = await db.all('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 50');
    res.json(logs);
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load audit logs.' });
  }
});

// API: Get Search History
app.get('/api/search-history', async (req, res) => {
  try {
    const history = await db.all('SELECT * FROM search_history ORDER BY id DESC LIMIT 30');
    res.json(history);
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch search history.' });
  }
});

// API: AI Duplicate Elector Detection
app.post('/api/admin/detect-duplicates', async (req, res) => {
  try {
    const records = await db.all('SELECT * FROM electors ORDER BY id DESC LIMIT 50'); // Analyze a pool of recent records
    const duplicates = await detectDuplicatesAI(records);
    res.json({ success: true, duplicates });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Duplicate detection service failed.' });
  }
});

// API: Agentic AI Voice & Text Command Processor
app.post('/api/agent/command', async (req, res) => {
  const { command, state } = req.body;
  if (!command) {
    return res.status(400).json({ success: false, message: 'No command specified' });
  }
  try {
    const result = await processAgentCommand(command, state);
    res.json({ success: true, result });
  } catch (error: any) {
    console.error('Agent command processing failed:', error);
    res.status(500).json({ success: false, message: 'Agent processing failed', error: error.message });
  }
});

// API: Download Database Backup File
app.get('/api/admin/db-backup', (req, res) => {
  const dbPath = path.resolve(process.cwd(), 'electoral_roll.db');
  if (fs.existsSync(dbPath)) {
    res.download(dbPath, 'electoral_roll_backup.db');
  } else {
    res.status(404).send('Database file not found.');
  }
});

// Initialize DB and launch server
async function startServer() {
  await initDb();
  console.log('Electoral database initialized successfully!');

  // Serve static assets in production or integrate Vite dev middleware in development
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.resolve(_dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(_dirname, 'dist', 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Fatal server startup error:', err);
});
