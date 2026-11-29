const express = require('express');
const router = express.Router();
const serviceController = require('../controllers/serviceController');
const authMiddleware = require('../middlewares/authMiddleware');
const roleGuard = require('../middlewares/roleGuard');
const { validate, serviceSchema } = require('../validations/schemas');

router.get('/', authMiddleware, serviceController.getAllServices);
router.get('/:id', authMiddleware, serviceController.getServiceById);
router.post('/', authMiddleware, validate(serviceSchema), serviceController.createService);
router.put('/:id', authMiddleware, validate(serviceSchema), serviceController.updateService);
router.delete('/:id', authMiddleware, roleGuard(['admin']), serviceController.deleteService);

module.exports = router;