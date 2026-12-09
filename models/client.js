const { Model, DataTypes } = require('sequelize');

// A client is a converted legal entity (prospect_projects row): its details are copied here
// when the prospect is converted. Each of its towers with an accepted quotation becomes a Project.
module.exports = (sequelize) => {
    class Client extends Model {
        static associate(models) {
            Client.belongsTo(models.Company, { foreignKey: 'companyId', as: 'company' });
            Client.belongsTo(models.User, { foreignKey: 'createdBy', as: 'creator' });

            Client.belongsTo(models.Prospect, { foreignKey: 'sourceProspectId', as: 'sourceProspect' });
            Client.belongsTo(models.ProspectProject, {
                foreignKey: 'sourceProspectProjectId', as: 'sourceProspectProject'
            });

            Client.belongsTo(models.MasterDropdownValue, {
                foreignKey: 'fireAuthorityId', as: 'fireAuthorityMaster'
            });

            Client.hasMany(models.Project, { foreignKey: 'clientId', as: 'projects' });

            Client.hasMany(models.Document, {
                foreignKey: 'ownerId', constraints: false, as: 'documents',
                scope: { ownerType: 'client' }
            });
            Client.hasMany(models.ActivityLog, {
                foreignKey: 'entityId', constraints: false, as: 'activities',
                scope: { entityType: 'client' }
            });
        }
    }

    Client.init(
        {
            id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
            clientCode: { type: DataTypes.STRING(30), allowNull: false, unique: true }, // CLT-2026-1
            companyId: { type: DataTypes.INTEGER, allowNull: true },

            // copied from prospect_projects
            name: { type: DataTypes.STRING(200), allowNull: false },
            entityCode: { type: DataTypes.STRING(30), allowNull: true },
            clientTypeId: { type: DataTypes.INTEGER, allowNull: true },
            clientType: { type: DataTypes.STRING(200), allowNull: true },
            contactPerson: { type: DataTypes.STRING(100), allowNull: true },
            mobile: { type: DataTypes.STRING(20), allowNull: true },
            email: { type: DataTypes.STRING(150), allowNull: true },
            website: { type: DataTypes.STRING(200), allowNull: true },
            gstin: { type: DataTypes.STRING(15), allowNull: true },
            pan: { type: DataTypes.STRING(10), allowNull: true },
            location: { type: DataTypes.STRING(200), allowNull: true },
            city: { type: DataTypes.STRING(80), allowNull: true },
            state: { type: DataTypes.STRING(80), allowNull: true },
            pinCode: { type: DataTypes.STRING(10), allowNull: true },
            country: { type: DataTypes.STRING(60), allowNull: true, defaultValue: 'India' },
            fireAuthority: { type: DataTypes.STRING(150), allowNull: true }, // copied FIRE_AUTHORITY name
            fireAuthorityId: { type: DataTypes.INTEGER, allowNull: true }, // master_dropdown_values (FIRE_AUTHORITY)
            fireRequirements: { type: DataTypes.TEXT, allowNull: true },
            description: { type: DataTypes.TEXT, allowNull: true },

            status: { type: DataTypes.ENUM('ACTIVE', 'INACTIVE'), allowNull: false, defaultValue: 'ACTIVE' },

            sourceProspectId: { type: DataTypes.INTEGER, allowNull: true },
            sourceProspectProjectId: { type: DataTypes.INTEGER, allowNull: true, unique: true },

            createdBy: { type: DataTypes.INTEGER, allowNull: true },
        },
        {
            sequelize,
            modelName: 'Client',
            tableName: 'clients',
            timestamps: true,
            indexes: [
                { fields: ['companyId'], name: 'idx_clients_company_id' },
                { fields: ['status'], name: 'idx_clients_status' },
                { fields: ['sourceProspectId'], name: 'idx_clients_source_prospect' },
                { fields: ['gstin'], name: 'idx_clients_gstin' },
            ],
        }
    );

    return Client;
};
