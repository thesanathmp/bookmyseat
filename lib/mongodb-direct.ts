import { error } from "console";
import { MongoClient, ObjectId } from "mongodb";
import { NextResponse } from "next/server";
import path from "path";
import fs from "fs/promises";

import bcrypt from "bcryptjs";
import { exit } from "process";

const uri = process.env.DATABASE_URL;
if (!uri) {
  throw new Error(
    "DATABASE_URL is required. Set it in your environment (.env.local)"
  );
}
const client = new MongoClient(uri);

export async function createAuditorium(
  auditoriumData: any,
  current_userid: string,
  current_userrole: string
) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("Auditorium");

    const result = await collection.insertOne({
      ...auditoriumData,
      createdBy: {
        user_id: current_userid,
        user_role: current_userrole,
      },
      isDeleted: false,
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
    const collection = db.collection("Auditorium");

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
      }
    );

    return result;
  } catch (error) {
    console.error(" Error in updateAuditorium:", error);
    throw error;
  }
}

export async function getAuditoriums(search?: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("Auditorium");

    const filter: any = {};

    // If search exists → filter by name (case-insensitive)
    if (search) {
      filter.name = { $regex: search, $options: "i" };
    }

    return await collection
      .find(filter)
      .sort({ createdAt: -1 })
      .toArray();
  } catch (error) {
    throw error;
  }
}


export async function getAuditoriumById(auditoriumId: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("Auditorium");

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

export async function deleteAuditorium(auditoriumId: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("Auditorium");

    let doc = null as any;
    // Try ObjectId lookup
    try {
      doc = await collection.findOneAndDelete({
        _id: new ObjectId(auditoriumId),
      });
    } catch {}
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

export async function softdeleteAuditorium(auditoriumId: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("Auditorium");

    let doc = null as any;
    // Try ObjectId lookup
    try {
      doc = await collection.findOneAndUpdate(
        {
          _id: new ObjectId(auditoriumId),
        },
        {
          $set: {
            isDeleted: true,
          },
        }
      );
    } catch {}

    return doc;
  } catch (error) {
    // MongoDB Error
    throw error;
  }
}

export async function getCategory() {

   await client.connect();
    const db = client.db();
    const collection = db.collection("Category");

    const categories= await collection.find().toArray();

return categories;
  
}

export async function getDistrict() {

   await client.connect();
    const db = client.db();
    const collection = db.collection("District");

    const districts= await collection.find().toArray();

return districts;
  
}

export async function getEvents(
  userId?: string,
  filters?: {
    search?: string;
    approved?: string; // "true" | "false" | "all"
    priority?: string; // "true" | "false" | "all"
    startDate?: string;
    endDate?: string;
    district?:string;
  }
) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("Event");

    let result: any = [];
    const andConditions: any[] = [{ isDeleted: false }];

    // 🔍 Search filter (partial, case-insensitive)
    if (filters?.search && filters.search.trim() !== "") {
      andConditions.push({
        name: { $regex: filters.search.trim(), $options: "i" },
      });
    }

    if (filters?.district && filters.district.trim() !== "") {
      andConditions.push({
        district: { $regex: filters.district.trim(), $options: "i" },
      });
    }

    // ✅ Approved / unapproved
    if (filters?.approved === "true") andConditions.push({ isApproved: true });
    else if (filters?.approved === "false")
      andConditions.push({ isApproved: false });

    // ✅ Priority filter
    if (filters?.priority === "true") andConditions.push({ isPriority: true });
    else if (filters?.priority === "false")
      andConditions.push({ isPriority: false });

    // ✅ Date range (works for both date / createdAt)
    if (filters?.startDate || filters?.endDate) {
      const dateRange: any = {};
      if (filters.startDate) dateRange.$gte = new Date(filters.startDate);
      if (filters.endDate) dateRange.$lte = new Date(filters.endDate);

      andConditions.push({
        $or: [{ date: dateRange }],
      });
    }

    const baseFilter = andConditions.length > 0 ? { $and: andConditions } : {};

    console.log("🧩 Final Filter:", JSON.stringify(baseFilter, null, 2));

    // ─────────────────────────────────────────────
    if (userId === null) {
      // No priority filter: fetch both (priority first, then others)
      const result1 = await collection
        .find({ ...baseFilter, priorityId: { $ne: 0 } })
        .sort({ priorityId: 1 })
        .toArray();

      const result2 = await collection
        .find({ ...baseFilter, priorityId: { $eq: 0 } })
        .sort({ date: -1 })
        .toArray();

      result = [...result1, ...result2];
    } else {
      // No priority filter: fetch both (priority first, then others)
      const result1 = await collection
        .find({
          ...baseFilter,
          priorityId: { $ne: 0 },
          $or: [
            { "createdBy.user_id": userId },
            { organisers: { $regex: userId } },
          ],
        })
        .sort({ priorityId: 1 })
        .toArray();

      const result2 = await collection
        .find({
          ...baseFilter,
          priorityId: { $eq: 0 },
          $or: [
            { "createdBy.user_id": userId },
            { organisers: { $regex: userId } },
          ],
        })
        .sort({ date: -1 })
        .toArray();

      result = [...result1, ...result2];
    }

    return result;
  } catch (error) {
    console.error("❌ getEvents Error:", error);
    throw error;
  } 
}

export async function createNotification(from, to, message: string) {
  const client = new MongoClient(process.env.DATABASE_URL as string);

  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("Notification");
    const usercollection = db.collection("User");

    // Fetch sender and receiver user data
    const fromUser = await usercollection.findOne({ _id: new ObjectId(from) });
    const toUser = await usercollection.findOne({ _id: new ObjectId(to) });

    if (!fromUser || !toUser) {
      throw new Error("Sender or receiver not found");
    }

    // Create the notification document
    const notificationDoc = {
      from: fromUser,
      to: toUser,
      message,
      isread: false,
      createdAt: new Date(),
    };

    const result = await collection.insertOne(notificationDoc);
    return { ...notificationDoc, _id: result.insertedId };
  } finally {
    await client.close();
  }
}

