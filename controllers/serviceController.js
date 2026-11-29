const { Op } = require('sequelize');
const Service = require('../models/serviceModel');

exports.getAllServices = async (req, res, next) => {
    try {
        const { search, sortBy = 'date', order = 'DESC' } = req.query;
        
        const whereClause = search ? { workDescription: { [Op.iLike]: `%${search}%` } } : {};
        
        const services = await Service.findAll({
            where: whereClause,
            order: [[sortBy, order.toUpperCase()]]
        });
        res.status(200).json(services);
    } catch (error) { next(error); }
};

exports.getServiceById = async (req, res, next) => {
    try {
        const service = await Service.findByPk(req.params.id);
        if (!service) return res.status(404).json({ error: 'Запись не найдена' });
        res.status(200).json(service);
    } catch (error) { next(error); }
};

exports.createService = async (req, res, next) => {
    try {
        const serviceData = { ...req.body, userId: req.user.id };
        const service = await Service.create(serviceData);
        res.status(201).json(service);
    } catch (error) { next(error); }
};

exports.updateService = async (req, res, next) => {
    try {
        const service = await Service.findByPk(req.params.id);
        if (!service) return res.status(404).json({ error: 'Запись не найдена' });

        if (service.userId !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Нет прав на редактирование чужой записи' });
        }

        await service.update(req.body);
        res.status(200).json(service);
    } catch (error) { next(error); }
};

exports.deleteService = async (req, res, next) => {
    try {
        const service = await Service.findByPk(req.params.id);
        if (!service) return res.status(404).json({ error: 'Запись не найдена' });
        
        await service.destroy();
        res.status(204).send();
    } catch (error) { next(error); }
};