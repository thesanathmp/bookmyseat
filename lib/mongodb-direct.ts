import { error } from "console";
import { MongoClient, ObjectId } from "mongodb";
import { NextResponse } from "next/server";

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
       isDeleted:false,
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

export async function getAuditoriums() {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("Auditorium");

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
      doc = await collection.findOneAndUpdate({
        _id: new ObjectId(auditoriumId)
      },{
        $set:{
          isDeleted:true
        }
      });
    } catch {}
    
    return doc;
  } catch (error) {
    // MongoDB Error
    throw error;
  }
}

export async function getEvents(id: string, userId?: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("Event");
    let result;
    if (id == "null") {
      result = await collection
        .find({
          isDeleted: false,
        })
        .sort({ date: -1 })
        .toArray();
    } else if (id == "organiser" && userId) {
      // Get events created by specific organiser
      result = await collection
        .find({
          "createdBy.user_id": userId,
          isDeleted: false,
        })
        .sort({ date: -1 })
        .toArray();
    } else if (id == "approved") {
      // Get only approved events
      result = await collection
        .find({
          isApproved: true,
          isDeleted: false,
        })
        .sort({ date: -1 })
        .toArray();
    } else if (id == "priority") {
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
          "createdBy.user_role": "ORGANISER",
        }) // filter directly here
        .sort({ date: -1 }) // sort by most recent
        .toArray();
    } else {
      console.log("ELLLLLSEEEEE");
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
    const collection = db.collection("Event");
    const result = await collection.insertOne({
      ...eventData,
      isDeleted: false,
      
      isPriority: false,
      priorityId: 0,
      createdAt: new Date(),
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
    const collection = db.collection("Event");
    const result = await collection.updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          ...eventData,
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

export async function ownerEventApprove(id: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("Event");
    const result = await collection.updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          isApproved: true,
          updatedAt: new Date(),
        },
      }
    );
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

export async function removeFoodItemFromEvents(fooditems: string[], id: string) {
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

    const nextPriorityId =
      lastPriority.length > 0 ? lastPriority[0].priorityId + 1 : 1;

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

export async function newBooking(bookingData: any) {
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
      isDeleted:false,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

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
            isDeleted: false 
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

export async function getFoodItem(id: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("Food");
    let result;
    if (id == "null") {
      result = await collection
        .find() // filter directly here
        .sort({ date: -1 }) // sort by most recent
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
    const bookingCollection=db.collection("Booking");
    const eventCollection=db.collection("Event");
    let organisercount;
    let gatekeepercount;
    let bookingcount;
    let eventscount;
    
      organisercount = await usercollection
        .find({"role":"ORGANISER"}) // filter directly here
        .sort({ date: -1 }) // sort by most recent
        .toArray();

      gatekeepercount=await usercollection
        .find({"role":"GATEKEEPER"}) // filter directly here
        .sort({ date: -1 }) // sort by most recent
        .toArray();

      bookingcount=await bookingCollection
        .find() // filter directly here
        .sort({ date: -1 }) // sort by most recent
        .toArray();

      eventscount=await eventCollection
        .find() // filter directly here
        .sort({ date: -1 }) // sort by most recent
        .toArray();
  

    return {
      organiser:organisercount.length,
      gatekeeper:gatekeepercount.length,
      booking:bookingcount.length,
      events:eventscount.length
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

      if (docsubscription==null) {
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
       currentcount =await getSubscriptionCount(eventId);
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
      throw new Error("Missing required parameters: eventId and current_userid");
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
        userId: current_userid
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
      throw new Error("Missing required parameters: eventId and current_userid");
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
      throw new Error("Missing required parameters: eventId and current_userid");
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
      (eventDetails.bookedSeats || []).map((s: string) => s.trim().toUpperCase())
    );

    const availableByCategory: Record<
      string,
      { price: number; seats: string[]; totalSeats: number; availableCount: number }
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
    const result = await collection.findOneAndUpdate({ _id: new ObjectId(bookingId) },{$set:{
      isDelete:true
    }});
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

export async function listBookingsByEventId(query: string, condition: string) {
  try {
    await client.connect();
    const db = client.db();
    const collection = db.collection("Booking");
    let docs;
    try {
      if (condition == "event") {
        // const objectIdEventId = new ObjectId();
        docs = await collection.find({ eventId: query }).toArray();
      } else if (condition == "mobile") {
        docs = await collection.find({ phone: query }).toArray();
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
    await collection.updateOne(
      { eventId },
      { 
        $set: { updatedAt: now }, 
        $pull: { seats: { $in: cleanSeats } } 
      } as any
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