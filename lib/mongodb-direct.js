import { MongoClient } from 'mongodb';

const uri = process.env.DATABASE_URL || "mongodb://localhost:27017/bookmyseat";
const client = new MongoClient(uri);

export async function createAuditorium(auditoriumData) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('Auditorium');
    
    const result = await collection.insertOne({
      ...auditoriumData,
      createdAt: new Date(),
      updatedAt: new Date()
    });
    
    return result;
  } catch (error) {
    console.error('MongoDB Error:', error);
    throw error;
  }
}

export async function getAuditoriums(orgId = null) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('Auditorium');
    
    const filter = orgId ? { orgId } : {};
    return await collection.find(filter).sort({ createdAt: -1 }).toArray();
  } catch (error) {
    console.error('MongoDB Error:', error);
    throw error;
  }
}

export async function getAuditoriumById(auditoriumId) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('Auditorium');
    
    let doc = null;
    // Try ObjectId lookup
    try {
      const { ObjectId } = await import('mongodb');
      doc = await collection.findOne({ _id: new ObjectId(auditoriumId) });
    } catch {}
    // Try string _id lookup
    if (!doc) {
      doc = await collection.findOne({ _id: auditoriumId });
    }
    // Try plain id field (in case data was migrated differently)
    if (!doc) {
      doc = await collection.findOne({ id: auditoriumId });
    }
    return doc;
  } catch (error) {
    console.error('MongoDB Error:', error);
    throw error;
  }
}

export async function getEvents(orgId = null) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('Event');
    
    const filter = orgId ? { orgId } : {};
    return await collection.find(filter).sort({ date: -1 }).toArray();
  } catch (error) {
    console.error('MongoDB Error:', error);
    throw error;
  }
}

export async function createEvent(eventData) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('Event');
    
    const result = await collection.insertOne({
      ...eventData,
      createdAt: new Date()
    });
    
    return result;
  } catch (error) {
    console.error('MongoDB Error:', error);
    throw error;
  }
}

// Added: direct booking helpers used by API
export async function createBooking(bookingData) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('Booking');

    const result = await collection.insertOne({
      ...bookingData,
      createdAt: new Date()
    });

    return result;
  } catch (error) {
    console.error('MongoDB Error:', error);
    throw error;
  }
}

export async function checkExistingBookings(eventId, seats) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('Booking');

    const existing = await collection.find({
      eventId: eventId,
      seats: { $in: seats }
    }).toArray();

    return existing;
  } catch (error) {
    console.error('MongoDB Error:', error);
    throw error;
  }
}

export async function getBookingByBookingId(bookingId) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('Booking');
    const doc = await collection.findOne({ bookingId });
    return doc;
  } catch (error) {
    console.error('MongoDB Error:', error);
    throw error;
  }
}

export async function deleteBookingByBookingId(bookingId) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('Booking');
    const result = await collection.deleteOne({ bookingId });
    return result;
  } catch (error) {
    console.error('MongoDB Error:', error);
    throw error;
  }
}

export async function listRecentBookings(limit = 20) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('Booking');
    const docs = await collection.find({}).sort({ createdAt: -1 }).limit(limit).toArray();
    return docs;
  } catch (error) {
    console.error('MongoDB Error:', error);
    throw error;
  }
}

export async function listBookingsByEventId(eventId) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('Booking');
    const docs = await collection.find({ eventId }).toArray();
    return docs;
  } catch (error) {
    console.error('MongoDB Error:', error);
    throw error;
  }
}

export async function createScan(scanData) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('Scan');
    
    const result = await collection.insertOne({
      ...scanData,
      createdAt: new Date()
    });
    
    return result;
  } catch (error) {
    console.error('MongoDB Error:', error);
    throw error;
  }
}

export async function getLastScan(bookingId) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('Scan');
    
    const lastScan = await collection.findOne(
      { bookingId },
      { sort: { createdAt: -1 } }
    );
    
    return lastScan;
  } catch (error) {
    console.error('MongoDB Error:', error);
    throw error;
  }
}