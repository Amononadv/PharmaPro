const path = require("path");
const fs = require("fs");
const { spawn } = require("child_process");
const sequelize = require("../../model");
const Products = require("../../model/products");
const PurchaseItems = require("../../model/purchaseItems");
const Purchases = require("../../model/purchese");
const Supplier = require("../../model/supplier");
const SupplierDebt = require("../../model/supplierDebt");
const SupplierTransaction = require("../../model/supplierTransaction");
const Section = require("../../model/section");
const Users = require("../../model/users");
const Shift = require("../../model/shifts");
const { computeProductPricing, getOrCreateSettings } = require("../../utils/currencyHelper");
const sendEvent = require("../../utils/socketHelper");

function spawnPromise(cmd, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      windowsHide: true,
      shell: false,
      env: { ...process.env, PYTHONIOENCODING: "utf-8" },
    });

    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error("PDF parser timed out"));
    }, 60000);

    child.stdout.on("data", (d) => {
      stdout += d.toString("utf8");
    });
    child.stderr.on("data", (d) => {
      stderr += d.toString("utf8");
    });
    child.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code !== 0) {
        const err = new Error(stderr.trim() || `Python exited with code ${code}`);
        err.code = "EXIT_NONZERO";
        return reject(err);
      }
      resolve(stdout);
    });
  });
}

async function runPythonPdfParser(pdfPath) {
  const scriptPath = path.join(process.cwd(), "scripts", "pharmacy_pdf_parser.py");
  const isWin = process.platform === "win32";

  const candidates = [];
  if (process.env.PYTHON_BIN) {
    candidates.push([process.env.PYTHON_BIN, [scriptPath, pdfPath]]);
  }
  if (isWin) {
    candidates.push(["py", ["-3", scriptPath, pdfPath]]);
    candidates.push(["python", [scriptPath, pdfPath]]);
    candidates.push(["python3", [scriptPath, pdfPath]]);
  } else {
    candidates.push(["python3", [scriptPath, pdfPath]]);
    candidates.push(["python", [scriptPath, pdfPath]]);
  }

  let lastErr = null;
  for (const [cmd, args] of candidates) {
    try {
      return await spawnPromise(cmd, args);
    } catch (err) {
      lastErr = err;
      // Retry next candidate on spawn-level errors (ENOENT, UNKNOWN, EACCES)
      if (err.code === "EXIT_NONZERO") {
        throw err;
      }
    }
  }
  throw lastErr || new Error("Could not find a working Python interpreter");
}

