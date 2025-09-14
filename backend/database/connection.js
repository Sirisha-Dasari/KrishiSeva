const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const DB_PATH = process.env.DATABASE_PATH || path.join(__dirname, 'healthcare.db');

class Database {
  constructor() {
    this.db = null;
  }

  async init() {
    return new Promise((resolve, reject) => {
      // Ensure database directory exists
      const dbDir = path.dirname(DB_PATH);
      if (!fs.existsSync(dbDir)) {
        fs.mkdirSync(dbDir, { recursive: true });
      }

      this.db = new sqlite3.Database(DB_PATH, (err) => {
        if (err) {
          reject(err);
        } else {
          console.log('📦 Connected to SQLite database');
          this.createTables().then(resolve).catch(reject);
        }
      });
    });
  }

  async createTables() {
    const tables = [
      // Users table
      `CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT DEFAULT 'patient',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,

      // Patients table
      `CREATE TABLE IF NOT EXISTS patients (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        first_name TEXT NOT NULL,
        last_name TEXT NOT NULL,
        date_of_birth DATE,
        gender TEXT,
        phone TEXT,
        address TEXT,
        emergency_contact TEXT,
        medical_history TEXT,
        allergies TEXT,
        current_medications TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id)
      )`,

      // Symptoms table
      `CREATE TABLE IF NOT EXISTS symptoms (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE NOT NULL,
        category TEXT,
        severity_scale TEXT,
        description TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,

      // Consultations table
      `CREATE TABLE IF NOT EXISTS consultations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        patient_id INTEGER NOT NULL,
        symptoms TEXT NOT NULL,
        diagnosis TEXT,
        ai_analysis TEXT,
        recommendations TEXT,
        severity_score INTEGER,
        urgency_level TEXT,
        language TEXT DEFAULT 'English',
        follow_up_required BOOLEAN DEFAULT 0,
        status TEXT DEFAULT 'open',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (patient_id) REFERENCES patients (id)
      )`,

      // Healthcare providers table
      `CREATE TABLE IF NOT EXISTS healthcare_providers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        first_name TEXT NOT NULL,
        last_name TEXT NOT NULL,
        specialization TEXT,
        license_number TEXT UNIQUE,
        phone TEXT,
        email TEXT,
        availability TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id)
      )`,

      // Appointments table
      `CREATE TABLE IF NOT EXISTS appointments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        patient_id INTEGER NOT NULL,
        provider_id INTEGER,
        consultation_id INTEGER,
        appointment_date DATETIME NOT NULL,
        duration INTEGER DEFAULT 30,
        type TEXT DEFAULT 'consultation',
        status TEXT DEFAULT 'scheduled',
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (patient_id) REFERENCES patients (id),
        FOREIGN KEY (provider_id) REFERENCES healthcare_providers (id),
        FOREIGN KEY (consultation_id) REFERENCES consultations (id)
      )`,

      // AI predictions table
      `CREATE TABLE IF NOT EXISTS ai_predictions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        consultation_id INTEGER NOT NULL,
        model_version TEXT,
        input_data TEXT,
        prediction_result TEXT,
        confidence_score REAL,
        processing_time INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (consultation_id) REFERENCES consultations (id)
      )`
    ];

    const promises = tables.map(sql => this.run(sql));
    await Promise.all(promises);
    
    // Run migrations for existing databases
    await this.runMigrations();
    
    // Insert default symptoms
    await this.insertDefaultSymptoms();
    
    console.log('✅ Database tables created successfully');
  }

  async runMigrations() {
    try {
      // Add missing columns to consultations table if they don't exist
      const columns = await this.all("PRAGMA table_info(consultations)");
      const columnNames = columns.map(col => col.name);
      
      if (!columnNames.includes('diagnosis')) {
        await this.run('ALTER TABLE consultations ADD COLUMN diagnosis TEXT');
        console.log('✅ Added diagnosis column to consultations table');
      }
      
      if (!columnNames.includes('language')) {
        await this.run("ALTER TABLE consultations ADD COLUMN language TEXT DEFAULT 'English'");
        console.log('✅ Added language column to consultations table');
      }
      
      if (!columnNames.includes('severity')) {
        await this.run("ALTER TABLE consultations ADD COLUMN severity TEXT DEFAULT 'moderate'");
        console.log('✅ Added severity column to consultations table');
      }
    } catch (err) {
      console.log('⚠️ Migration warning:', err.message);
    }
  }

  async insertDefaultSymptoms() {
    const symptoms = [
      { name: 'Fever', category: 'General', severity_scale: '1-10', description: 'Elevated body temperature' },
      { name: 'Headache', category: 'Neurological', severity_scale: '1-10', description: 'Pain in head or neck area' },
      { name: 'Cough', category: 'Respiratory', severity_scale: 'Mild/Moderate/Severe', description: 'Forced expulsion of air from lungs' },
      { name: 'Chest Pain', category: 'Cardiovascular', severity_scale: '1-10', description: 'Pain or discomfort in chest area' },
      { name: 'Shortness of Breath', category: 'Respiratory', severity_scale: 'Mild/Moderate/Severe', description: 'Difficulty breathing' },
      { name: 'Nausea', category: 'Gastrointestinal', severity_scale: '1-10', description: 'Feeling of sickness with urge to vomit' },
      { name: 'Vomiting', category: 'Gastrointestinal', severity_scale: 'Mild/Moderate/Severe', description: 'Forceful expulsion of stomach contents' },
      { name: 'Diarrhea', category: 'Gastrointestinal', severity_scale: 'Mild/Moderate/Severe', description: 'Loose or liquid bowel movements' },
      { name: 'Abdominal Pain', category: 'Gastrointestinal', severity_scale: '1-10', description: 'Pain in stomach area' },
      { name: 'Fatigue', category: 'General', severity_scale: '1-10', description: 'Extreme tiredness or exhaustion' }
    ];

    for (const symptom of symptoms) {
      try {
        await this.run(
          'INSERT OR IGNORE INTO symptoms (name, category, severity_scale, description) VALUES (?, ?, ?, ?)',
          [symptom.name, symptom.category, symptom.severity_scale, symptom.description]
        );
      } catch (err) {
        // Ignore duplicate entries
      }
    }
  }

  run(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.run(sql, params, function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ id: this.lastID, changes: this.changes });
        }
      });
    });
  }

  get(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.get(sql, params, (err, result) => {
        if (err) {
          reject(err);
        } else {
          resolve(result);
        }
      });
    });
  }

  all(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.all(sql, params, (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  close() {
    return new Promise((resolve) => {
      this.db.close((err) => {
        if (err) {
          console.error('Error closing database:', err);
        } else {
          console.log('📦 Database connection closed');
        }
        resolve();
      });
    });
  }
}

module.exports = new Database();
