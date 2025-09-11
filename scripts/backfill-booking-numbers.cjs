/*
 Backfill per-event Ticket Order Numbers (bookingNumber) on Booking documents.

 - For each Event, finds existing bookings.
 - Keeps existing numeric bookingNumber values.
 - Assigns sequential numbers starting from (max existing + 1) to missing ones in createdAt order.
 - Updates Event.lastOrderNumber to the final max for that event.

 Usage:
   DATABASE_URL="mongodb+srv://..." node scripts/backfill-booking-numbers.cjs
*/

/* eslint-disable no-console */
const { MongoClient, ObjectId } = require('mongodb');

async function main() {
  const uri = process.env.DATABASE_URL;
  if (!uri) {
    console.error('DATABASE_URL not set');
    process.exit(1);
  }
  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db();
  const Events = db.collection('Event');
  const Bookings = db.collection('Booking');

  const events = await Events.find({}).toArray();
  let updatedBookings = 0;
  let updatedEvents = 0;

  for (const ev of events) {
    const eventIdStr = ev._id?.toString?.() || ev.id;
    if (!eventIdStr) continue;

    // Gather bookings by matching either stored string id or ObjectId
    const byString = await Bookings.find({ eventId: eventIdStr }).toArray();
    let byObjectId = [];
    try { byObjectId = await Bookings.find({ eventId: new ObjectId(eventIdStr) }).toArray(); } catch {}

    const bookings = [...byString, ...byObjectId].filter((b, idx, arr) => arr.findIndex(x => (x._id+'') === (b._id+'')) === idx);
    if (bookings.length === 0) continue;

    // Determine current max bookingNumber
    const existingNumbers = bookings
      .map(b => (typeof b.bookingNumber === 'number' ? b.bookingNumber : null))
      .filter(n => typeof n === 'number');
    let maxNum = existingNumbers.length ? Math.max(...existingNumbers) : 0;

    // Missing ones, ordered by createdAt then _id
    const missing = bookings
      .filter(b => typeof b.bookingNumber !== 'number')
      .sort((a, b) => {
        const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        if (ta !== tb) return ta - tb;
        return ('' + a._id).localeCompare('' + b._id);
      });

    for (const b of missing) {
      maxNum += 1;
      await Bookings.updateOne({ _id: b._id }, { $set: { bookingNumber: maxNum } });
      updatedBookings += 1;
    }

    // Update Event.lastOrderNumber to reflect final max
    const res = await Events.updateOne(
      { _id: ev._id },
      { $set: { lastOrderNumber: maxNum, updatedAt: new Date() } }
    );
    if (res.modifiedCount > 0) updatedEvents += 1;

    console.log(`Event ${eventIdStr}: total=${bookings.length}, existing=${existingNumbers.length}, assigned=${missing.length}, lastOrderNumber=${maxNum}`);
  }

  console.log(`Done. Updated bookings: ${updatedBookings}, updated events: ${updatedEvents}`);
  await client.close();
}

main().catch(err => { console.error(err); process.exit(1); });


