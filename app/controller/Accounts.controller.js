const { Op } = require("sequelize");
const sequelize = require("../../model");
const Supplier = require("../../model/supplier");
const SupplierDebt = require("../../model/supplierDebt");
const SupplierTransaction = require("../../model/supplierTransaction");
const sendEvent = require("../../utils/socketHelper");

class AccountsController {
  static async getSuppliers(req, res) {
    try {
      const { search } = req.query;
      const where = {};
      if (search) {
        where.name = { [Op.like]: `%${search}%` };
      }

      const suppliers = await Supplier.findAll({
        where,
        include: [
          { model: SupplierDebt },
          {
            model: SupplierTransaction,
            order: [["transactionDate", "DESC"]],
          },
        ],
        order: [["id", "ASC"]],
      });

      let totalDebt = 0;
      let totalCredit = 0;

      const formatted = suppliers.map((s) => {
        const d = s.supplier_debt;
        const totalPurchases = d ? Number(d.TotalPurchases) : 0;
        const totalPaid = d ? Number(d.TotalPaid) : 0;
        const balance = d ? Number(d.Balance) : 0;
        const status = d ? d.BalanceStatus : "settled";

        if (balance > 0) totalDebt += balance;
        if (balance < 0) totalCredit += Math.abs(balance);

        return {
          id: s.id,
          name: s.name,
          phone: s.phone,
          isActive: s.isActive,
          totalPurchases,
          totalPaid,
          balance,
          balanceStatus: status,
          lastTransactionDate: d ? d.LastTransactionDate : null,
          transactions: s.supplier_transactions || [],
        };
      });

      return res.status(200).json({
        success: true,
        summary: {
          totalDebt: Number(totalDebt.toFixed(2)),
          totalCredit: Number(totalCredit.toFixed(2)),
          totalSuppliers: suppliers.length,
        },
        data: formatted,
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch supplier accounts",
        error: err.message,
      });
    }
  }

  static async getSupplierDetails(req, res) {
    try {
      const supplier = await Supplier.findByPk(req.params.id, {
        include: [
          { model: SupplierDebt },
          {
            model: SupplierTransaction,
            order: [["transactionDate", "DESC"]],
          },
        ],
      });

      if (!supplier) {
        return res
          .status(404)
          .json({ success: false, message: "Supplier not found" });
      }

      return res.status(200).json({ success: true, data: supplier });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch supplier details",
        error: err.message,
      });
    }
  }

  static async createSupplier(req, res) {
    try {
      const { name, phone } = req.body;
      if (!name) {
        return res
          .status(400)
          .json({ success: false, message: "Supplier name is required" });
      }
      const supplier = await Supplier.create({
        name: name.trim(),
        phone: phone || null,
      });
      await SupplierDebt.create({
        supplierId: supplier.id,
        TotalPurchases: 0,
        TotalPaid: 0,
        Balance: 0,
        BalanceStatus: "settled",
      });

      return res.status(201).json({
        success: true,
        message: "Supplier created successfully",
        data: supplier,
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to create supplier",
        error: err.message,
      });
    }
  }

  static async recordPayment(req, res) {
    const t = await sequelize.transaction();
    try {
      const { id } = req.params;
      const { amount, note } = req.body;
      const payAmount = Number(amount);

      if (!payAmount || payAmount <= 0) {
        await t.rollback();
        return res.status(400).json({
          success: false,
          message: "Payment amount must be greater than 0",
        });
      }

      const supplier = await Supplier.findByPk(id, { transaction: t });
      if (!supplier) {
        await t.rollback();
        return res
          .status(404)
          .json({ success: false, message: "Supplier not found" });
      }

      let debt = await SupplierDebt.findOne({
        where: { supplierId: supplier.id },
        transaction: t,
      });

      const totalPurchases = debt ? Number(debt.TotalPurchases) : 0;
      const prevPaid = debt ? Number(debt.TotalPaid) : 0;
      const newTotalPaid = Number((prevPaid + payAmount).toFixed(2));
      const newBalance = Number((totalPurchases - newTotalPaid).toFixed(2));
      const balanceStatus =
        newBalance > 0 ? "debt" : newBalance < 0 ? "credit" : "settled";

      if (debt) {
        await debt.update(
          {
            TotalPaid: newTotalPaid,
            Balance: newBalance,
            LastTransactionDate: new Date(),
            BalanceStatus: balanceStatus,
          },
          { transaction: t }
        );
      } else {
        debt = await SupplierDebt.create(
          {
            supplierId: supplier.id,
            TotalPurchases: 0,
            TotalPaid: newTotalPaid,
            Balance: newBalance,
            LastTransactionDate: new Date(),
            BalanceStatus: balanceStatus,
          },
          { transaction: t }
        );
      }

      const tx = await SupplierTransaction.create(
        {
          supplierId: supplier.id,
          type: "Payment",
          amount: payAmount,
          note: note || "Supplier debt payment",
          transactionDate: new Date(),
        },
        { transaction: t }
      );

      await t.commit();

      sendEvent(req, "supplier-payment", {
        supplierId: supplier.id,
        amount: payAmount,
        balance: newBalance,
      });

      return res.status(200).json({
        success: true,
        message: "Payment recorded successfully",
        data: { debt, transaction: tx },
      });
    } catch (err) {
      await t.rollback();
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to record payment",
        error: err.message,
      });
    }
  }
}

module.exports = AccountsController;
