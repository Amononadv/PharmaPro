const Order = require("../app/controller/Orders.controller");
const { AuthMiddleware, allowedRoles } = require("../app/middleware/auth");

const OrderRoute = require("express").Router();

OrderRoute.get("/active/:role", AuthMiddleware, Order.getActiveOrders);
OrderRoute.get(
  "/get/spacial/order/:tableId",
  AuthMiddleware,
  Order.getSpacialOrder
);
OrderRoute.post(
  "/create",
  [AuthMiddleware, allowedRoles("WAITER", "ADMIN")],
  Order.createOrder
);
OrderRoute.put(
  "/update/status/:orderId",
  AuthMiddleware,
  Order.updateOrderStatus
);
OrderRoute.put("/update/:orderId", AuthMiddleware, Order.updateOrder);
OrderRoute.delete("/delete/:orderId", AuthMiddleware, Order.deleteOrder);

module.exports = OrderRoute;
