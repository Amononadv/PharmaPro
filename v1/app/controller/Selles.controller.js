const sequelize = require("../../model");
const Invoice = require("../../model/invoice");
const InvoiceItems = require("../../model/invoiceItems");
const Products = require("../../model/products");

class Salles {
  static async index(req, res) {
    try {
      const products = await Products.findAll({
        attributes: ["id", "expriy", "manufactory", "name", "quantity"],
      });
      return res.status(200).json(products);
    } catch (err) {
      console.log(err);
      res.status(500).json({ err: err.message });
    }
  }
  static async processInvoice(req, res) {
    const { t } = sequelize.transaction();
    try {
      const { salleType, bankType, discount, totalAmount, processId, items } =
        req.body;

      const invoice = await Invoice.create(
        {
          salleType,
          bankType,
          discount,
          totalAmount,
          processId,
          shiftId: req.user?.shiftId,
        },
        { transaction: t }
      );
      if (items) {
        await InvoiceItems.bulkCreate(
          items.map((item) => ({
            quantity: item.quantity,
            productId: item.productId,
            subtotal: item.subtotal,
            unitPrice: item.unitPrice,
            invoiceId: invoice.id,
            userId: req.user.id,
          })),
          { transaction: t }
        );

        t.commit();
        return res.status(200).json({ message: "Process Successfully done" });
      }
    } catch (err) {
      t.rollback();
      console.log(err);
      res.status(500).json({ err: err.message });
    }
  }
}

module.exports = Salles;
