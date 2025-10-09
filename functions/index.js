/* functions/index.js
   Cloud Functions for RoamAI - generatePlan, getDirections, createInviteLink, createBooking, onLocationCreate
   NOTE: replace placeholders & set functions config for keys.
*/
const functions = require('firebase-functions');
const admin = require('firebase-admin');
const fetch = require('node-fetch');
const { getDistance } = require('geolib');

admin.initializeApp();
const db = admin.firestore();

// Helper: send push via FCM
async function sendPushToken(token, title, body, data = {}) {
  if (!token) return null;
  const msg = {
    token,
    notification: { title, body },
    data: Object.keys(data).length ? Object.fromEntries(Object.entries(data).map(([k,v])=>[k,String(v)])) : {}
  };
  try {
    return await admin.messaging().send(msg);
  } catch (err) {
    console.error('FCM error sending to token', token, err);
    return null;
  }
}

// ------ 1) Generate AI Plan (callable) ------
exports.generatePlan = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Login required');

  const { tripId, destination, startDate, endDate, budget, travelType, transport, vegetarian, hobbies } = data;
  if (!tripId || !destination) throw new functions.https.HttpsError('invalid-argument', 'tripId & destination required');

  const GEMINI_KEY = functions.config().gemini?.key || null;
  const prompt = `
Generate a JSON day-wise itinerary for ${destination} from ${startDate} to ${endDate} for ${travelType}. 
Budget: ${budget}. Transport: ${transport}. Vegetarian: ${vegetarian}. Hobbies: ${hobbies?.join(', ') || ''}.
Return JSON with keys: dayWise (array of objects with day, places, estimatedCost), and totalEstimated (number).
Each place in the places array should have: name, lat, lng, category, visitHours, and notes.
`;

  let planJson = null;
  if (GEMINI_KEY) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${GEMINI_KEY}`;
    try {
        const resp = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
        });
        const j = await resp.json();
        const text = j.candidates[0].content.parts[0].text.replace(/```json/g, '').replace(/```/g, '');
        planJson = JSON.parse(text);
    } catch(e) {
        console.error("Gemini API call failed:", e);
        throw new functions.https.HttpsError('internal', 'Failed to generate AI plan.');
    }
  } else {
    // Fallback mock plan if no Gemini key is set
    planJson = {
      dayWise: [
        { day: 1, places: [{ name: `${destination} Main Sight`, lat: null, lng: null, category: 'attraction', visitHours: '2h', notes: 'Best at morning' }], estimatedCost: Math.round((budget||1000)/2) },
        { day: 2, places: [{ name: `${destination} Market`, lat: null, lng: null, category: 'food', visitHours: '3h', notes: 'Try local food' }], estimatedCost: Math.round((budget||1000)/2) }
      ],
      totalEstimated: budget || 2000
    };
  }

  await db.collection('trips').doc(tripId).set({ 
    planGenerated: planJson, 
    planGeneratedAt: admin.firestore.FieldValue.serverTimestamp() 
  }, { merge: true });

  return { success: true, plan: planJson };
});


// ------ 2) Get Directions (callable) ------
exports.getDirections = functions.https.onCall(async (data, context) => {
    if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Login required');
    const { origin, destination } = data; // e.g., { lat: 34, lng: -118 }, { lat: 35, lng: -117 }
    if (!origin || !destination) throw new functions.https.HttpsError('invalid-argument', 'origin and destination are required.');

    const MAPS_KEY = functions.config().google?.key || null;
    if (!MAPS_KEY) throw new functions.https.HttpsError('internal', 'Google Maps API key not configured.');

    const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${origin.lat},${origin.lng}&destination=${destination.lat},${destination.lng}&key=${MAPS_KEY}`;

    try {
        const resp = await fetch(url);
        const json = await resp.json();
        if (json.status !== 'OK') throw new Error(json.error_message || json.status);

        return {
            polyline: json.routes[0].overview_polyline.points,
            eta: json.routes[0].legs[0].duration.text,
            distance: json.routes[0].legs[0].distance.text
        };
    } catch(e) {
        console.error('Directions API error:', e);
        throw new functions.https.HttpsError('internal', 'Failed to get directions.');
    }
});

