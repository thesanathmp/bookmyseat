const { MongoClient } = require('mongodb');

const client = new MongoClient(process.env.DATABASE_URL || 'mongodb://localhost:27017/bookmyseat');

async function deleteOrganiser() {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('User'); // Use 'User' collection
    
    const result = await collection.deleteOne({ email: 'organiser@example.com' });
    console.log('Deleted organisers:', result.deletedCount);
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.close();
  }
}

deleteOrganiser();
