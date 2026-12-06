const OrderItem = require("../app/controller/OrderItems.controller");

const OrderItemsRoute = require("express").Router();

OrderItemsRoute.get("/get/all", OrderItem.getAllItem);
OrderItemsRoute.get("/get/:itemId", OrderItem.findItem);

OrderItemsRoute.post("/create", OrderItem.createItem);
OrderItemsRoute.put("/update/qt/:itemId", OrderItem.updateItemQuantity);
OrderItemsRoute.delete("/delete/:itemId", OrderItem.removeItem);

module.exports = OrderItem;
