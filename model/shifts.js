const sequelize = require("./database");
const { DataTypes } = require("sequelize");

const Shift = sequelize.define("shift", {
  start: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
  },
  period: {
    type: DataTypes.STRING(50),
    allowNull: true,
  },
  end: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  status: {
    type: DataTypes.ENUM("open", "closed"),
    defaultValue: "open",
  },
  openingCash: {
    type: DataTypes.DECIMAL(12, 2),
    defaultValue: 0,
  },
  closingCash: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true,
  },
});

module.exports = Shift;
