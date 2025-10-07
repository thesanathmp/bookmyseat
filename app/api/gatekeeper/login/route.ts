import { NextRequest, NextResponse } from 'next/server';
import { MongoClient, ObjectId } from 'mongodb';
import bcrypt from 'bcryptjs';
import { signToken, } from '@/lib/auth';

const dbUrl = process.env.DATABASE_URL as string;
if (!dbUrl) {
  throw new Error('DATABASE_URL is required');
}
const client = new MongoClient(dbUrl);

export async function POST(request: NextRequest) {
  try {
    const { username, password } = await request.json();

    // Input validation
    if (!username || !password) {
      return NextResponse.json(
        { error: 'Username and password are required', code: 'MISSING_CREDENTIALS' },
        { status: 400 }
      );
    }

    

    await client.connect();
    const db = client.db('bookmyseat');

    // Find gate keeper by username
    const gateKeeper = await db.collection('GateKeeper').findOne({ username });

    if (!gateKeeper || gateKeeper.status !== 'ACTIVE') {
      return NextResponse.json(
        { error: 'Invalid credentials or account disabled', code: 'INVALID_CREDENTIALS' },
        { status: 401 }
      );
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, gateKeeper.password);
    if (!isValidPassword) {
      return NextResponse.json(
        { error: 'Invalid credentials', code: 'INVALID_CREDENTIALS' },
        { status: 401 }
      );
    }

    // Get event details for this gate keeper
    const event = await db.collection('Event').findOne({ 
      _id: new ObjectId(gateKeeper.eventId) 
    });

    if (!event) {
      return NextResponse.json(
        { error: 'Event not found', code: 'EVENT_NOT_FOUND' },
        { status: 404 }
      );
    }

    // Generate tokens with gatekeeper-specific expiration
    const tokenPayload = {
      id: gateKeeper._id.toString(),
      username: gateKeeper.username,
      eventId: gateKeeper.eventId,
      orgId: gateKeeper.orgId,
      role: 'GATEKEEPER' as const
    };
    
    const accessToken = signToken(tokenPayload, '8h'); // Gatekeeper work shift duration
    

    // Set secure httpOnly cookies
    const response = NextResponse.json({
      success: true,
      token: accessToken,
     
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

   
    return response;

  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  } finally {
    await client.close();
  }
}