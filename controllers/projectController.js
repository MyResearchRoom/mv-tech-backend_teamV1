const { Op } = require("sequelize");
const { Project } = require("../models");
const { validateQueryParams } = require("../utils/validateQueryParams");

const sendError = (res, error, fallback, label) => {
  if (error.status) {
    return res.status(error.status).json({ success: false, message: error.message });
  }
  console.error(`${label}:`, error);
  return res.status(500).json({ success: false, message: fallback });
};

// GET /api/project/getAll?companyId=&clientId=&status=&searchTerm=&page=&limit=
exports.getAllProjects = async (req, res) => {
  try {
    const { page, limit, offset, searchTerm, isAll } = validateQueryParams(req.query);
    const { companyId, clientId, status, sourceProspectId } = req.query;

    const where = { companyId: Number(companyId) };
    if (clientId) where.clientId = Number(clientId);
    if (sourceProspectId) where.sourceProspectId = Number(sourceProspectId);
    if (status && status !== "all") where.status = status;
    if (searchTerm) {
      const like = `%${searchTerm}%`;
      where[Op.or] = [
        { code: { [Op.like]: like } },
        { name: { [Op.like]: like } },
        { location: { [Op.like]: like } },
        { projectManager: { [Op.like]: like } },
        { "$client.name$": { [Op.like]: like } },
      ];
    }

    const { rows, count } = await Project.findAndCountAll({
      where,
      include: [
        { association: "client", attributes: ["id", "clientCode", "name"], required: false },
        { association: "sourceTower", attributes: ["id", "towerName"], required: false },
      ],
      order: [["createdAt", "DESC"]],
      distinct: true,
      subQuery: false,
      ...(isAll ? {} : { limit, offset }),
    });

    return res.status(200).json({
      success: true,
      message: "Projects fetched successfully.",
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
    return sendError(res, error, "Failed to get projects.", "Get All Projects Error");
  }
};

// GET /api/project/getById/:id  (with its client, source tower and accepted quotation)
exports.getProjectById = async (req, res) => {
  try {
    const project = await Project.findByPk(req.params.id, {
      include: [
        { association: "creator", attributes: ["id", "name"], required: false },
        {
          association: "client",
          attributes: ["id", "clientCode", "name", "contactPerson", "mobile", "email", "gstin"],
          required: false,
        },
        { association: "sourceProspect", attributes: ["id", "prospectCode", "companyName"], required: false },
        { association: "sourceTower", attributes: ["id", "towerName", "floors", "basements", "podiums"], required: false },
        {
          association: "sourceQuotation",
          attributes: [
            "id", "quotationCode", "title", "status", "grandTotal", "quotationDate", "acceptedAt",
            "deliveryPeriodValue", "deliveryPeriodUnit", "executionPeriodValue", "executionPeriodUnit",
          ],
          required: false,
        },
      ],
    });
    if (!project) {
      return res.status(404).json({ success: false, message: "Project not found." });
    }
    return res.status(200).json({ success: true, message: "Project fetched successfully.", data: project.toJSON() });
  } catch (error) {
    return sendError(res, error, "Failed to get project.", "Get Project By Id Error");
  }
};
