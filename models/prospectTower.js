const { Model, DataTypes } = require('sequelize');

module.exports = (sequelize) => {
    class ProspectTower extends Model {
        static associate(models) {
            ProspectTower.belongsTo(models.ProspectProject, {
                foreignKey: 'prospectProjectId', as: 'prospectProject'
            });

            ProspectTower.hasMany(models.ProspectTowerFloor, {
                foreignKey: 'towerId', as: 'floorRecords', onDelete: 'CASCADE'
            });

            ProspectTower.hasMany(models.ProspectUnit, {
                foreignKey: 'towerId', as: 'units', onDelete: 'CASCADE'
            });

            ProspectTower.hasMany(models.ProspectEstimation, {
                foreignKey: 'towerId', as: 'estimations'
            });

            ProspectTower.belongsTo(models.MasterDropdownValue, {
                foreignKey: 'occupancyId', as: 'occupancyMaster'
            });

            ProspectTower.belongsTo(models.MasterDropdownValue, {
                foreignKey: 'statusId', as: 'statusMaster'
            });

            // the first project this tower became when the prospect was converted. Once a tower
            // has a project its layout and estimation are read-only.
            ProspectTower.hasOne(models.Project, {
                foreignKey: 'sourceTowerId', as: 'convertedProject', constraints: false
            });
            // every project of this tower: one per accepted quotation (floor-wise quotations)
            ProspectTower.hasMany(models.Project, {
                foreignKey: 'sourceTowerId', as: 'convertedProjects', constraints: false
            });
        }
    }

    ProspectTower.init(
        {
            id: {
                type: DataTypes.INTEGER,
                primaryKey: true,
                autoIncrement: true,
                allowNull: false
            },
            prospectProjectId: {
                type: DataTypes.INTEGER,
                allowNull: false
            },
            towerName: {
                type: DataTypes.STRING(100),
                allowNull: false
            },
           
            occupancy: {
                type: DataTypes.STRING(30),
                allowNull: true
            },
            
            status: {
                type: DataTypes.STRING(50),
                allowNull: true
            },
            // point to master_dropdown_values
            occupancyId: {
                type: DataTypes.INTEGER,
                allowNull: true
            },
            statusId: {
                type: DataTypes.INTEGER,
                allowNull: true
            },
            heightM: {
                type: DataTypes.DECIMAL(8, 2),
                allowNull: true
            },
            floors: {
                type: DataTypes.INTEGER,
                allowNull: true
            },
            basements: {
                type: DataTypes.INTEGER,
                allowNull: false,
                defaultValue: 0
            },
            podiums: {
                type: DataTypes.INTEGER,
                allowNull: false,
                defaultValue: 0
            },
            builtUpArea: {
                type: DataTypes.DECIMAL(12, 2),
                allowNull: true
            },

        },
        {
            sequelize,
            modelName: "ProspectTower",
            tableName: "prospect_towers",
            timestamps: true,
            indexes: [
                { fields: ['prospectProjectId'] },
                { unique: true, fields: ['prospectProjectId', 'towerName'] }
            ]
        }
    );

    return ProspectTower;
};