const Product = require("../app/controller/Product.controller");
const multer = require("multer");
const { storage, fileFilter } = require("../app/middleware/fileMiddleware");
const { AuthMiddleware } = require("../app/middleware/auth");

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});
const productRoute = require("express").Router();

productRoute.get("/get/all", Product.getAll);
productRoute.get("/get/:productId", Product.findOne);

productRoute.post(
  "/create/:categoryId",
  [upload.single("image"), AuthMiddleware],
  Product.createProduct
);
productRoute.put("/update/:productId", Product.updateProduct);
productRoute.delete("/delete/:productId", Product.deleteProduct);

module.exports = productRoute;
