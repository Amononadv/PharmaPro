const sequelize = require("./database");
const { DataTypes } = require("sequelize");

const Shift = sequelize.define("shift", {
  start: {
    type: DataTypes.DATE,
  },
  period: {
    type: DataTypes.STRING(50), // formate 1H-3M-5S
  },
  end: {
    type: DateTypes.DATE,
  },
});

module.exports = Shift;
