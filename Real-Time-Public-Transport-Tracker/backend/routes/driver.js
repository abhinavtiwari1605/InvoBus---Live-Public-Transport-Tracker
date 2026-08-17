// routes/driver.js
// API routes for the driver portal

const express = require("express");
const router  = express.Router();
const Bus     = require("../models/Bus");
require("../models/Route");
// ─────────────────────────────────────────────
// POST /api/driver/verify
// Driver enters busNumber + PIN to authenticate
// ─────────────────────────────────────────────
router.post("/verify", async (req, res) => {
  const { busNumber, pin } = req.body;

  if (!busNumber || !pin) {
    return res.status(400).json({ message: "Bus number and PIN are required." });
  }

  try {
    // Find bus and populate route info
    const bus = await Bus.findOne({ busNumber: busNumber.toUpperCase() })
      .populate("route", "routeName routeNumber stops");

    if (!bus) {
      return res.status(404).json({ message: "Bus not found. Check your bus number." });
    }

    if (!bus.isActive) {
      return res.status(403).json({ message: "This bus is not active in the system." });
    }

    if (bus.driver.pin !== pin) {
      return res.status(401).json({ message: "Incorrect PIN. Please try again." });
    }

    // Return bus data (never send PIN back to client)
    return res.json({
      bus: {
        _id:      bus._id,
        busNumber: bus.busNumber,
        isOnTrip: bus.isOnTrip,
        driver: {
          name:  bus.driver.name,
          phone: bus.driver.phone,
          // PIN intentionally omitted
        },
        route: {
          _id:        bus.route._id,
          routeName:  bus.route.routeName,
          routeNumber: bus.route.routeNumber,
        },
      },
    });

  } catch (err) {
    console.error("Driver verify error:", err);
    return res.status(500).json({ message: "Server error. Please try again." });
  }
});

module.exports = router;