const sequelize = require("./database");
const Users = require("./users");
const Products = require("./products");
const Categories = require("./categories");
const Shift = require("./shifts");
const Invoice = require("./invoice");
const Supplier = require("./supplier");
const SupplierDebt = require("./supplierDebt");
const InvoiceItems = require("./invoiceItems");
const Section = require("./section");
const CosmeticDetails = require("./cosmeticDetails");
const MedicanDetails = require("./medicanDetails");
const Paramedical = require("./paramadicalDetails");
const Purchases = require("./purchese");
const PurchaseItems = require("./purchaseItems");

//realtionships
Users.hasMany(shift);
Users.hasMany(Invoice);
Users.hasMany(Purchases);

Supplier.hasMany(Purchases);
Section.hasMany(Purchases);

Purchases.belongsTo(Users);
PurchaseItems.belongsTo(Supplier);
Purchases.belongsTo(Section);

Purchases.hasMany(PurchaseItems);

Products.hasMany(PurchaseItems);

PurchaseItems.belongsTo(Products);
PurchaseItems.belongsTo(Purchases);

Shift.hasMany(Purchases);
Shift.belongsTo(Users);
Shift.hasMany(Invoice);

Purchases.belongsTo(Shift);

Categories.hasMany(products);
Products.belongsTo(Categories);

Section.hasMany(Products);

Users.belongsToMany(Section, {
  through: "UserSections",
  foreignKey: "userId",
  as: "users",
});
Section.belongsToMany(Users, {
  through: "UserSections",
  foreignKey: "sectionId",
  as: "sections",
});

products.belongsTo(Section);

Products.hasOne(CosmeticDetails);
CosmeticDetails.belongsTo(Products);

Products.hasOne(MedicanDetails);
MedicanDetails.belongsTo(Products);

Products.hasOne(Paramedical);
Paramedical.belongsTo(Products);

Supplier.hasMany();
Supplier.hasMany(SupplierDebt);

SupplierDebt.belongsTo(Supplier);

Invoice.hasMany(InvoiceItems);
InvoiceItems.belongsTo(Invoice);

products.hasMany(InvoiceItems);
InvoiceItems.belongsTo(products);

//Supplier.belongsTo()
module.exports = sequelize;
