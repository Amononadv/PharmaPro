const jwt = require("jsonwebtoken");
const Users = require("../../model/users");
const Section = require("../../model/section");
const Shift = require("../../model/shifts");
const Invoice = require("../../model/invoice");
const { verify, hashed } = require("../../utils/hash");
const { generateAccessToken } = require("../../utils/jwt");
const { extractToken } = require("../middleware/auth");
const sendEvent = require("../../utils/socketHelper");

const ALL_PERMISSIONS = [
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
];

function formatPeriod(startDate, endDate) {
  const diffSec = Math.max(0, Math.floor((endDate - startDate) / 1000));
  const hours = Math.floor(diffSec / 3600);
  const minutes = Math.floor((diffSec % 3600) / 60);
  const seconds = diffSec % 60;
  return `${hours}H-${minutes}M-${seconds}S`;
}

async function resolveSectionIds(sectionIds, sectionName) {
  if (Array.isArray(sectionIds) && sectionIds.length > 0) {
    return sectionIds.map(Number).filter(Boolean);
  }
  if (sectionName && sectionName !== "all") {
    const sec = await Section.findOne({
      where: { name: String(sectionName).trim().toLowerCase() },
    });
    return sec ? [sec.id] : [];
  }
  return [];
}

class Auth {
  static async login(req, res) {
    try {
      const { identifier, username, password } = req.body;
      const loginName = identifier || username;

      if (!loginName || !password) {
        return res.status(400).json({
          success: false,
          message: "Username and password are required",
        });
      }

      const user = await Users.findOne({
        where: { username: loginName },
        include: [
          {
            model: Section,
            as: "sections",
            through: { attributes: [] },
          },
        ],
      });

      if (!user) {
        return res
          .status(404)
          .json({ success: false, message: "User not found" });
      }

      if (!user.active) {
        return res
          .status(403)
          .json({ success: false, message: "Current user is not active" });
      }

      if (!verify(password, user.password)) {
        return res
          .status(401)
          .json({ success: false, message: "Username or password is incorrect" });
      }

      // Auto-start shift ONLY for non-admin employees
      let activeShift = null;
      if (user.role !== "admin") {
        activeShift = await Shift.findOne({
          where: { userId: user.id, status: "open" },
          order: [["start", "DESC"]],
        });

        if (!activeShift) {
          activeShift = await Shift.create({
            userId: user.id,
            start: new Date(),
            status: "open",
            openingCash: 0,
          });
          sendEvent(req, "shift-started", activeShift, "ROLE-ADMIN");
        }
      }

      const effectivePerms =
        user.role === "admin"
          ? ALL_PERMISSIONS
          : Array.isArray(user.permissions) && user.permissions.length > 0
          ? user.permissions
          : ["sell"];

      const token = generateAccessToken(
        { ...user.toJSON(), permissions: effectivePerms },
        process.env.JWT_KEY
      );

      res.cookie("token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 24 * 60 * 60 * 1000,
      });

      return res.status(200).json({
        success: true,
        token,
        activeShift,
        user: {
          id: user.id,
          username: user.username,
          fullname: user.fullname,
          role: user.role,
          permissions: effectivePerms,
          active: user.active,
          sections: user.sections || [],
        },
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Something went wrong during login",
        error: err.message,
      });
    }
  }

  static async logout(req, res) {
    try {
      const token = extractToken(req);
      let closedShift = null;

      if (token) {
        try {
          const decoded = jwt.verify(token, process.env.JWT_KEY);
          if (decoded?.id && decoded.role !== "admin") {
            const openShift = await Shift.findOne({
              where: { userId: decoded.id, status: "open" },
              order: [["start", "DESC"]],
            });
            if (openShift) {
              const endTime = new Date();
              const period = formatPeriod(new Date(openShift.start), endTime);
              const totalSales =
                (await Invoice.sum("totalAmount", {
                  where: { shiftId: openShift.id },
                })) || 0;
              await openShift.update({
                end: endTime,
                period,
                status: "closed",
                closingCash: Number(
                  (Number(openShift.openingCash) + Number(totalSales)).toFixed(2)
                ),
              });
              closedShift = openShift;
              sendEvent(req, "shift-ended", openShift, "ROLE-ADMIN");
            }
          }
        } catch {
          // ignore expired/invalid token on logout
        }
      }

      res.clearCookie("token");
      return res.status(200).json({
        success: true,
        message: "Logged out successfully",
        closedShift,
      });
    } catch (err) {
      console.error(err);
      res.clearCookie("token");
      return res.status(200).json({ success: true, message: "Logged out" });
    }
  }

  static async me(req, res) {
    try {
      const user = await Users.findByPk(req.user.id, {
        attributes: { exclude: ["password"] },
        include: [
          {
            model: Section,
            as: "sections",
            through: { attributes: [] },
          },
        ],
      });

      if (!user) {
        return res
          .status(404)
          .json({ success: false, message: "User not found" });
      }

      const activeShift =
        user.role === "admin"
          ? null
          : await Shift.findOne({
              where: { userId: user.id, status: "open" },
              order: [["start", "DESC"]],
            });

      const effectivePerms =
        user.role === "admin"
          ? ALL_PERMISSIONS
          : Array.isArray(user.permissions) && user.permissions.length > 0
          ? user.permissions
          : ["sell"];

      return res.status(200).json({
        success: true,
        user: { ...user.toJSON(), permissions: effectivePerms },
        activeShift,
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch profile",
        error: err.message,
      });
    }
  }

  static async createUser(req, res) {
    try {
      const {
        username,
        fullname,
        password,
        role,
        active,
        sectionIds,
        section,
        permissions,
      } = req.body;

      if (!username || !password) {
        return res.status(400).json({
          success: false,
          message: "Username and password are required",
        });
      }

      const existing = await Users.findOne({ where: { username } });
      if (existing) {
        return res.status(409).json({
          success: false,
          message: "Username already exists",
        });
      }

      const normalizedRole = role ? String(role).toLowerCase() : "worker";
      const resolvedPerms =
        normalizedRole === "admin"
          ? ALL_PERMISSIONS
          : Array.isArray(permissions) && permissions.length > 0
          ? permissions
          : ["sell"];

      const newUser = await Users.create({
        username: username.trim(),
        fullname: fullname || username.trim(),
        role: normalizedRole,
        permissions: resolvedPerms,
        active: active !== undefined ? Boolean(active) : true,
        password: hashed(password),
      });

      const ids = await resolveSectionIds(sectionIds, section);
      if (ids.length > 0) {
        await newUser.setSections(ids);
      }

      const safeUser = await Users.findByPk(newUser.id, {
        attributes: { exclude: ["password"] },
        include: [{ model: Section, as: "sections", through: { attributes: [] } }],
      });

      sendEvent(req, "new-user", safeUser, "ROLE-ADMIN");

      return res.status(201).json({
        success: true,
        message: "User created successfully",
        user: safeUser,
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Something went wrong while creating user",
        error: err.message,
      });
    }
  }

  static async index(req, res) {
    try {
      const users = await Users.findAll({
        attributes: { exclude: ["password"] },
        include: [
          {
            model: Section,
            as: "sections",
            through: { attributes: [] },
          },
        ],
        order: [["id", "ASC"]],
      });
      return res.status(200).json({ success: true, data: users });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch users",
        error: err.message,
      });
    }
  }

  static async edit(req, res) {
    try {
      const { userId } = req.params;
      const user = await Users.findByPk(userId);

      if (!user) {
        return res
          .status(404)
          .json({ success: false, message: "User not found" });
      }

      const allowedParams = [
        "fullname",
        "active",
        "password",
        "role",
        "username",
        "permissions",
      ];
      const update = {};

      for (const key of Object.keys(req.body)) {
        if (key === "sectionIds" || key === "section") continue;
        if (!allowedParams.includes(key)) {
          return res.status(400).json({
            success: false,
            message: `Parameter '${key}' is not allowed`,
          });
        }
        const val = req.body[key];
        if (val === "" || val === undefined) continue;

        if (key === "password") {
          update.password = hashed(val);
        } else if (key === "role") {
          update.role = String(val).toLowerCase();
          if (update.role === "admin") {
            update.permissions = ALL_PERMISSIONS;
          }
        } else {
          update[key] = val;
        }
      }

      await user.update(update);

      if (req.body.sectionIds !== undefined || req.body.section !== undefined) {
        const ids = await resolveSectionIds(
          req.body.sectionIds,
          req.body.section
        );
        await user.setSections(ids);
      }

      const updatedUser = await Users.findByPk(user.id, {
        attributes: { exclude: ["password"] },
        include: [{ model: Section, as: "sections", through: { attributes: [] } }],
      });

      sendEvent(req, "update-user", updatedUser, "ROLE-ADMIN");

      return res.status(200).json({
        success: true,
        message: "User updated successfully",
        user: updatedUser,
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to update user",
        error: err.message,
      });
    }
  }

  static async delete(req, res) {
    try {
      const { userId } = req.params;
      const user = await Users.findByPk(userId);

      if (!user) {
        return res
          .status(404)
          .json({ success: false, message: "User not found" });
      }

      await user.destroy();
      sendEvent(req, "delete-user", { message: "User deleted", userId });

      return res.status(200).json({
        success: true,
        message: "User deleted successfully",
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to delete user",
        error: err.message,
      });
    }
  }
}

module.exports = Auth;
