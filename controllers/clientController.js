const { Op } = require("sequelize");
const { Client, Project } = require("../models");
const prospectConversionService = require("../services/prospectConversionService");
const { validateQueryParams } = require("../utils/validateQueryParams");
const { masterIncludes } = require("../utils/masterDropdownFields");

const sendError = (res, error, fallback, label) => {
  if (error.status) {
    return res.status(error.status).json({ success: false, message: error.message });
  }
  console.error(`${label}:`, error);
  return res.status(500).json({ success: false, message: fallback });
};

/* ---------------- Convert prospect -> clients + projects ---------------- */

// GET /api/client/convert/preview/:prospectId
// What converting would create: a client per legal entity and a project per tower with an
// accepted quotation, plus the towers that would be skipped. Nothing is saved.
exports.getConversionPreview = async (req, res) => {
  try {
    const data = await prospectConversionService.getConversionPreview(Number(req.params.prospectId));
    return res.status(200).json({ success: true, message: "Conversion preview fetched successfully.", data });
  } catch (error) {
    return sendError(res, error, "Failed to get conversion preview.", "Conversion Preview Error");
  }
};

// POST /api/client/convert/:prospectId
// Converts the towers with an ACCEPTED quotation that aren't projects yet (400 when none has
// one, 409 when they all already are). Can be called again after more quotations are accepted:
// new projects go under the legal entity's existing client. Prospect data is kept; the prospect
// becomes PARTIALLY_CONVERTED, or CONVERTED once every tower is a project.
exports.convertProspect = async (req, res) => {
  try {
    const data = await prospectConversionService.convertProspect(Number(req.params.prospectId), req.user);
    const projectCount = data.clients.reduce((sum, client) => sum + client.projects.length, 0);
    const newClients = data.clients.filter((client) => client.isNewClient).length;
    const parts = [
      newClients ? `${newClients} client(s) created` : null,
      `${projectCount} project(s) created`,
      data.clients.length > newClients ? `added to existing client(s)` : null,
    ].filter(Boolean);
    const remaining = data.skippedTowers.length
      ? ` ${data.skippedTowers.length} tower(s) can be converted once their quotation is accepted.`
      : "";
    return res.status(201).json({
      success: true,
      message: `Prospect converted: ${parts.join(", ")}.${remaining}`,
      data,
    });
  } catch (error) {
    if (error.name === "SequelizeUniqueConstraintError") {
      return res.status(409).json({
        success: false,
        message: "A client or project code was taken at the same time, or this prospect was already converted. Please try again.",
      });
    }
    return sendError(res, error, "Failed to convert prospect.", "Convert Prospect Error");
  }
};

/* ---------------- Clients ---------------- */

// GET /api/client/getAll?companyId=&searchTerm=&status=&sourceProspectId=&page=&limit=
exports.getAllClients = async (req, res) => {
  try {
    const { page, limit, offset, searchTerm, isAll } = validateQueryParams(req.query);
    const { companyId, status, sourceProspectId, source } = req.query;

    const where = { companyId: Number(companyId) };
    if (status && status !== "all") where.status = status;
    if (source && source !== "all") where.source = source;
    if (sourceProspectId) where.sourceProspectId = Number(sourceProspectId);
    if (searchTerm) {
      const like = `%${searchTerm}%`;
      where[Op.or] = [
        { clientCode: { [Op.like]: like } },
        { name: { [Op.like]: like } },
        { contactPerson: { [Op.like]: like } },
        { mobile: { [Op.like]: like } },
        { email: { [Op.like]: like } },
        { gstin: { [Op.like]: like } },
      ];
    }

    const { rows, count } = await Client.findAndCountAll({
      where,
      include: [
        { association: "sourceProspect", attributes: ["id", "prospectCode", "companyName"], required: false },
        {
          association: "projects",
          attributes: ["id", "code", "name", "status", "contractValue"],
          required: false,
          include: [
            { association: "sourceQuotation", attributes: ["id", "quotationCode", "acceptedAt"], required: false },
          ],
        },
      ],
      order: [["createdAt", "DESC"]],
      distinct: true,
      ...(isAll ? {} : { limit, offset }),
    });

    return res.status(200).json({
      success: true,
      message: "Clients fetched successfully.",
      data: rows.map((row) => row.toJSON()),
      pagination: {
        totalRecords: count,
        totalPages: isAll ? 1 : Math.ceil(count / limit),
        currentPage: isAll ? 1 : page,
        itemsPerPage: isAll ? count : limit,
        isAll,
      },
    });
  } catch (error) {
    return sendError(res, error, "Failed to get clients.", "Get All Clients Error");
  }
};

