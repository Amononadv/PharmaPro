const { Op, fn, col } = require("sequelize");
const Invoice = require("../../model/invoice");
const InvoiceItems = require("../../model/invoiceItems");
const Products = require("../../model/products");
const Supplier = require("../../model/supplier");
const Users = require("../../model/users");

class DashboardController {
  static async getSummary(req, res) {
    try {
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date();
      endOfDay.setHours(23, 59, 59, 999);

      const nextWeek = new Date();
      nextWeek.setDate(nextWeek.getDate() + 7);

      const [
        todayRevenue,
        todayItems,
        totalInvoices,
        totalSuppliers,
        totalUsers,
        expiredProducts,
        lowStockProducts,
        recentTransactions,
        topSales,
      ] = await Promise.all([
        Invoice.sum("totalAmount", {
          where: { createdAt: { [Op.between]: [startOfDay, endOfDay] } },
        }),
        InvoiceItems.findAll({
          attributes: ["quantity", "subtotal"],
          include: [
            { model: Products, attributes: ["companyPrice"], required: true },
            {
              model: Invoice,
              attributes: [],
              where: { createdAt: { [Op.between]: [startOfDay, endOfDay] } },
              required: true,
            },
          ],
        }),
        Invoice.count(),
        Supplier.count(),
        Users.count(),
        Products.findAll({
          where: {
            expiry: {
              [Op.ne]: null,
              [Op.lte]: nextWeek.toISOString().slice(0, 10),
            },
          },
          attributes: ["id", "name", "expiry", "quantity"],
          order: [["expiry", "ASC"]],
          limit: 20,
        }),
        Products.findAll({
          where: { quantity: { [Op.lte]: 10 } },
          attributes: ["id", "name", "manufactory", "quantity", "lowStockThreshold"],
          order: [["quantity", "ASC"]],
          limit: 10,
        }),
        Invoice.findAll({
          include: [
            {
              model: InvoiceItems,
              attributes: ["id", "quantity", "subtotal"],
              include: [{ model: Products, attributes: ["id", "name"] }],
            },
          ],
          order: [["createdAt", "DESC"]],
          limit: 10,
        }),
        InvoiceItems.findAll({
          attributes: [
            "productId",
            [fn("SUM", col("invoiceItems.quantity")), "totalSold"],
            [fn("SUM", col("invoiceItems.subtotal")), "totalRevenue"],
          ],
          include: [
            { model: Products, attributes: ["id", "name"], required: true },
          ],
          group: ["productId", "product.id"],
          order: [[fn("SUM", col("invoiceItems.quantity")), "DESC"]],
          limit: 10,
        }),
      ]);

      const todayProfits = todayItems.reduce((sum, item) => {
        const rev = Number(item.subtotal) || 0;
        const cost = (Number(item.product?.companyPrice) || 0) * (Number(item.quantity) || 0);
        return sum + (rev - cost);
      }, 0);

      return res.status(200).json({
        success: true,
        data: {
          todayRevenue: Number(todayRevenue || 0),
          todayProfits: Number(todayProfits.toFixed(2)),
          totalInvoices,
          totalSuppliers,
          totalUsers,
          expiredProducts,
          lowStockProducts,
          recentTransactions,
          topSales,
        },
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to load dashboard summary",
        error: err.message,
      });
    }
  }

  static async getTodayProfits(req, res) {
    try {
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date();
      endOfDay.setHours(23, 59, 59, 999);

      const [totalRevenue, todayItems] = await Promise.all([
        Invoice.sum("totalAmount", {
          where: { createdAt: { [Op.between]: [startOfDay, endOfDay] } },
        }),
        InvoiceItems.findAll({
          attributes: ["quantity", "subtotal"],
          include: [
            { model: Products, attributes: ["companyPrice"], required: true },
            {
              model: Invoice,
              attributes: [],
              where: { createdAt: { [Op.between]: [startOfDay, endOfDay] } },
              required: true,
            },
          ],
        }),
      ]);

      const todayProfits = todayItems.reduce((sum, item) => {
        const rev = Number(item.subtotal) || 0;
        const cost = (Number(item.product?.companyPrice) || 0) * (Number(item.quantity) || 0);
        return sum + (rev - cost);
      }, 0);

      return res.status(200).json({
        success: true,
        totalRevenue: Number(totalRevenue || 0),
        todayProfits: Number(todayProfits.toFixed(2)),
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  static async getTopSales(req, res) {
    try {
      const topProducts = await InvoiceItems.findAll({
        attributes: [
          "productId",
          [fn("SUM", col("invoiceItems.quantity")), "totalSold"],
          [fn("SUM", col("invoiceItems.subtotal")), "totalRevenue"],
        ],
        include: [{ model: Products, attributes: ["id", "name"], required: true }],
        group: ["productId", "product.id"],
        order: [[fn("SUM", col("invoiceItems.quantity")), "DESC"]],
        limit: 10,
      });
      return res.status(200).json({ success: true, data: topProducts });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  static async getExpiredProducts(req, res) {
    try {
      const nextWeek = new Date();
      nextWeek.setDate(nextWeek.getDate() + 7);

      const expired = await Products.findAll({
        where: {
          expiry: {
            [Op.ne]: null,
            [Op.lte]: nextWeek.toISOString().slice(0, 10),
          },
        },
        attributes: ["id", "name", "expiry", "quantity"],
        order: [["expiry", "ASC"]],
      });
      return res.status(200).json({ success: true, data: expired });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  static async getLowProductStock(req, res) {
    try {
      const lowProducts = await Products.findAll({
        where: { quantity: { [Op.lte]: 10 } },
        attributes: ["id", "name", "manufactory", "quantity", "lowStockThreshold"],
        order: [["quantity", "ASC"]],
      });
      return res.status(200).json({ success: true, data: lowProducts });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ success: false, error: err.message });
    }
  }
}

module.exports = DashboardController;
