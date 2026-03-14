// routes/turnosRoutes.js
const express = require('express');
const router = express.Router();
const turnosController = require('../controllers/turnosController');
const { isAuthenticated, requireTenant } = require('../middlewares/auth');

// 1. Obtener turnos de un profesional (Para pintar el calendario)
// Usamos requireTenant porque necesitamos saber de qué nutricionista estamos viendo la agenda
router.get('/', requireTenant, turnosController.listarTurnos);

// 2. Agendar un nuevo turno
// El usuario DEBE estar logueado (isAuthenticated) y estar viendo el perfil de un doc (requireTenant)
router.post('/', isAuthenticated, requireTenant, turnosController.crearTurno);

// 3. Cancelar un turno
// Solo necesita estar logueado (el controlador ya verifica que el turno le pertenezca a este paciente)
router.delete('/:turnoId', isAuthenticated, turnosController.cancelarTurno);

module.exports = router;