export async function createEvent(
  eventData: any,
  assignedorganisers,
  current_userid: string,
  current_userrole: string
) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("Event");
    const usercollection = db.collection("User");
    let organisers = [];
    let owners = [];
    let isallorganiserRegistered = true;
    let insertresult;
    console.log("FIRST CHECK");
    // console.log(eventData.organisers);

    if (typeof eventData.organisers === "string") {
      organisers = JSON.parse(eventData.organisers.replace(/'/g, '"'));
     
    } else if (Array.isArray(eventData.organisers)) {
      organisers = eventData.organisers;
    }

    if (organisers.length > 0) {
      for (const organiserId of organisers) {
        if (isallorganiserRegistered) {
          const response = await fetch(
            `http://localhost:3001/api/isregistered/${organiserId}`,
            {
              method: "GET",
              headers: {
                "Content-Type": "application/json",
              },
            }
          );

          if (!response.ok) {
            console.error("Error checking organiser:", organiserId);
            return NextResponse.json(
              { error: `Failed to verify organiser ${organiserId}` },
              { status: 500 }
            );
          }

          const data = await response.json();

          if (data?.registerdata?.organiser_registration === false) {
            console.log(" Organiser not registered:", organiserId);
            isallorganiserRegistered = false;
          }
        }
      }
    } else {
      console.warn(" No valid organisers found for this event.");
    }
    if (isallorganiserRegistered == true) {
      console.log("insertresult", isallorganiserRegistered);
      insertresult = await collection.insertOne({
        ...eventData,
        isDeleted: false,

        isPriority: false,
        priorityId: 0,
        createdAt: new Date(),
      });

      console.log("EVENTTTT");
      console.log(insertresult);
      const event = await collection.findOne({ _id: insertresult.insertedId });
      console.log(event);
      const fromuser_data = await usercollection.findOne({
        _id: new ObjectId(current_userid),
      });

      if (!event) throw new Error("Event not found");
      if (!fromuser_data) throw new Error("Sender not found");

      console.log("Current User ", current_userrole);
      if (current_userrole == "OWNER") {
        try {
          if (typeof event.organisers === "string") {
            console.log(typeof event.organisers);
            organisers = JSON.parse(event.organisers.replace(/'/g, '"')); // convert single to double quotes

            console.log(organisers);
          } else if (Array.isArray(event.organisers)) {
            console.log(typeof event.organisers);
            organisers = event.organisers;
          }
        } catch (err) {
          console.error("Error parsing organisers:", err);
        }

        //  Generate message
        const message = `🤝 The owner has assigned you to collaborate on the event "${event.name}"! Let’s make it amazing! 🌟`;

        // Send notifications to all organisers
        if (organisers.length > 0) {
          for (const organiserId of organisers) {
            try {
              console.log(organiserId);
              try {
                const response = await fetch(
                  `http://localhost:3001/api/isregistered/${organiserId}`,
                  {
                    method: "GET",
                    headers: {
                      "Content-Type": "application/json",
                    },
                  }
                );

                if (!response.ok) {
                  throw new Error(`API error: ${response.status}`);
                }

                const data = await response.json();

                console.log(data);

                if (data.registerdata.organiser_registration == true) {
                  const touser_data = await usercollection.findOne({
                    _id: new ObjectId(organiserId),
                  });
                  console.log(touser_data);
                  if (touser_data) {
                    await createNotification(
                      current_userid,
                      organiserId,
                      message
                    );
                  }
                }

                // you can now use 'data' to check registration status
                console.log("Registration status:", data);
              } catch (error) {
                console.error("Error checking registration:", error);
              }
            } catch (err) {
              console.error(
                `Error sending notification to organiser ${organiserId}:`,
                err
              );
            }
          }
        } else {
          console.log("⚠️ No valid organisers found for this event.");
        }
      } else if (current_userrole == "ORGANISER") {
        console.log("I AM ORGANISER");
        try {
          owners = await usercollection.find({ role: "OWNER" }).toArray();
        } catch (err) {
          console.error("Error parsing organisers:", err);
        }

        if (owners.length > 0) {
          for (const ownerid of owners) {
            const touser_data = ownerid;
            const message = `🎭 A new event "${event.name}" has been created by organiser '${fromuser_data.name}'.\nPlease review and approve it 🌟`;
            console.log(touser_data);
            if (touser_data) {
              await createNotification(
                current_userid,
                touser_data._id,
                message
              );
            }
          }
        } else {
          console.log("⚠️ No valid organisers found for this event.");
        }
      }
    } else {
      return {
        isallorganiserRegistered: isallorganiserRegistered,
        data: insertresult,
      };
    }

    return {
      isallorganiserRegistered: isallorganiserRegistered,
      data: insertresult,
    };
  } catch (error) {
    console.log(error);
  }
}

export async function updateEvent(
  eventData: any,
  eventid,
  current_userid: string,
  current_userrole: string
) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("Event");
    const usercollection = db.collection("User");
    let organisers = [];
    let owners = [];
    let isallorganiserRegistered = true;
    let updateresult;
    console.log("FIRST CHECK");
    console.log(eventData.organisers);

    if (typeof eventData.organisers === "string") {
      organisers = JSON.parse(eventData.organisers.replace(/'/g, '"'));
    } else if (Array.isArray(eventData.organisers)) {
      organisers = eventData.organisers;
    }

    if (organisers.length > 0) {
      for (const organiserId of organisers) {
        if (isallorganiserRegistered) {
          const response = await fetch(
            `http://localhost:3001/api/isregistered/${organiserId}`,
            {
              method: "GET",
              headers: {
                "Content-Type": "application/json",
              },
            }
          );

          if (!response.ok) {
            console.error("Error checking organiser:", organiserId);
            return NextResponse.json(
              { error: `Failed to verify organiser ${organiserId}` },
              { status: 500 }
            );
          }

          const data = await response.json();

          if (data?.registerdata?.organiser_registration === false) {
            console.log(" Organiser not registered:", organiserId);
            isallorganiserRegistered = false;
          }
        }
      }
    } else {
      console.warn(" No valid organisers found for this event.");
    }
    if (isallorganiserRegistered == true) {
      console.log("insertresult", isallorganiserRegistered);
      updateresult = await collection.updateOne(
        { _id: new ObjectId(eventid) },
        {
          $set: {
            ...eventData,
            isDeleted: false,
            createdAt: new Date(),
          },
        }
      );

      console.log("EVENTTTT");
      console.log(updateresult);
      const event = await collection.findOne({ _id: new ObjectId(eventid) });
      console.log(event);
      const fromuser_data = await usercollection.findOne({
        _id: new ObjectId(current_userid),
      });

      if (!event) throw new Error("Event not found");
      if (!fromuser_data) throw new Error("Sender not found");

      console.log("Current User ", current_userrole);
      if (current_userrole == "OWNER") {
        try {
          if (typeof event.organisers === "string") {
            console.log(typeof event.organisers);
            organisers = JSON.parse(event.organisers.replace(/'/g, '"')); // convert single to double quotes

            console.log(organisers);
          } else if (Array.isArray(event.organisers)) {
            console.log(typeof event.organisers);
            organisers = event.organisers;
          }
        } catch (err) {
          console.error("Error parsing organisers:", err);
        }

        //  Generate message
        const message = `✏️ Event "${event.name}" has been updated by the owner. Please check the latest details.`;

        // Send notifications to all organisers
        if (organisers.length > 0) {
          for (const organiserId of organisers) {
            try {
              console.log(organiserId);
              try {
                const response = await fetch(
                  `http://localhost:3001/api/isregistered/${organiserId}`,
                  {
                    method: "GET",
                    headers: {
                      "Content-Type": "application/json",
                    },
                  }
                );

                if (!response.ok) {
                  throw new Error(`API error: ${response.status}`);
                }

                const data = await response.json();

                if (data.registerdata.organiser_registration == true) {
                  const touser_data = await usercollection.findOne({
                    _id: new ObjectId(organiserId),
                  });
                  console.log(touser_data);
                  if (touser_data) {
                    await createNotification(
                      current_userid,
                      organiserId,
                      message
                    );
                  }
                }

                // you can now use 'data' to check registration status
                console.log("Registration status:", data);
              } catch (error) {
                console.error("Error checking registration:", error);
              }
            } catch (err) {
              console.error(
                `Error sending notification to organiser ${organiserId}:`,
                err
              );
            }
          }
        } else {
          console.log("⚠️ No valid organisers found for this event.");
        }
      } else if (current_userrole == "ORGANISER") {
        console.log("I AM ORGANISER");
        try {
          owners = await usercollection.find({ role: "OWNER" }).toArray();
        } catch (err) {
          console.error("Error parsing organisers:", err);
        }

        if (owners.length > 0) {
          for (const ownerid of owners) {
            const touser_data = ownerid;
            const message = `✏️ Event "${event.name}" has been updated by the organiser. Please check the latest details.`;
            console.log(touser_data);
            if (touser_data) {
              await createNotification(
                current_userid,
                touser_data._id,
                message
              );
            }
          }
        } else {
          console.log("⚠️ No valid organisers found for this event.");
        }
      }
    } else {
      return {
        isallorganiserRegistered: isallorganiserRegistered,
        data: updateresult,
      };
    }

    return {
      isallorganiserRegistered: isallorganiserRegistered,
      data: updateresult,
    };
  } catch (error) {
    console.log(error);
  }
}

export async function ownerEventApprove(
  id: string,
  isApprove: boolean,
  feedback: string,
  current_userid: string
) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("Event");
    const usercollection = db.collection("User");
    const result = await collection.updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          isApproved: isApprove,
          feedback: feedback,
          updatedAt: new Date(),
        },
      }
    );
    const event = await collection.findOne({ _id: new ObjectId(id) });
    const fromuser_data = await usercollection.findOne({
      _id: new ObjectId(current_userid),
    });

    if (!event) throw new Error("Event not found");
    if (!fromuser_data) throw new Error("Sender not found");

    let organisers = [];

    try {
      if (typeof event.organisers === "string") {
        organisers = JSON.parse(event.organisers.replace(/'/g, '"')); // convert single to double quotes
        console.log(organisers);
      } else if (Array.isArray(event.organisers)) {
        organisers = event.organisers;
      }
    } catch (err) {
      console.error("Error parsing organisers:", err);
    }

    //  Generate message
    const message = isApprove
      ? `🎉 Great news! Your event "${event.name}" at ${
          event.auditorium?.name || "the venue"
        } is *approved*! 🚀`
      : `❌ Your event "${event.name}" at ${
          event.auditorium?.name || "the venue"
        } was *not approved*. 😞
📝 Feedback: ${event.feedback || "Please review and try again."}`;

    // Send notifications to all organisers
    if (organisers.length > 0) {
      for (const organiserId of organisers) {
        try {
          console.log(organiserId);
          const touser_data = await usercollection.findOne({
            _id: new ObjectId(organiserId),
          });
          console.log(touser_data);
          if (touser_data) {
            await createNotification(current_userid, organiserId, message);
          }
        } catch (err) {
          console.error(
            `Error sending notification to organiser ${organiserId}:`,
            err
          );
        }
      }
    } else {
      console.log("⚠️ No valid organisers found for this event.");
    }

    return result;
  } catch (error) {
    // MongoDB Error
    throw error;
  }
}

export async function addFoodItemToEvents(fooditems: any[], id: string) {
  try {
    const db = client.db();
    const collection = db.collection("Event");

    const result = await collection.updateOne(
      { _id: new ObjectId(id) },
      {
        $addToSet: {
          assignedfoodId: { $each: fooditems }, // add only new items
        },
        $set: {
          updatedAt: new Date(),
        },
      }
    );

    return result;
  } catch (error) {
    console.error("Error adding food items:", error);
    throw error;
  }
}

interface EventDoc {
  _id: ObjectId;
  assignedfoodId: string[];
  name?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export async function removeFoodItemFromEvents(
  fooditems: string[],
  id: string
) {
  try {
    const db = client.db();

    const collection = db.collection<EventDoc>("Event");

    const result = await collection.updateOne(
      { _id: new ObjectId(id) },
      {
        $pullAll: { assignedfoodId: fooditems },
        $set: { updatedAt: new Date() },
      }
    );

    return result;
  } catch (error) {
    console.error("Error removing food items:", error);
    throw error;
  }
}

interface EventDoc {
  _id: ObjectId;
  isPriority: boolean;
  isApproved: boolean;
  priorityId?: number;
}

/**
 * Assigns an event the next available priority number.
 * Ensures continuous numbering and prevents duplication.
 */
export async function assignLastPriority(id: string, event: EventDoc) {
  try {
    await client.connect();
    const db = client.db();
    const col = db.collection("Event");

    // Step 1️⃣ Normalize existing priorities (remove gaps)
    const current = await col
      .find({ isApproved: true, isPriority: true })
      .sort({ priorityId: 1 })
      .toArray();

    for (let i = 0; i < current.length; i++) {
      if (current[i].priorityId !== i + 1) {
        await col.updateOne(
          { _id: current[i]._id },
          { $set: { priorityId: i + 1 } }
        );
      }
    }

    // Step 2️⃣ Re-fetch normalized priorities
    const normalized = await col
      .find({ isApproved: true, isPriority: true })
      .sort({ priorityId: 1 })
      .toArray();

    // Step 3️⃣ If event already prioritized, skip
    if (event.isPriority) {
      return {
        message:
          "Priority already set. To change it, use the /priority/{number} API.",
        currentPriority: event.priorityId,
      };
    }

    // Step 4️⃣ Assign next available number
    const nextId = normalized.length + 1;

    await col.updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          isPriority: true,
          priorityId: nextId,
          updatedAt: new Date(),
        },
      }
    );

    return {
      message: `Priority assigned at position ${nextId}`,
      priorityId: nextId,
    };
  } catch (error) {
    console.error("Error in assignLastPriority:", error);
    throw error;
  } finally {
    await client.close();
  }
}

