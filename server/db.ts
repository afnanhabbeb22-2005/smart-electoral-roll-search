import { DatabaseSync } from 'node:sqlite';
import path from 'path';

// Helper to normalize English name phonetically for fast fuzzy matching
export function normalizePhonetically(name: string): string {
  if (!name) return '';
  let str = name.toLowerCase().trim();
  
  // Replace characters with common phonetic alternatives
  str = str.replace(/sh/g, 's');
  str = str.replace(/th/g, 't');
  str = str.replace(/ee/g, 'i');
  str = str.replace(/oo/g, 'u');
  str = str.replace(/ow/g, 'u');
  str = str.replace(/ou/g, 'u');
  str = str.replace(/y/g, 'i');
  str = str.replace(/h/g, ''); // ignore h for vowel extensions
  str = str.replace(/aa/g, 'a');
  str = str.replace(/gowda/g, 'gauda');
  str = str.replace(/gowd/g, 'gauda');
  str = str.replace(/gauda/g, 'gauda');
  
  // Remove all non-alphabetic characters
  str = str.replace(/[^a-z]/g, '');
  
  // Remove adjacent duplicate characters
  let result = '';
  for (let i = 0; i < str.length; i++) {
    if (i === 0 || str[i] !== str[i - 1]) {
      result += str[i];
    }
  }
  return result;
}

export class StatementAdapter {
  constructor(private syncStmt: any) {}

  async run(...params: any[]): Promise<{ lastID?: number; lastInsertRowid?: number; changes?: number }> {
    const result = this.syncStmt.run(...params);
    const lastID = Number(result.lastInsertRowid);
    return {
      lastID,
      lastInsertRowid: lastID,
      changes: Number(result.changes)
    };
  }

  async finalize(): Promise<void> {
    // no-op
  }
}

export class DatabaseAdapter {
  private syncDb: DatabaseSync;

  constructor(filename: string) {
    this.syncDb = new DatabaseSync(filename);
  }

  async exec(sql: string): Promise<void> {
    this.syncDb.exec(sql);
  }

  async get(sql: string, ...params: any[]): Promise<any> {
    const stmt = this.syncDb.prepare(sql);
    return stmt.get(...params);
  }

  async all(sql: string, ...params: any[]): Promise<any[]> {
    const stmt = this.syncDb.prepare(sql);
    return stmt.all(...params);
  }

  async run(sql: string, ...params: any[]): Promise<{ lastID?: number; lastInsertRowid?: number; changes?: number }> {
    const stmt = this.syncDb.prepare(sql);
    const result = stmt.run(...params);
    const lastID = Number(result.lastInsertRowid);
    return {
      lastID,
      lastInsertRowid: lastID,
      changes: Number(result.changes)
    };
  }

  async prepare(sql: string): Promise<StatementAdapter> {
    const syncStmt = this.syncDb.prepare(sql);
    return new StatementAdapter(syncStmt);
  }
}

export let db: DatabaseAdapter;

