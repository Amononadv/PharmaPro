const { Op } = require("sequelize");
const Shift = require("../../model/shifts");
const Users = require("../../model/users");
const Invoice = require("../../model/invoice");
const sendEvent = require("../../utils/socketHelper");

function formatPeriod(startDate, endDate) {
  const diffSec = Math.max(0, Math.floor((endDate - startDate) / 1000));
  const hours = Math.floor(diffSec / 3600);
  const minutes = Math.floor((diffSec % 3600) / 60);
  const seconds = diffSec % 60;
  return `${hours}H-${minutes}M-${seconds}S`;
}

class ShiftsController {
  static async getAll(req, res) {
    try {
      const { from, to, userId, status } = req.query;
      const where = {};

      if (from && to) {
        where.start = { [Op.between]: [new Date(from), new Date(to)] };
      } else if (from) {
        where.start = { [Op.gte]: new Date(from) };
      } else if (to) {
        where.start = { [Op.lte]: new Date(to) };
      }

      if (userId) where.userId = Number(userId);
      if (status) where.status = status;

      const shifts = await Shift.findAll({
        where,
        include: [{ model: Users, attributes: ["id", "username", "fullname", "role"] }],
        order: [["start", "DESC"]],
      });

      return res.status(200).json({ success: true, data: shifts });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch shifts",
        error: err.message,
      });
    }
  }

  static async getCurrent(req, res) {
    try {
      const shift = await Shift.findOne({
        where: { userId: req.user.id, status: "open" },
        order: [["start", "DESC"]],
      });
      return res.status(200).json({ success: true, data: shift });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch current shift",
        error: err.message,
      });
    }
  }

  static async startShift(req, res) {
    try {
      const existing = await Shift.findOne({
        where: { userId: req.user.id, status: "open" },
      });

      if (existing) {
        return res.status(409).json({
          success: false,
          message: "You already have an open shift",
          data: existing,
        });
      }

      const { openingCash = 0 } = req.body;
      const shift = await Shift.create({
        userId: req.user.id,
        start: new Date(),
        status: "open",
        openingCash: Number(openingCash) || 0,
      });

      sendEvent(req, "shift-started", shift, "ROLE-ADMIN");

      return res.status(201).json({
        success: true,
        message: "Shift started successfully",
        data: shift,
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to start shift",
        error: err.message,
      });
    }
  }

  static async endShift(req, res) {
    try {
      const shift = await Shift.findOne({
        where: { userId: req.user.id, status: "open" },
      });

      if (!shift) {
        return res.status(404).json({
          success: false,
          message: "No open shift found",
        });
      }

      const endTime = new Date();
      const period = formatPeriod(new Date(shift.start), endTime);
      const totalSales = (await Invoice.sum("totalAmount", {
        where: { shiftId: shift.id },
      })) || 0;

      const closingCash =
        req.body.closingCash !== undefined
          ? Number(req.body.closingCash)
          : Number(shift.openingCash) + Number(totalSales);

      await shift.update({
        end: endTime,
        period,
        status: "closed",
        closingCash: Number(closingCash.toFixed(2)),
      });

      sendEvent(req, "shift-ended", shift, "ROLE-ADMIN");

      return res.status(200).json({
        success: true,
        message: "Shift closed successfully",
        totalSales: Number(totalSales),
        data: shift,
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to close shift",
        error: err.message,
      });
    }
  }
}

module.exports = ShiftsController;