export async function eventPriority(id: string, targetPriority?: number) {
  await client.connect();
  const db = client.db();
  const collection = db.collection("Event");

  try {
    // 1) Load all prioritized & approved events ordered by priorityId
    let prioritized = await collection
      .find({ isApproved: true, isPriority: true })
      .sort({ priorityId: 1 })
      .toArray();

    // 2) Normalize existing priorities (fix any gaps)
    let needNormalization = false;
    for (let i = 0; i < prioritized.length; i++) {
      const expected = i + 1;
      if (prioritized[i].priorityId !== expected) {
        needNormalization = true;
        await collection.updateOne(
          { _id: prioritized[i]._id },
          { $set: { priorityId: expected } }
        );
      }
    }
    if (needNormalization) {
      prioritized = await collection
        .find({ isApproved: true, isPriority: true })
        .sort({ priorityId: 1 })
        .toArray();
    }

    const maxPriority = prioritized.length; // N

    // 3) Load event doc
    const eventDoc = await collection.findOne({ _id: new ObjectId(id) });
    if (!eventDoc) {
      return { error: "Event not found" };
    }

    // If event already prioritized and no targetPriority provided -> return message
    if (
      eventDoc.isPriority &&
      (targetPriority === undefined || targetPriority === null)
    ) {
      return {
        message:
          "Priority already set. If you want to change it, pass targetPriority (number).",
        priorityId: eventDoc.priorityId,
      };
    }

    // CASE A: No targetPriority provided and event is NOT prioritized -> append to end
    if (
      !eventDoc.isPriority &&
      (targetPriority === undefined || targetPriority === null)
    ) {
      const newPriority = maxPriority + 1;
      await collection.updateOne(
        { _id: new ObjectId(id) },
        {
          $set: {
            isPriority: true,
            priorityId: newPriority,
            updatedAt: new Date(),
          },
        }
      );
      return { message: "Priority set to end", priorityId: newPriority };
    }

    // From here: targetPriority is provided (we need to insert / move)
    // Normalize & clamp the requested target to [1, maxPriority+ (if event not currently prioritized ? 1 : 0)]
    const allowMax = eventDoc.isPriority ? maxPriority : maxPriority + 1;
    let newPriority = Math.max(
      1,
      Math.min(Math.floor(targetPriority as number), allowMax)
    );

    // If event is currently prioritized, we need to **move** it:
    if (eventDoc.isPriority) {
      const currentPriority = eventDoc.priorityId;

      // if same position requested -> nothing to do
      if (currentPriority === newPriority) {
        return {
          message: "Event already at requested priority",
          priorityId: currentPriority,
        };
      }

      // Remove the event's slot by shifting events after currentPriority up by -1
      // i.e. for events with priorityId > currentPriority: decrement by 1
      await collection.updateMany(
        {
          isApproved: true,
          isPriority: true,
          priorityId: { $gt: currentPriority },
        },
        { $inc: { priorityId: -1 } }
      );

      // After removal, list size decreased by 1.
      // If newPriority > currentPriority, after removal indices shifted left by 1,
      // so to insert at target originally requested we should decrement newPriority by 1.
      if (newPriority > currentPriority) {
        newPriority = newPriority - 1;
      }

      // Now make room at newPriority: increment priorityId >= newPriority by 1
      await collection.updateMany(
        {
          isApproved: true,
          isPriority: true,
          priorityId: { $gte: newPriority },
        },
        { $inc: { priorityId: 1 } }
      );

      // Finally set this event to target
      await collection.updateOne(
        { _id: new ObjectId(id) },
        {
          $set: {
            isPriority: true,
            priorityId: newPriority,
            updatedAt: new Date(),
          },
        }
      );

      // Final normalization pass (ensure continuity)
      const after = await collection
        .find({ isApproved: true, isPriority: true })
        .sort({ priorityId: 1 })
        .toArray();
      for (let i = 0; i < after.length; i++) {
        const expected = i + 1;
        if (after[i].priorityId !== expected) {
          await collection.updateOne(
            { _id: after[i]._id },
            { $set: { priorityId: expected } }
          );
        }
      }

      return {
        message: `Moved event to priority ${newPriority}`,
        priorityId: newPriority,
      };
    } else {
      // Event is NOT currently prioritized, and a targetPriority is provided -> INSERT

      // Clamp again now that maxPriority is known
      newPriority = Math.max(
        1,
        Math.min(Math.floor(targetPriority as number), maxPriority + 1)
      );

      // Shift existing events with priorityId >= newPriority down by +1
      await collection.updateMany(
        {
          isApproved: true,
          isPriority: true,
          priorityId: { $gte: newPriority },
        },
        { $inc: { priorityId: 1 } }
      );

      // Assign this event to newPriority
      await collection.updateOne(
        { _id: new ObjectId(id) },
        {
          $set: {
            isPriority: true,
            priorityId: newPriority,
            updatedAt: new Date(),
          },
        }
      );

      // Normalization pass (just in case)
      const after = await collection
        .find({ isApproved: true, isPriority: true })
        .sort({ priorityId: 1 })
        .toArray();
      for (let i = 0; i < after.length; i++) {
        const expected = i + 1;
        if (after[i].priorityId !== expected) {
          await collection.updateOne(
            { _id: after[i]._id },
            { $set: { priorityId: expected } }
          );
        }
      }

      return {
        message: `Inserted event at priority ${newPriority}`,
        priorityId: newPriority,
      };
    }
  } catch (err) {
    console.error("eventPriority error:", err);
    throw err;
  } finally {
    await client.close();
  }
}

