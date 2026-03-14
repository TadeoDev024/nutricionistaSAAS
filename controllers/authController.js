// controllers/authController.js
const bcrypt = require('bcryptjs');
const pool = require('../config/db');

const authController = {

    // 1. REGISTRO DEL PROFESIONAL (Crea el Tenant y el Usuario Admin/Nutricionista)
    registrarProfesional: async (req, res) => {
        const { clinicName, firstName, lastName, email, password } = req.body;

        // Iniciamos una Transacción SQL: O se guarda todo, o no se guarda nada.
        const client = await pool.connect();
        
        try {
            await client.query('BEGIN'); // Arranca la transacción

            // a) Crear el Tenant (Consultorio/Clínica)
            const insertTenantQuery = `
                INSERT INTO tenants (name) 
                VALUES ($1) RETURNING id
            `;
            const tenantResult = await client.query(insertTenantQuery, [clinicName]);
            const newTenantId = tenantResult.rows[0].id;

            // b) Encriptar la contraseña (Salt de 10 rondas, estándar de la industria)
            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash(password, salt);

            // c) Crear el Usuario asociado a ese Tenant con rol 'nutricionista'
            const insertUserQuery = `
                INSERT INTO users (tenant_id, role, first_name, last_name, email, password_hash) 
                VALUES ($1, 'nutricionista', $2, $3, $4, $5) RETURNING id, role
            `;
            const userResult = await client.query(insertUserQuery, [newTenantId, firstName, lastName, email, hashedPassword]);

            await client.query('COMMIT'); // Confirmamos los cambios en la BD

            // Autologueamos al usuario recién creado guardando sus datos en la sesión
            req.session.userId = userResult.rows[0].id;
            req.session.tenantId = newTenantId;
            req.session.role = userResult.rows[0].role;

            // Respondemos éxito (o redirigimos al dashboard si usamos vistas EJS directo)
            res.status(201).json({ message: 'Cuenta creada con éxito. Bienvenido a tu nuevo consultorio virtual.' });

        } catch (error) {
            await client.query('ROLLBACK'); // Si algo falla, deshacemos todo
            console.error('Error en registro:', error);
            
            // Manejo de error específico (ej. email duplicado)
            if (error.code === '23505') {
                return res.status(400).json({ error: 'El correo electrónico ya está registrado.' });
            }
            res.status(500).json({ error: 'Error interno al crear la cuenta.' });
        } finally {
            client.release(); // Devolvemos la conexión al Pool
        }
    },

    // 2. INICIO DE SESIÓN (Login)
    login: async (req, res) => {
        const { email, password } = req.body;

        try {
            // Buscamos al usuario por su email
            const query = `SELECT * FROM users WHERE email = $1 LIMIT 1`;
            const { rows } = await pool.query(query, [email]);
            const user = rows[0];

            // Si el usuario no existe
            if (!user) {
                return res.status(401).json({ error: 'Credenciales inválidas.' });
            }

            // Comparamos la contraseña ingresada con el Hash de la BD
            const isMatch = await bcrypt.compare(password, user.password_hash);
            if (!isMatch) {
                return res.status(401).json({ error: 'Credenciales inválidas.' });
            }

            // Si todo está OK, levantamos la sesión
            req.session.userId = user.id;
            req.session.tenantId = user.tenant_id;
            req.session.role = user.role;

            // Dependiendo del rol, podrías redirigir a un lado o a otro
            res.json({ 
                message: 'Login exitoso', 
                redirectUrl: user.role === 'nutricionista' ? '/dashboard' : '/paciente/turnos'
            });

        } catch (error) {
            console.error('Error en login:', error);
            res.status(500).json({ error: 'Error interno del servidor.' });
        }
    },

    // 3. CERRAR SESIÓN (Logout)
    logout: (req, res) => {
        req.session.destroy((err) => {
            if (err) {
                console.error('Error al destruir la sesión:', err);
                return res.status(500).json({ error: 'No se pudo cerrar la sesión' });
            }
            res.clearCookie('connect.sid'); // Borramos la cookie de la sesión del navegador
            res.json({ message: 'Sesión cerrada correctamente', redirectUrl: '/login' });
        });
    }
};

module.exports = authController;