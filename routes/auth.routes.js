const Auth = require("../app/controller/Auth.controller");
const { AuthMiddleware, allowedRoles } = require("../app/middleware/auth");
const router = require("express").Router();

router.post("/login", Auth.login);
router.post("/logout", Auth.logout);
router.get("/me", AuthMiddleware, Auth.me);

router.get("/users", [AuthMiddleware, allowedRoles("admin")], Auth.index);
router.post("/users", [AuthMiddleware, allowedRoles("admin")], Auth.createUser);
router.put("/users/:userId", [AuthMiddleware, allowedRoles("admin")], Auth.edit);
router.delete("/users/:userId", [AuthMiddleware, allowedRoles("admin")], Auth.delete);

module.exports = router;