// ------ 3) Create Invite Link (callable) ------
exports.createInviteLink = functions.https.onCall(async(data, context) => {
    if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Login required');
    const { tripId, groupId } = data;
    if (!tripId || !groupId) throw new functions.https.HttpsError('invalid-argument', 'tripId and groupId are required.');
    
    // In a real app, you might use Firebase Dynamic Links. Here we just create a simple structure.
    const inviteId = db.collection('invites').doc().id;
    await db.collection('invites').doc(inviteId).set({
        tripId,
        groupId,
        createdBy: context.auth.uid,
        createdAt: admin.firestore.FieldValue.serverTimestamp()
    });

    // The frontend will construct a URL like `https://yourapp.com/join?invite=${inviteId}`
    return { inviteId };
});


// ------ 4) Create Booking (callable) ------
exports.createBooking = functions.https.onCall(async (data, context) => {
    if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Login required');
    const { tripId, bookingType, details } = data;
    if (!tripId || !bookingType || !details) throw new functions.https.HttpsError('invalid-argument', 'Missing booking details.');

    const bookingRef = db.collection('bookings').doc();
    await bookingRef.set({
        userId: context.auth.uid,
        tripId,
        bookingType,
        ...details,
        status: 'Confirmed',
        createdAt: admin.firestore.FieldValue.serverTimestamp()
    });
    
    // Send push notification to user
    const userSnap = await db.collection('users').doc(context.auth.uid).get();
    const user = userSnap.data();
    if(user && user.fcmToken) {
        await sendPushToken(user.fcmToken, 'Booking Confirmed!', `Your ${bookingType} for ${details.providerName || ''} is confirmed.`, { bookingId: bookingRef.id });
    }

    return { success: true, bookingId: bookingRef.id };
});

// ------ 5) On Location Create (firestore trigger) ------
exports.onLocationCreate = functions.firestore.document('/groups/{groupId}/liveLocations/{userId}')
    .onWrite(async (change, context) => {
        const { groupId, userId } = context.params;
        const locationData = change.after.data();
        if (!locationData) return null;

        const groupDoc = await db.collection('groups').doc(groupId).get();
        if (!groupDoc.exists) return null;

        const group = groupDoc.data();
        const members = group.members || [];
        const otherMembers = members.filter(uid => uid !== userId);
        
        if (otherMembers.length === 0) return null;

        // Check distance and notify if a member is nearby
        const locationPromises = otherMembers.map(uid => db.collection('groups').doc(groupId).collection('liveLocations').doc(uid).get());
        const locationsSnap = await Promise.all(locationPromises);

        const notificationPromises = [];

        for (const memberSnap of locationsSnap) {
            if (memberSnap.exists) {
                const memberLoc = memberSnap.data();
                const distance = getDistance(
                    { latitude: locationData.latitude, longitude: locationData.longitude },
                    { latitude: memberLoc.latitude, longitude: memberLoc.longitude }
                );

                // Notify if within 100 meters
                if (distance < 100) {
                    const fromUserSnap = await db.collection('users').doc(userId).get();
                    const toUserSnap = await db.collection('users').doc(memberSnap.id).get();
                    const fromUser = fromUserSnap.data();
                    const toUser = toUserSnap.data();
                    
                    if (toUser && toUser.fcmToken) {
                         const promise = sendPushToken(toUser.fcmToken, 'Friend Nearby!', `${fromUser.name} is right near you!`, { groupId, userId });
                         notificationPromises.push(promise);
                    }
                }
            }
        }
        
        return Promise.all(notificationPromises);
});
