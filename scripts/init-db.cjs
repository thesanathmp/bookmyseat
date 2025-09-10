const { MongoClient } = require('mongodb');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

// Load environment variables from .env file
function loadEnvFile() {
  const envPath = path.join(__dirname, '..', '.env');
  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, 'utf8');
    envContent.split('\n').forEach(line => {
      line = line.trim();
      if (line && !line.startsWith('#')) {
        const equalIndex = line.indexOf('=');
        if (equalIndex > 0) {
          const key = line.substring(0, equalIndex).trim();
          let value = line.substring(equalIndex + 1).trim();
          // Remove surrounding quotes if present
          if ((value.startsWith('"') && value.endsWith('"')) || 
              (value.startsWith("'") && value.endsWith("'"))) {
            value = value.slice(1, -1);
          }
          process.env[key] = value;
        }
      }
    });
  }
}

// Load environment variables
loadEnvFile();

// Check if DATABASE_URL is set
if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL environment variable is not set. Please check your .env file.');
  process.exit(1);
}

const client = new MongoClient(process.env.DATABASE_URL);

async function createDefaultOrganiser() {
  const createClient = new MongoClient(process.env.DATABASE_URL);
  try {
    await createClient.connect();
    const db = createClient.db();
    const collection = db.collection('User'); // Use 'User' collection, not 'Organiser'
    // Organisers to ensure exist
    const organisers = [
      { name: 'Sampath Kannanth', email: 'sampath@tititai.com' },
      { name: 'Karthik Udupa', email: 'karthik@tititai.com' },
      { name: 'Sunil Kannanth', email: 'sunil@titittai.com' }
    ];

    const hashedPassword = await bcrypt.hash('password@123', 10);

    const createdOrExisting = [];
    for (const org of organisers) {
      const existing = await collection.findOne({ email: org.email });
      if (existing) {
        createdOrExisting.push(existing);
        continue;
      }
      const doc = {
        name: org.name,
        email: org.email,
        password: hashedPassword,
        role: 'ORGANISER',
        status: 'ACTIVE',
        orgId: null,
        createdAt: new Date()
      };
      const res = await collection.insertOne(doc);
      createdOrExisting.push({ ...doc, _id: res.insertedId });
    }
    return createdOrExisting;
  } catch (error) {
    console.error('Error creating default organiser:', error);
    throw error;
  } finally {
    await createClient.close();
  }
}


async function initializeDatabase() {
  try {
    await createDefaultOrganiser();
  } catch (error) {
    console.error('Database initialization failed:', error);
    process.exit(1);
  }
}

// Run initialization
initializeDatabase();
