const Settings = require("../app/controller/Settings.controller");
const Backup = require("../app/controller/Backup.controller");
const { AuthMiddleware, allowedRoles } = require("../app/middleware/auth");
const router = require("express").Router();

router.get("/", AuthMiddleware, Settings.get);
router.put("/", [AuthMiddleware, allowedRoles("admin")], Settings.update);

router.get("/backups", [AuthMiddleware, allowedRoles("admin")], Backup.listBackups);
router.post("/backup", [AuthMiddleware, allowedRoles("admin")], Backup.createBackup);
router.post("/restore", [AuthMiddleware, allowedRoles("admin")], Backup.restoreBackup);

module.exports = router;