export async function setEventPriority(
  id: string,
  targetPriority: number
): Promise<{
  message: string;
  priorityId: number;
  priorities: any[];
}> {
  try {
    await client.connect();
    const db = client.db();
    const col = db.collection("Event");

    // 🔹 Validate event
    const event = await getEventById(id);
    if (!event) throw new Error("Event not found");
    if (!event.isApproved)
      throw new Error("Unapproved event. Cannot set priority.");

    // 🔹 Normalize existing priorities
    const current = await col
      .find({ isApproved: true, isPriority: true })
      .sort({ priorityId: 1 })
      .toArray();

    for (let i = 0; i < current.length; i++) {
      if (current[i].priorityId !== i + 1) {
        await col.updateOne(
          { _id: current[i]._id },
          { $set: { priorityId: i + 1 } }
        );
      }
    }

    const normalized = await col
      .find({ isApproved: true, isPriority: true })
      .sort({ priorityId: 1 })
      .toArray();

    const maxPriority = normalized.length;
    const clampedPriority =
      targetPriority > maxPriority + 1 ? maxPriority + 1 : targetPriority;

    // 🔹 If already prioritized
    if (event.isPriority) {
      const oldPriority = event.priorityId;

      if (oldPriority === clampedPriority) {
        const list = await col
          .find({ isApproved: true, isPriority: true })
          .sort({ priorityId: 1 })
          .toArray();

        return {
          message: `Event already has priority ${oldPriority}.`,
          priorityId: oldPriority,
          priorities: list,
        };
      }

      // Reorder depending on movement direction
      if (oldPriority < clampedPriority) {
        await col.updateMany(
          {
            isApproved: true,
            isPriority: true,
            priorityId: { $gt: oldPriority, $lte: clampedPriority },
          },
          { $inc: { priorityId: -1 } }
        );
      } else {
        await col.updateMany(
          {
            isApproved: true,
            isPriority: true,
            priorityId: { $gte: clampedPriority, $lt: oldPriority },
          },
          { $inc: { priorityId: 1 } }
        );
      }
    } else {
      // Shift existing ones to make room
      await col.updateMany(
        {
          isApproved: true,
          isPriority: true,
          priorityId: { $gte: clampedPriority },
        },
        { $inc: { priorityId: 1 } }
      );
    }

    // 🔹 Assign new priority
    await col.updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          isPriority: true,
          priorityId: clampedPriority,
          updatedAt: new Date(),
        },
      }
    );

    // 🔹 Normalize again and return list
    const finalList = await col
      .find({ isApproved: true, isPriority: true })
      .sort({ priorityId: 1 })
      .toArray();

    for (let i = 0; i < finalList.length; i++) {
      await col.updateOne(
        { _id: finalList[i]._id },
        { $set: { priorityId: i + 1 } }
      );
    }

    const refreshed = await col
      .find({ isApproved: true, isPriority: true })
      .sort({ priorityId: 1 })
      .toArray();

    return {
      message:
        targetPriority > maxPriority
          ? `Target priority exceeded max (${maxPriority}). Event placed at end (${refreshed.length}).`
          : `Event priority set to ${clampedPriority}.`,
      priorityId: clampedPriority,
      priorities: refreshed,
    };
  } catch (err) {
    console.error("Error in setEventPriority:", err);
    throw err;
  } finally {
    await client.close();
  }
}

export async function removeEventPriority(id: string) {
  await client.connect();
  const db = client.db();
  const col = db.collection("Event");

  // 1️⃣ Ensure event exists
  const event = await col.findOne({ _id: new ObjectId(id) });
  if (!event) throw new Error("Event not found");

  // 2️⃣ If event is not prioritized, skip reorder
  if (!event.isPriority) return { message: "Event has no priority set." };

  // 3️⃣ Remove priority from target event
  await col.updateOne(
    { _id: new ObjectId(id) },
    {
      $set: {
        isPriority: false,
        priorityId: 0,
        updatedAt: new Date(),
      },
    }
  );

  // 4️⃣ Fetch all remaining prioritized events
  const prioritized = await col
    .find({ isPriority: true, isApproved: true })
    .sort({ priorityId: 1 })
    .toArray();

  // 5️⃣ Reassign continuous priorityIds (1, 2, 3, ...)
  for (let i = 0; i < prioritized.length; i++) {
    await col.updateOne(
      { _id: prioritized[i]._id },
      { $set: { priorityId: i + 1 } }
    );
  }

  await client.close();
  return {
    message: "Priority removed and list reordered successfully.",
  };
}

export async function softDeleteEvent(eventId: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("Event");

    // Try ObjectId lookup first
    let query: any;
    try {
      query = { _id: new ObjectId(eventId) };
    } catch {
      query = { _id: eventId as any };
    }

    const result = await collection.updateOne(query, {
      $set: { isDeleted: true },
    });

    return result;
  } catch (error) {
    // MongoDB Error
    throw error;
  }
}

export async function deleteEvent(eventId: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("Event");

    // Try ObjectId lookup first
    let query: any;
    try {
      query = { _id: new ObjectId(eventId) };
    } catch {
      query = { _id: eventId as any };
    }

    const result = await collection.deleteOne(query);

    return result;
  } catch (error) {
    // MongoDB Error
    throw error;
  }
}

