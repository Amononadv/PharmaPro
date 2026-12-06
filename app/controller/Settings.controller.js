const sequelize = require("../../model");
const {
  getOrCreateSettings,
  recalculateUsdSectionProducts,
} = require("../../utils/currencyHelper");
const sendEvent = require("../../utils/socketHelper");

class SettingsController {
  static async get(req, res) {
    try {
      const settings = await getOrCreateSettings();
      return res.status(200).json({ success: true, data: settings });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch settings",
        error: err.message,
      });
    }
  }

  static async update(req, res) {
    const t = await sequelize.transaction();
    try {
      const settings = await getOrCreateSettings(t);
      const oldUsdPrice = Number(settings.usdPrice);

      const {
        pharmaName,
        phone,
        address,
        percentage,
        usdPrice,
        allowNegativeStock,
        receiptWidth,
        receiptHeight,
        printPharmacyInfo,
      } = req.body;

      await settings.update(
        {
          pharmaName: pharmaName !== undefined ? pharmaName : settings.pharmaName,
          phone: phone !== undefined ? phone : settings.phone,
          address: address !== undefined ? address : settings.address,
          percentage: percentage !== undefined ? Number(percentage) : settings.percentage,
          usdPrice: usdPrice !== undefined ? Number(usdPrice) : settings.usdPrice,
          allowNegativeStock:
            allowNegativeStock !== undefined
              ? Boolean(allowNegativeStock)
              : settings.allowNegativeStock,
          receiptWidth:
            receiptWidth !== undefined ? Number(receiptWidth) : settings.receiptWidth,
          receiptHeight:
            receiptHeight !== undefined ? Number(receiptHeight) : settings.receiptHeight,
          printPharmacyInfo:
            printPharmacyInfo !== undefined
              ? Boolean(printPharmacyInfo)
              : settings.printPharmacyInfo,
        },
        { transaction: t }
      );

      let recalculatedProducts = 0;
      if (usdPrice !== undefined && Number(usdPrice) !== oldUsdPrice) {
        recalculatedProducts = await recalculateUsdSectionProducts(
          Number(usdPrice),
          t
        );
      }

      await t.commit();

      if (recalculatedProducts > 0) {
        sendEvent(req, "exchange-rate-updated", {
          usdPrice: Number(settings.usdPrice),
          recalculatedProducts,
        });
      }

      return res.status(200).json({
        success: true,
        message: "Settings updated successfully",
        recalculatedProducts,
        data: settings,
      });
    } catch (err) {
      await t.rollback();
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to update settings",
        error: err.message,
      });
    }
  }
}

module.exports = SettingsController;
