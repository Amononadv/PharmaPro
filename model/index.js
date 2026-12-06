const sequelize = require("./database");
const Users = require("./users");
const Products = require("./products");
const Categories = require("./categories");
const Shift = require("./shifts");
const Invoice = require("./invoice");
const Supplier = require("./supplier");
const SupplierDebt = require("./supplierDebt");
const SupplierTransaction = require("./supplierTransaction");
const InvoiceItems = require("./invoiceItems");
const Section = require("./section");
const UserSection = require("./userSection");
const CosmeticDetails = require("./cosmeticDetails");
const MedicanDetails = require("./medicanDetails");
const ParamedicalDetails = require("./paramadicalDetails");
const Purchases = require("./purchese");
const PurchaseItems = require("./purchaseItems");
const Settings = require("./settings");

// User <-> Shift, Invoice, Purchases
Users.hasMany(Shift, { foreignKey: "userId" });
Shift.belongsTo(Users, { foreignKey: "userId" });

Users.hasMany(Invoice, { foreignKey: "userId" });
Invoice.belongsTo(Users, { foreignKey: "userId" });

Users.hasMany(Purchases, { foreignKey: "userId" });
Purchases.belongsTo(Users, { foreignKey: "userId" });

// User <-> Section (many-to-many)
Users.belongsToMany(Section, {
  through: UserSection,
  foreignKey: "userId",
  otherKey: "sectionId",
  as: "sections",
});
Section.belongsToMany(Users, {
  through: UserSection,
  foreignKey: "sectionId",
  otherKey: "userId",
  as: "users",
});

// Supplier <-> Purchases, PurchaseItems, SupplierDebt, SupplierTransaction
Supplier.hasMany(Purchases, { foreignKey: "supplierId" });
Purchases.belongsTo(Supplier, { foreignKey: "supplierId" });

Supplier.hasMany(PurchaseItems, { foreignKey: "supplierId" });
PurchaseItems.belongsTo(Supplier, { foreignKey: "supplierId" });

Supplier.hasOne(SupplierDebt, { foreignKey: "supplierId", onDelete: "CASCADE" });
SupplierDebt.belongsTo(Supplier, { foreignKey: "supplierId" });

Supplier.hasMany(SupplierTransaction, {
  foreignKey: "supplierId",
  onDelete: "CASCADE",
});
SupplierTransaction.belongsTo(Supplier, { foreignKey: "supplierId" });

// Section <-> Purchases, Products
Section.hasMany(Purchases, { foreignKey: "sectionId" });
Purchases.belongsTo(Section, { foreignKey: "sectionId" });

Section.hasMany(Products, { foreignKey: "sectionId" });
Products.belongsTo(Section, { foreignKey: "sectionId" });

// Shift <-> Purchases, Invoice
Shift.hasMany(Purchases, { foreignKey: "shiftId" });
Purchases.belongsTo(Shift, { foreignKey: "shiftId" });

Shift.hasMany(Invoice, { foreignKey: "shiftId" });
Invoice.belongsTo(Shift, { foreignKey: "shiftId" });

// Purchases <-> PurchaseItems <-> Products
Purchases.hasMany(PurchaseItems, {
  foreignKey: "purchaseId",
  onDelete: "CASCADE",
});
PurchaseItems.belongsTo(Purchases, { foreignKey: "purchaseId" });

Products.hasMany(PurchaseItems, { foreignKey: "productId" });
PurchaseItems.belongsTo(Products, { foreignKey: "productId" });

// Categories <-> Products
Categories.hasMany(Products, { foreignKey: "categoryId" });
Products.belongsTo(Categories, { foreignKey: "categoryId" });

// Products <-> Section-specific details (1-to-1)
Products.hasOne(CosmeticDetails, {
  foreignKey: "productId",
  onDelete: "CASCADE",
});
CosmeticDetails.belongsTo(Products, { foreignKey: "productId" });

Products.hasOne(MedicanDetails, {
  foreignKey: "productId",
  onDelete: "CASCADE",
});
MedicanDetails.belongsTo(Products, { foreignKey: "productId" });

Products.hasOne(ParamedicalDetails, {
  foreignKey: "productId",
  onDelete: "CASCADE",
});
ParamedicalDetails.belongsTo(Products, { foreignKey: "productId" });

// Invoice <-> InvoiceItems <-> Products
Invoice.hasMany(InvoiceItems, {
  foreignKey: "invoiceId",
  onDelete: "CASCADE",
});
InvoiceItems.belongsTo(Invoice, { foreignKey: "invoiceId" });

Products.hasMany(InvoiceItems, { foreignKey: "productId" });
InvoiceItems.belongsTo(Products, { foreignKey: "productId" });

module.exports = sequelize;
