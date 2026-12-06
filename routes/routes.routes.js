const authRoutes = require("./auth.routes");
const sectionRoutes = require("./section.routes");
const categoryRoutes = require("./category.routes");
const productRoutes = require("./product.routes");
const purchasesRoutes = require("./purchases.routes");
const salesRoutes = require("./sales.routes");
const accountsRoutes = require("./accounts.routes");
const shiftsRoutes = require("./shifts.routes");
const settingsRoutes = require("./settings.routes");
const reportsRoutes = require("./reports.routes");
const dashboardRoutes = require("./dashboard.routes");

module.exports = (app) => {
  app.get("/api/health", (req, res) => {
    res.status(200).json({ success: true, status: "ok", timestamp: new Date().toISOString() });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/sections", sectionRoutes);
  app.use("/api/categories", categoryRoutes);
  app.use("/api/products", productRoutes);
  app.use("/api/purchases", purchasesRoutes);
  app.use("/api/sales", salesRoutes);
  app.use("/api/accounts", accountsRoutes);
  app.use("/api/shifts", shiftsRoutes);
  app.use("/api/settings", settingsRoutes);
  app.use("/api/reports", reportsRoutes);
  app.use("/api/dashboard", dashboardRoutes);
};
