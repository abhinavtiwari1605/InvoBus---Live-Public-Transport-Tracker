// socket/index.js — REPLACE your existing file with this
// Added ETA calculation on every driver:location event

const LiveLocation = require("../models/LiveLocation");
const Bus          = require("../models/Bus");
const Stop         = require("../models/Stop");
const { calculateETA, getDistanceKm } = require("../utils/eta");

const STOP_RADIUS_KM = 0.15; // 150 meters — bus is "at" a stop within this radius

module.exports = function initSocket(io) {

  io.on("connection", (socket) => {
    console.log(`Connected: ${socket.id}`);

    // ─────────────────────────────────────────
    // DRIVER STARTS TRIP
    // ─────────────────────────────────────────
    socket.on("driver:startTrip", async ({ busId }) => {
      try {
        await Bus.findByIdAndUpdate(busId, { isOnTrip: true });
        await LiveLocation.findOneAndUpdate(
          { bus: busId },
          { isActive: true },
          { upsert: true, returnDocument: "after" }
        );

        socket.join(`bus:${busId}`);
        socket.busId = busId;

        console.log(`Trip started: ${busId}`);
        socket.emit("location:ack", { status: "trip_started", busId });

      } catch (err) {
        console.error("startTrip error:", err);
        socket.emit("error:msg", "Could not start trip.");
      }
    });

    // ─────────────────────────────────────────
    // DRIVER SENDS GPS — with ETA calculation
    // ─────────────────────────────────────────
    socket.on("driver:location", async ({ busId, latitude, longitude, speed }) => {
      try {
        // 1. Get bus with populated route + stops
        const bus = await Bus.findById(busId).populate({
          path: "route",
          populate: {
            path: "stops.stop",
            model: "Stop",
            select: "name location",
          },
        });

        if (!bus) return;

        const sortedStops = bus.route.stops.sort((a, b) => a.order - b.order);

        // 2. Detect which stop the bus is nearest to / has passed
        let lastPassedIndex = 0;
        let nearestDist     = Infinity;

        sortedStops.forEach((s, i) => {
          const [sLng, sLat] = s.stop.location.coordinates;
          const dist = getDistanceKm(latitude, longitude, sLat, sLng);

          // If bus is within stop radius, mark it as passed
          if (dist <= STOP_RADIUS_KM) {
            lastPassedIndex = i;
            nearestDist     = dist;
          } else if (dist < nearestDist && i <= lastPassedIndex + 1) {
            // Moving towards next stop
            nearestDist = dist;
          }
        });

        // 3. Save to MongoDB
        await LiveLocation.findOneAndUpdate(
          { bus: busId },
          {
            latitude,
            longitude,
            speed,
            isActive: true,
            lastPassedStopIndex: lastPassedIndex,
            updatedAt: new Date(),
          },
          { upsert: true, returnDocument: "after" }
        );

        // 4. Calculate ETA for all stops
        const etaList = calculateETA(
          sortedStops,
          latitude,
          longitude,
          speed,
          lastPassedIndex
        );

        // 5. Broadcast to all passengers watching this bus
        io.to(`bus:${busId}`).emit("bus:locationUpdate", {
          busId,
          latitude,
          longitude,
          speed,
          lastPassedStopIndex: lastPassedIndex,
          eta: etaList,          // ← ETA included in every update
          timestamp: Date.now(),
        });

        socket.emit("location:ack", { status: "ok", latitude, longitude });

      } catch (err) {
        console.error("driver:location error:", err);
      }
    });

    // ─────────────────────────────────────────
    // DRIVER ENDS TRIP
    // ─────────────────────────────────────────
    socket.on("driver:endTrip", async ({ busId }) => {
      try {
        await Bus.findByIdAndUpdate(busId, { isOnTrip: false });
        await LiveLocation.findOneAndUpdate(
          { bus: busId },
          { isActive: false }
        );

        socket.leave(`bus:${busId}`);
        socket.busId = null;

        console.log(`Trip ended: ${busId}`);
        io.to(`bus:${busId}`).emit("bus:tripEnded", { busId });

      } catch (err) {
        console.error("endTrip error:", err);
      }
    });

    // ─────────────────────────────────────────
    // PASSENGER WATCHES BUS
    // ─────────────────────────────────────────
    socket.on("passenger:watchBus", ({ busId }) => {
      socket.join(`bus:${busId}`);
      console.log(`👤 Passenger watching: ${busId}`);
    });

    socket.on("passenger:unwatchBus", ({ busId }) => {
      socket.leave(`bus:${busId}`);
    });

    // ─────────────────────────────────────────
    // CLEANUP ON DISCONNECT
    // ─────────────────────────────────────────
    socket.on("disconnect", async () => {
      console.log(`🔌 Disconnected: ${socket.id}`);
      if (socket.busId) {
        try {
          await Bus.findByIdAndUpdate(socket.busId, { isOnTrip: false });
          await LiveLocation.findOneAndUpdate(
            { bus: socket.busId },
            { isActive: false }
          );
          io.to(`bus:${socket.busId}`).emit("bus:tripEnded", { busId: socket.busId });
        } catch (err) {
          console.error("disconnect cleanup error:", err);
        }
      }
    });
  });
};