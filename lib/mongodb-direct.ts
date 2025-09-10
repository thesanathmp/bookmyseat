import { MongoClient, ObjectId } from 'mongodb';

const uri = process.env.DATABASE_URL;
if (!uri) {
  throw new Error('DATABASE_URL is required. Set it in your environment (.env.local)');
}
const client = new MongoClient(uri);

export async function createAuditorium(auditoriumData: any) {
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

export async function getAuditoriums() {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('Auditorium');
    
    return await collection.find({}).sort({ createdAt: -1 }).toArray();
  } catch (error) {
    console.error('MongoDB Error:', error);
    throw error;
  }
}

export async function getAuditoriumById(auditoriumId: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('Auditorium');
    
    let doc = null as any;
    // Try ObjectId lookup
    try {
      doc = await collection.findOne({ _id: new ObjectId(auditoriumId) });
    } catch {}
    // Try string _id lookup
    if (!doc) {
      doc = await collection.findOne({ _id: auditoriumId as any });
    }
    // Try plain id field (in case data was migrated differently)
    if (!doc) {
      doc = await collection.findOne({ id: auditoriumId as any });
    }
    return doc;
  } catch (error) {
    console.error('MongoDB Error:', error);
    throw error;
  }
}

export async function getEvents(orgId: string | null = null) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('Event');
    const filter: any = orgId ? { orgId } : {};
    return await collection.find(filter).sort({ date: -1 }).toArray();
  } catch (error) {
    console.error('MongoDB Error:', error);
    throw error;
  }
}

export async function createEvent(eventData: any) {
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

export async function createBooking(bookingData: any) {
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

export async function checkExistingBookings(eventId: string, seats: string[]) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('Booking');
    
    // Check if any of the seats are already booked for this event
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

export async function deleteBookingByBookingId(bookingId: string) {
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

export async function getBookingByBookingId(bookingId: string) {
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

export async function listRecentBookings(limit: number = 20) {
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

export async function listBookingsByEventId(eventId: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('Booking');
    
    // Try both string and ObjectId formats
    let docs = await collection.find({ eventId }).toArray();
    
    // If no results with string, try ObjectId
    if (docs.length === 0) {
      try {
        const objectIdEventId = new ObjectId(eventId);
        docs = await collection.find({ eventId: objectIdEventId }).toArray();
      } catch (objectIdError) {
        // Could not convert to ObjectId, continue with empty results
      }
    }
    
    return docs;
  } catch (error) {
    console.error('MongoDB Error:', error);
    throw error;
  }
}

export async function getEventById(eventId: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('Event');
    let doc = null as any;
    // Try ObjectId lookup
    try {
      doc = await collection.findOne({ _id: new ObjectId(eventId) });
    } catch {}
    // Try string _id lookup
    if (!doc) {
      doc = await collection.findOne({ _id: eventId as any });
    }
    // Try plain id field (in case data was migrated differently)
    if (!doc) {
      doc = await collection.findOne({ id: eventId as any });
    }
    return doc;
  } catch (error) {
    console.error('MongoDB Error:', error);
    throw error;
  }
}

export async function createScan(scanData: any) {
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

export async function listSeatGroupsByEventId(eventId: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('SeatGroup');
    const docs = await collection.find({ eventId }).toArray();
    return docs;
  } catch (error) {
    console.error('MongoDB Error:', error);
    throw error;
  }
}

export async function createSeatGroup(data: { name: string; price: number; eventId: string; seats: string[] }) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('SeatGroup');
    const result = await collection.insertOne({
      name: data.name,
      price: Number(data.price || 0),
      eventId: data.eventId,
      seats: Array.isArray(data.seats) ? data.seats : [],
      createdAt: new Date()
    });
    return { ...data, _id: result.insertedId } as any;
  } catch (error) {
    console.error('MongoDB Error:', error);
    throw error;
  }
}

export async function getLastScan(bookingId: string) {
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

export async function createDefaultOrganiser() {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('Organiser');
    
    // Check if default organiser already exists
    const existing = await collection.findOne({ email: 'organiser@example.com' });
    if (existing) {
      console.log('Default organiser already exists');
      return existing;

      
    }
    
    // Create default organiser
    const bcrypt = require('bcryptjs');
    const hashedPassword = await bcrypt.hash('admin123', 10);
    
    const defaultOrganiser = {
      name: 'Default Organiser',
      email: 'organiser@example.com',
      password: hashedPassword,
      role: 'ORGANISER',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    const result = await collection.insertOne(defaultOrganiser);
    console.log('Default organiser created successfully:', result.insertedId);
    return { ...defaultOrganiser, _id: result.insertedId };
  } catch (error) {
    console.error('Error creating default organiser:', error);
    throw error;
  }
}