const mongoose = require("mongoose");

// A Route defines the ordered list of stops a bus travels through
const RouteSchema = new mongoose.Schema(
  {
    routeName: {
      type: String,
      required: true,
      trim: true,
      // e.g. "Satellite - Railway Station"
    },
    routeNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      // e.g. "101", "42A"
    },
    stops: [
      {
        stop: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Stop",
          required: true,
        },
        // Order of this stop in the route (0 = first stop)
        order: {
          type: Number,
          required: true,
        },
        // Estimated minutes from first stop to this stop
        estimatedMinutesFromStart: {
          type: Number,
          default: 0,
        },
      },
    ],
    // Total distance of the route in km
    totalDistanceKm: {
      type: Number,
      default: 0,
    },
    // Is this route currently active?
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Route", RouteSchema);