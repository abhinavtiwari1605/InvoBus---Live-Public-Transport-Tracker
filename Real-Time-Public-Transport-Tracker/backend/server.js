// server.js
require("dotenv").config();
const express  = require("express");
const http     = require("http");
const { Server } = require("socket.io");
const path     = require("path");
const connectDB = require("./db");

// ── Connect to MongoDB ──
connectDB();

const app    = express();
const server = http.createServer(app);       // wrap express in http server
const io     = new Server(server);           // attach socket.io

// ── Middleware ──
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Serve static frontend files ──
// Your existing passenger frontend (index.html etc.)
app.use(express.static(path.join(__dirname, "../frontend")));

// Driver portal at /driver
app.use("/driver", express.static(path.join(__dirname, "../frontend/driver")));

// ── API Routes ──
app.use("/api/driver", require("./routes/driver"));
app.use("/api/buses",  require("./routes/buses"));
// (More routes will be added in Phase 3 — buses, stops, etc.)

// ── Socket.io ──
require("./socket")(io);

// ── Start Server ──
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`InvoBus server running at http://localhost:${PORT}`);
  console.log(`Driver portal at     http://localhost:${PORT}/driver`);
});