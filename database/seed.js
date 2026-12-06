require("dotenv").config();
const sequelize = require("../model/index");
const Users = require("../model/users");
const Section = require("../model/section");
const Categories = require("../model/categories");
const Settings = require("../model/settings");
const { hashed } = require("../utils/hash");

async function seed() {
  try {
    await sequelize.authenticate();
    await sequelize.sync({ alter: true });

    const [settings] = await Settings.findOrCreate({
      where: { id: 1 },
      defaults: {
        pharmaName: "pharmaPro",
        phone: "0123456789",
        address: "Omdurman, Khartoum",
        percentage: 20,
        usdPrice: 2500,
        allowNegativeStock: false,
        receiptWidth: 80,
        receiptHeight: 200,
        printPharmacyInfo: true,
      },
    });

    const defaultSections = [
      { name: "medical", currency: "SDG" },
      { name: "cosmetic", currency: "USD" },
      { name: "paramedical", currency: "USD" },
    ];
    for (const sec of defaultSections) {
      await Section.findOrCreate({
        where: { name: sec.name },
        defaults: sec,
      });
    }

    const defaultCategories = [
      { name: "Tablets & Capsules", section: "medical" },
      { name: "Syrups & Drops", section: "medical" },
      { name: "Injections", section: "medical" },
      { name: "Skin Care", section: "cosmetic" },
      { name: "Hair Care", section: "cosmetic" },
      { name: "Makeup", section: "cosmetic" },
      { name: "Bandages & Supports", section: "paramedical" },
      { name: "Medical Devices", section: "paramedical" },
    ];
    for (const cat of defaultCategories) {
      await Categories.findOrCreate({
        where: { name: cat.name, section: cat.section },
        defaults: cat,
      });
    }

    await Users.findOrCreate({
      where: { username: "admin" },
      defaults: {
        username: "admin",
        fullname: "System Admin",
        password: hashed("admin123"),
        role: "admin",
        permissions: [
          "dashboard",
          "sell",
          "purchases",
          "inventory",
          "medicines",
          "cosmetics",
          "paramedical",
          "reports",
          "accounts",
          "users",
          "shifts",
          "settings",
        ],
        active: true,
      },
    });

    console.log("Seed completed successfully! Default admin: admin / admin123");
    console.log("Current USD->SDG rate:", Number(settings.usdPrice));
    process.exit(0);
  } catch (err) {
    console.error("Seed failed:", err);
    process.exit(1);
  }
}

seed();
