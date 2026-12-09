const router = require("express").Router();
const authenticate = require("../middlewares/authMiddleware");
const checkAccess = require("../middlewares/checkAccess");
const { validate } = require("../middlewares/validations");
const { MODULE_KEYS } = require("../utils/constants");
const { projectIdRule, projectListRules } = require("../middlewares/clientProjectValidation");
const projectController = require("../controllers/projectController");

// a client's projects are also shown on the Clients screen
const PROJECT_READ_SCREENS = [MODULE_KEYS.PROJECTS, MODULE_KEYS.CLIENTS];

router.get(
  "/getAll",
  authenticate(), checkAccess(PROJECT_READ_SCREENS),
  projectListRules,
  validate,
  projectController.getAllProjects
);

router.get(
  "/getById/:id",
  authenticate(), checkAccess(PROJECT_READ_SCREENS),
  projectIdRule,
  validate,
  projectController.getProjectById
);

module.exports = router;
