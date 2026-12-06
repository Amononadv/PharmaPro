const SectionController = require("../app/controller/Section.controller");
const { AuthMiddleware, allowedRoles } = require("../app/middleware/auth");
const router = require("express").Router();

router.get("/", AuthMiddleware, SectionController.getAll);
router.post("/", [AuthMiddleware, allowedRoles("admin")], SectionController.create);
router.put("/:id", [AuthMiddleware, allowedRoles("admin")], SectionController.update);
router.delete("/:id", [AuthMiddleware, allowedRoles("admin")], SectionController.delete);

module.exports = router;