export async function newBooking(
  bookingData: any,
  current_userid: string,
  current_userrole: string
) {
  try {
    await client.connect();
    const db = client.db();
    const bookingCollection = db.collection("Booking");
    const eventCollection = db.collection("Event");

    // Normalize seat input into string array
    const newSeats: string[] = Array.isArray(bookingData.seats)
      ? bookingData.seats.map((s) => String(s))
      : [String(bookingData.seats)];

    // 1️⃣ Find event by ID
    const event = await eventCollection.findOne({
      _id: new ObjectId(bookingData.eventId),
    });
    if (!event) {
      throw new Error("Event not found");
    }

    // 2️⃣ Merge with already booked seats (if any)
    const existingBookedSeats: string[] = Array.isArray(event.bookedSeats)
      ? event.bookedSeats.map((s: string) => String(s))
      : [];

    const updatedSeats = Array.from(
      new Set([...existingBookedSeats, ...newSeats])
    );

    // 3️⃣ Update Event → store newly booked seats
    await eventCollection.updateOne(
      { _id: new ObjectId(bookingData.eventId) },
      {
        $set: {
          bookedSeats: updatedSeats,
          updatedAt: new Date(),
        },
      }
    );

    // 4️⃣ Insert into Booking collection
    const result = await bookingCollection.insertOne({
      ...bookingData,
     
      seats: newSeats,
      isDeleted: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const message =
      bookingData.status === "PAID"
        ? `🎟️ Congratulations! Your seat for event '${event.name}' is booked and ready at '${event.auditorium.name}'. 🎉`
        : `🤝 We've reserved your seat — don’t miss the show!`;

    if (result.insertedId) {
      if (current_userrole == "USER") {
        await createNotification(current_userid, current_userid, message);
      }
    }

    return result;
  } catch (error) {
    console.error("Error in newBooking:", error);
    throw error;
  } finally {
    await client.close();
  }
}

export async function updateBooking(bookingData: any, id: string) {
  try {
    // connect to database
    await client.connect();
    const db = client.db();
    const bookingCollection = db.collection("Booking");
    const eventCollection = db.collection("Event");

    // normalize new seats to an array of strings
    const newSeats: string[] = Array.isArray(bookingData.seats)
      ? bookingData.seats.map((s) => String(s))
      : [String(bookingData.seats)];

    // find event document by eventId
    const event = await eventCollection.findOne({
      _id: new ObjectId(bookingData.eventId),
    });
    if (!event) {
      throw new Error("Event not found");
    }

    // find booking document by id
    const booking = await bookingCollection.findOne({ _id: new ObjectId(id) });
    if (!booking) {
      throw new Error("Booking not found");
    }

    // extract booked seats from event if available
    const existingBookedSeatsInEvents: string[] = Array.isArray(
      event.bookedSeats
    )
      ? event.bookedSeats.map(String)
      : [];

    // extract booked seats from current booking if available
    const existingBookedSeatsInBooking: string[] = Array.isArray(booking.seats)
      ? booking.seats.map(String)
      : [];

    // remove old seats from event’s booked seats
    const remainingBookedSeats = existingBookedSeatsInEvents.filter(
      (seat) => !existingBookedSeatsInBooking.includes(seat)
    );

    // add new seats and remove duplicates
    const updatedSeats = Array.from(
      new Set([...remainingBookedSeats, ...newSeats])
    );

    console.log("Updated seats:", updatedSeats);

    // update event document with the new booked seats list
    await eventCollection.updateOne(
      { _id: new ObjectId(bookingData.eventId) },
      {
        $set: {
          bookedSeats: updatedSeats,
          updatedAt: new Date(),
        },
      }
    );

    // update booking document with the latest seat and timestamp info
    const result = await bookingCollection.updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          ...bookingData,
          seats: newSeats,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      }
    );

    // return database operation result
    return result;
  } catch (error) {
    // log and rethrow errors for upstream handling
    console.error("Error in newBooking:", error);
    throw error;
  } finally {
    // close database connection
    await client.close();
  }
}

export async function createPost(postData: any) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("Posts");
    const result = await collection.insertOne({
      ...postData,
      isDeleted: false,
      createdAt: new Date(),
    });
    return result;
  } catch (error) {
    // MongoDB Error
    throw error;
  }
}

export async function getPosts(id: string, eventId?: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("Posts");
    let result;
    if (id == "null") {
      if (eventId) {
        // Get posts for specific event
        result = await collection
          .find({
            eventId: eventId,
            isDeleted: false,
          })
          .sort({ createdAt: -1 }) // sort by most recent
          .toArray();
      } else {
        // Get all posts
        result = await collection
          .find({ isDeleted: false })
          .sort({ createdAt: -1 }) // sort by most recent
          .toArray();
      }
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
    const collection = db.collection("Food");
    const result = await collection.insertOne({
      ...foodData,
      isDeleted: false,
      createdAt: new Date(),
    });
    return result;
  } catch (error) {
    // MongoDB Error
    throw error;
  }
}

export async function getFoodItem(id: string | string[]) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("Food");

    let result;

    // 1️⃣ Return ALL foods
    if (id === "null") {
      result = await collection
        .find()
        .sort({ date: -1 })
        .toArray();
    }

    // 2️⃣ Return MULTIPLE by array of IDs
    else if (Array.isArray(id)) {
      const objectIds = id.map((item) => new ObjectId(item));
      result = await collection
        .find({ _id: { $in: objectIds } })
        .toArray();
    }

    // 3️⃣ Return ONE food by ID
    else {
      result = await collection.findOne({
        _id: new ObjectId(id),
      });
    }

    return result;

  } catch (error) {
    throw error;
  }
}


export async function updateFoodItem(updatedData: any, id: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("Food");
    const result = await collection.updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          ...updatedData,
          isDeleted: false,
          createdAt: new Date(),
        },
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

export async function getDashboardDetails() {
  try {
    await client.connect();
    const db = client.db();
    const usercollection = db.collection("User");
    const bookingCollection = db.collection("Booking");
    const eventCollection = db.collection("Event");
    let organisercount;
    let gatekeepercount;
    let bookingcount;
    let eventscount;

    organisercount = await usercollection
      .find({ role: "ORGANISER" }) // filter directly here
      .sort({ date: -1 }) // sort by most recent
      .toArray();

    gatekeepercount = await usercollection
      .find({ role: "GATEKEEPER" }) // filter directly here
      .sort({ date: -1 }) // sort by most recent
      .toArray();

    bookingcount = await bookingCollection
      .find() // filter directly here
      .sort({ date: -1 }) // sort by most recent
      .toArray();

    eventscount = await eventCollection
      .find() // filter directly here
      .sort({ date: -1 }) // sort by most recent
      .toArray();

    return {
      organiser: organisercount.length,
      gatekeeper: gatekeepercount.length,
      booking: bookingcount.length,
      events: eventscount.length,
    };
  } catch (error) {
    // MongoDB Error
    throw error;
  }
}

export async function getSubscriptionCount(eventId: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("Event");

    let doc = null as any;
    // Try ObjectId lookup
    try {
      doc = await collection.findOne({ _id: new ObjectId(eventId) });
    } catch {}

    return doc["subscriptioncount"];
  } catch (error) {
    // MongoDB Error
    throw error;
  }
}

export async function newSubscription(eventId: string, current_userid: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("Event");
    const intrestcollection = db.collection("UserAction");

    let doc = null as any;
    let subscriptioncollectiondoc = null as any;
    let docsubscription;
    let currentcount;
    // let subscription;
    let anyupdate = false;
    // Try ObjectId lookup
    try {
      docsubscription = await intrestcollection.findOne({
        eventId: eventId,
        userId: current_userid,
      });

      if (docsubscription == null) {
        subscriptioncollectiondoc = await intrestcollection.insertOne({
          eventId: eventId,
          userId: current_userid,
          intrest: false,
          subscription: true,
          booked: false,
        });
        console.log(subscriptioncollectiondoc);
        anyupdate = true;
      } else if (docsubscription["subscription"] == false) {
        subscriptioncollectiondoc = await intrestcollection.updateOne(
          {
            userId: current_userid,
            eventId: eventId,
          },
          {
            $set: {
              subscription: true,
            },
          }
        );
        console.log(subscriptioncollectiondoc);
        anyupdate = true;
      }

      if (anyupdate) {
        doc = await collection.findOne({ _id: new ObjectId(eventId) });

        let count = parseInt(doc["subscriptioncount"]);
        count = count + 1;

        const newsubscriptioncount = await collection.findOneAndUpdate(
          { _id: new ObjectId(eventId) },
          {
            $set: {
              subscriptioncount: count,
            },
          }
        );
      }
      currentcount = await getSubscriptionCount(eventId);
    } catch (error) {
      return NextResponse.json({ error: "Already User Liked the Event." });
    }

    return currentcount;
  } catch (error) {
    // MongoDB Error
    throw error;
  }
}

