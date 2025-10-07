import { MongoClient, ObjectId } from 'mongodb';

const uri = process.env.DATABASE_URL;
if (!uri) {
  throw new Error('DATABASE_URL is required. Set it in your environment (.env.local)');
}
const client = new MongoClient(uri);

export async function createAuditorium(auditoriumData: any, current_userid: string, current_userrole: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('Auditorium');

    const result = await collection.insertOne({
      ...auditoriumData,
      createdBy: {
        "user_id": current_userid,
        "user_role": current_userrole
      },
      createdAt: new Date(),

    });

    return result;
  } catch (error) {
    // MongoDB Error
    throw error;
  }
}

export async function updateAuditorium(
  auditoriumData: any,
  current_userid: string,
  current_userrole: string,
  id: string
) {
  try {


    await client.connect();
    const db = client.db();
    const collection = db.collection('Auditorium');



    // Convert string to ObjectId safely
    const objectId = new ObjectId(id);



    const result = await collection.updateOne(
      { _id: objectId },
      {
        $set: {
          ...auditoriumData,

          updatedAt: new Date(),
          createdBy: {
            user_id: current_userid,
            user_role: current_userrole,
          },
        },
      },

    );

    return result;
  } catch (error) {
    console.error(" Error in updateAuditorium:", error);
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
    } catch { }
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


export async function deleteAuditorium(auditoriumId: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('Auditorium');

    let doc = null as any;
    // Try ObjectId lookup
    try {
      doc = await collection.findOneAndDelete({ _id: new ObjectId(auditoriumId) });
    } catch { }
    // Try string _id lookup
    if (!doc) {
      doc = await collection.findOneAndDelete({ _id: auditoriumId as any });
    }
    // Try plain id field (in case data was migrated differently)
    if (!doc) {
      doc = await collection.findOneAndDelete({ id: auditoriumId as any });
    }
    return doc;
  } catch (error) {
    // MongoDB Error
    throw error;
  }
}

export async function getEvents(id: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("Event");
    let result;
    if (id == "null") {
      result = await collection
        .find()  // filter directly here
        .sort({ date: -1 })                  // sort by most recent
        .toArray();
    } if (id == "priority") {
      result = await collection
        .find({
          isApproved: true,
          isPriority: true,
          isDeleted: false,
        })
        .sort({ priorityId: -1 })
        .toArray();
    } else if (id == "approve") {
      result = await collection
        .find({
          isApproved: false,
          isDeleted: false,
          "createdBy.user_role": "ORGANISER"
        })  // filter directly here
        .sort({ date: -1 })                  // sort by most recent
        .toArray();
    } else {
      result = await collection.findOne({
        _id: new ObjectId(id),

      });
    }

    return result;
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
      isApproved: false,
      isPriority: false,
      priorityId: 0,
      createdAt: new Date()
    });
    return result;
  } catch (error) {
    // MongoDB Error
    throw error;
  }
}



export async function updateEvent(eventData: any, id: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('Event');
    const result = await collection.updateOne(
      { _id: new ObjectId(id) },
      {
        $set:
        {
          ...eventData,
          isDeleted: false,
          createdAt: new Date()
        }
      });
    return result;
  } catch (error) {
    // MongoDB Error
    throw error;
  }
}

export async function ownerEventApprove(id: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('Event');
    const result = await collection.updateOne(
      { _id: new ObjectId(id) },
      {
        $set:
        {
          isApproved: true,
          updatedAt: new Date()
        }
      });
    return result;
  } catch (error) {
    // MongoDB Error
    throw error;
  }
}



export async function eventPriority(id: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("Event");



    const lastPriority = await collection
      .find({ isApproved: true, isPriority: true })
      .sort({ priorityId: -1 })
      .limit(1)
      .toArray();

    const nextPriorityId = lastPriority.length > 0 ? lastPriority[0].priorityId + 1 : 1;


    const result = await collection.updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          isPriority: true,
          priorityId: nextPriorityId,
          updatedAt: new Date(),
        },
      }
    );

    return result;
  } catch (error) {
    console.error(" Error setting event priority:", error);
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

export async function createPost(postData: any) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('Posts');
    const result = await collection.insertOne({
      ...postData,
      isDeleted: false,
      createdAt: new Date()
    });
    return result;
  } catch (error) {
    // MongoDB Error
    throw error;
  }
}



