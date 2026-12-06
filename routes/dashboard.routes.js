const Dashboard = require("../app/controller/index.controller");
const { AuthMiddleware } = require("../app/middleware/auth");
const router = require("express").Router();

router.get("/summary", AuthMiddleware, Dashboard.getSummary);
router.get("/today-profits", AuthMiddleware, Dashboard.getTodayProfits);
router.get("/top-sales", AuthMiddleware, Dashboard.getTopSales);
router.get("/expired", AuthMiddleware, Dashboard.getExpiredProducts);
router.get("/low-stock", AuthMiddleware, Dashboard.getLowProductStock);

module.exports = router;