export async function unSubscription(eventId: string, current_userid: string) {
  try {
    // Validate input parameters
    if (!eventId || !current_userid) {
      throw new Error(
        "Missing required parameters: eventId and current_userid"
      );
    }

    // Validate ObjectId format
    if (!ObjectId.isValid(eventId)) {
      throw new Error("Invalid eventId format");
    }

    await client.connect();
    const db = client.db();
    const collection = db.collection("Event");
    const intrestcollection = db.collection("UserAction");

    let doc = null as any;
    let intrestcollectiondoc = null as any;
    let docintrest;
    let currentcount;
    let anyupdate = false;

    try {
      docintrest = await intrestcollection.findOne({
        eventId: eventId,
        userId: current_userid,
      });

      console.log(current_userid);
      if (docintrest && docintrest["subscription"] == true) {
        intrestcollectiondoc = await intrestcollection.updateOne(
          {
            userId: current_userid,
            eventId: eventId,
          },
          {
            $set: {
              subscription: false,
            },
          }
        );
        anyupdate = true;
      } else {
        // User is not subscribed
        throw new Error("User is not subscribed to this event");
      }

      if (anyupdate) {
        doc = await collection.findOne({ _id: new ObjectId(eventId) });

        if (!doc) {
          throw new Error("Event not found");
        }

        let count = parseInt(doc["subscriptioncount"]) || 0;
        if (count > 0) {
          count = count - 1;
        }

        const newlikecount = await collection.findOneAndUpdate(
          { _id: new ObjectId(eventId) },
          {
            $set: {
              subscriptioncount: count,
            },
          }
        );

        currentcount = await getSubscriptionCount(eventId);
      }
    } catch (error: any) {
      // Re-throw the error instead of returning a NextResponse
      throw new Error(error.message || "Failed to process unsubscription");
    }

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
    const collection = db.collection("Event");

    let doc = null as any;
    // Try ObjectId lookup
    try {
      doc = await collection.findOne({ _id: new ObjectId(eventId) });
    } catch {}

    return doc["intrestcount"];
  } catch (error) {
    // MongoDB Error
    throw error;
  }
}

export async function newLike(eventId: string, current_userid: string) {
  try {
    // Validate input parameters
    if (!eventId || !current_userid) {
      throw new Error(
        "Missing required parameters: eventId and current_userid"
      );
    }

    // Validate ObjectId format
    if (!ObjectId.isValid(eventId)) {
      throw new Error("Invalid eventId format");
    }

    await client.connect();
    const db = client.db();
    const collection = db.collection("Event");
    const intrestcollection = db.collection("UserAction");

    let doc = null as any;
    let intrestcollectiondoc = null as any;
    let docintrest;
    let currentcount;
    let anyupdate = false;

    try {
      docintrest = await intrestcollection.findOne({
        eventId: eventId,
        userId: current_userid,
      });

      if (!docintrest) {
        intrestcollectiondoc = await intrestcollection.insertOne({
          eventId: eventId,
          userId: current_userid,
          intrest: true,
          subscription: false,
          booked: false,
        });
        anyupdate = true;
      } else if (docintrest["intrest"] == false) {
        intrestcollectiondoc = await intrestcollection.updateOne(
          {
            userId: current_userid,
            eventId: eventId,
          },
          {
            $set: {
              intrest: true,
            },
          }
        );
        anyupdate = true;
      } else {
        // User is already interested
        throw new Error("User is already interested in this event");
      }

      if (anyupdate) {
        doc = await collection.findOne({ _id: new ObjectId(eventId) });

        if (!doc) {
          throw new Error("Event not found");
        }

        let count = parseInt(doc["intrestcount"]) || 0;
        count = count + 1;

        const newlikecount = await collection.findOneAndUpdate(
          { _id: new ObjectId(eventId) },
          {
            $set: {
              intrestcount: count,
            },
          }
        );

        currentcount = await getLikesCount(eventId);
      }
    } catch (error: any) {
      // Re-throw the error instead of returning a NextResponse
      throw new Error(error.message || "Failed to process interest");
    }

    return currentcount;
  } catch (error) {
    // MongoDB Error
    throw error;
  }
}

