// routes/pagosRoutes.js
const express = require('express');
const router = express.Router();
const pagosController = require('../controllers/pagosController');
const { isAuthenticated, requireTenant } = require('../middlewares/auth');

// Rutas protegidas (El usuario debe estar logueado en la sesión)
router.post('/suscripcion', isAuthenticated, requireTenant, pagosController.generarPagoSuscripcion);
router.post('/consulta', isAuthenticated, requireTenant, pagosController.generarPagoConsulta);

// Webhook PÚBLICO (MercadoPago debe poder enviarle un POST sin estar logueado)
router.post('/webhook-suscripcion', pagosController.webhookSuscripcion);

module.exports = router;