const { Op } = require("sequelize");
const sequelize = require("../../model");
const Products = require("../../model/products");
const Section = require("../../model/section");
const Categories = require("../../model/categories");
const MedicanDetails = require("../../model/medicanDetails");
const CosmeticDetails = require("../../model/cosmeticDetails");
const ParamedicalDetails = require("../../model/paramadicalDetails");
const {
  computeProductPricing,
  getOrCreateSettings,
} = require("../../utils/currencyHelper");
const sendEvent = require("../../utils/socketHelper");

async function resolveSection(sectionId, sectionName, transaction = null) {
  if (sectionId) {
    return Section.findByPk(sectionId, { transaction });
  }
  if (sectionName) {
    return Section.findOne({
      where: { name: String(sectionName).trim().toLowerCase() },
      transaction,
    });
  }
  return null;
}

async function upsertSectionDetails(productId, sectionName, body, transaction) {
  const sName = String(sectionName || "").toLowerCase();

  if (sName === "medical" || body.medicanDetails || body.stripsPerBox !== undefined) {
    const src = body.medicanDetails || body;
    const payload = {
      stripsPerBox: Number(src.stripsPerBox) || 1,
      tabletsPerStrip: Number(src.tabletsPerStrip || src.TabletPerStrip) || 1,
      isSoldByTablet: Boolean(src.isSoldByTablet),
      isSoldByStrip: Boolean(src.isSoldByStrip),
      boxesInStock: Number(src.boxesInStock ?? body.quantity) || 0,
      looseStripsInStock: Number(src.looseStripsInStock) || 0,
      productId,
    };
    const existing = await MedicanDetails.findOne({ where: { productId }, transaction });
    if (existing) await existing.update(payload, { transaction });
    else await MedicanDetails.create(payload, { transaction });
  }

  if (sName === "cosmetic" || body.cosmeticDetails || body.skinType !== undefined || body.volume !== undefined) {
    const src = body.cosmeticDetails || body;
    const payload = {
      skinType: src.skinType || null,
      volume: src.volume || null,
      code: src.code || null,
      productId,
    };
    const existing = await CosmeticDetails.findOne({ where: { productId }, transaction });
    if (existing) await existing.update(payload, { transaction });
    else await CosmeticDetails.create(payload, { transaction });
  }

  if (sName === "paramedical" || body.paramedicalDetails || body.material !== undefined || body.size !== undefined) {
    const src = body.paramedicalDetails || body;
    const payload = {
      material: src.material || null,
      size: src.size || null,
      usageType: src.usageType || null,
      productId,
    };
    const existing = await ParamedicalDetails.findOne({ where: { productId }, transaction });
    if (existing) await existing.update(payload, { transaction });
    else await ParamedicalDetails.create(payload, { transaction });
  }
}

class ProductController {
  static async getAll(req, res) {
    try {
      const { sectionId, section, categoryId, search, lowStock, expired, expiringSoon } = req.query;
      const where = {};

      if (sectionId) {
        where.sectionId = Number(sectionId);
      } else if (section) {
        const sec = await Section.findOne({
          where: { name: String(section).trim().toLowerCase() },
        });
        if (sec) where.sectionId = sec.id;
      }

      if (categoryId) {
        where.categoryId = Number(categoryId);
      }

      if (search) {
        where[Op.or] = [
          { name: { [Op.like]: `%${search}%` } },
          { manufactory: { [Op.like]: `%${search}%` } },
          { barcode: { [Op.like]: `%${search}%` } },
          { batchNumber: { [Op.like]: `%${search}%` } },
        ];
      }

      if (lowStock === "true") {
        where.quantity = { [Op.lte]: 5 };
      }

      const today = new Date().toISOString().slice(0, 10);
      if (expired === "true") {
        where.expiry = { [Op.lt]: today };
      } else if (expiringSoon === "true") {
        const nextWeek = new Date();
        nextWeek.setDate(nextWeek.getDate() + 7);
        where.expiry = {
          [Op.between]: [today, nextWeek.toISOString().slice(0, 10)],
        };
      }

      const settings = await getOrCreateSettings();
      const products = await Products.findAll({
        where,
        include: [
          { model: Section, attributes: ["id", "name", "currency"] },
          { model: Categories, attributes: ["id", "name", "section"] },
          { model: MedicanDetails },
          { model: CosmeticDetails },
          { model: ParamedicalDetails },
        ],
        order: [["id", "DESC"]],
      });

      const stockValueSdg = products.reduce(
        (sum, p) => sum + Number(p.quantity) * Number(p.companyPrice),
        0
      );
      const lowStockCount = products.filter(
        (p) => Number(p.quantity) <= Number(p.lowStockThreshold || 5)
      ).length;

      return res.status(200).json({
        success: true,
        usdRate: Number(settings.usdPrice),
        summary: {
          totalItems: products.length,
          stockValueSdg: Number(stockValueSdg.toFixed(2)),
          lowStockCount,
        },
        data: products,
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch products",
        error: err.message,
      });
    }
  }

