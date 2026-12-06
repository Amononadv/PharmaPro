const Purchases = require("../app/controller/Purchases.controller");
const { upload } = require("../app/middleware/fileMiddleware");
const { AuthMiddleware, allowedRoles } = require("../app/middleware/auth");
const router = require("express").Router();

router.get("/", AuthMiddleware, Purchases.index);
router.post(
  "/parse-pdf",
  [AuthMiddleware, allowedRoles("admin", "pharmacist"), upload.single("pdf")],
  Purchases.parsePdf
);
router.get("/:id", AuthMiddleware, Purchases.findOne);
router.post(
  "/",
  [AuthMiddleware, allowedRoles("admin", "pharmacist")],
  Purchases.processPurchases
);

module.exports = router;
