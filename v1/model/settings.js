const sequelize = require("./database");
const { DataTypes } = require("sequelize");

Settings = sequelize.define("settings", {
  pharmaName: {
    type: DataTypes.STRING,
    defaultValue: "pharmaPro",
  },
  phone: {
    type: DataTypes.STRING,
  },
  address: {
    type: DataTypes.STRING,
    defaultValue: "General",
  },
  precentage: {
    type: DataTypes.STRING,
    defaultValue: "10",
  },
  usdPrice: {
    type: DataTypes.DECIMAL,
  },
});

module.exports = Settings;