export async function getPosts(id: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("Posts");
    let result;
    if (id == "null") {
      result = await collection
        .find()  // filter directly here
        .sort({ date: -1 })                  // sort by most recent
        .toArray();
    } else {
      result = await collection.findOne({
        _id: new ObjectId(id),

      });
    }

    return result;
  } catch (error) {
    // MongoDB Error
    throw error;
  }
}


export async function createFoodItem(foodData: any) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('Food');
    const result = await collection.insertOne({
      ...foodData,
      isDeleted: false,
      createdAt: new Date()
    });
    return result;
  } catch (error) {
    // MongoDB Error
    throw error;
  }
}

export async function getFoodItem(id: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("Food");
    let result;
    if (id == "null") {
      result = await collection
        .find()  // filter directly here
        .sort({ date: -1 })                  // sort by most recent
        .toArray();
    } else {
      result = await collection.findOne({
        _id: new ObjectId(id),

      });
    }

    return result;
  } catch (error) {
    // MongoDB Error
    throw error;
  }
}

export async function updateFoodItem(updatedData: any, id: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('Food');
    const result = await collection.updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          ...updatedData, isDeleted: false,
          createdAt: new Date()
        }
      }
    );
    return result;
  } catch (error) {
    // MongoDB Error
    throw error;
  }
}

export async function deleteFoodItem(id: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("Food");
    let result;

    result = await collection.findOneAndDelete({
      _id: new ObjectId(id),

    });


    return result;
  } catch (error) {
    // MongoDB Error
    throw error;
  }
}

export async function getSubscriptionCount(eventId: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('Event');

    let doc = null as any;
    // Try ObjectId lookup
    try {
      doc = await collection.findOne({ _id: new ObjectId(eventId) });
    } catch { }

    return doc["subscriptioncount"];
  } catch (error) {
    // MongoDB Error
    throw error;
  }
}

export async function newSubscription(eventId: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('Event');

    let doc = null as any;
    // Try ObjectId lookup
    try {
      doc = await collection.findOne({ _id: new ObjectId(eventId) });
    } catch { }

    let count = parseInt(doc["subscriptioncount"]);
    count = count + 1;

    const newsubscriptioncount = await collection.findOneAndUpdate(
      { _id: new ObjectId(eventId) },
      {
        $set: {
          "subscriptioncount": count
        }
      }
    );

    const currentcount = getSubscriptionCount(eventId);
    return currentcount;
  } catch (error) {
    // MongoDB Error
    throw error;
  }
}

export async function unSubscription(eventId: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('Event');

    let doc = null as any;
    // Try ObjectId lookup
    try {
      doc = await collection.findOne({ _id: new ObjectId(eventId) });
    } catch { }

    let count = parseInt(doc["subscriptioncount"]);
    count = count - 1;

    const subscriptioncount = await collection.findOneAndUpdate(
      { _id: new ObjectId(eventId) },
      {
        $set: {
          "subscriptioncount": count
        }
      }
    );
    const currentcount = getSubscriptionCount(eventId);
    return currentcount;
  } catch (error) {
    // MongoDB Error
    throw error;
  }
}

export async function getLikesCount(eventId: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('Event');

    let doc = null as any;
    // Try ObjectId lookup
    try {
      doc = await collection.findOne({ _id: new ObjectId(eventId) });
    } catch { }

    return doc["intrestcount"];
  } catch (error) {
    // MongoDB Error
    throw error;
  }
}

export async function newLike(eventId: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('Event');

    let doc = null as any;
    // Try ObjectId lookup
    try {
      doc = await collection.findOne({ _id: new ObjectId(eventId) });
    } catch { }

    let count = parseInt(doc["intrestcount"]);
    count = count + 1;

    const newlikecount = await collection.findOneAndUpdate(
      { _id: new ObjectId(eventId) },
      {
        $set: {
          "intrestcount": count
        }
      }
    );

    const currentcount = getLikesCount(eventId);
    return currentcount;
  } catch (error) {
    // MongoDB Error
    throw error;
  }
}

export async function unLike(eventId: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection('Event');

    let doc = null as any;
    // Try ObjectId lookup
    try {
      doc = await collection.findOne({ _id: new ObjectId(eventId) });
    } catch { }

    let count = parseInt(doc["intrestcount"]);
    if (count > 0) {
      count = count - 1;
    }


    const likecount = await collection.findOneAndUpdate(
      { _id: new ObjectId(eventId) },
      {
        $set: {
          "intrestcount": count
        }
      }
    );
    const currentcount = getLikesCount(eventId);
    return currentcount;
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
    } catch { }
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