require('dotenv').config(); // 👈 Importantísimo para leer tu archivo .env
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const session = require('express-session');

// Imports para el Web Socket y Base de datos (que armamos en la Fase 3)
const http = require('http'); 
const { Server } = require('socket.io');
const pool = require('./config/db'); 

// Inicialización de la app
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: { origin: "*" }
    
});
app.set('view engine', 'ejs');
app.set('views', './views');
app.use(helmet({
    contentSecurityPolicy: false,
}));
// Permite peticiones cruzadas y el envío de cookies de sesión
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true, 
    methods: ['GET', 'POST', 'PUT', 'DELETE']
}));

// Parsea el body de las peticiones (JSON y Formularios HTML)
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// --- 2. GESTIÓN DE SESIONES ---
app.use(session({
    secret: process.env.SESSION_SECRET || 'clave_super_secreta_desarrollo',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: process.env.NODE_ENV === 'production', // true solo si hay HTTPS
        httpOnly: true, // Previene ataques XSS (Cross-Site Scripting)
        maxAge: 1000 * 60 * 60 * 24 // La sesión dura 24 horas
    }
}));
const authRoutes = require('./routes/authRoutes');
const turnosRoutes = require('./routes/turnosRoutes'); 
const pagosRoutes = require('./routes/pagosRoutes');   

// --- USAR RUTAS ---
// Todo lo que vaya a /api/auth será manejado por authRoutes.js
app.use('/api/auth', authRoutes);
const viewsRoutes = require('./routes/viewsRoutes');
app.use('/api/turnos', turnosRoutes);
app.use('/api/pagos', pagosRoutes);
app.use('/', viewsRoutes);
// --- LÓGICA DE SOCKET.IO (CHAT EN TIEMPO REAL) ---
io.on('connection', (socket) => {
    console.log(`Usuario conectado al socket: ${socket.id}`);

    // 1. Unirse a la sala única del turno
    socket.on('join_room', ({ turnoId }) => {
        socket.join(`sala_${turnoId}`);
        console.log(`Usuario se unió a la sala del turno: ${turnoId}`);
    });

    // 2. Escuchar nuevos mensajes
    socket.on('send_message', async (data) => {
        const { turnoId, senderId, senderName, message } = data;

        try {
            // Guardar en PostgreSQL para el historial clínico
            const query = `
                INSERT INTO consultation_chats (appointment_id, sender_id, sender_name, message) 
                VALUES ($1, $2, $3, $4) RETURNING created_at
            `;
            const { rows } = await pool.query(query, [turnoId, senderId, senderName, message]);

            // Emitir el mensaje a todos en la sala (incluyendo la hora de la BD)
            io.to(`sala_${turnoId}`).emit('receive_message', {
                senderId,
                senderName,
                message,
                timestamp: rows[0].created_at
            });
        } catch (error) {
            console.error('Error al guardar mensaje en la BD:', error);
        }
    });

    socket.on('disconnect', () => {
        console.log('Usuario desconectado:', socket.id);
    });
});

// Cambiamos app.listen por server.listen
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`🚀 Servidor con WebSockets corriendo en el puerto ${PORT}`);
});