const sequelize = require("./database");
const { DataTypes } = require("sequelize");

const UserSection = sequelize.define("UserSection", {
  userId: {
    type: DataTypes.INTEGER,
    primaryKey: true,
  },
  sectionId: {
    type: DataTypes.INTEGER,
    primaryKey: true,
  },
});

module.exports = UserSection;
