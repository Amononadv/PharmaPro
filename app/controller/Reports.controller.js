const { Op, fn, col } = require("sequelize");
const Invoice = require("../../model/invoice");
const InvoiceItems = require("../../model/invoiceItems");
const Products = require("../../model/products");
const Section = require("../../model/section");
const Categories = require("../../model/categories");
const MedicanDetails = require("../../model/medicanDetails");
const CosmeticDetails = require("../../model/cosmeticDetails");
const ParamedicalDetails = require("../../model/paramadicalDetails");
const Purchases = require("../../model/purchese");
const Supplier = require("../../model/supplier");
const Users = require("../../model/users");
const { getOrCreateSettings } = require("../../utils/currencyHelper");

function getDateRange(period, from, to) {
  if (from || to) {
    const start = from ? new Date(from) : new Date(0);
    const end = to ? new Date(to) : new Date();
    end.setHours(23, 59, 59, 999);
    return { [Op.between]: [start, end] };
  }

  const now = new Date();
  if (period === "week") {
    const start = new Date(now);
    start.setDate(now.getDate() - 7);
    return { [Op.between]: [start, now] };
  }
  if (period === "month") {
    const start = new Date(now);
    start.setMonth(now.getMonth() - 1);
    return { [Op.between]: [start, now] };
  }
  if (period === "year") {
    const start = new Date(now.getFullYear(), 0, 1);
    return { [Op.between]: [start, now] };
  }
  return null;
}

class ReportsController {
  static async salesReport(req, res) {
    try {
      const { period, from, to, search } = req.query;
      const where = {};
      const dateFilter = getDateRange(period, from, to);
      if (dateFilter) where.createdAt = dateFilter;

      if (search) {
        where[Op.or] = [
          { processId: { [Op.like]: `%${search}%` } },
          { saleType: { [Op.like]: `%${search}%` } },
        ];
      }

      const [invoices, settings] = await Promise.all([
        Invoice.findAll({
          where,
          include: [
            { model: Users, attributes: ["id", "username", "fullname"] },
            {
              model: InvoiceItems,
              attributes: ["id", "quantity", "unitType", "unitPrice", "subtotal", "productId"],
              include: [
                {
                  model: Products,
                  attributes: ["id", "name", "unit", "sectionId"],
                  include: [{ model: Section, attributes: ["id", "name", "currency"] }],
                },
              ],
            },
          ],
          order: [["createdAt", "DESC"]],
        }),
        getOrCreateSettings(),
      ]);

      const totalRevenue = invoices.reduce(
        (sum, inv) => sum + Number(inv.totalAmount),
        0
      );
      const cashCount = invoices.filter((i) => i.saleType === "cash").length;
      const bankCount = invoices.filter((i) => i.saleType === "bank").length;
      const primarySaleType = cashCount >= bankCount ? "cash" : "bank";

      return res.status(200).json({
        success: true,
        summary: {
          totalRevenue: Number(totalRevenue.toFixed(2)),
          totalTransactions: invoices.length,
          primarySaleType,
        },
        receiptSettings: {
          pharmaName: settings.pharmaName,
          phone: settings.phone,
          address: settings.address,
          receiptWidth: settings.receiptWidth,
          receiptHeight: settings.receiptHeight,
          printPharmacyInfo: settings.printPharmacyInfo,
        },
        data: invoices,
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to generate sales report",
        error: err.message,
      });
    }
  }

