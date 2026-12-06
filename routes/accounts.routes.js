const Accounts = require("../app/controller/Accounts.controller");
const { AuthMiddleware, allowedRoles } = require("../app/middleware/auth");
const router = require("express").Router();

router.get("/suppliers", AuthMiddleware, Accounts.getSuppliers);
router.get("/suppliers/:id", AuthMiddleware, Accounts.getSupplierDetails);
router.post(
  "/suppliers",
  [AuthMiddleware, allowedRoles("admin", "pharmacist")],
  Accounts.createSupplier
);
router.post(
  "/suppliers/:id/pay",
  [AuthMiddleware, allowedRoles("admin", "pharmacist")],
  Accounts.recordPayment
);

module.exports = router;
