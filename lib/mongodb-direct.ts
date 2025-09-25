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
    // MongoDB Error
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
    // MongoDB Error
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
    // MongoDB Error
    throw error;
  }
}

export async function getEvents(orgId: string | null = null) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('Event');
    const filter: any = orgId ? { orgId, isDeleted: { $ne: true } } : { isDeleted: { $ne: true } };
    return await collection.find(filter).sort({ date: -1 }).toArray();
  } catch (error) {
    // MongoDB Error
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
      isDeleted: false,
      createdAt: new Date()
    });
    return result;
  } catch (error) {
    // MongoDB Error
    throw error;
  }
}

export async function softDeleteEvent(eventId: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('Event');
    
    // Try ObjectId lookup first
    let query: any;
    try {
      query = { _id: new ObjectId(eventId) };
    } catch {
      query = { _id: eventId as any };
    }
    
    const result = await collection.updateOne(query, { 
      $set: { isDeleted: true } 
    });
    
    return result;
  } catch (error) {
    // MongoDB Error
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
    // MongoDB Error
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
    // MongoDB Error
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
    // MongoDB Error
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
    // MongoDB Error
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
    // MongoDB Error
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
    // MongoDB Error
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
    // MongoDB Error
    throw error;
  }
}

// Seat blocking helpers (per-event)
export async function getBlockedSeats(eventId: string): Promise<string[]> {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('SeatBlock');
    const now = new Date();
    const doc = await collection.findOne({ eventId }, { projection: { seats: 1, expiresAt: 1 } });
    const seats: string[] = Array.isArray((doc as any)?.seats) ? (doc as any).seats : [];
    // If expired, treat as empty (cleanup deferred)
    if (doc && (doc as any).expiresAt && new Date((doc as any).expiresAt) < now) {
      return [];
    }
    return seats;
  } catch (error) {
    throw error;
  }
}

export async function addBlockedSeats(params: { eventId: string; seats: string[]; createdBy?: string; reason?: string; expiresAt?: Date | null }) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('SeatBlock');
    const { eventId, seats, createdBy, reason, expiresAt } = params;
    const cleanSeats = Array.from(new Set((Array.isArray(seats) ? seats : []).filter(Boolean)));
    if (cleanSeats.length === 0) return await getBlockedSeats(eventId);
    const now = new Date();
    await collection.updateOne(
      { eventId },
      {
        $setOnInsert: { createdAt: now },
        $set: { updatedAt: now, createdBy: createdBy || undefined, reason: reason || undefined, expiresAt: expiresAt || undefined },
        $addToSet: { seats: { $each: cleanSeats } }
      },
      { upsert: true }
    );
    return await getBlockedSeats(eventId);
  } catch (error) {
    throw error;
  }
}

export async function removeBlockedSeats(eventId: string, seats: string[]) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('SeatBlock');
    const cleanSeats = Array.from(new Set((Array.isArray(seats) ? seats : []).filter(Boolean)));
    if (cleanSeats.length === 0) return await getBlockedSeats(eventId);
    const now = new Date();
    await collection.updateOne(
      { eventId },
      { $set: { updatedAt: now }, $pull: { seats: { $in: cleanSeats } } }
    );
    return await getBlockedSeats(eventId);
  } catch (error) {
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
    // MongoDB Error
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
    // MongoDB Error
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
    // MongoDB Error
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
    // MongoDB Error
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
      // Default organiser already exists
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
    // Default organiser created successfully
    return { ...defaultOrganiser, _id: result.insertedId };
  } catch (error) {
    // Error creating default organiser
    throw error;
  }
}