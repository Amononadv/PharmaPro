const Settings = require("../model/settings");
const Section = require("../model/section");
const Products = require("../model/products");

/**
 * Fetch current Settings row (auto-creates default settings if none exist).
 */
async function getOrCreateSettings(transaction = null) {
  let settings = await Settings.findOne({ transaction });
  if (!settings) {
    settings = await Settings.create(
      {
        pharmaName: "pharmaPro",
        address: "General",
        percentage: 20,
        usdPrice: 2500,
      },
      { transaction }
    );
  }
  return settings;
}

/**
 * Given a section (or sectionId) and a raw companyPrice entered by the user,
 * automatically converts USD -> SDG using Settings.usdPrice when section.currency === "USD",
 * and computes sellingPrice = companyPriceSDG * (1 + profitPercent / 100).
 */
async function computeProductPricing({
  sectionId,
  sectionObj = null,
  rawPrice,
  profitPercent = null,
  transaction = null,
}) {
  const settings = await getOrCreateSettings(transaction);
  const usdRate = Number(settings.usdPrice) || 1;
  const defaultProfit = Number(settings.percentage) || 0;

  let section = sectionObj;
  if (!section && sectionId) {
    section = await Section.findByPk(sectionId, { transaction });
  }

  const currency = section ? section.currency : "SDG";
  const pct =
    profitPercent !== null && profitPercent !== undefined && profitPercent !== ""
      ? Number(profitPercent)
      : defaultProfit;

  const numericPrice = Number(rawPrice) || 0;
  let companyPriceSdg = numericPrice;
  let companyPriceUsd = null;

  if (currency === "USD") {
    companyPriceUsd = Number(numericPrice.toFixed(2));
    companyPriceSdg = Number((numericPrice * usdRate).toFixed(2));
  } else {
    companyPriceSdg = Number(numericPrice.toFixed(2));
  }

  const sellingPriceSdg = Number((companyPriceSdg * (1 + pct / 100)).toFixed(2));

  return {
    currency,
    usdRate,
    companyPrice: companyPriceSdg,
    companyPriceUsd,
    profitPercent: Number(pct.toFixed(2)),
    sellingPrice: sellingPriceSdg,
  };
}

/**
 * Recalculate SDG companyPrice and sellingPrice for all products in USD-priced sections
 * whenever Settings.usdPrice (or a Section's currency) changes.
 */
async function recalculateUsdSectionProducts(usdRate, transaction = null) {
  const usdSections = await Section.findAll({
    where: { currency: "USD" },
    transaction,
  });
  if (!usdSections.length) return 0;

  const sectionIds = usdSections.map((s) => s.id);
  const products = await Products.findAll({
    where: { sectionId: sectionIds },
    transaction,
  });

  let updatedCount = 0;
  for (const product of products) {
    const baseUsd =
      product.companyPriceUsd !== null && product.companyPriceUsd !== undefined
        ? Number(product.companyPriceUsd)
        : Number(product.companyPrice) / (Number(usdRate) || 1);

    const newCompanyPriceSdg = Number((baseUsd * Number(usdRate)).toFixed(2));
    const pct = Number(product.profitPercent) || 0;
    const newSellingPriceSdg = Number(
      (newCompanyPriceSdg * (1 + pct / 100)).toFixed(2)
    );

    await product.update(
      {
        companyPriceUsd: Number(baseUsd.toFixed(2)),
        companyPrice: newCompanyPriceSdg,
        sellingPrice: newSellingPriceSdg,
      },
      { transaction }
    );
    updatedCount++;
  }
  return updatedCount;
}

/**
 * Make sure a section is priced in USD (used for the paramedical section so it
 * behaves exactly like cosmetics). Runs at server start. If the section is
 * already USD nothing happens. Existing products keep their SDG price: their
 * USD base price is estimated from the current rate, then everything is
 * recalculated from the USD base (same logic as PUT /api/sections/:id).
 */
async function ensureSectionUsd(sectionName) {
  const sequelize = require("../model/database");
  const section = await Section.findOne({ where: { name: sectionName } });
  if (!section || section.currency === "USD") return false;

  const t = await sequelize.transaction();
  try {
    const settings = await getOrCreateSettings(t);
    const usdRate = Number(settings.usdPrice) || 1;
    await section.update({ currency: "USD" }, { transaction: t });

    const products = await Products.findAll({
      where: { sectionId: section.id },
      transaction: t,
    });
    for (const p of products) {
      if (p.companyPriceUsd === null || p.companyPriceUsd === undefined) {
        await p.update(
          { companyPriceUsd: Number((Number(p.companyPrice) / usdRate).toFixed(2)) },
          { transaction: t }
        );
      }
    }
    await recalculateUsdSectionProducts(usdRate, t);
    await t.commit();
    return true;
  } catch (err) {
    await t.rollback();
    throw err;
  }
}

module.exports = {
  getOrCreateSettings,
  computeProductPricing,
  recalculateUsdSectionProducts,
  ensureSectionUsd,
};
