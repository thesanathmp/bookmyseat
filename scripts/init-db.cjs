const { MongoClient } = require('mongodb');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

// Load environment variables from .env file
function loadEnvFile() {
  const envPath = path.join(__dirname, '..', '.env');
  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, 'utf8');
    envContent.split('\n').forEach(line => {
      line = line.trim();
      if (line && !line.startsWith('#')) {
        const equalIndex = line.indexOf('=');
        if (equalIndex > 0) {
          const key = line.substring(0, equalIndex).trim();
          let value = line.substring(equalIndex + 1).trim();
          // Remove surrounding quotes if present
          if ((value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))) {
            value = value.slice(1, -1);
          }
          process.env[key] = value;
        }
      }
    });
  }
}

// Load environment variables
loadEnvFile();

// Check if DATABASE_URL is set
if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL environment variable is not set. Please check your .env file.');
  process.exit(1);
}

const client = new MongoClient(process.env.DATABASE_URL);

async function createDefaultOwner() {
  const createClient = new MongoClient(process.env.DATABASE_URL);
  try {
    await createClient.connect();
    const db = createClient.db();
    const collection = db.collection('User'); // Use 'User' collection, not 'Organiser'
    // Organisers to ensure exist
    const owners = [
      { name: 'Owner', email: 'owner@tititai.com', role: 'OWNER',mobile:"6573627367", status: 'ACTIVE' },

      { name: 'Owner1', email: 'owner1@tititai.com', role: 'OWNER',mobile:"6573627363", status: 'ACTIVE' },

    ];

    const hashedPassword = await bcrypt.hash('owner!#@123', 10);

    const createdOrExisting = [];
    for (const org of owners) {
      const existing = await collection.findOne({ $or:[
        {email: org.email},
        { mobile: org.mobile}
      ] });
      if (existing) {
        // Backfill orgId/role/status if missing/incorrect
        const updates = {};
        // if (!existing.orgId && org.orgId) updates.orgId = org.orgId;
        if (existing.role !== 'OWNER') updates.role = 'OWNER';
        if (existing.status !== 'ACTIVE') updates.status = 'ACTIVE';
        if (Object.keys(updates).length > 0) {
          await collection.updateOne({ _id: existing._id }, { $set: updates });
          createdOrExisting.push({ ...existing, ...updates });
        } else {
          createdOrExisting.push(existing);
        }
        continue;
      }
      let count = await collection.countDocuments({ role: "OWNER" });
      
      count = count == null ? 0 : count + 1;
      const doc = {
        name: org.name,
        email: org.email,
        password: hashedPassword,
        mobile:org.mobile,
        role: org.role,
        status: org.status,
        orgId: 'org_admin_'+count,
        createdAt: new Date()
      };
      
      const res = await collection.insertOne(doc);
      createdOrExisting.push({ ...doc, _id: res.insertedId });
    }
    return createdOrExisting;
  } catch (error) {
    console.error('Error creating default organiser:', error);
    throw error;
  } finally {
    await createClient.close();
  }
}

// async function createDefaultOrganiser() {
//   const createClient = new MongoClient(process.env.DATABASE_URL);
//   try {
//     await createClient.connect();
//     const db = createClient.db();
//     const collection = db.collection('User'); // Use 'User' collection, not 'Organiser'
//     // Organisers to ensure exist
//     const organisers = [
//       { name: 'Sampath Kannanth', email: 'sampath@tititai.com', orgId: 'org_sampath' },
//       { name: 'Karthik Udupa', email: 'karthik@tititai.com', orgId: 'org_karthik' },
//       { name: 'Sunil Kannanth', email: 'sunil@titittai.com', orgId: 'org_sunil' }
//     ];

//     const hashedPassword = await bcrypt.hash('password@123', 10);

//     const createdOrExisting = [];
//     for (const org of organisers) {
//       const existing = await collection.findOne({ email: org.email });
//       if (existing) {
//         // Backfill orgId/role/status if missing/incorrect
//         const updates = {};
//         if (!existing.orgId && org.orgId) updates.orgId = org.orgId;
//         if (existing.role !== 'ORGANISER') updates.role = 'ORGANISER';
//         if (existing.status !== 'ACTIVE') updates.status = 'ACTIVE';
//         if (Object.keys(updates).length > 0) {
//           await collection.updateOne({ _id: existing._id }, { $set: updates });
//           createdOrExisting.push({ ...existing, ...updates });
//         } else {
//           createdOrExisting.push(existing);
//         }
//         continue;
//       }
//       const doc = {
//         name: org.name,
//         email: org.email,
//         password: hashedPassword,
//         role: 'ORGANISER',
//         status: 'ACTIVE',
//         orgId: org.orgId || ('org_' + org.email.replace(/[^a-z0-9]/gi, '_').toLowerCase()),
//         createdAt: new Date()
//       };
//       const res = await collection.insertOne(doc);
//       createdOrExisting.push({ ...doc, _id: res.insertedId });
//     }
//     return createdOrExisting;
//   } catch (error) {
//     console.error('Error creating default organiser:', error);
//     throw error;
//   } finally {
//     await createClient.close();
//   }
// }


async function initializeDatabase() {
  try {
    // const users = await createDefaultOrganiser();
    const users = await createDefaultOwner();
    // Optional: backfill events' orgId if needed
    const backfillClient = new MongoClient(process.env.DATABASE_URL);
    await backfillClient.connect();
    const db = backfillClient.db();
    const Events = db.collection('Event');
    // Example mapping by email → orgId if you have a convention; otherwise skip
    // Here we do nothing automatic to avoid incorrect assignment.
    await backfillClient.close();
  } catch (error) {
    console.error('Database initialization failed:', error);
    process.exit(1);
  }
}

// Run initialization
initializeDatabase();