class PurchaseController {
  static async index(req, res) {
    try {
      const purchases = await Purchases.findAll({
        order: [["createdAt", "DESC"]],
        include: [
          { model: Supplier, attributes: ["id", "name", "phone"] },
          { model: Section, attributes: ["id", "name", "currency"] },
          { model: Users, attributes: ["id", "username", "fullname"] },
          {
            model: PurchaseItems,
            include: [{ model: Products, attributes: ["id", "name", "unit", "expiry"] }],
          },
        ],
      });
      return res.status(200).json({ success: true, data: purchases });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch purchases",
        error: err.message,
      });
    }
  }

  static async findOne(req, res) {
    try {
      const purchase = await Purchases.findByPk(req.params.id, {
        include: [
          { model: Supplier, attributes: ["id", "name", "phone"] },
          { model: Section, attributes: ["id", "name", "currency"] },
          { model: Users, attributes: ["id", "username", "fullname"] },
          {
            model: PurchaseItems,
            include: [{ model: Products }],
          },
        ],
      });
      if (!purchase) {
        return res
          .status(404)
          .json({ success: false, message: "Purchase not found" });
      }
      return res.status(200).json({ success: true, data: purchase });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch purchase",
        error: err.message,
      });
    }
  }

  static async parsePdf(req, res) {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a PDF file using the 'pdf' field",
      });
    }

    const pdfPath = req.file.path;
    try {
      const stdout = await runPythonPdfParser(pdfPath);
      const parsed = JSON.parse(stdout || "[]");
      const items = Array.isArray(parsed) ? parsed : [];
      const supplier = items.find((i) => i.supplier)?.supplier || null;

      return res.status(200).json({
        success: true,
        supplier,
        count: items.length,
        items,
      });
    } catch (err) {
      console.error("PDF parse error:", err);
      return res.status(500).json({
        success: false,
        message: "Something went wrong",
        error: err.message,
      });
    } finally {
      fs.unlink(pdfPath, () => {});
    }
  }

  static async processPurchases(req, res) {
    const t = await sequelize.transaction();
    try {
      const {
        supplierId,
        supplierName,
        supplierPhone,
        sectionId,
        invoiceNumber,
        paidAmount = 0,
        status = "completed",
        items,
        purchaseItems,
      } = req.body;

      const lineItems = items || purchaseItems;
      if (!Array.isArray(lineItems) || lineItems.length === 0) {
        await t.rollback();
        return res.status(400).json({
          success: false,
          message: "Purchase items are required",
        });
      }

      let supplier = null;
      if (supplierId) {
        supplier = await Supplier.findByPk(supplierId, { transaction: t });
      } else if (supplierName) {
        [supplier] = await Supplier.findOrCreate({
          where: { name: supplierName.trim() },
          defaults: { phone: supplierPhone || null },
          transaction: t,
        });
      }

      if (!supplier) {
        await t.rollback();
        return res.status(400).json({
          success: false,
          message: "supplierId or supplierName is required",
        });
      }

      const section = sectionId
        ? await Section.findByPk(sectionId, { transaction: t })
        : null;
      const settings = await getOrCreateSettings(t);
      const usdRate = Number(settings.usdPrice) || 1;
      const sectionCurrency = section ? section.currency : "SDG";

      const activeShift = await Shift.findOne({
        where: { userId: req.user.id, status: "open" },
        transaction: t,
      });

      let computedTotalSdg = 0;
      const preparedItems = [];

      for (const item of lineItems) {
        const qty = Number(item.quantity) || 0;
        const rawUnitCost = Number(item.unitCost ?? item.price) || 0;

        const pricing = await computeProductPricing({
          sectionObj: section,
          rawPrice: rawUnitCost,
          profitPercent: item.profitPercent,
          transaction: t,
        });

        const subTotalSdg = Number((qty * pricing.companyPrice).toFixed(2));
        computedTotalSdg += subTotalSdg;

        let product = null;
        if (item.productId) {
          product = await Products.findByPk(item.productId, { transaction: t });
        }

        if (product) {
          await product.update(
            {
              quantity: Number(product.quantity) + qty,
              companyPrice: pricing.companyPrice,
              companyPriceUsd: pricing.companyPriceUsd,
              profitPercent: pricing.profitPercent,
              sellingPrice: pricing.sellingPrice,
              expiry: item.expiry || product.expiry,
              batchNumber: item.batchNumber || product.batchNumber,
            },
            { transaction: t }
          );
        } else {
          product = await Products.create(
            {
              name: item.name || "Unnamed Product",
              manufactory: item.manufactory || null,
              expiry: item.expiry || null,
              batchNumber: item.batchNumber || null,
              companyPrice: pricing.companyPrice,
              companyPriceUsd: pricing.companyPriceUsd,
              profitPercent: pricing.profitPercent,
              sellingPrice: pricing.sellingPrice,
              unit: item.unitType || item.unit || "Box",
              quantity: qty,
              sectionId: section ? section.id : null,
              categoryId: item.categoryId || null,
              barcode: item.barcode || null,
            },
            { transaction: t }
          );
        }

        preparedItems.push({
          quantity: qty,
          unitType: item.unitType || item.unit || "Box",
          unitCost: pricing.companyPrice,
          unitCostUsd: pricing.companyPriceUsd,
          subTotal: subTotalSdg,
          productId: product.id,
          supplierId: supplier.id,
        });
      }

      const paidSdg =
        sectionCurrency === "USD"
          ? Number((Number(paidAmount) * usdRate).toFixed(2))
          : Number(Number(paidAmount).toFixed(2));

      const purchase = await Purchases.create(
        {
          invoiceNumber: invoiceNumber || `PUR-${Date.now()}`,
          totalAmount: Number(computedTotalSdg.toFixed(2)),
          paidAmount: paidSdg,
          currency: sectionCurrency,
          exchangeRate: sectionCurrency === "USD" ? usdRate : null,
          status,
          userId: req.user.id,
          supplierId: supplier.id,
          sectionId: section ? section.id : null,
          shiftId: activeShift ? activeShift.id : null,
        },
        { transaction: t }
      );

      await PurchaseItems.bulkCreate(
        preparedItems.map((it) => ({ ...it, purchaseId: purchase.id })),
        { transaction: t }
      );

      let debt = await SupplierDebt.findOne({
        where: { supplierId: supplier.id },
        transaction: t,
      });

      const prevPurchases = debt ? Number(debt.TotalPurchases) : 0;
      const prevPaid = debt ? Number(debt.TotalPaid) : 0;
      const newTotalPurchases = Number((prevPurchases + computedTotalSdg).toFixed(2));
      const newTotalPaid = Number((prevPaid + paidSdg).toFixed(2));
      const balance = Number((newTotalPurchases - newTotalPaid).toFixed(2));
      const balanceStatus =
        balance > 0 ? "debt" : balance < 0 ? "credit" : "settled";

      if (debt) {
        await debt.update(
          {
            TotalPurchases: newTotalPurchases,
            TotalPaid: newTotalPaid,
            Balance: balance,
            LastTransactionDate: new Date(),
            BalanceStatus: balanceStatus,
          },
          { transaction: t }
        );
      } else {
        await SupplierDebt.create(
          {
            supplierId: supplier.id,
            TotalPurchases: newTotalPurchases,
            TotalPaid: newTotalPaid,
            Balance: balance,
            LastTransactionDate: new Date(),
            BalanceStatus: balanceStatus,
          },
          { transaction: t }
        );
      }

      await SupplierTransaction.create(
        {
          supplierId: supplier.id,
          type: "Purchase",
          amount: Number(computedTotalSdg.toFixed(2)),
          note: `Purchase Invoice ${purchase.invoiceNumber}`,
          transactionDate: new Date(),
        },
        { transaction: t }
      );

      if (paidSdg > 0) {
        await SupplierTransaction.create(
          {
            supplierId: supplier.id,
            type: "Payment",
            amount: paidSdg,
            note: `Initial payment for ${purchase.invoiceNumber}`,
            transactionDate: new Date(),
          },
          { transaction: t }
        );
      }

      await t.commit();

      sendEvent(req, "new-purchase", {
        purchaseId: purchase.id,
        invoiceNumber: purchase.invoiceNumber,
        totalAmount: purchase.totalAmount,
      });

      return res.status(201).json({
        success: true,
        message: "Purchase processed successfully",
        data: purchase,
      });
    } catch (err) {
      await t.rollback();
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to process purchase",
        error: err.message,
      });
    }
  }
}

module.exports = PurchaseController;
