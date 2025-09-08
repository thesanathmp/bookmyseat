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
    
    // Check if default organiser already exists
    const existing = await collection.findOne({ email: 'organiser@example.com' });
    if (existing) {
      return existing;
    }
    
    // Create default organiser
    const hashedPassword = await bcrypt.hash('admin123', 10);
    
    const defaultOrganiser = {
      name: 'Default Organiser',
      email: 'organiser@example.com',
      password: hashedPassword,
      role: 'ORGANISER',
      status: 'ACTIVE', // Use 'status' instead of 'isActive'
      orgId: null,
      createdAt: new Date()
    };
    
    const result = await collection.insertOne(defaultOrganiser);
    return { ...defaultOrganiser, _id: result.insertedId };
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
