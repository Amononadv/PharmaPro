const CategoryController = require("../app/controller/Category.controller");
const { AuthMiddleware, allowedRoles } = require("../app/middleware/auth");
const router = require("express").Router();

router.get("/", AuthMiddleware, CategoryController.getAll);
router.post("/", [AuthMiddleware, allowedRoles("admin", "pharmacist")], CategoryController.create);
router.put("/:id", [AuthMiddleware, allowedRoles("admin", "pharmacist")], CategoryController.update);
router.delete("/:id", [AuthMiddleware, allowedRoles("admin")], CategoryController.delete);

module.exports = router;
