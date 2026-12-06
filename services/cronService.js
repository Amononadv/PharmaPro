const cron = require("node-cron");
const { Op } = require("sequelize");
const Products = require("../model/products");

function startCronJobs(io) {
  // Run every hour to check expired, expiring-soon (next 7 days), and low-stock products
  const task = cron.schedule("0 * * * *", async () => {
    try {
      const now = new Date();
      const nextWeek = new Date();
      nextWeek.setDate(nextWeek.getDate() + 7);

      const expiredOrExpiring = await Products.findAll({
        where: {
          expiry: {
            [Op.ne]: null,
            [Op.lte]: nextWeek.toISOString().slice(0, 10),
          },
        },
        attributes: ["id", "name", "expiry", "quantity"],
      });

      if (expiredOrExpiring.length > 0) {
        io.emit("expiry-alert", {
          count: expiredOrExpiring.length,
          products: expiredOrExpiring,
        });
      }

      const lowStock = await Products.findAll({
        where: {
          quantity: { [Op.lte]: 5 },
          isAvailable: true,
        },
        attributes: ["id", "name", "quantity", "lowStockThreshold"],
      });

      if (lowStock.length > 0) {
        io.emit("low-stock-alert", {
          count: lowStock.length,
          products: lowStock,
        });
      }
    } catch (err) {
      console.error("Cron job error:", err.message);
    }
  });

  return task;
}

module.exports = { startCronJobs };
