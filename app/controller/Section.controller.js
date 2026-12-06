const sequelize = require("../../model");
const Section = require("../../model/section");
const Products = require("../../model/products");
const {
  getOrCreateSettings,
  recalculateUsdSectionProducts,
} = require("../../utils/currencyHelper");

class SectionController {
  static async getAll(req, res) {
    try {
      const sections = await Section.findAll({ order: [["id", "ASC"]] });
      return res.status(200).json({ success: true, data: sections });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch sections",
        error: err.message,
      });
    }
  }

  static async create(req, res) {
    try {
      const { name, currency } = req.body;
      if (!name) {
        return res
          .status(400)
          .json({ success: false, message: "Section name is required" });
      }

      const existing = await Section.findOne({ where: { name: name.trim() } });
      if (existing) {
        return res
          .status(409)
          .json({ success: false, message: "Section already exists" });
      }

      const cur = currency && ["USD", "SDG"].includes(currency.toUpperCase())
        ? currency.toUpperCase()
        : "SDG";

      const section = await Section.create({
        name: name.trim().toLowerCase(),
        currency: cur,
      });

      return res.status(201).json({
        success: true,
        message: "Section created successfully",
        data: section,
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to create section",
        error: err.message,
      });
    }
  }

  static async update(req, res) {
    const t = await sequelize.transaction();
    try {
      const { id } = req.params;
      const { name, currency } = req.body;

      const section = await Section.findByPk(id, { transaction: t });
      if (!section) {
        await t.rollback();
        return res
          .status(404)
          .json({ success: false, message: "Section not found" });
      }

      const prevCurrency = section.currency;
      const nextCurrency = currency
        ? currency.toUpperCase()
        : section.currency;

      if (!["USD", "SDG"].includes(nextCurrency)) {
        await t.rollback();
        return res.status(400).json({
          success: false,
          message: "Currency must be 'USD' or 'SDG'",
        });
      }

      await section.update(
        {
          name: name ? name.trim().toLowerCase() : section.name,
          currency: nextCurrency,
        },
        { transaction: t }
      );

      // If switched to USD, store base USD price and recalculate SDG using current usdPrice
      if (prevCurrency !== nextCurrency && nextCurrency === "USD") {
        const settings = await getOrCreateSettings(t);
        const usdRate = Number(settings.usdPrice) || 1;
        const products = await Products.findAll({
          where: { sectionId: section.id },
          transaction: t,
        });
        for (const p of products) {
          if (p.companyPriceUsd === null) {
            const estimatedUsd = Number((Number(p.companyPrice) / usdRate).toFixed(2));
            await p.update({ companyPriceUsd: estimatedUsd }, { transaction: t });
          }
        }
        await recalculateUsdSectionProducts(usdRate, t);
      }

      await t.commit();
      return res.status(200).json({
        success: true,
        message: "Section updated successfully",
        data: section,
      });
    } catch (err) {
      await t.rollback();
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to update section",
        error: err.message,
      });
    }
  }

  static async delete(req, res) {
    try {
      const { id } = req.params;
      const section = await Section.findByPk(id);
      if (!section) {
        return res
          .status(404)
          .json({ success: false, message: "Section not found" });
      }
      await section.destroy();
      return res
        .status(200)
        .json({ success: true, message: "Section deleted successfully" });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to delete section",
        error: err.message,
      });
    }
  }
}

module.exports = SectionController;
