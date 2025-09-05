const { MongoClient } = require('mongodb');
const bcrypt = require('bcryptjs');

const client = new MongoClient(process.env.DATABASE_URL || 'mongodb://localhost:27017/bookmyseat');

async function createDefaultOrganiser() {
  const createClient = new MongoClient(process.env.DATABASE_URL || 'mongodb://localhost:27017/bookmyseat');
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
