const Reports = require("../app/controller/Reports.controller");
const { AuthMiddleware, requirePermission } = require("../app/middleware/auth");
const router = require("express").Router();

router.get("/sales", [AuthMiddleware, requirePermission("reports")], Reports.salesReport);
router.get(
  "/section/:sectionName",
  [AuthMiddleware, requirePermission("reports")],
  Reports.sectionReport
);
router.get(
  "/top-products",
  [AuthMiddleware, requirePermission("reports")],
  Reports.topProductsReport
);
router.get(
  "/purchases",
  [AuthMiddleware, requirePermission("reports")],
  Reports.purchasesReport
);

module.exports = router;
