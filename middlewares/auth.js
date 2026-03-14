// middlewares/auth.js

// 1. Verifica si el usuario está logueado
const isAuthenticated = (req, res, next) => {
    if (!req.session || !req.session.userId) {
        // Si usamos EJS, podemos redirigir al login
        return res.status(401).redirect('/login'); 
        // Si fuera API REST pura: return res.status(401).json({ error: 'No autorizado' });
    }
    next();
};

// 2. Verifica el rol del usuario (Ej: ['admin', 'nutricionista'])
const authorizeRoles = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.session.userId || !allowedRoles.includes(req.session.role)) {
            return res.status(403).send('Acceso denegado. Permisos insuficientes.');
        }
        next();
    };
};

// 3. El Guardián Multi-Tenant: Inyecta el tenant_id en la request para usarlo en los controladores
const requireTenant = (req, res, next) => {
    if (!req.session.tenantId) {
        return res.status(400).send('Error de contexto: Tenant no identificado.');
    }
    // Asignamos el tenantId al objeto req para que los controladores no tengan que buscarlo en la sesión
    req.currentTenantId = req.session.tenantId; 
    next();
};

module.exports = {
    isAuthenticated,
    authorizeRoles,
    requireTenant
};