const mongoose = require("mongoose");

// A Bus is a physical vehicle assigned to a route
const BusSchema = new mongoose.Schema(
  {
    busNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      // e.g. "GJ01AB1234"
    },
    // The route this bus operates on
    route: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Route",
      required: true,
    },
    driver: {
      name: {
        type: String,
        required: true,
        trim: true,
      },
      phone: {
        type: String,
        trim: true,
      },
      // Simple PIN for driver portal login (no full auth needed for now)
      pin: {
        type: String,
        required: true,
      },
    },
    // Is the bus currently on a trip?
    isOnTrip: {
      type: Boolean,
      default: false,
    },
    // Is the bus active in the system?
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Bus", BusSchema);