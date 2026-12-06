require("dotenv").config();
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const cookie = require("cookie");
const jwt = require("jsonwebtoken");

const sequelize = require("./model/index");
const routes = require("./routes/routes.routes");
const { Io } = require("./services/socketService");
const { startCronJobs } = require("./services/cronService");
const { ensureSectionUsd } = require("./utils/currencyHelper");
const { notFoundHandler, errorHandler } = require("./app/middleware/errorHandler");

const PORT = process.env.PORT || 7000;
const JWT_KEY = process.env.JWT_KEY;
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:3000";

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: [CLIENT_URL, "http://localhost:5173"],
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  },
});

app.use(
  helmet({
    crossOriginResourcePolicy: false,
  })
);
app.use(
  cors({
    origin: [CLIENT_URL, "http://localhost:5173"],
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  })
);
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());
app.use("/uploads", express.static("uploads"));

io.use((socket, next) => {
  try {
    const cookies = cookie.parse(socket.handshake.headers.cookie || "");
    const token = cookies.token || socket.handshake.auth?.token;
    if (!token) {
      return next(new Error("No Token"));
    }
    const user = jwt.verify(token, JWT_KEY);
    socket.user = user;
    next();
  } catch (err) {
    next(new Error("Unauthorized socket"));
  }
});

Io(io);
app.set("io", io);

routes(app);
app.use(notFoundHandler);
app.use(errorHandler);

(async () => {
  try {
    console.log("Connecting to database...");
    await sequelize.authenticate();
    console.log("Database connection established.");
    await sequelize.sync({ alter: true });
    console.log("Database models synchronized.");

    // Paramedical prices are entered in USD and converted to SDG with Settings.usdPrice
    // (same as cosmetics). Set KEEP_PARAMEDICAL_SDG=true in .env to skip this.
    if (process.env.KEEP_PARAMEDICAL_SDG !== "true") {
      const switched = await ensureSectionUsd("paramedical");
      if (switched) console.log("Paramedical section switched to USD pricing.");
    }

    startCronJobs(io);

    server.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("Failed to start server:", err);
    process.exit(1);
  }
})();