  static async sectionReport(req, res) {
    try {
      const { sectionName } = req.params;
      const { period, from, to } = req.query;
      const normalized = String(sectionName || "").trim().toLowerCase();

      const section = await Section.findOne({ where: { name: normalized } });
      if (!section) {
        return res.status(404).json({
          success: false,
          message: `Section '${sectionName}' not found`,
        });
      }

      const settings = await getOrCreateSettings();
      const usdRate = Number(settings.usdPrice) || 1;

      const products = await Products.findAll({
        where: { sectionId: section.id },
        include: [
          { model: Categories, attributes: ["id", "name"] },
          { model: MedicanDetails },
          { model: CosmeticDetails },
          { model: ParamedicalDetails },
        ],
        order: [["id", "DESC"]],
      });

      const productIds = products.map((p) => p.id);
      const invoiceWhere = {};
      const dateFilter = getDateRange(period, from, to);
      if (dateFilter) invoiceWhere.createdAt = dateFilter;

      const salesAgg = productIds.length
        ? await InvoiceItems.findAll({
            attributes: [
              "productId",
              [fn("SUM", col("invoiceItems.quantity")), "soldQty"],
              [fn("SUM", col("invoiceItems.subtotal")), "soldRevenue"],
            ],
            where: { productId: productIds },
            include: [
              {
                model: Invoice,
                attributes: [],
                where: invoiceWhere,
                required: true,
              },
            ],
            group: ["productId"],
            raw: true,
          })
        : [];

      const salesMap = new Map(
        salesAgg.map((row) => [
          Number(row.productId),
          {
            soldQty: Number(row.soldQty) || 0,
            soldRevenue: Number(row.soldRevenue) || 0,
          },
        ])
      );

      let totalStockQty = 0;
      let stockValueSdg = 0;
      let stockValueUsd = 0;
      let lowStockCount = 0;
      let totalUnitsSold = 0;
      let totalSalesRevenue = 0;
      let estimatedProfit = 0;

      const items = products.map((p) => {
        const qty = Number(p.quantity) || 0;
        const costSdg = Number(p.companyPrice) || 0;
        const sellSdg = Number(p.sellingPrice) || 0;
        const costUsd = p.companyPriceUsd !== null ? Number(p.companyPriceUsd) : null;
        const sold = salesMap.get(p.id) || { soldQty: 0, soldRevenue: 0 };

        totalStockQty += qty;
        stockValueSdg += qty * costSdg;
        if (costUsd !== null) stockValueUsd += qty * costUsd;
        if (qty <= Number(p.lowStockThreshold || 5)) lowStockCount++;

        totalUnitsSold += sold.soldQty;
        totalSalesRevenue += sold.soldRevenue;
        estimatedProfit += sold.soldRevenue - sold.soldQty * costSdg;

        return {
          id: p.id,
          name: p.name,
          manufactory: p.manufactory,
          category: p.category?.name || null,
          batchNumber: p.batchNumber,
          expiry: p.expiry,
          unit: p.unit,
          quantity: qty,
          companyPrice: costSdg,
          companyPriceUsd: costUsd,
          sellingPrice: sellSdg,
          profitPercent: Number(p.profitPercent) || 0,
          soldQty: sold.soldQty,
          soldRevenue: Number(sold.soldRevenue.toFixed(2)),
          medicanDetails: p.medican_detail || null,
          cosmeticDetails: p.cosmetic_detail || null,
          paramedicalDetails: p.paramedical_detail || null,
        };
      });

      return res.status(200).json({
        success: true,
        section: {
          id: section.id,
          name: section.name,
          currency: section.currency,
          usdRate,
        },
        summary: {
          totalProducts: products.length,
          totalStockQty,
          stockValueSdg: Number(stockValueSdg.toFixed(2)),
          stockValueUsd:
            section.currency === "USD" ? Number(stockValueUsd.toFixed(2)) : null,
          lowStockCount,
          totalUnitsSold,
          totalSalesRevenue: Number(totalSalesRevenue.toFixed(2)),
          estimatedProfit: Number(estimatedProfit.toFixed(2)),
        },
        data: items,
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to generate section report",
        error: err.message,
      });
    }
  }

  static async topProductsReport(req, res) {
    try {
      const { period, from, to, limit = 20 } = req.query;
      const invoiceWhere = {};
      const dateFilter = getDateRange(period, from, to);
      if (dateFilter) invoiceWhere.createdAt = dateFilter;

      const topProducts = await InvoiceItems.findAll({
        attributes: [
          "productId",
          [fn("SUM", col("invoiceItems.quantity")), "totalQuantity"],
          [fn("SUM", col("invoiceItems.subtotal")), "totalRevenue"],
        ],
        include: [
          {
            model: Products,
            attributes: ["id", "name", "unit", "sellingPrice"],
            required: true,
          },
          {
            model: Invoice,
            attributes: [],
            where: invoiceWhere,
            required: true,
          },
        ],
        group: ["productId", "product.id"],
        order: [[fn("SUM", col("invoiceItems.subtotal")), "DESC"]],
        limit: Number(limit),
      });

      return res.status(200).json({ success: true, data: topProducts });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to generate top products report",
        error: err.message,
      });
    }
  }

  static async purchasesReport(req, res) {
    try {
      const { period, from, to, supplierId } = req.query;
      const where = {};
      const dateFilter = getDateRange(period, from, to);
      if (dateFilter) where.createdAt = dateFilter;
      if (supplierId) where.supplierId = Number(supplierId);

      const purchases = await Purchases.findAll({
        where,
        include: [
          { model: Supplier, attributes: ["id", "name"] },
          { model: Section, attributes: ["id", "name", "currency"] },
        ],
        order: [["createdAt", "DESC"]],
      });

      const totalSpent = purchases.reduce(
        (sum, p) => sum + Number(p.totalAmount),
        0
      );
      const totalPaid = purchases.reduce(
        (sum, p) => sum + Number(p.paidAmount),
        0
      );

      return res.status(200).json({
        success: true,
        summary: {
          totalPurchases: purchases.length,
          totalSpent: Number(totalSpent.toFixed(2)),
          totalPaid: Number(totalPaid.toFixed(2)),
        },
        data: purchases,
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to generate purchases report",
        error: err.message,
      });
    }
  }
}

module.exports = ReportsController;
