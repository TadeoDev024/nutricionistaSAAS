// routes/viewsRoutes.js
const express = require('express');
const router = express.Router();

// Ruta para mostrar la página de Login/Registro
router.get('/login', (req, res) => {
    // Si ya está logueado, lo mandamos directo al dashboard
    if (req.session && req.session.userId) {
        return res.redirect('/dashboard');
    }
    res.render('login'); // Renderiza views/login.ejs
});

// Ruta temporal para el dashboard (hasta que armemos la vista real)
router.get('/dashboard', (req, res) => {
    if (!req.session || !req.session.userId) {
        return res.redirect('/login');
    }
    res.send(`<h1>Bienvenido al Dashboard del SaaS</h1> <p>Tu ID de sesión es: ${req.session.userId}</p>`);
});

module.exports = router;