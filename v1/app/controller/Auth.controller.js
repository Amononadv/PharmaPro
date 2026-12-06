const { Op } = require("sequelize");
const Users = require("../../model/users");
const { verify, hashed } = require("../../utils/hash");
const jwt = require("jsonwebtoken");

class Auth {
  static JWT_KEY = process.env.JWT_KEY;

  static async login(req, res) {
    //console.log("this is my req.body", req.body);
    try {
      const { identifier, password } = req.body;
      const user = await Users.findOne({
        where: {
          [Op.or]: [{ email: identifier }, { username: identifier }],
        },
      });

      if (!user) return res.status(404).json({ message: "user not found" });
      if (!verify(password, user.password))
        return res
          .status(402)
          .json({ message: "email or password is incorrect!!" });

      const pyloads = {
        id: user.id,
        email: user.email,
        username: user.name,
        role: user.role,
        active: user.active,
      };

      const token = jwt.sign(pyloads, process.env.JWT_KEY, { expiresIn: "1d" });
      res
        .cookie("token", token, {
          httpOnly: true,
          secure: false, //for localhost false
          sameSite: "strict", //'strict' but not 'none' without secure
          maxAge: 24 * 60 * 60 * 1000,
        })
        .status(200)
        .json({ id: user.id, role: user.role });
      // console.log(user.role);
    } catch (err) {
      console.log(err);
      res
        .status(500)
        .json({ message: "something went wrong", err: err.message });
    }
  }
  static async sigin(req, res) {
    try {
      // console.log("this is ", req.body);
      const { email, fullname, password, role } = req.body;

      const isEmpty = Object.keys(req.body).every(
        (key) => req.body[key] === ""
      );

      if (isEmpty) {
        return res.status(400).json({ message: "that is wrong " });
      }
      const hasedPassword = hashed(password);
      const newUser = await Users.create({
        username,
        fullname,
        role,
        password: hasedPassword,
      });
      req.app.get("io").to(`ROLE-ADMIN`).emit("new-user", newUser);
      res.status(200).json({ message: "user created successfully!!" });
    } catch (err) {
      console.log(err);
      res.status(500).json({
        message: "something went wrong while creating user",
        err: err.message,
      });
    }
  }
  static async index(req, res) {
    try {
      const users = await Users.findAll({
        attributes: { exclude: ["password"] },
      });
      res.status(200).json(users);
    } catch (err) {
      console.log(err);
      res.status(500).json({ message: "there is un error", err: err.message });
    }
  }
  static async edit(req, res) {
    try {
      const { userId } = req.params;
      const allowedPrams = [
        "fullname",
        "status",
        "password",
        "role",
        "username",
      ];
      let update = {};
      const user = await Users.findByPk(userId);

      if (!user)
        return res.status(404).json({ message: "current user not found" });

      Object.keys(req.body).forEach((key) => {
        if (req.body[key] === "")
          return res.status(400).json({ messsage: "empty params" });

        if (allowedPrams.includes(key)) {
          update[key] = req.body[key];
        } else {
          return res.status(401).json({ message: "not allowed prams" });
        }
      });

      await user.update(update);
      req.app.get("io").to("ROLE-ADMIN").emit("update-user", update);

      res.status(200).json({ message: "update successfully" });
      console.log("user Updated");
    } catch (err) {
      console.log(err);
      res
        .status(500)
        .json({ message: "something went wrong", err: err.message });
    }
  }
  static async delete(req, res) {
    try {
      const { userId } = req.params;
      const user = await Users.findByPk(userId);

      if (!user) return res.status(404).json({ message: "user not founded" });
      await user.destroy();
      req.app
        .get("io")
        .emit("delete-user", { message: "user deleted", userId: userId });

      res.status(200).json({ message: "user Deleted Successfully" });
    } catch (err) {
      console.log(err);
    }
  }
}

module.exports = Auth;
