const path = require("path");
const fs = require("fs");
const sequelize = require("../../model");
const Settings = require("../../model/settings");
const Section = require("../../model/section");
const Categories = require("../../model/categories");
const Users = require("../../model/users");
const UserSection = require("../../model/userSection");
const Products = require("../../model/products");
const MedicanDetails = require("../../model/medicanDetails");
const CosmeticDetails = require("../../model/cosmeticDetails");
const ParamedicalDetails = require("../../model/paramadicalDetails");
const Supplier = require("../../model/supplier");
const SupplierDebt = require("../../model/supplierDebt");
const SupplierTransaction = require("../../model/supplierTransaction");
const Purchases = require("../../model/purchese");
const PurchaseItems = require("../../model/purchaseItems");
const Shift = require("../../model/shifts");
const Invoice = require("../../model/invoice");
const InvoiceItems = require("../../model/invoiceItems");

const BACKUP_DIR = path.join(process.cwd(), "backups");

const TABLES_IN_ORDER = [
  ["settings", Settings],
  ["sections", Section],
  ["categories", Categories],
  ["users", Users],
  ["userSections", UserSection],
  ["suppliers", Supplier],
  ["supplierDebts", SupplierDebt],
  ["supplierTransactions", SupplierTransaction],
  ["products", Products],
  ["medicanDetails", MedicanDetails],
  ["cosmeticDetails", CosmeticDetails],
  ["paramedicalDetails", ParamedicalDetails],
  ["shifts", Shift],
  ["purchases", Purchases],
  ["purchaseItems", PurchaseItems],
  ["invoices", Invoice],
  ["invoiceItems", InvoiceItems],
];

class BackupController {
  static async listBackups(req, res) {
    try {
      if (!fs.existsSync(BACKUP_DIR)) {
        fs.mkdirSync(BACKUP_DIR, { recursive: true });
      }
      const files = fs
        .readdirSync(BACKUP_DIR)
        .filter((f) => f.endsWith(".json"))
        .map((f) => {
          const full = path.join(BACKUP_DIR, f);
          const stat = fs.statSync(full);
          return {
            filename: f,
            path: `backups/${f}`,
            size: stat.size,
            createdAt: stat.mtime.toISOString(),
          };
        })
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

      return res.status(200).json({ success: true, data: files });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to list backups",
        error: err.message,
      });
    }
  }

  static async createBackup(req, res) {
    try {
      if (!fs.existsSync(BACKUP_DIR)) {
        fs.mkdirSync(BACKUP_DIR, { recursive: true });
      }

      const dump = {
        createdAt: new Date().toISOString(),
        tables: {},
      };

      for (const [key, Model] of TABLES_IN_ORDER) {
        dump.tables[key] = await Model.findAll({ raw: true });
      }

      const stamp = new Date().toISOString().replace(/[:.]/g, "-");
      const filename = `pharmacy-backup-${stamp}.json`;
      const fullPath = path.join(BACKUP_DIR, filename);
      fs.writeFileSync(fullPath, JSON.stringify(dump, null, 2), "utf8");
      const stat = fs.statSync(fullPath);

      return res.status(201).json({
        success: true,
        message: "Backup created on server successfully",
        data: {
          filename,
          path: `backups/${filename}`,
          size: stat.size,
          createdAt: dump.createdAt,
        },
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to create backup",
        error: err.message,
      });
    }
  }

  static async restoreBackup(req, res) {
    const t = await sequelize.transaction();
    try {
      if (!fs.existsSync(BACKUP_DIR)) {
        await t.rollback();
        return res.status(404).json({
          success: false,
          message: "No backups directory found on server",
        });
      }

      let targetFile = req.body?.filename;
      if (!targetFile) {
        const files = fs
          .readdirSync(BACKUP_DIR)
          .filter((f) => f.endsWith(".json"))
          .sort()
          .reverse();
        targetFile = files[0];
      }

      if (!targetFile) {
        await t.rollback();
        return res.status(404).json({
          success: false,
          message: "No backup file found to restore",
        });
      }

      const safeName = path.basename(targetFile);
      const fullPath = path.join(BACKUP_DIR, safeName);
      if (!fs.existsSync(fullPath)) {
        await t.rollback();
        return res.status(404).json({
          success: false,
          message: "Backup file not found",
        });
      }

      const dump = JSON.parse(fs.readFileSync(fullPath, "utf8"));
      if (!dump || !dump.tables) {
        await t.rollback();
        return res.status(400).json({
          success: false,
          message: "Invalid backup file format",
        });
      }

      await sequelize.query("SET FOREIGN_KEY_CHECKS = 0", { transaction: t });

      for (const [, Model] of [...TABLES_IN_ORDER].reverse()) {
        await Model.destroy({ where: {}, truncate: true, transaction: t });
      }

      for (const [key, Model] of TABLES_IN_ORDER) {
        const rows = dump.tables[key];
        if (Array.isArray(rows) && rows.length > 0) {
          await Model.bulkCreate(rows, { transaction: t, ignoreDuplicates: true });
        }
      }

      await sequelize.query("SET FOREIGN_KEY_CHECKS = 1", { transaction: t });
      await t.commit();

      return res.status(200).json({
        success: true,
        message: "Database restored successfully",
        filename: safeName,
      });
    } catch (err) {
      await sequelize.query("SET FOREIGN_KEY_CHECKS = 1", { transaction: t }).catch(() => {});
      await t.rollback();
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to restore backup",
        error: err.message,
      });
    }
  }
}

module.exports = BackupController;