export async function initDb() {
  const dbPath = path.resolve(process.cwd(), 'electoral_roll.db');
  
  db = new DatabaseAdapter(dbPath);

  // Enable WAL mode for high performance
  await db.exec('PRAGMA journal_mode = WAL');
  await db.exec('PRAGMA synchronous = NORMAL');

  // Create Electors Table
  await db.exec(`
    CREATE TABLE IF NOT EXISTS electors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      serial_number INTEGER,
      house_number TEXT,
      elector_name_kn TEXT,
      elector_name_en TEXT,
      elector_name_en_normalized TEXT,
      father_husband_name_kn TEXT,
      father_husband_name_en TEXT,
      father_husband_name_en_normalized TEXT,
      gender TEXT,
      age INTEGER,
      epic_number TEXT UNIQUE,
      village TEXT,
      booth_number INTEGER,
      polling_station TEXT,
      part_number INTEGER
    )
  `);

  // Create Indexes for ultra-fast queries (< 300ms)
  await db.exec(`
    CREATE INDEX IF NOT EXISTS idx_electors_name_en_norm ON electors(elector_name_en_normalized);
    CREATE INDEX IF NOT EXISTS idx_electors_name_en ON electors(elector_name_en);
    CREATE INDEX IF NOT EXISTS idx_electors_epic ON electors(epic_number);
    CREATE INDEX IF NOT EXISTS idx_electors_village ON electors(village);
    CREATE INDEX IF NOT EXISTS idx_electors_booth ON electors(booth_number);
    CREATE INDEX IF NOT EXISTS idx_electors_part ON electors(part_number);
  `);

  // Create Users Table
  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE,
      password TEXT,
      role TEXT,
      name TEXT
    )
  `);

  // Create Audit Logs Table
  await db.exec(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action TEXT,
      details TEXT,
      user_role TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create Search History Table
  await db.exec(`
    CREATE TABLE IF NOT EXISTS search_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      query TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      results_count INTEGER
    )
  `);

  // Create Favorites Table
  await db.exec(`
    CREATE TABLE IF NOT EXISTS favorites (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      elector_id INTEGER UNIQUE,
      FOREIGN KEY(elector_id) REFERENCES electors(id) ON DELETE CASCADE
    )
  `);

  // Insert default users if not exists
  const existingUser = await db.get('SELECT * FROM users LIMIT 1');
  if (!existingUser) {
    await db.run(
      'INSERT INTO users (username, password, role, name) VALUES (?, ?, ?, ?)',
      'admin',
      'admin123', // Admin credentials
      'Admin',
      'Siddappa Gowda'
    );
    await db.run(
      'INSERT INTO users (username, password, role, name) VALUES (?, ?, ?, ?)',
      'operator',
      'operator123', // Operator credentials
      'Data Entry Operator',
      'Ramesh Kumar'
    );
    await db.run(
      'INSERT INTO users (username, password, role, name) VALUES (?, ?, ?, ?)',
      'searcher',
      'searcher123', // Search User credentials
      'Search User',
      'Lakshmi Narayana'
    );
  }

  // Seed with realistic Hunsur 2002 Electors if table is empty
  const electorCount = await db.get('SELECT COUNT(*) as count FROM electors');
  if (electorCount?.count === 0) {
    const seedElectors = [
      {
        serial_number: 1,
        house_number: "12/A",
        elector_name_kn: "ಪುಟ್ಟಗೌಡ",
        elector_name_en: "Puttagowda",
        father_husband_name_kn: "ದೇವೇಗೌಡ",
        father_husband_name_en: "Devegowda",
        gender: "Male",
        age: 45,
        epic_number: "KA/02/015/123456",
        village: "Hunsur Town",
        booth_number: 14,
        polling_station: "Government Primary School, Ward 3",
        part_number: 4
      },
      {
        serial_number: 2,
        house_number: "12/A",
        elector_name_kn: "ರತ್ನಮ್ಮ",
        elector_name_en: "Rathnamma",
        father_husband_name_kn: "ಪುಟ್ಟಗೌಡ",
        father_husband_name_en: "Puttagowda",
        gender: "Female",
        age: 38,
        epic_number: "KA/02/015/123457",
        village: "Hunsur Town",
        booth_number: 14,
        polling_station: "Government Primary School, Ward 3",
        part_number: 4
      },
      {
        serial_number: 3,
        house_number: "45",
        elector_name_kn: "ರಮೇಶ್",
        elector_name_en: "Ramesh",
        father_husband_name_kn: "ಚಿಕ್ಕಣ್ಣ",
        father_husband_name_en: "Chikkanna",
        gender: "Male",
        age: 29,
        epic_number: "KA/02/015/123458",
        village: "Bilikere",
        booth_number: 25,
        polling_station: "Government Higher Primary School, Bilikere Room 1",
        part_number: 8
      },
      {
        serial_number: 4,
        house_number: "45",
        elector_name_kn: "ಲಕ್ಷ್ಮೀ",
        elector_name_en: "Lakshmi",
        father_husband_name_kn: "ರಮೇಶ್",
        father_husband_name_en: "Ramesh",
        gender: "Female",
        age: 26,
        epic_number: "KA/02/015/123459",
        village: "Bilikere",
        booth_number: 25,
        polling_station: "Government Higher Primary School, Bilikere Room 1",
        part_number: 8
      },
      {
        serial_number: 5,
        house_number: "3",
        elector_name_kn: "ಬಸವರಾಜು",
        elector_name_en: "Basavaraju",
        father_husband_name_kn: "ಸಿದ್ದಯ್ಯ",
        father_husband_name_en: "Siddaiah",
        gender: "Male",
        age: 52,
        epic_number: "KA/02/015/123460",
        village: "Dharmapura",
        booth_number: 42,
        polling_station: "Gram Panchayat Office, Dharmapura",
        part_number: 12
      },
      {
        serial_number: 6,
        house_number: "102",
        elector_name_kn: "ನಾಗರಾಜು",
        elector_name_en: "Nagaraju",
        father_husband_name_kn: "ಮರಿಯಪ್ಪ",
        father_husband_name_en: "Mariappa",
        gender: "Male",
        age: 33,
        epic_number: "KA/02/015/123461",
        village: "Hanagodu",
        booth_number: 58,
        polling_station: "Government Urdu Primary School, Hanagodu",
        part_number: 15
      },
      {
        serial_number: 7,
        house_number: "102",
        elector_name_kn: "ಸಾವಿತ್ರಮ್ಮ",
        elector_name_en: "Savithramma",
        father_husband_name_kn: "ನಾಗರಾಜು",
        father_husband_name_en: "Nagaraju",
        gender: "Female",
        age: 30,
        epic_number: "KA/02/015/123462",
        village: "Hanagodu",
        booth_number: 58,
        polling_station: "Government Urdu Primary School, Hanagodu",
        part_number: 15
      },
      {
        serial_number: 8,
        house_number: "14",
        elector_name_kn: "ಗೌರಮ್ಮ",
        elector_name_en: "Gowramma",
        father_husband_name_kn: "ರಂಗನಾಥ್",
        father_husband_name_en: "Ranganath",
        gender: "Female",
        age: 61,
        epic_number: "KA/02/015/123463",
        village: "Kattepura",
        booth_number: 5,
        polling_station: "Government Lower Primary School, Kattepura",
        part_number: 2
      },
      {
        serial_number: 9,
        house_number: "88",
        elector_name_kn: "ಶಿವಣ್ಣ",
        elector_name_en: "Shivanna",
        father_husband_name_kn: "ಕೃಷ್ಣಪ್ಪ",
        father_husband_name_en: "Krishnappa",
        gender: "Male",
        age: 48,
        epic_number: "KA/02/015/123464",
        village: "Gavadagere",
        booth_number: 89,
        polling_station: "Government Pre-University College, Gavadagere",
        part_number: 22
      },
      {
        serial_number: 10,
        house_number: "88",
        elector_name_kn: "ಸುಮತಿ",
        elector_name_en: "Sumathi",
        father_husband_name_kn: "ಶಿವಣ್ಣ",
        father_husband_name_en: "Shivanna",
        gender: "Female",
        age: 42,
        epic_number: "KA/02/015/123465",
        village: "Gavadagere",
        booth_number: 89,
        polling_station: "Government Pre-University College, Gavadagere",
        part_number: 22
      },
      {
        serial_number: 11,
        house_number: "5A/2",
        elector_name_kn: "ದೇವರಾಜು",
        elector_name_en: "Devaraju",
        father_husband_name_kn: "ಸಣ್ಣಯ್ಯ",
        father_husband_name_en: "Sannaiah",
        gender: "Male",
        age: 37,
        epic_number: "KA/02/015/123466",
        village: "Chikkahunsur",
        booth_number: 31,
        polling_station: "Government Kannada Higher Primary School, Chikkahunsur",
        part_number: 9
      },
      {
        serial_number: 12,
        house_number: "5A/2",
        elector_name_kn: "ಶಾರದಾ",
        elector_name_en: "Sharada",
        father_husband_name_kn: "ದೇವರಾಜು",
        father_husband_name_en: "Devaraju",
        gender: "Female",
        age: 32,
        epic_number: "KA/02/015/123467",
        village: "Chikkahunsur",
        booth_number: 31,
        polling_station: "Government Kannada Higher Primary School, Chikkahunsur",
        part_number: 9
      },
      {
        serial_number: 13,
        house_number: "19",
        elector_name_kn: "ಚಂದ್ರಶೇಖರ್",
        elector_name_en: "Chandrashekar",
        father_husband_name_kn: "ಮಹದೇವಪ್ಪ",
        father_husband_name_en: "Mahadevappa",
        gender: "Male",
        age: 41,
        epic_number: "KA/02/015/123468",
        village: "Karigala",
        booth_number: 72,
        polling_station: "Anganawadi Kendra, Karigala",
        part_number: 18
      },
      {
        serial_number: 14,
        house_number: "67",
        elector_name_kn: "ಸರೋಜಮ್ಮ",
        elector_name_en: "Sarojamma",
        father_husband_name_kn: "ವೆಂಕಟೇಶ್",
        father_husband_name_en: "Venkatesh",
        gender: "Female",
        age: 55,
        epic_number: "KA/02/015/123469",
        village: "Cholanahalli",
        booth_number: 95,
        polling_station: "Government Primary School, Cholanahalli",
        part_number: 24
      },
      {
        serial_number: 15,
        house_number: "11",
        elector_name_kn: "ಮಹದೇವಮ್ಮ",
        elector_name_en: "Mahadevamma",
        father_husband_name_kn: "ಸಿದ್ದಪ್ಪ",
        father_husband_name_en: "Siddappa",
        gender: "Female",
        age: 68,
        epic_number: "KA/02/015/123470",
        village: "Hunsur Town",
        booth_number: 15,
        polling_station: "Government Primary School, Ward 3",
        part_number: 4
      }
    ];

    // Expand the dataset to 120 electors to make pagination, stats, and search robust
    const villageList = ["Hunsur Town", "Bilikere", "Dharmapura", "Hanagodu", "Kattepura", "Gavadagere", "Chikkahunsur", "Karigala", "Cholanahalli"];
    const maleNames = [
      { kn: "ರಾಮಚಂದ್ರ", en: "Ramachandra" },
      { kn: "ಮಂಜುನಾಥ", en: "Manjunatha" },
      { kn: "ವೆಂಕಟರಮಣ", en: "Venkataramana" },
      { kn: "ಆನಂದ್", en: "Anand" },
      { kn: "ಪ್ರಕಾಶ್", en: "Prakash" },
      { kn: "ಗಣೇಶ್", en: "Ganesh" },
      { kn: "ಶೇಖರ್", en: "Shekhar" },
      { kn: "ಸುರೇಶ್", en: "Suresh" },
      { kn: "ಲೋಕೇಶ್", en: "Lokesh" },
      { kn: "ಮಲ್ಲೇಶ್", en: "Mallesh" },
      { kn: "ಲಿಂಗರಾಜು", en: "Lingaraju" },
      { kn: "ಜಯರಾಮ", en: "Jayarama" },
      { kn: "ಶ್ರೀನಿವಾಸ್", en: "Srinivas" },
      { kn: "ಕುಮಾರ್", en: "Kumar" },
      { kn: "ಸುಬ್ರಹ್ಮಣ್ಯ", en: "Subrahmanya" }
    ];
    const femaleNames = [
      { kn: "ಲಕ್ಷ್ಮಮ್ಮ", en: "Lakshmamma" },
      { kn: "ಸುಜಾತಾ", en: "Sujatha" },
      { kn: "ಮಂಗಳಾ", en: "Mangala" },
      { kn: "ಶೋಭಾ", en: "Shobha" },
      { kn: "ರೇಖಾ", en: "Rekha" },
      { kn: "ಗೀತಾ", en: "Geetha" },
      { kn: "ಪಾರ್ವತಿ", en: "Parvathi" },
      { kn: "ಕಮಲಮ್ಮ", en: "Kamalamma" },
      { kn: "ಯಶೋದಾ", en: "Yashoda" },
      { kn: "ಲೀಲಾವತಿ", en: "Leelavathi" },
      { kn: "ಭಾಗ್ಯಮ್ಮ", en: "Bhagyamma" },
      { kn: "ಜಯಮ್ಮ", en: "Jayamma" },
      { kn: "ಲಲಿತಾ", en: "Lalitha" },
      { kn: "ಸುಶೀಲಮ್ಮ", en: "Susheelamma" },
      { kn: "ಅನುಸೂಯ", en: "Anusuya" }
    ];
    const fathersList = [
      { kn: "ತಿಮ್ಮಪ್ಪ", en: "Thimmappa" },
      { kn: "ರಾಮೇಗೌಡ", en: "Ramegowda" },
      { kn: "ದೇವಪ್ಪ", en: "Devappa" },
      { kn: "ಸಂಜೀವಯ್ಯ", en: "Sanjeevaiah" },
      { kn: "ಗಂಗಾಧರ", en: "Gangadhara" },
      { kn: "ಹುಚ್ಚೇಗೌಡ", en: "Hucchegowda" },
      { kn: "ಕೆಂಪೇಗೌಡ", en: "Kempegowda" },
      { kn: "ಕಾಲಪ್ಪ", en: "Kalappa" },
      { kn: "ನಂಜುಂಡಪ್ಪ", en: "Nanjundappa" },
      { kn: "ಶಿವಣ್ಣ", en: "Shivanna" }
    ];

    const allElectors = [...seedElectors];
    let serialCounter = seedElectors.length + 1;

    for (let i = 0; i < 115; i++) {
      const isMale = Math.random() > 0.45;
      const gender = isMale ? "Male" : "Female";
      const nameObj = isMale ? maleNames[i % maleNames.length] : femaleNames[i % femaleNames.length];
      const fatherObj = fathersList[i % fathersList.length];
      const village = villageList[i % villageList.length];
      const booth_number = (i % 10) * 12 + 5;
      const part_number = Math.floor(booth_number / 4) + 1;
      const age = 18 + Math.floor(Math.random() * 70);
      const house_num = `${10 + (i % 50)}${Math.random() > 0.7 ? '/B' : ''}`;
      const epic = `KA/02/015/${200000 + i}`;
      const station = `Government Primary School, ${village} Room ${1 + (i % 3)}`;

      allElectors.push({
        serial_number: serialCounter++,
        house_number: house_num,
        elector_name_kn: nameObj.kn,
        elector_name_en: nameObj.en,
        father_husband_name_kn: fatherObj.kn,
        father_husband_name_en: fatherObj.en,
        gender: gender,
        age: age,
        epic_number: epic,
        village: village,
        booth_number: booth_number,
        polling_station: station,
        part_number: part_number
      });
    }

    const stmt = await db.prepare(`
      INSERT INTO electors (
        serial_number, house_number, elector_name_kn, elector_name_en, elector_name_en_normalized,
        father_husband_name_kn, father_husband_name_en, father_husband_name_en_normalized,
        gender, age, epic_number, village, booth_number, polling_station, part_number
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const e of allElectors) {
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
        e.epic_number,
        e.village,
        e.booth_number,
        e.polling_station,
        e.part_number
      );
    }
    await stmt.finalize();

    // Log the seed action
    await db.run(
      'INSERT INTO audit_logs (action, details, user_role) VALUES (?, ?, ?)',
      'Database Seeded',
      'Loaded 130 sample voter records for Hunsur 2002 electoral roll.',
      'System'
    );
  }
}
