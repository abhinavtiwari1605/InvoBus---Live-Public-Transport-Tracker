const mongoose = require("mongoose");

// A Stop is a physical bus stop location in the city
const StopSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      // e.g. "Satellite Bus Stand", "Railway Station", "City Mall"
    },
    location: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point",
      },
      coordinates: {
        type: [Number], // [longitude, latitude]  <-- GeoJSON order
        required: true,
      },
    },
    // Human-readable address for display
    address: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

// Enable geo-queries (needed for future "nearest stop" feature)
StopSchema.index({ location: "2dsphere" });

module.exports = mongoose.model("Stop", StopSchema);