  static async findOne(req, res) {
    try {
      const { productId } = req.params;
      const product = await Products.findByPk(productId, {
        include: [
          { model: Section, attributes: ["id", "name", "currency"] },
          { model: Categories, attributes: ["id", "name", "section"] },
          { model: MedicanDetails },
          { model: CosmeticDetails },
          { model: ParamedicalDetails },
        ],
      });

      if (!product) {
        return res
          .status(404)
          .json({ success: false, message: "Product not found" });
      }

      return res.status(200).json({ success: true, data: product });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch product",
        error: err.message,
      });
    }
  }

  static async findByBarcode(req, res) {
    try {
      const { barcode } = req.params;
      const product = await Products.findOne({
        where: { barcode },
        include: [
          { model: Section, attributes: ["id", "name", "currency"] },
          { model: Categories, attributes: ["id", "name", "section"] },
          { model: MedicanDetails },
          { model: CosmeticDetails },
          { model: ParamedicalDetails },
        ],
      });

      if (!product) {
        return res
          .status(404)
          .json({ success: false, message: "Product not found for barcode" });
      }

      return res.status(200).json({ success: true, data: product });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Barcode lookup failed",
        error: err.message,
      });
    }
  }

  static async createProduct(req, res) {
    const t = await sequelize.transaction();
    try {
      const {
        name,
        manufactory,
        expiry,
        expriy,
        batchNumber,
        companyPrice,
        profitPercent,
        unit,
        quantity,
        lowStockThreshold,
        isAvailable,
        barcode,
        parcode,
        sectionId,
        section,
        categoryId,
      } = req.body;

      if (!name || companyPrice === undefined) {
        await t.rollback();
        return res.status(400).json({
          success: false,
          message: "Product name and companyPrice are required",
        });
      }

      const resolvedSection = await resolveSection(sectionId, section, t);
      const pricing = await computeProductPricing({
        sectionObj: resolvedSection,
        rawPrice: companyPrice,
        profitPercent,
        transaction: t,
      });

      const imagePath = req.file ? `/uploads/products/${req.file.filename}` : null;

      const product = await Products.create(
        {
          name: name.trim(),
          manufactory: manufactory || null,
          expiry: expiry || expriy || null,
          batchNumber: batchNumber || null,
          companyPrice: pricing.companyPrice,
          companyPriceUsd: pricing.companyPriceUsd,
          profitPercent: pricing.profitPercent,
          sellingPrice: pricing.sellingPrice,
          unit: unit || "Box",
          quantity: Number(quantity) || 0,
          lowStockThreshold: Number(lowStockThreshold) || 5,
          isAvailable: isAvailable !== undefined ? Boolean(isAvailable) : true,
          barcode: barcode || parcode || null,
          image: imagePath,
          sectionId: resolvedSection ? resolvedSection.id : null,
          categoryId: categoryId ? Number(categoryId) : null,
        },
        { transaction: t }
      );

      await upsertSectionDetails(
        product.id,
        resolvedSection?.name || section,
        req.body,
        t
      );

      await t.commit();

      const fullProduct = await Products.findByPk(product.id, {
        include: [
          { model: Section, attributes: ["id", "name", "currency"] },
          { model: Categories, attributes: ["id", "name", "section"] },
          { model: MedicanDetails },
          { model: CosmeticDetails },
          { model: ParamedicalDetails },
        ],
      });

      sendEvent(req, "product-created", fullProduct);

      return res.status(201).json({
        success: true,
        message: "Product created successfully",
        pricing,
        data: fullProduct,
      });
    } catch (err) {
      await t.rollback();
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to create product",
        error: err.message,
      });
    }
  }

  static async bulkCreate(req, res) {
    const t = await sequelize.transaction();
    try {
      const { sectionId, section, items } = req.body;
      if (!Array.isArray(items) || items.length === 0) {
        await t.rollback();
        return res.status(400).json({
          success: false,
          message: "Items array is required",
        });
      }

      const resolvedSection = await resolveSection(sectionId, section, t);
      const createdIds = [];

      for (const item of items) {
        const pricing = await computeProductPricing({
          sectionObj: resolvedSection,
          rawPrice: item.companyPrice,
          profitPercent: item.profitPercent,
          transaction: t,
        });

        const product = await Products.create(
          {
            name: String(item.name).trim(),
            manufactory: item.manufactory || null,
            expiry: item.expiry || item.expriy || null,
            batchNumber: item.batchNumber || null,
            companyPrice: pricing.companyPrice,
            companyPriceUsd: pricing.companyPriceUsd,
            profitPercent: pricing.profitPercent,
            sellingPrice: pricing.sellingPrice,
            unit: item.unit || "Pcs",
            quantity: Number(item.quantity) || 0,
            lowStockThreshold: Number(item.lowStockThreshold) || 5,
            isAvailable: item.isAvailable !== undefined ? Boolean(item.isAvailable) : true,
            barcode: item.barcode || item.parcode || null,
            sectionId: resolvedSection ? resolvedSection.id : item.sectionId || null,
            categoryId: item.categoryId ? Number(item.categoryId) : null,
          },
          { transaction: t }
        );

        await upsertSectionDetails(
          product.id,
          resolvedSection?.name || section,
          item,
          t
        );

        createdIds.push(product.id);
      }

      await t.commit();

      const created = await Products.findAll({
        where: { id: createdIds },
        include: [
          { model: Section, attributes: ["id", "name", "currency"] },
          { model: Categories, attributes: ["id", "name", "section"] },
          { model: MedicanDetails },
          { model: CosmeticDetails },
          { model: ParamedicalDetails },
        ],
      });

      return res.status(201).json({
        success: true,
        message: `${created.length} products created successfully`,
        data: created,
      });
    } catch (err) {
      await t.rollback();
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Bulk product creation failed",
        error: err.message,
      });
    }
  }

  static async updateProduct(req, res) {
    const t = await sequelize.transaction();
    try {
      const { productId } = req.params;
      const product = await Products.findByPk(productId, { transaction: t });

      if (!product) {
        await t.rollback();
        return res
          .status(404)
          .json({ success: false, message: "Product not found" });
      }

      const targetSectionId = req.body.sectionId ?? product.sectionId;
      const resolvedSection = await resolveSection(
        targetSectionId,
        req.body.section,
        t
      );

      let pricingUpdate = {};
      if (
        req.body.companyPrice !== undefined ||
        req.body.profitPercent !== undefined ||
        req.body.sectionId !== undefined
      ) {
        const rawPrice =
          req.body.companyPrice !== undefined
            ? req.body.companyPrice
            : resolvedSection?.currency === "USD" && product.companyPriceUsd !== null
            ? product.companyPriceUsd
            : product.companyPrice;

        const pct =
          req.body.profitPercent !== undefined
            ? req.body.profitPercent
            : product.profitPercent;

        const pricing = await computeProductPricing({
          sectionObj: resolvedSection,
          rawPrice,
          profitPercent: pct,
          transaction: t,
        });

        pricingUpdate = {
          companyPrice: pricing.companyPrice,
          companyPriceUsd: pricing.companyPriceUsd,
          profitPercent: pricing.profitPercent,
          sellingPrice: pricing.sellingPrice,
        };
      }

      const imagePath = req.file
        ? `/uploads/products/${req.file.filename}`
        : product.image;

      await product.update(
        {
          name: req.body.name ? req.body.name.trim() : product.name,
          manufactory:
            req.body.manufactory !== undefined
              ? req.body.manufactory
              : product.manufactory,
          expiry: req.body.expiry || req.body.expriy || product.expiry,
          batchNumber:
            req.body.batchNumber !== undefined
              ? req.body.batchNumber
              : product.batchNumber,
          unit: req.body.unit || product.unit,
          quantity:
            req.body.quantity !== undefined
              ? Number(req.body.quantity)
              : product.quantity,
          lowStockThreshold:
            req.body.lowStockThreshold !== undefined
              ? Number(req.body.lowStockThreshold)
              : product.lowStockThreshold,
          isAvailable:
            req.body.isAvailable !== undefined
              ? Boolean(req.body.isAvailable)
              : product.isAvailable,
          barcode: req.body.barcode || req.body.parcode || product.barcode,
          image: imagePath,
          sectionId: resolvedSection ? resolvedSection.id : product.sectionId,
          categoryId:
            req.body.categoryId !== undefined
              ? Number(req.body.categoryId)
              : product.categoryId,
          ...pricingUpdate,
        },
        { transaction: t }
      );

      await upsertSectionDetails(
        product.id,
        resolvedSection?.name || req.body.section,
        req.body,
        t
      );

      await t.commit();

      const updated = await Products.findByPk(product.id, {
        include: [
          { model: Section, attributes: ["id", "name", "currency"] },
          { model: Categories, attributes: ["id", "name", "section"] },
          { model: MedicanDetails },
          { model: CosmeticDetails },
          { model: ParamedicalDetails },
        ],
      });

      sendEvent(req, "product-updated", updated);

      return res.status(200).json({
        success: true,
        message: "Product updated successfully",
        data: updated,
      });
    } catch (err) {
      await t.rollback();
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to update product",
        error: err.message,
      });
    }
  }

  static async deleteProduct(req, res) {
    try {
      const { productId } = req.params;
      const product = await Products.findByPk(productId);

      if (!product) {
        return res
          .status(404)
          .json({ success: false, message: "Product not found" });
      }

      await product.destroy();
      sendEvent(req, "product-deleted", { productId: Number(productId) });

      return res.status(200).json({
        success: true,
        message: "Product deleted successfully",
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to delete product",
        error: err.message,
      });
    }
  }
}

module.exports = ProductController;
