const router = require("express").Router();
const authenticate = require("../middlewares/authMiddleware");
const checkAccess = require("../middlewares/checkAccess");
const { validate } = require("../middlewares/validations");
const { MODULE_KEYS } = require("../utils/constants");
const {
  prospectIdParamRule,
  clientIdRule,
  clientListRules,
} = require("../middlewares/clientProjectValidation");
const clientController = require("../controllers/clientController");

// Conversion starts from the prospect screen; the Clients screen can use it too.
const CONVERT_SCREENS = [MODULE_KEYS.PROSPECTS, MODULE_KEYS.CLIENTS];

// ---------- convert prospect: legal entity -> client, tower (accepted quotation) -> project ----------

router.get(
  "/convert/preview/:prospectId",
  authenticate(), checkAccess(CONVERT_SCREENS),
  prospectIdParamRule,
  validate,
  clientController.getConversionPreview
);

router.post(
  "/convert/:prospectId",
  authenticate(), checkAccess(CONVERT_SCREENS),
  prospectIdParamRule,
  validate,
  clientController.convertProspect
);

// ---------- clients ----------

router.get(
  "/getAll",
  authenticate(), checkAccess(MODULE_KEYS.CLIENTS),
  clientListRules,
  validate,
  clientController.getAllClients
);

router.get(
  "/getById/:id",
  authenticate(), checkAccess(MODULE_KEYS.CLIENTS),
  clientIdRule,
  validate,
  clientController.getClientById
);

// approved quotations of the client's projects
router.get(
  "/:id/quotations",
  authenticate(), checkAccess(MODULE_KEYS.CLIENTS),
  clientIdRule,
  validate,
  clientController.getClientQuotations
);

module.exports = router;
