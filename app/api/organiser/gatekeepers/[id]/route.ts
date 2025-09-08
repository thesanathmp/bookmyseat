import { NextRequest, NextResponse } from 'next/server';
import { MongoClient, ObjectId } from 'mongodb';
import bcrypt from 'bcryptjs';

const dbUrl = process.env.DATABASE_URL as string;
if (!dbUrl) {
  throw new Error('DATABASE_URL is required');
}
const client = new MongoClient(dbUrl);

// Update gate keeper (password change, status change)
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { password, status, orgId } = await request.json();
    const gateKeeperId = params.id;

    await client.connect();
    const db = client.db('bookmyseat');

    // Find gate keeper
    const gateKeeper = await db.collection('GateKeeper').findOne({ 
      _id: new ObjectId(gateKeeperId) 
    });

    if (!gateKeeper) {
      return NextResponse.json(
        { error: 'Gate keeper not found' },
        { status: 404 }
      );
    }

    const updateData: any = { updatedAt: new Date() };

    if (password) {
      updateData.password = await bcrypt.hash(password, 12);
    }

    if (status && ['ACTIVE', 'DISABLED'].includes(status)) {
      updateData.status = status;
    }

    if (Object.keys(updateData).length === 1) { // Only updatedAt
      return NextResponse.json(
        { error: 'No valid fields to update' },
        { status: 400 }
      );
    }

    await db.collection('GateKeeper').updateOne(
      { _id: new ObjectId(gateKeeperId) },
      { $set: updateData }
    );

    const updatedGateKeeper = {
      id: gateKeeperId,
      username: gateKeeper.username,
      status: updateData.status || gateKeeper.status,
      updatedAt: updateData.updatedAt
    };

    return NextResponse.json({
      success: true,
      gateKeeper: updatedGateKeeper
    });

  } catch (error) {
    console.error('Update gate keeper error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  } finally {
    await client.close();
  }
}

// Delete gate keeper
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const gateKeeperId = params.id;

    await client.connect();
    const db = client.db('bookmyseat');

    // Find gate keeper
    const gateKeeper = await db.collection('GateKeeper').findOne({ 
      _id: new ObjectId(gateKeeperId) 
    });

    if (!gateKeeper) {
      return NextResponse.json(
        { error: 'Gate keeper not found' },
        { status: 404 }
      );
    }

    await db.collection('GateKeeper').deleteOne({ 
      _id: new ObjectId(gateKeeperId) 
    });

    return NextResponse.json({
      success: true,
      message: 'Gate keeper deleted successfully'
    });

  } catch (error) {
    console.error('Delete gate keeper error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  } finally {
    await client.close();
  }
}