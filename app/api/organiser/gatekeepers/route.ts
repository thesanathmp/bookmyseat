import { NextRequest, NextResponse } from 'next/server';
import { MongoClient, ObjectId } from 'mongodb';
import bcrypt from 'bcryptjs';

const dbUrl = process.env.DATABASE_URL as string;
if (!dbUrl) {
  throw new Error('DATABASE_URL is required');
}
const client = new MongoClient(dbUrl);

// Get all gate keepers for an event
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const eventId = searchParams.get('eventId');
    
    if (!eventId) {
      return NextResponse.json(
        { error: 'Event ID is required' },
        { status: 400 }
      );
    }

    await client.connect();
    const db = client.db('bookmyseat');
    const gateKeepers = await db.collection('GateKeeper').find({ eventId }).toArray();

    return NextResponse.json({ 
      gateKeepers: gateKeepers.map(gk => ({
        id: gk._id.toString(),
        username: gk.username,
        status: gk.status,
        createdAt: gk.createdAt,
        updatedAt: gk.updatedAt
      }))
    });

  } catch (error) {
    console.error('Get gate keepers error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  } finally {
    await client.close();
  }
}

// Create new gate keeper
export async function POST(request: NextRequest) {
  try {
    const { username, password, eventId, orgId } = await request.json();

    if (!username || !password || !eventId || !orgId) {
      return NextResponse.json(
        { error: 'All fields are required' },
        { status: 400 }
      );
    }

    await client.connect();
    const db = client.db('bookmyseat');

    // Check if event exists
    const event = await db.collection('Event').findOne({ _id: new ObjectId(eventId) });
    if (!event) {
      return NextResponse.json(
        { error: 'Event not found' },
        { status: 404 }
      );
    }

    // Check gate keeper limit (max 10 per event)
    const existingCount = await db.collection('GateKeeper').countDocuments({ eventId });
    if (existingCount >= 10) {
      return NextResponse.json(
        { error: 'Maximum 10 gate keepers allowed per event' },
        { status: 400 }
      );
    }

    // Check if username already exists
    const existingGateKeeper = await db.collection('GateKeeper').findOne({ username });
    if (existingGateKeeper) {
      return NextResponse.json(
        { error: 'Username already exists' },
        { status: 400 }
      );
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create gate keeper
    const result = await db.collection('GateKeeper').insertOne({
      username,
      password: hashedPassword,
      eventId,
      orgId,
      createdBy: orgId,
      status: 'ACTIVE',
      createdAt: new Date(),
      updatedAt: new Date()
    });

    const gateKeeper = {
      id: result.insertedId.toString(),
      username,
      status: 'ACTIVE',
      createdAt: new Date()
    };

    return NextResponse.json({
      success: true,
      gateKeeper
    });

  } catch (error) {
    console.error('Create gate keeper error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  } finally {
    await client.close();
  }
}