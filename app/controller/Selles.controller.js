const { Op } = require("sequelize");
const sequelize = require("../../model");
const Invoice = require("../../model/invoice");
const InvoiceItems = require("../../model/invoiceItems");
const Products = require("../../model/products");
const Section = require("../../model/section");
const MedicanDetails = require("../../model/medicanDetails");
const CosmeticDetails = require("../../model/cosmeticDetails");
const ParamedicalDetails = require("../../model/paramadicalDetails");
const Shift = require("../../model/shifts");
const Users = require("../../model/users");
const { getOrCreateSettings } = require("../../utils/currencyHelper");
const sendEvent = require("../../utils/socketHelper");

class SalesController {
  static async index(req, res) {
    try {
      const settings = await getOrCreateSettings();
      const where = { isAvailable: true };

      if (!settings.allowNegativeStock) {
        where.quantity = { [Op.gt]: 0 };
      }

      const products = await Products.findAll({
        where,
        include: [
          { model: Section, attributes: ["id", "name", "currency"] },
          { model: MedicanDetails },
          { model: CosmeticDetails },
          { model: ParamedicalDetails },
        ],
        order: [["name", "ASC"]],
      });

      return res.status(200).json({
        success: true,
        usdRate: Number(settings.usdPrice),
        allowNegativeStock: settings.allowNegativeStock,
        data: products,
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch POS products",
        error: err.message,
      });
    }
  }

  static async getInvoices(req, res) {
    try {
      const { from, to, search } = req.query;
      const where = {};

      if (from && to) {
        where.createdAt = { [Op.between]: [new Date(from), new Date(to)] };
      }
      if (search) {
        where[Op.or] = [
          { processId: { [Op.like]: `%${search}%` } },
          { saleType: { [Op.like]: `%${search}%` } },
        ];
      }

      const invoices = await Invoice.findAll({
        where,
        include: [
          { model: Users, attributes: ["id", "username", "fullname"] },
          {
            model: InvoiceItems,
            include: [{ model: Products, attributes: ["id", "name", "unit"] }],
          },
        ],
        order: [["createdAt", "DESC"]],
      });

      return res.status(200).json({ success: true, data: invoices });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch invoices",
        error: err.message,
      });
    }
  }

  static async getInvoiceById(req, res) {
    try {
      const invoice = await Invoice.findByPk(req.params.id, {
        include: [
          { model: Users, attributes: ["id", "username", "fullname"] },
          {
            model: InvoiceItems,
            include: [{ model: Products, attributes: ["id", "name", "unit"] }],
          },
        ],
      });
      if (!invoice) {
        return res
          .status(404)
          .json({ success: false, message: "Invoice not found" });
      }
      const settings = await getOrCreateSettings();
      return res.status(200).json({
        success: true,
        data: invoice,
        receiptSettings: {
          pharmaName: settings.pharmaName,
          phone: settings.phone,
          address: settings.address,
          receiptWidth: settings.receiptWidth,
          receiptHeight: settings.receiptHeight,
          printPharmacyInfo: settings.printPharmacyInfo,
        },
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch invoice",
        error: err.message,
      });
    }
  }

  static async processInvoice(req, res) {
    const t = await sequelize.transaction();
    try {
      const {
        saleType,
        salleType,
        bankType,
        discount = 0,
        processId,
        items,
      } = req.body;

      if (!Array.isArray(items) || items.length === 0) {
        await t.rollback();
        return res.status(400).json({
          success: false,
          message: "Invoice items are required",
        });
      }

      const settings = await getOrCreateSettings(t);
      const activeShift = await Shift.findOne({
        where: { userId: req.user.id, status: "open" },
        transaction: t,
      });

      let rawTotal = 0;
      const preparedItems = [];
      const lowStockAlerts = [];

      for (const item of items) {
        const product = await Products.findByPk(item.productId, {
          include: [{ model: MedicanDetails }],
          transaction: t,
        });

        if (!product) {
          await t.rollback();
          return res.status(404).json({
            success: false,
            message: `Product ID ${item.productId} not found`,
          });
        }

        const qty = Number(item.quantity) || 0;
        if (qty <= 0) {
          await t.rollback();
          return res.status(400).json({
            success: false,
            message: `Invalid quantity for ${product.name}`,
          });
        }

        if (!settings.allowNegativeStock && Number(product.quantity) < qty) {
          await t.rollback();
          return res.status(400).json({
            success: false,
            message: `Insufficient stock for ${product.name} (available: ${product.quantity})`,
          });
        }

        const unitPrice =
          item.unitPrice !== undefined
            ? Number(item.unitPrice)
            : Number(product.sellingPrice);
        const subtotal = Number((qty * unitPrice).toFixed(2));
        rawTotal += subtotal;

        const newQty = Number(product.quantity) - qty;
        await product.update({ quantity: newQty }, { transaction: t });

        if (newQty <= Number(product.lowStockThreshold || 5)) {
          lowStockAlerts.push({
            id: product.id,
            name: product.name,
            quantity: newQty,
          });
        }

        preparedItems.push({
          productId: product.id,
          quantity: qty,
          unitType: item.unitType || product.unit || "unit",
          unitPrice,
          subtotal,
        });
      }

      const finalTotal = Math.max(0, Number((rawTotal - Number(discount)).toFixed(2)));
      const resolvedSaleType = saleType || salleType || "cash";

      const invoice = await Invoice.create(
        {
          saleType: resolvedSaleType,
          bankType: resolvedSaleType === "bank" ? bankType || null : null,
          discount: Number(discount) || 0,
          totalAmount: finalTotal,
          processId: processId || null,
          userId: req.user.id,
          shiftId: activeShift ? activeShift.id : null,
        },
        { transaction: t }
      );

      await InvoiceItems.bulkCreate(
        preparedItems.map((it) => ({ ...it, invoiceId: invoice.id })),
        { transaction: t }
      );

      await t.commit();

      sendEvent(req, "new-sale", {
        invoiceId: invoice.id,
        totalAmount: invoice.totalAmount,
        saleType: invoice.saleType,
      });

      if (lowStockAlerts.length > 0) {
        sendEvent(req, "low-stock-alert", { products: lowStockAlerts });
      }

      return res.status(201).json({
        success: true,
        message: "Sale invoice processed successfully",
        data: {
          ...invoice.toJSON(),
          items: preparedItems,
        },
      });
    } catch (err) {
      await t.rollback();
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to process sale invoice",
        error: err.message,
      });
    }
  }
}

module.exports = SalesController;
