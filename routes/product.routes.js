const Product = require("../app/controller/Product.controller");
const { upload } = require("../app/middleware/fileMiddleware");
const { AuthMiddleware, allowedRoles } = require("../app/middleware/auth");
const router = require("express").Router();

router.get("/", AuthMiddleware, Product.getAll);
router.get("/barcode/:barcode", AuthMiddleware, Product.findByBarcode);
router.get("/:productId", AuthMiddleware, Product.findOne);

router.post(
  "/",
  [AuthMiddleware, allowedRoles("admin", "pharmacist"), upload.single("image")],
  Product.createProduct
);
router.post(
  "/bulk",
  [AuthMiddleware, allowedRoles("admin", "pharmacist")],
  Product.bulkCreate
);
router.put(
  "/:productId",
  [AuthMiddleware, allowedRoles("admin", "pharmacist"), upload.single("image")],
  Product.updateProduct
);
router.delete(
  "/:productId",
  [AuthMiddleware, allowedRoles("admin", "pharmacist")],
  Product.deleteProduct
);

module.exports = router;
