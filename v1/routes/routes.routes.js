const Auth = require("../app/controller/auth.controller");
const Category = require("../app/controller/Categories.controller");
const { AuthMiddleware, allowedRoles } = require("../app/middleware/auth");
const OrderRoute = require("./order.routes");
const OrderItem = require("./orderItems.route");
const productRoute = require("./product.routes");
const tableRoute = require("./table.routes");

module.exports = (app) => {
  const route = require("express").Router();

  route.get("/api/me", AuthMiddleware, (req, res) => {
    console.log(req.user);
    res.status(200).json(req.user);
  });
  route.get(
    "/api/auth/get/users",
    [AuthMiddleware, allowedRoles("ADMIN")],
    Auth.index
  );
  //Authantication Routes
  route.post("/api/auth/login", Auth.login);
  route.post("/api/auth/create/user", Auth.sigin);
  // route.put('/api/auth/edit/user/:userId',auth)
  //categories Routes
  route.get("/api/category/all", AuthMiddleware, Category.getAll);
  //route.get("/api/category/:id", Category.findOne);

  route.post("/api/category/create", AuthMiddleware, Category.createCategory);
  route.put("/api/category/update/:id", Category.updateCategory);
  route.delete("/api/category/delete/:id", Category.deleteCategory);

  //Orders Routes
  app.use(route);
  app.use("/api/order/item", OrderItem);
  app.use("/api/table", tableRoute);
  app.use("/api/order", OrderRoute);
  app.use("/api/product", productRoute);
};