export async function unLike(eventId: string, current_userid: string) {
  try {
    // Validate input parameters
    if (!eventId || !current_userid) {
      throw new Error(
        "Missing required parameters: eventId and current_userid"
      );
    }

    // Validate ObjectId format
    if (!ObjectId.isValid(eventId)) {
      throw new Error("Invalid eventId format");
    }

    await client.connect();
    const db = client.db();
    const collection = db.collection("Event");
    const intrestcollection = db.collection("UserAction");

    let doc = null as any;
    let intrestcollectiondoc = null as any;
    let docintrest;
    let currentcount;
    let anyupdate = false;

    try {
      docintrest = await intrestcollection.findOne({
        eventId: eventId,
        userId: current_userid,
      });

      console.log(docintrest);
      if (docintrest && docintrest["intrest"] == true) {
        intrestcollectiondoc = await intrestcollection.updateOne(
          {
            userId: current_userid,
            eventId: eventId,
          },
          {
            $set: {
              intrest: false,
            },
          }
        );
        anyupdate = true;
      } else {
        // User is not interested
        throw new Error("User is not interested in this event");
      }

      if (anyupdate) {
        doc = await collection.findOne({ _id: new ObjectId(eventId) });

        if (!doc) {
          throw new Error("Event not found");
        }

        let count = parseInt(doc["intrestcount"]) || 0;
        if (count > 0) {
          count = count - 1;
        }

        const newlikecount = await collection.findOneAndUpdate(
          { _id: new ObjectId(eventId) },
          {
            $set: {
              intrestcount: count,
            },
          }
        );

        currentcount = await getLikesCount(eventId);
      }
    } catch (error: any) {
      // Re-throw the error instead of returning a NextResponse
      throw new Error(error.message || "Failed to process uninterest");
    }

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
    const collection = db.collection("Booking");

    const result = await collection.insertOne({
      ...bookingData,
      createdAt: new Date(),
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
    const collection = db.collection("Booking");

    // Check if any of the seats are already booked for this event
    const existing = await collection
      .find({
        eventId: eventId,
        seats: { $in: seats },
      })
      .toArray();

    return existing;
  } catch (error) {
    // MongoDB Error
    throw error;
  }
}

export async function checkSeatExists(eventId: string, seats: string[]) {
  try {
    const uri = process.env.DATABASE_URL as string;
    const client = new MongoClient(uri);
    await client.connect();

    const db = client.db();
    const eventCol = db.collection("Event");
    const auditoriumCol = db.collection("Auditorium");

    // 1️⃣ Find the event
    const eventDetails = await eventCol.findOne({ _id: new ObjectId(eventId) });
    if (!eventDetails) throw new Error("Event not found");

    // 2️⃣ Find the auditorium
    const auditorium = await auditoriumCol.findOne({
      _id: new ObjectId(eventDetails.auditoriumId),
    });
    if (!auditorium) throw new Error("Auditorium not found");

    // 3️⃣ Generate all seat labels (e.g., A1, A2... P40)
    const allSeats: string[] = [];

    for (const row of auditorium.rows || []) {
      const label = row.label || "";
      const totalSeats = Number(row.totalSeats) || 0;

      for (let i = 1; i <= totalSeats; i++) {
        allSeats.push(`${label}${i}`.toUpperCase());
      }
    }

    console.log(allSeats);

    // 4️⃣ Compare with requested seats
    const normalizedAllSeats = new Set(allSeats);
    const normalizedRequested = (seats || []).map((s) =>
      s.trim().toUpperCase()
    );

    const available: string[] = [];
    const unavailable: string[] = [];

    for (const seat of normalizedRequested) {
      if (normalizedAllSeats.has(seat)) {
        available.push(seat);
      } else {
        unavailable.push(seat);
      }
    }

    console.log(unavailable);

    // 5️⃣ Return result
    return {
      available,
      unavailable,
      totalSeats: allSeats.length,
    };
  } catch (error) {
    console.error("Error in checkSeatExists:", error);
    throw error;
  }
}

export async function getAllAvailableSeats(eventId: string) {
  try {
    const uri = process.env.DATABASE_URL as string;
    const client = new MongoClient(uri);
    await client.connect();

    const db = client.db();
    const eventCol = db.collection("Event");
    const auditoriumCol = db.collection("Auditorium");

    //  Get event details
    const eventDetails = await eventCol.findOne({ _id: new ObjectId(eventId) });
    if (!eventDetails) throw new Error("Event not found");

    //  Get auditorium info
    const auditorium = await auditoriumCol.findOne({
      _id: new ObjectId(eventDetails.auditoriumId),
    });
    if (!auditorium) throw new Error("Auditorium not found");

    //  Prepare lookups
    const bookedSeats = new Set(
      (eventDetails.bookedSeats || []).map((s: string) =>
        s.trim().toUpperCase()
      )
    );

    const availableByCategory: Record<
      string,
      {
        price: number;
        seats: string[];
        totalSeats: number;
        availableCount: number;
      }
    > = {};

    const unavailableSeats: string[] = [];
    let totalSeatCount = 0;
    let totalAvailableCount = 0;

    //  Loop through each row
    for (const row of auditorium.rows || []) {
      const rowLabel = row.label || "";
      const totalSeats = Number(row.totalSeats) || 0;
      const category = row.category || "Uncategorized";
      const price = row.price || 0;
      const disabled = new Set(row.disabledSeats || []);

      if (!availableByCategory[category]) {
        availableByCategory[category] = {
          price,
          seats: [],
          totalSeats: 0,
          availableCount: 0,
        };
      }

      availableByCategory[category].totalSeats += totalSeats;

      for (let i = 1; i <= totalSeats; i++) {
        totalSeatCount++;
        const seatLabel = `${rowLabel}${i}`.toUpperCase();

        //  Skip disabled seats
        if (disabled.has(i)) {
          unavailableSeats.push(seatLabel);
          continue;
        }

        //  Skip already booked seats
        if (bookedSeats.has(seatLabel)) {
          unavailableSeats.push(seatLabel);
          continue;
        }

        //  Available seat
        availableByCategory[category].seats.push(seatLabel);
        availableByCategory[category].availableCount++;
        totalAvailableCount++;
      }
    }

    await client.close();

    //  Return everything cleanly structured
    return {
      totalSeatCount,
      totalAvailableCount,
      totalUnavailableCount: unavailableSeats.length,
      availableSeats: availableByCategory,
      unavailableSeats,
    };
  } catch (error) {
    console.error("Error in getAllAvailableSeats:", error);
    throw error;
  }
}

export async function deleteBookingByBookingId(bookingId: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("Booking");
    const result = await collection.deleteOne({ _id: new ObjectId(bookingId) });
    return result;
  } catch (error) {
    // MongoDB Error
    throw error;
  }
}

export async function softdeleteBookingByBookingId(bookingId: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("Booking");
    const result = await collection.findOneAndUpdate(
      { _id: new ObjectId(bookingId) },
      {
        $set: {
          isDelete: true,
        },
      }
    );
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
    const collection = db.collection("Booking");
    const doc = await collection.findOne({ _id: new ObjectId(bookingId) });
    return doc;
  } catch (error) {
    // MongoDB Error or invalid ObjectId format
    return null;
  }
}

export async function listRecentBookings(eventId: any) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("Booking");
    const docs = await collection
      .find({ eventId: eventId })
      .sort({ createdAt: -1 })
      .toArray();
    return docs;
  } catch (error) {
    // MongoDB Error
    throw error;
  }
}

export async function listBookingsByEventId(
  query: string,
  condition: string,
  status: string
) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("Booking");
    let docs;
    try {
      if (condition == "event") {
        // const objectIdEventId = new ObjectId();
        // Only filter by status if status is provided and not empty
        const queryFilter: any = { eventId: query };
        if (status && status.trim() !== "") {
          queryFilter.status = status.toUpperCase();
        }
        docs = await collection.find(queryFilter).toArray();
      } else if (condition == "mobile") {
        const queryFilter: any = { phone: query };
        if (status && status.trim() !== "") {
          queryFilter.status = status.toUpperCase();
        }
        docs = await collection.find(queryFilter).toArray();
      } else if (condition == "bookingid") {
        docs = await collection.find({ _id: new ObjectId(query) }).toArray();
      }
    } catch (objectIdError) {
      // Could not convert to ObjectId, continue with empty results
    }

    return docs;
  } catch (error) {
    // MongoDB Error
    throw error;
  }
}

interface OrganiserDetailsInput {
  bankName?: string;
  accountNumber?: string;
  ifscCode?: string;
  panNumber: string;
  gstinNumber?: string;
  address?: string;
  panCardFile?: File | null;
  cancelledChequeFiles?: File[];
}

export async function saveOrganiserDetails(
  organiserId: string,
  body: Partial<OrganiserDetailsInput>,
  files?: {
    panCard?: File | null;
    cancelledCheque?: File[];
  },
  personaldata?: any
) {
  await client.connect();
  const db = client.db();
  const users = db.collection("User");
  const organiserDetails = db.collection("OrganiserDetails");

  // ✅ Validate organiser existence
  const user = await users.findOne({
    _id: new ObjectId(organiserId),
    $or: [{ role: "ORGANISER" }, { role: "USER" }],
  });
  if (!user) {
    throw new Error("You must register first before using this application.");
  }

  // ✅ Directory setup
  const uploadDir = path.join(process.cwd(), "public", "uploads", "organisers");
  await fs.mkdir(uploadDir, { recursive: true });
  const allowedExtensions = [".pdf", ".docx"];

  const fileData: { panCard?: string; cancelledCheque?: string[] } = {};

  // ✅ PAN card upload
  if (files?.panCard) {
    const ext = path.extname(files.panCard.name).toLowerCase();
    if (!allowedExtensions.includes(ext))
      throw new Error("PAN Card must be PDF or DOCX");

    const filePath = path.join(uploadDir, `${organiserId}_pan${ext}`);
    const buffer = Buffer.from(await files.panCard.arrayBuffer());
    await fs.writeFile(filePath, buffer);
    fileData.panCard = `/uploads/organisers/${organiserId}_pan${ext}`;
  }

  // ✅ Cancelled cheque upload
  if (files?.cancelledCheque?.length) {
    const chequeUrls: string[] = [];
    for (let i = 0; i < files.cancelledCheque.length; i++) {
      const file = files.cancelledCheque[i];
      const ext = path.extname(file.name).toLowerCase();
      if (!allowedExtensions.includes(ext))
        throw new Error("Cancelled cheque must be PDF or DOCX");

      const filePath = path.join(
        uploadDir,
        `${organiserId}_cheque_${i + 1}${ext}`
      );
      const buffer = Buffer.from(await file.arrayBuffer());
      await fs.writeFile(filePath, buffer);
      chequeUrls.push(
        `/uploads/organisers/${organiserId}_cheque_${i + 1}${ext}`
      );
    }
    fileData.cancelledCheque = chequeUrls;
  }

  // ✅ Validate mandatory PAN
  if (!body.panNumber) throw new Error("PAN number is required");

  // ✅ Prepare payload
  const updateFields: any = {
    personalinfo: personaldata.organiser,
    organiserInfo: {
      panNumber: body.panNumber,
      gstinNumber: body.gstinNumber || null,
      address: body.address || "",
    },
    bankDetails: {
      bankName: body.bankName,
      accountNumber: body.accountNumber,
      ifscCode: body.ifscCode,
    },
    updatedAt: new Date(),
  };

  if (fileData.panCard) updateFields["documents.panCard"] = fileData.panCard;

  if (fileData.cancelledCheque?.length) {
    updateFields["documents.cancelledCheque"] = fileData.cancelledCheque.map(
      (url) => ({
        fileUrl: url,
        uploadedAt: new Date(),
      })
    );
  }

  // Hash the password before storing it in the database
  const hashedPassword = await bcrypt.hash(personaldata.organiser.password, 12);
  const newuser = await db.collection("User").updateOne(
    { _id: new ObjectId(organiserId.toString()) },
    {
      $set: {
        name: personaldata.organiser.name, // organiser's name
        email: personaldata.organiser.email, // organiser's email
        password: hashedPassword, // hashed password
        mobile: personaldata.organiser.mobile, // organiser's mobile
        role: "ORGANISER", // role set to ORGANISER
        status: personaldata.organiser.status, // default status
        orgId: personaldata.organiser.orgId, // generate orgId based on count
        createdBy: {
          user_id: organiserId,
          user_role: "ORGANISER",
        },
        createdAt: personaldata.organiser.createdAt,
        updatedAt: new Date(), // current timestamp
      },
    }
  );
  // ✅ Upsert DB record
  const result = await organiserDetails.updateOne(
    { organiserId: new ObjectId(organiserId) },
    { $set: updateFields, $setOnInsert: { createdAt: new Date() } },
    { upsert: true }
  );

  return {
    personalinfo: personaldata,
    organiserInfo: {
      panNumber: body.panNumber,
      gstinNumber: body.gstinNumber || null,
      address: body.address || "",
    },
    bankDetails: {
      bankName: body.bankName,
      accountNumber: body.accountNumber,
      ifscCode: body.ifscCode,
    },
    updatedAt: new Date(),
  };
}

