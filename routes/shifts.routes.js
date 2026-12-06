const Shifts = require("../app/controller/Shifts.controller");
const { AuthMiddleware } = require("../app/middleware/auth");
const router = require("express").Router();

router.get("/", AuthMiddleware, Shifts.getAll);
router.get("/current", AuthMiddleware, Shifts.getCurrent);
router.post("/start", AuthMiddleware, Shifts.startShift);
router.post("/end", AuthMiddleware, Shifts.endShift);

module.exports = router;
