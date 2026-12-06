const { Op, fn, col } = require("sequelize");
const Invoice = require("../../model/invoice");
const InvoiceItems = require("../../model/invoiceItems");
const Products = require("../../model/products");
const Supplier = require("../../model/supplier");

class Dashbord {
  static async getTodayProfits(req, res) {
    try {
      const totalRevenue = (await Invoice.sum("totalAmount")) || 0;
      return res.status(200).json(totalRevenue);
    } catch (error) {
      console.log(err);
      res.status(500).json({ err: error.message });
    }
  }

  static async getTopSales(req, res) {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const endofDay = new Date();
    endofDay.setHours(23, 59, 59, 999);

    try {
      const topProducts = await Products.findAll({
        attributes: [
          "id",
          "name",
          [fn("SUM", col("invoiceItems.quantity")), "totalSold"],
        ],
        include: [
          {
            model: InvoiceItems,
            as: "items",
            required: true,
            include: [
              {
                model: Invoice,
                as: "invoice",
                attributes: [],
                required: true,
                where: {
                  createdAt: {
                    [Op.between]: [startOfDay, endofDay],
                  },
                },
              },
            ],
          },
        ],
        group: ["products.id"],
        order: [[fn("SUM", col("InvoiceItems.quantity")), "DESC"]],
        limit: 10,
        subQuery: false,
      });
      return res.status(200).json(topProducts);
    } catch (err) {
      console.log(err);
      res.status(500).json({ err: err?.message });
    }
  }
  static async getTotalInvoices(req, res) {
    try {
      const totalInvoice = await Invoice.count();
      return res.status(200).json(totalInvoice);
    } catch (err) {
      console.log(err);
      res.status(500).json({ err: err.message });
    }
  }
  static async getAllSuppliers(req, res) {
    try {
      const suppliers = await Supplier.count();
      return res.status(200).json(suppliers);
    } catch (error) {
      console.log(error);
      res.status(500).json({ err: error.message });
    }
  }
  static async getExpiredProducts(req, res) {
    try {
      const now = new Date();
      const nextWeek = new Date();
      nextWeek.setDate(nextWeek.getDate() + 7);

      const expired = await Products.findAll({
        where: {
          [Op.or]: [
            {
              expriy: {
                [Op.lt]: now,
              },
            },
            {
              expriy: {
                [Op.between]: [now, nextWeek],
              },
            },
          ],
        },
        attributes: ["name", "expiry", "quantity", "id"],
      });
      return res.status(200).json(expired);
    } catch (err) {
      console.log(err);
      res.status(500).json({ err: err.message });
    }
  }
  static async getAllTodayTrasctions(req, res) {
    const today = new Date();
    const start = new Date(today);
    start.setHours(0, 0, 0, 0);
    const end = new Date(today);
    end.setHours(23, 59, 999);

    try {
      const TodayTrans = await Invoice.findAll({
        where: {
          updatedAt: {
            [Op.between]: [start, end],
          },
        },
        include: {
          model: [InvoiceItems],
          attributes: ["id"],
          include: { model: [Products], attributes: ["name"] },
        },
        order: ["updatedAt", "DESC"],
      });
      res.status(200).json(TodayTrans);
    } catch (error) {
      console.log(err);
      res.status(500).json({ err: err.message });
    }
  }
  static async getLowProductStack(req, res) {
    try {
      const lowProduct = await Products.findAll({
        where: {
          quantity: {
            [Op.lte]: 10,
          },
        },
        attributes: ["quantity"],
      });
      return res.status(200).json(lowProduct);
    } catch (err) {
      console.log(err);
      res.status(200).json({ err: err.message });
    }
  }
}

module.exports = Dashbord;
