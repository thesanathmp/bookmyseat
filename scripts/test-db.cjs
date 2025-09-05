const { MongoClient } = require('mongodb');

const client = new MongoClient(process.env.DATABASE_URL || 'mongodb://localhost:27017/bookmyseat');

async function testDatabase() {
  try {
    console.log('Connecting to MongoDB...');
    await client.connect();
    console.log('Connected successfully');
    
    const db = client.db();
    const collection = db.collection('User');
    
    console.log('Checking for organisers...');
    const count = await collection.countDocuments({ role: 'ORGANISER' });
    console.log('Total organisers:', count);
    
    const allOrganisers = await collection.find({ role: 'ORGANISER' }).toArray();
    console.log('All organisers:');
    allOrganisers.forEach(org => {
      console.log(`- ${org.email} (${org.name}) - Status: ${org.status}`);
    });
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.close();
    console.log('Connection closed');
  }
}

testDatabase();
