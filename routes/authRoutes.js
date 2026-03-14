// routes/authRoutes.js
const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// Ruta para registrar un nuevo profesional/clínica
// POST http://localhost:3000/api/auth/registro
router.post('/registro', authController.registrarProfesional);

// Ruta para iniciar sesión
// POST http://localhost:3000/api/auth/login
router.post('/login', authController.login);

// Ruta para cerrar sesión
// POST http://localhost:3000/api/auth/logout
router.post('/logout', authController.logout);

module.exports = router;