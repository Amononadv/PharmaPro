const Table = require("../app/controller/Table.controller");

const tableRoute = require("express").Router();

tableRoute.get("/get/all", Table.getAllTable);
tableRoute.get("/find/:tableId", Table.findTable);

tableRoute.post("/create", Table.addTable);
tableRoute.put("/update/:tableId", Table.updateTable);
tableRoute.delete("/delete/:tableId", Table.deleteTable);

module.exports = tableRoute;
