const sequelize = require("../../model");
const Products = require("../../model/products");
const PurchaseItems = require("../../model/purchaseItems");
const Purchases = require("../../model/purchese");
const Supplier = require("../../model/supplier");

class Purchase {
  static async index(req, res) {
    try {
      const purchases = await Purchases.findAll({
        order: ["DSEC"],
        include: [{ model: Products, attributes: { exclude: ["parcode"] } }],
      });
    } catch (err) {
      console.log(err);
    }
  }
  static async ProcessPurchases(req, res) {
    const {
      supplier,
      invoiceNumber,
      totalAmount,
      paidAmount,
      status,
      purchaseItems,
    } = req.body;
    const t = await sequelize.transaction();
    try {
      const purchase = await Purchases.create(
        {
          invoiceNumber,
          totalAmount,
          paidAmount,
          userId: req.user.id,
        },
        { transaction: t }
      );

      const supplier = await Supplier.create(
        {
          name: supplier.name,
          phone: null,
        },
        { transaction: t }
      );

      if (purchaseItems) {
        await PurchaseItems.bulkCreate(
          purchaseItems.map((item) => ({
            quantity: item.quantity,
            unitType: item.unitType,
            unitCost: item.unitCost,
            subTotal: item.subTotal,
            purchaseId: item.purchaseId,
            supplierId: supplier.id,
            productsId: item.products.id,
          })),
          { transaction: t }
        );
      }

      t.commit();
      return res
        .status(200)
        .json({ message: "successfully process Purchases" });
    } catch (err) {
      console.log(err);
      t.rollback();
    }
  }
}