export async function getEventById(eventId: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("Event");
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

export async function getGatekeeperEventsByIds(ids: any) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("Event");

    // Parse ids if passed as JSON string
    if (typeof ids === "string") {
      try {
        ids = JSON.parse(ids);
      } catch {
        ids = [ids]; // single id case
      }
    }

    // Ensure array
    if (!Array.isArray(ids)) {
      ids = [ids];
    }

    // Convert valid ObjectIds
    const mongoIds = ids.map((id) => {
      try {
        return new ObjectId(id);
      } catch {
        return id; 
      }
    });

    // Fetch all events
    const docs = await collection
      .find({
        $or: [
          { _id: { $in: mongoIds } },
          { id: { $in: ids } }
        ]
      })
      .toArray();

    return docs;  // 👈 ALWAYS a list
  } catch (error) {
    throw error;
  }
}


// Seat blocking helpers (per-event)
export async function getBlockedSeats(eventId: string): Promise<string[]> {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("SeatBlock");
    const now = new Date();
    const doc = await collection.findOne(
      { eventId },
      { projection: { seats: 1, expiresAt: 1 } }
    );
    const seats: string[] = Array.isArray((doc as any)?.seats)
      ? (doc as any).seats
      : [];
    // If expired, treat as empty (cleanup deferred)
    if (
      doc &&
      (doc as any).expiresAt &&
      new Date((doc as any).expiresAt) < now
    ) {
      return [];
    }
    return seats;
  } catch (error) {
    throw error;
  }
}

export async function addBlockedSeats(params: {
  eventId: string;
  seats: string[];
  createdBy?: string;
  reason?: string;
  expiresAt?: Date | null;
}) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("SeatBlock");
    const { eventId, seats, createdBy, reason, expiresAt } = params;
    const cleanSeats = Array.from(
      new Set((Array.isArray(seats) ? seats : []).filter(Boolean))
    );
    if (cleanSeats.length === 0) return await getBlockedSeats(eventId);
    const now = new Date();
    await collection.updateOne(
      { eventId },
      {
        $setOnInsert: { createdAt: now },
        $set: {
          updatedAt: now,
          createdBy: createdBy || undefined,
          reason: reason || undefined,
          expiresAt: expiresAt || undefined,
        },
        $addToSet: { seats: { $each: cleanSeats } },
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
    const collection = db.collection("SeatBlock");
    const cleanSeats = Array.from(
      new Set((Array.isArray(seats) ? seats : []).filter(Boolean))
    );
    if (cleanSeats.length === 0) return await getBlockedSeats(eventId);
    const now = new Date();
    await collection.updateOne({ eventId }, {
      $set: { updatedAt: now },
      $pull: { seats: { $in: cleanSeats } },
    } as any);
    return await getBlockedSeats(eventId);
  } catch (error) {
    throw error;
  }
}

export async function createScan(scanData: any) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("Scan");

    const result = await collection.insertOne({
      ...scanData,
      createdAt: new Date(),
    });

    return result;
  } catch (error) {
    // MongoDB Error
    throw error;
  }
}

export async function listSeatGroupsByEventId(
  eventId: string,
  seats: String[]
) {
  try {
    console.log("I am inside listSeatGroupsByEventId");
    console.log(seats);
    await client.connect();
    const db = client.db();
    const eventcollection = db.collection("Event");
    const auditoriumcollection = db.collection("Auditorium");
    const eventdocs = await eventcollection
      .find({ _id: new ObjectId(eventId) })
      .toArray();
    const auditoriumdocs = await auditoriumcollection
      .find({ _id: new ObjectId(eventdocs[0]["auditoriumId"]) })
      .toArray();
    console.log(eventdocs);
    console.log(auditoriumdocs);
    let seatgroup: Record<string, string>;
    for (const seat of seats) {
      for (const row of auditoriumdocs[0]["rows"]) {
        console.log(seat.substring(0)[0]);
        console.log(row["label"]);
        if (seat.substring(0) == row["label"]) {
          seatgroup[seat.toString()] = row["category"];
        }
      }
    }
    // const docs = await collection.find({ eventId }).toArray();
    return seatgroup;
  } catch (error) {
    // MongoDB Error
    throw error;
  }
}

export async function createSeatGroup(data: {
  name: string;
  price: number;
  eventId: string;
  seats: string[];
}) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("SeatGroup");
    const result = await collection.insertOne({
      name: data.name,
      price: Number(data.price || 0),
      eventId: data.eventId,
      seats: Array.isArray(data.seats) ? data.seats : [],
      createdAt: new Date(),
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
    const collection = db.collection("Scan");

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
    const collection = db.collection("Organiser");

    // Check if default organiser already exists
    const existing = await collection.findOne({
      email: "organiser@example.com",
    });
    if (existing) {
      // Default organiser already exists
      return existing;
    }

    // Create default organiser
    const bcrypt = require("bcryptjs");
    const hashedPassword = await bcrypt.hash("admin123", 10);

    const defaultOrganiser = {
      name: "Default Organiser",
      email: "organiser@example.com",
      password: hashedPassword,
      role: "ORGANISER",
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await collection.insertOne(defaultOrganiser);
    // Default organiser created successfully
    return { ...defaultOrganiser, _id: result.insertedId };
  } catch (error) {
    // Error creating default organiser
    throw error;
  }
}

export async function getOrganisers() {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("Organiser");

    const organisers = await collection
      .find({ role: "ORGANISER", isActive: true })
      .project({ password: 0 }) // Exclude password from results
      .toArray();

    return organisers;
  } catch (error) {
    console.error("Error fetching organisers:", error);
    throw error;
  }
}
