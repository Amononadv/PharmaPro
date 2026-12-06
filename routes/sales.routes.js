const Sales = require("../app/controller/Selles.controller");
const { AuthMiddleware } = require("../app/middleware/auth");
const router = require("express").Router();

router.get("/products", AuthMiddleware, Sales.index);
router.get("/invoices", AuthMiddleware, Sales.getInvoices);
router.get("/invoices/:id", AuthMiddleware, Sales.getInvoiceById);
router.post("/invoices", AuthMiddleware, Sales.processInvoice);

module.exports = router;
