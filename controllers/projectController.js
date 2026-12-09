const { Op } = require("sequelize");
const { Project, ProspectEstimation } = require("../models");
const estimationService = require("../services/prospectEstimationService");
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
          attributes: [
            "id", "clientCode", "name", "contactPerson", "mobile", "email", "gstin",
            // address and company: the "Quotation to" block of the quotation PDF
            "companyId", "location", "city", "state", "pinCode",
          ],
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

/* ---------------- BOQ / estimations of a project ---------------- */

// The project, its source tower and the estimation its accepted quotation was built on.
const loadProjectForEstimations = async (projectId) => {
  const project = await Project.findByPk(projectId, {
    attributes: ["id", "code", "name", "sourceTowerId", "sourceQuotationId"],
    include: [
      { association: "sourceTower", attributes: ["id", "towerName"], required: false },
      { association: "sourceQuotation", attributes: ["id", "quotationCode", "estimationId", "estimationCode"], required: false },
    ],
  });
  if (!project) throw Object.assign(new Error("Project not found."), { status: 404 });
  return project;
};

// GET /api/project/:id/estimations
// Every estimation (BOQ) version of the project's tower, newest first. The version the accepted
// quotation used is flagged `usedInQuotation` and returned as `quotationEstimationId`.
exports.getProjectEstimations = async (req, res) => {
  try {
    const project = await loadProjectForEstimations(req.params.id);
    const quotationEstimationId = project.sourceQuotation?.estimationId ?? null;
    const projectInfo = {
      id: project.id,
      code: project.code,
      name: project.name,
      quotation: project.sourceQuotation
        ? { id: project.sourceQuotation.id, quotationCode: project.sourceQuotation.quotationCode }
        : null,
    };

    if (!project.sourceTowerId) {
      return res.status(200).json({
        success: true,
        message: "This project has no source tower, so it has no estimations.",
        data: { project: projectInfo, tower: null, quotationEstimationId, versions: [] },
      });
    }

    const { tower, versions } = await estimationService.listVersions(project.sourceTowerId);
    const latestVersion = versions.length ? versions[0].version : null;

    return res.status(200).json({
      success: true,
      message: "Project estimations fetched successfully.",
      data: {
        project: projectInfo,
        tower,
        quotationEstimationId,
        versions: versions.map((version) => {
          const row = version.toJSON();
          return {
            ...row,
            isLatest: row.version === latestVersion,
            usedInQuotation: row.id === quotationEstimationId,
          };
        }),
      },
    });
  } catch (error) {
    return sendError(res, error, "Failed to get project estimations.", "Get Project Estimations Error");
  }
};

// GET /api/project/:id/estimations/:estimationId
// Full view of one estimation version (same data as GET /api/prospectEstimation/getById/:id),
// only when it belongs to the project's tower.
exports.getProjectEstimationById = async (req, res) => {
  try {
    const project = await loadProjectForEstimations(req.params.id);
    const estimation = await ProspectEstimation.findByPk(req.params.estimationId, { attributes: ["id", "towerId"] });
    if (!estimation || !project.sourceTowerId || estimation.towerId !== project.sourceTowerId) {
      return res.status(404).json({ success: false, message: "Estimation not found for this project." });
    }

    const data = await estimationService.getEstimationDetails(estimation.id);
    return res.status(200).json({ success: true, message: "Estimation fetched successfully.", data });
  } catch (error) {
    return sendError(res, error, "Failed to get estimation.", "Get Project Estimation Error");
  }
};
