// routes/buses.js — REPLACE your existing file with this
const express      = require("express");
const router       = express.Router();
const Bus          = require("../models/Bus");
const Route        = require("../models/Route");
const Stop         = require("../models/Stop");
const LiveLocation = require("../models/LiveLocation");
const { calculateETA } = require("../utils/eta");

// ─────────────────────────────────────────────
// GET /api/buses?from=StopName&to=StopName
// Supports BOTH directions on same route
// ─────────────────────────────────────────────
router.get("/", async (req, res) => {
  const { from, to } = req.query;

  if (!from || !to) {
    return res.status(400).json({ message: "Please provide both 'from' and 'to' stop names." });
  }

  try {
    const fromStop = await Stop.findOne({ name: new RegExp(`^${from}$`, "i") });
    const toStop   = await Stop.findOne({ name: new RegExp(`^${to}$`, "i") });

    if (!fromStop) return res.status(404).json({ message: `Stop "${from}" not found.` });
    if (!toStop)   return res.status(404).json({ message: `Stop "${to}" not found.` });

    // Find all routes containing BOTH stops
    const routes = await Route.find({
      isActive: true,
      "stops.stop": { $all: [fromStop._id, toStop._id] },
    }).populate("stops.stop", "name location");

    if (routes.length === 0) {
      return res.json({ buses: [], message: "No buses found for this route." });
    }

    // For each route, determine if from→to is forward or reverse
    const validRoutes = [];

    routes.forEach((route) => {
      const fromIndex = route.stops.findIndex(
        (s) => s.stop._id.toString() === fromStop._id.toString()
      );
      const toIndex = route.stops.findIndex(
        (s) => s.stop._id.toString() === toStop._id.toString()
      );

      if (fromIndex < toIndex) {
        // Forward direction: from comes before to in defined order
        validRoutes.push({ route, neededDirection: "forward" });
      } else if (fromIndex > toIndex) {
        // Reverse direction: from comes after to in defined order
        validRoutes.push({ route, neededDirection: "reverse" });
      }
      // fromIndex === toIndex means same stop, skip
    });

    if (validRoutes.length === 0) {
      return res.json({ buses: [], message: "No buses found for this route." });
    }

    // Find buses on valid routes AND travelling in the correct direction
    const result = [];

    for (const { route, neededDirection } of validRoutes) {
      const buses = await Bus.find({ route: route._id, isActive: true });

      for (const bus of buses) {
        const live = await LiveLocation.findOne({ bus: bus._id });

        // If bus is on a trip, only include if direction matches
        // If bus is not on a trip, include it (direction unknown yet)
        const directionMatch =
          !live ||
          !live.isActive ||
          live.direction === neededDirection;

        if (directionMatch) {
          result.push({
            _id:       bus._id,
            busNumber: bus.busNumber,
            route: {
              _id:         route._id,
              routeName:   route.routeName,
              routeNumber: route.routeNumber,
            },
            neededDirection,
            isOnTrip:  bus.isOnTrip,
            isLive:    live ? live.isActive : false,
            direction: live ? live.direction : null,
            lastSeen:  live ? live.updatedAt : null,
          });
        }
      }
    }

    return res.json({ buses: result, from: fromStop.name, to: toStop.name });

  } catch (err) {
    console.error("GET /api/buses error:", err);
    return res.status(500).json({ message: "Server error." });
  }
});

// ─────────────────────────────────────────────
// GET /api/buses/stops/all
// Returns all stops for autocomplete
// ─────────────────────────────────────────────
router.get("/stops/all", async (req, res) => {
  try {
    const stops = await Stop.find({}, "name address location").sort({ name: 1 });
    return res.json({ stops });
  } catch (err) {
    return res.status(500).json({ message: "Server error." });
  }
});

// ─────────────────────────────────────────────
// GET /api/buses/:id/stops
// Returns ordered stop list — respects direction
// ─────────────────────────────────────────────
router.get("/:id/stops", async (req, res) => {
  try {
    const bus = await Bus.findById(req.params.id).populate({
      path: "route",
      populate: { path: "stops.stop", model: "Stop", select: "name location address" },
    });

    if (!bus) return res.status(404).json({ message: "Bus not found." });

    // Get current direction from live location
    const live = await LiveLocation.findOne({ bus: bus._id });
    const direction = live ? live.direction : "forward";

    // Sort stops by order
    let stops = bus.route.stops
      .sort((a, b) => a.order - b.order)
      .map((s) => ({
        order:    s.order,
        name:     s.stop.name,
        address:  s.stop.address,
        location: s.stop.location,
        estimatedMinutesFromStart: s.estimatedMinutesFromStart,
        stopId:   s.stop._id,
      }));

    // Reverse the array if bus is going in reverse direction
    if (direction === "reverse") {
      stops = stops.reverse().map((s, i) => ({ ...s, order: i }));
    }

    return res.json({
      busNumber:   bus.busNumber,
      routeName:   bus.route.routeName,
      routeNumber: bus.route.routeNumber,
      direction,
      stops,
    });

  } catch (err) {
    console.error("GET /api/buses/:id/stops error:", err);
    return res.status(500).json({ message: "Server error." });
  }
});

// ─────────────────────────────────────────────
// GET /api/buses/:id/location
// ─────────────────────────────────────────────
router.get("/:id/location", async (req, res) => {
  try {
    const live = await LiveLocation.findOne({ bus: req.params.id });
    if (!live) return res.status(404).json({ message: "No location data for this bus." });

    const bus = await Bus.findById(req.params.id).select("busNumber isOnTrip");

    return res.json({
      busId:     req.params.id,
      busNumber: bus?.busNumber,
      isOnTrip:  bus?.isOnTrip,
      isActive:  live.isActive,
      latitude:  live.latitude,
      longitude: live.longitude,
      speed:     live.speed,
      direction: live.direction,
      lastPassedStopIndex: live.lastPassedStopIndex,
      updatedAt: live.updatedAt,
    });

  } catch (err) {
    return res.status(500).json({ message: "Server error." });
  }
});

// ─────────────────────────────────────────────
// GET /api/buses/:id/eta
// ─────────────────────────────────────────────
router.get("/:id/eta", async (req, res) => {
  try {
    const live = await LiveLocation.findOne({ bus: req.params.id });
    if (!live) return res.status(404).json({ message: "No live location data." });

    const bus = await Bus.findById(req.params.id).populate({
      path: "route",
      populate: { path: "stops.stop", model: "Stop", select: "name location" },
    });
    if (!bus) return res.status(404).json({ message: "Bus not found." });

    let sortedStops = bus.route.stops.sort((a, b) => a.order - b.order);
    if (live.direction === "reverse") sortedStops = sortedStops.reverse();

    const etaList = calculateETA(
      sortedStops, live.latitude, live.longitude,
      live.speed, live.lastPassedStopIndex
    );

    return res.json({
      busId: bus._id, busNumber: bus.busNumber,
      isActive: live.isActive, isOnTrip: bus.isOnTrip,
      direction: live.direction,
      currentLocation: { latitude: live.latitude, longitude: live.longitude, speed: live.speed },
      lastPassedStopIndex: live.lastPassedStopIndex,
      stops: etaList, updatedAt: live.updatedAt,
    });

  } catch (err) {
    return res.status(500).json({ message: "Server error." });
  }
});

module.exports = router;