// GET /api/client/getById/:id  (with its projects and where it came from)
exports.getClientById = async (req, res) => {
  try {
    const client = await Client.findByPk(req.params.id, {
      include: [
        { association: "creator", attributes: ["id", "name"], required: false },
        ...masterIncludes("Client"),
        { association: "sourceProspect", attributes: ["id", "prospectCode", "companyName", "builderProjectName"], required: false },
        { association: "sourceProspectProject", attributes: ["id", "projectName", "entityCode"], required: false },
        {
          association: "projects",
          separate: true,
          order: [["id", "ASC"]],
          include: [
            { association: "sourceTower", attributes: ["id", "towerName"], required: false },
            { association: "sourceQuotation", attributes: ["id", "quotationCode", "grandTotal", "acceptedAt"], required: false },
          ],
        },
      ],
    });
    if (!client) {
      return res.status(404).json({ success: false, message: "Client not found." });
    }

    const data = client.toJSON();
    data.totalContractValue = (data.projects || [])
      .reduce((sum, project) => sum + Number(project.contractValue || 0), 0);

    return res.status(200).json({ success: true, message: "Client fetched successfully.", data });
  } catch (error) {
    return sendError(res, error, "Failed to get client.", "Get Client By Id Error");
  }
};

const APPROVED_QUOTATION_ATTRIBUTES = [
  "id", "quotationNo", "revision", "quotationCode", "title", "status",
  "prospectId", "prospectProjectId", "towerId", "estimationId", "estimationCode", "estimationVersion",
  "quotationDate", "validUntil", "acceptedAt",
  "subTotal", "gstTotal", "labourTotal", "discountAmount", "grandTotal",
  "deliveryPeriodValue", "deliveryPeriodUnit", "executionPeriodValue", "executionPeriodUnit",
  "warrantyMonths", "defectLiabilityMonths",
];

// GET /api/client/:id/quotations
// The approved (ACCEPTED) quotation of each of the client's projects: the quotation its tower
// was converted with. Newest acceptance first, with totals.
exports.getClientQuotations = async (req, res) => {
  try {
    const client = await Client.findByPk(req.params.id, { attributes: ["id", "clientCode", "name"] });
    if (!client) {
      return res.status(404).json({ success: false, message: "Client not found." });
    }

    const projects = await Project.findAll({
      where: { clientId: client.id },
      attributes: ["id", "code", "name", "status", "contractValue", "startDate", "dueDate", "sourceProspectId"],
      include: [
        { association: "sourceTower", attributes: ["id", "towerName"], required: false },
        { association: "sourceProspect", attributes: ["id", "prospectCode"], required: false },
        {
          association: "sourceQuotation",
          attributes: APPROVED_QUOTATION_ATTRIBUTES,
          required: true,
          include: [{ association: "accepter", attributes: ["id", "name"], required: false }],
        },
      ],
      order: [["id", "ASC"]],
    });

    const data = projects
      .map((project) => {
        const { sourceQuotation, sourceTower, sourceProspect, ...projectFields } = project.toJSON();
        return {
          ...sourceQuotation,
          prospectCode: sourceProspect?.prospectCode || null,
          tower: sourceTower || null,
          project: projectFields,
        };
      })
      .sort((a, b) => new Date(b.acceptedAt || 0) - new Date(a.acceptedAt || 0));

    const totalValue = data.reduce((sum, quotation) => sum + Number(quotation.grandTotal || 0), 0);

    return res.status(200).json({
      success: true,
      message: "Client quotations fetched successfully.",
      data,
      summary: { count: data.length, totalValue: Math.round(totalValue * 100) / 100 },
    });
  } catch (error) {
    return sendError(res, error, "Failed to get client quotations.", "Get Client Quotations Error");
  }
};
