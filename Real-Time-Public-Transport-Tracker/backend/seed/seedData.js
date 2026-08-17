// seed/seedData.js
// Run: node seed/seedData.js

require("dotenv").config({ path: "../.env" });
const mongoose  = require("mongoose");
const connectDB = require("../db");

const Stop         = require("../models/Stop");
const Route        = require("../models/Route");
const Bus          = require("../models/Bus");
const LiveLocation = require("../models/LiveLocation");

const seed = async () => {
  await connectDB();

  await Stop.deleteMany();
  await Route.deleteMany();
  await Bus.deleteMany();
  await LiveLocation.deleteMany();
  console.log("🗑️  Cleared old data");

  // ─────────────────────────────────────────────
  // 1. REAL BAREILLY STOPS
  // Coordinates from Google Maps
  // ─────────────────────────────────────────────
  const stops = await Stop.insertMany([
    {
      name: "Old Bus Stand",
      address: "Civil Lines, Bareilly",
      location: { type: "Point", coordinates: [79.41934568021874, 28.358077349785873] },
    },
    {
      name: "Kutubkhana Chauraha",
      address: "Kutubkhana, Bareilly",
      location: { type: "Point", coordinates: [79.41538215105824, 28.364088799427506] },
    },
    {
      name: "Bareilly Junction",
      address: "Railway Station, Bareilly",
      location: { type: "Point", coordinates: [79.4114641817163, 28.33719999718581] },
    },
    {
      name: "Sadar Cantt",
      address: "Sadar Cantonment, Bareilly",
      location: { type: "Point", coordinates: [79.43753453954102, 28.321508219859663] },
    },
    {
      name: "Satellite Bus Stand",
      address: "Satellite, Bareilly",
      location: { type: "Point", coordinates: [79.43915249832583, 28.350717907454722] },
    },
    {
      name: "Jhumka Chauraha",
      address: "Parsakhera, Bareilly",
      location: { type: "Point", coordinates: [79.34473559600062, 28.4379350155785] },
    },
    {
      name: "Nawabganj",
      address: "Nawabganj, Bareilly",
      location: { type: "Point", coordinates: [79.63436051743594, 28.537770845683173] },
    },
    {
      name: "Chowki Chauraha",
      address: "Civil Lines, Bareilly",
      location: { type: "Point", coordinates: [79.42017931012576, 28.348508571071083] },
    },
    {
      name: "Phoenix United Mall",
      address: "Pilibhit Bypass Road, Bareilly",
      location: { type: "Point", coordinates: [79.4560673702062, 28.39472042800259] },
    },
  ]);

  // Helper: find stop by name
  const s = (name) => stops.find((st) => st.name === name);

  console.log(`✅ Created ${stops.length} Bareilly stops`);

  // ─────────────────────────────────────────────
  // 2. ROUTES
  // Each route has forward stops defined in order.
  // Reverse direction is handled by the app logic —
  // no separate route needed in DB.
  // ─────────────────────────────────────────────

  // ROUTE 101: Old Bus Stand → Kutubkhana → Railway Station → Sadar Cantt
  const route101 = await Route.create({
    routeName:       "Old Bus Stand - Sadar Cantt",
    routeNumber:     "101",
    totalDistanceKm: 6.2,
    stops: [
      { stop: s("Old Bus Stand")._id,       order: 0, estimatedMinutesFromStart: 0  },
      { stop: s("Kutubkhana Chauraha")._id, order: 1, estimatedMinutesFromStart: 5  },
      { stop: s("Bareilly Junction")._id,   order: 2, estimatedMinutesFromStart: 15 },
      { stop: s("Sadar Cantt")._id,         order: 3, estimatedMinutesFromStart: 25 },
    ],
  });

  // ROUTE 102: Satellite Bus Stand → Chowki Chauraha → Old Bus Stand → Kutubkhana
  const route102 = await Route.create({
    routeName:       "Satellite Bus Stand - Kutubkhana",
    routeNumber:     "102",
    totalDistanceKm: 4.8,
    stops: [
      { stop: s("Satellite Bus Stand")._id, order: 0, estimatedMinutesFromStart: 0  },
      { stop: s("Chowki Chauraha")._id,     order: 1, estimatedMinutesFromStart: 6  },
      { stop: s("Old Bus Stand")._id,       order: 2, estimatedMinutesFromStart: 12 },
      { stop: s("Kutubkhana Chauraha")._id, order: 3, estimatedMinutesFromStart: 18 },
    ],
  });

  // ROUTE 103: Old Bus Stand → Chowki Chauraha → Satellite Bus Stand → Phoenix Mall
  const route103 = await Route.create({
    routeName:       "Old Bus Stand - Phoenix Mall",
    routeNumber:     "103",
    totalDistanceKm: 8.5,
    stops: [
      { stop: s("Old Bus Stand")._id,       order: 0, estimatedMinutesFromStart: 0  },
      { stop: s("Chowki Chauraha")._id,     order: 1, estimatedMinutesFromStart: 5  },
      { stop: s("Satellite Bus Stand")._id, order: 2, estimatedMinutesFromStart: 12 },
      { stop: s("Phoenix United Mall")._id, order: 3, estimatedMinutesFromStart: 22 },
    ],
  });

  console.log("✅ Created 3 routes (each supports both directions)");

  // ─────────────────────────────────────────────
  // 3. BUSES
  // ─────────────────────────────────────────────
  const buses = await Bus.insertMany([
    // Route 101 buses
    { busNumber: "UP25BT0101", route: route101._id, isActive: true,
      driver: { name: "Ramesh Kumar",  phone: "9876500001", pin: "1111" } },
    { busNumber: "UP25BT0102", route: route101._id, isActive: true,
      driver: { name: "Suresh Singh",  phone: "9876500002", pin: "2222" } },

    // Route 102 buses
    { busNumber: "UP25BT0201", route: route102._id, isActive: true,
      driver: { name: "Mahesh Yadav",  phone: "9876500003", pin: "3333" } },
    { busNumber: "UP25BT0202", route: route102._id, isActive: true,
      driver: { name: "Dinesh Gupta",  phone: "9876500004", pin: "4444" } },

    // Route 103 buses
    { busNumber: "UP25BT0301", route: route103._id, isActive: true,
      driver: { name: "Naresh Sharma", phone: "9876500005", pin: "5555" } },
    { busNumber: "UP25BT0302", route: route103._id, isActive: true,
      driver: { name: "Umesh Verma",   phone: "9876500006", pin: "6666" } },
  ]);

  console.log(`✅ Created ${buses.length} buses`);

  // ─────────────────────────────────────────────
  // 4. LIVE LOCATION RECORDS (initial, inactive)
  // ─────────────────────────────────────────────
  await LiveLocation.insertMany(
    buses.map((bus, i) => ({
      bus:       bus._id,
      latitude:  stops[i % stops.length].location.coordinates[1],
      longitude: stops[i % stops.length].location.coordinates[0],
      speed:     0,
      lastPassedStopIndex: 0,
      direction: "forward",
      isActive:  false,
    }))
  );

  console.log("✅ Created live location records for all buses");
  console.log("\n🎉 Bareilly seed data loaded successfully!");
  console.log("─────────────────────────────────────────────");
  console.log("Route 101: Old Bus Stand → Kutubkhana → Railway Station → Sadar Cantt");
  console.log("Route 102: Satellite Bus Stand → Chowki Chauraha → Old Bus Stand → Kutubkhana");
  console.log("Route 103: Old Bus Stand → Chowki Chauraha → Satellite Bus Stand → Phoenix Mall");
  console.log("─────────────────────────────────────────────");
  console.log("Bus Credentials:");
  console.log("  UP25BT0101 / PIN: 1111  (Route 101)");
  console.log("  UP25BT0102 / PIN: 2222  (Route 101)");
  console.log("  UP25BT0201 / PIN: 3333  (Route 102)");
  console.log("  UP25BT0202 / PIN: 4444  (Route 102)");
  console.log("  UP25BT0301 / PIN: 5555  (Route 103)");
  console.log("  UP25BT0302 / PIN: 6666  (Route 103)");
  console.log("─────────────────────────────────────────────");

  mongoose.disconnect();
};

seed().catch((err) => {
  console.error("❌ Seed failed:", err);
  mongoose.disconnect();
});