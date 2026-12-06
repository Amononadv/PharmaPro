const sequelize = require("./database");
const { DataTypes } = require("sequelize");

const Users = sequelize.define("users", {
  username: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  fullname: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  password: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  role: {
    type: DataTypes.ENUM("admin", "pharmacist", "worker"),
    defaultValue: "worker",
  },
  permissions: {
    type: DataTypes.JSON,
    allowNull: false,
    defaultValue: ["sell"],
    get() {
      const raw = this.getDataValue("permissions");
      if (Array.isArray(raw)) return raw;
      if (typeof raw === "string") {
        try {
          const parsed = JSON.parse(raw);
          return Array.isArray(parsed) ? parsed : ["sell"];
        } catch {
          return ["sell"];
        }
      }
      return ["sell"];
    },
  },
  active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
});

module.exports = Users;
