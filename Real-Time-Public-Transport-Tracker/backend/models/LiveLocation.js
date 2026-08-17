const mongoose = require("mongoose");

const LiveLocationSchema = new mongoose.Schema(
  {
    bus: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Bus",
      required: true,
      unique: true,
    },
    latitude:  { type: Number, required: true },
    longitude: { type: Number, required: true },
    speed:     { type: Number, default: 0 },

    lastPassedStopIndex: { type: Number, default: 0 },

    // "forward" = stops in defined order (stop[0] → stop[last])
    // "reverse" = stops in reverse order (stop[last] → stop[0])
    direction: {
      type: String,
      enum: ["forward", "reverse"],
      default: "forward",
    },

    isActive: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("LiveLocation", LiveLocationSchema);