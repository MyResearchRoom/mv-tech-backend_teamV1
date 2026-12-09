const ADMIN = "ADMIN";
const DESIGN_HEAD = "DESIGN HEAD";
const INVENTORY_MANAGER = "INVENTORY MANAGER";
const PROJECT_MANAGER = "PROJECT MANAGER";
const ACCOUNT_MANAGER = "ACCOUNT MANAGER";
const CLIENT_MANAGER = "CLIENT MANAGER";

// typeCode values allowed in master_dropdown_values.
// To add a new dropdown later, add one entry here.
const MASTER_TYPE_CODES = Object.freeze({
  // prospects
  PROSPECT_TYPE: "PROSPECT_TYPE",
  BUILDER_PROJECT_TYPE: "BUILDER_PROJECT_TYPE",
  // prospect_projects
  PROJECT_TYPE: "PROJECT_TYPE",
  PROJECT_STATUS: "PROJECT_STATUS",
  // prospect_projects.fireAuthorityId and clients.fireAuthorityId
  FIRE_AUTHORITY: "FIRE_AUTHORITY",
  // prospect_towers
  TOWER_OCCUPANCY: "TOWER_OCCUPANCY",
  TOWER_STATUS: "TOWER_STATUS",
  // inventory_items
  ITEM_COMPANY: "ITEM_COMPANY",
  ITEM_CATEGORY: "ITEM_CATEGORY",
  ITEM_GROUP: "ITEM_GROUP",
  ITEM_TYPE: "ITEM_TYPE",
  ITEM_UNIT: "ITEM_UNIT",
  // companies
  COMPANY_TYPE: "COMPANY_TYPE",
  // companyGstRegistrations
  GST_REGISTRATION_TYPE: "GST_REGISTRATION_TYPE",
  GST_DEFAULT_CONFIGURATION: "GST_DEFAULT_CONFIGURATION",

  //user for employee 
  EMPLOYEE_TYPE:"EMPLOYEE_TYPE",
  DEPARTMENT: "DEPARTMENT",
  DESIGNATION: "DESIGNATION",
  // prospect room
  ROOM_TYPE:"ROOM_TYPE",
  // prospect_tower_floors (system values BASEMENT, GROUND, PODIUM ... can't be renamed/deleted)
  FLOOR_TYPE: "FLOOR_TYPE",
  // lower floors between Ground and the upper floors (PODIUM system value, STILT ...)
  LOWER_FLOOR_TYPE: "LOWER_FLOOR_TYPE",
  // quotations (quotation_scopes)
  SCOPE_INCLUSION: "SCOPE_INCLUSION",
  SCOPE_EXCLUSION: "SCOPE_EXCLUSION",
  // quotations.warrantyStartsFromId
  WARRANTY_STARTS_FROM: "WARRANTY_STARTS_FROM",
});

// Sidebar screen keys (modules.key). Same values as the frontend sidebarMenu.js keys.
// Used with checkAccess() on routes: checkAccess(MODULE_KEYS.PROSPECTS)
const MODULE_KEYS = Object.freeze({
  DASHBOARD: "dashboard",
  PROSPECTS: "prospects",
  CLIENTS: "clients",
  PROJECTS: "projects",
  DESIGN_DRAWINGS: "design-drawings",
  BOQ_ESTIMATION: "boq-estimation",
  QUOTATIONS_PO: "quotations-po",
  PROCUREMENT: "procurement",
  INVENTORY_GRN: "inventory-grn",
  EXECUTION: "execution",
  FINANCE_ACCOUNTS: "finance-accounts",
  APPROVALS: "approvals",
  REPORTS: "reports",
  SETTINGS: "settings",
});

module.exports = {
  MASTER_TYPE_CODES,
  MODULE_KEYS,
  ADMIN,
  DESIGN_HEAD,
  INVENTORY_MANAGER,
  PROJECT_MANAGER,
  ACCOUNT_MANAGER,
  CLIENT_MANAGER,
};