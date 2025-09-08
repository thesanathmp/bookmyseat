import { NextRequest, NextResponse } from 'next/server';
import { MongoClient, ObjectId } from 'mongodb';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const dbUrl = process.env.DATABASE_URL as string;
if (!dbUrl) {
  throw new Error('DATABASE_URL is required');
}
const client = new MongoClient(dbUrl);

export async function POST(request: NextRequest) {
  try {
    const { username, password } = await request.json();

    if (!username || !password) {
      return NextResponse.json(
        { error: 'Username and password are required' },
        { status: 400 }
      );
    }

    await client.connect();
    const db = client.db('bookmyseat');

    // Find gate keeper by username
    const gateKeeper = await db.collection('GateKeeper').findOne({ username });

    if (!gateKeeper || gateKeeper.status !== 'ACTIVE') {
      return NextResponse.json(
        { error: 'Invalid credentials or account disabled' },
        { status: 401 }
      );
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, gateKeeper.password);
    if (!isValidPassword) {
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    // Get event details for this gate keeper
    const event = await db.collection('Event').findOne({ 
      _id: new ObjectId(gateKeeper.eventId) 
    });

    if (!event) {
      return NextResponse.json(
        { error: 'Event not found' },
        { status: 404 }
      );
    }

    // Create JWT token
    const token = jwt.sign(
      {
        id: gateKeeper._id.toString(),
        username: gateKeeper.username,
        eventId: gateKeeper.eventId,
        orgId: gateKeeper.orgId,
        role: 'GATEKEEPER'
      },
      process.env.JWT_SECRET || 'fallback-secret',
      { expiresIn: '8h' }
    );

    return NextResponse.json({
      success: true,
      token,
      gateKeeper: {
        id: gateKeeper._id.toString(),
        username: gateKeeper.username,
        eventId: gateKeeper.eventId,
        orgId: gateKeeper.orgId
      },
      event: {
        id: event._id.toString(),
        name: event.name,
        date: event.date,
        auditoriumId: event.auditoriumId
      }
    });

  } catch (error) {
    console.error('Gate keeper login error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  } finally {
    await client.close();
  }
}