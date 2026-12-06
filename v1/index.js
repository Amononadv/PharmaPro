const express = require("express");
const routes = require("./routes/routes.routes");
const http = require("http");
const { Server } = require("socket.io");
require("dotenv").config();
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const sequelize = require("./model/index");
const cookie = require("cookie");
const jwt = require("jsonwebtoken");

const PORT = process.env.PORT || 7000;
const JWT_KEY = process.env.JWT_KEY;
(async () => {
  try {
    console.log("db start it...");
    sequelize.authenticate();
    console.log("connection has been stablish now...");
    sequelize.sync();
  } catch (err) {
    console.log(err);
  }
})();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  },
});
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static("uploads"));
app.use(express.json());
app.use(cookieParser());
/*app.use(
  /*helmet({
    crossOriginResourcePolicy: false,
  })
);*/
app.use(
  cors({
    origin: ["http://localhost:3000"],
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  })
);

io.use((socket, next) => {
  try {
    const cookies = cookie.parse(socket.handshake.headers.cookie || "");
    // console.log("cookie is exclude", cookie);
    const token = cookies.token;
    // console.log("socket token", token);
    if (!token) {
      return next(new Error("No Token"));
    }
    const user = jwt.verify(token, JWT_KEY);
    socket.user = user;
    next();
  } catch (err) {
    console.log(err);
    next(new Error("Unauthorized socket"));
  }
});
const { Io } = require("./services/socketService");
const Order = require("./app/controller/Orders.controller");
const Orders = require("./model/orders");
const { where, Op } = require("sequelize");

Io(io);

//cron jop that run every minutes
setInterval(async () => {
  const tenMinAgo = new Date(Date.now() - 10 * 60 * 1000);

  console.log("tenMinAgo(JS):", tenMinAgo.toISOString());

  const toDelay = await Orders.findAll({
    where: {
      status: { [Op.in]: ["NEW", "IN_PROGRESS"] },
      createdAt: { [Op.lt]: tenMinAgo },
    },
    attributes: ["id"],
  });

  const ids = toDelay.map((o) => o.id);
  console.log("this is ides", ids);
  if (toDelay.length === 0) return;
  const [count] = await Orders.update(
    { status: "DELAYED" },
    {
      where: {
        id: { [Op.in]: ids },
      },
    }
  );
  if (count > 0) {
    console.log(`Marked ${count} order(s) as Delayed`);
    io.emit("orders-delayed", { orderIds: ids });
  }
}, 60 * 1000);

app.set("io", io);

routes(app);

server.listen(PORT, () =>
  console.log(`server start at: http://localhost:${PORT}`)
);
