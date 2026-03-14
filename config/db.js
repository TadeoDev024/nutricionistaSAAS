// config/db.js
const { Pool } = require('pg');
require('dotenv').config(); // Carga las variables de entorno

// Creamos la instancia del Pool con las credenciales de tu .env
const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT || 5432,
    
    // IMPORTANTE PARA PRODUCCIÓN:
    // Si más adelante despliegas la BD en la nube (Neon, Supabase, Render), 
    // la mayoría exige conexión cifrada (SSL). Descomenta la siguiente línea cuando subas a producción:
    // ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

// Probamos la conexión apenas arranca el servidor para detectar errores rápido
pool.connect((err, client, release) => {
    if (err) {
        console.error('❌ Error fatal: No se pudo conectar a PostgreSQL.', err.stack);
    } else {
        console.log('✅ Conexión exitosa al Pool de PostgreSQL');
    }
    // Siempre liberamos el cliente inicial para que vuelva al pool
    if (client) release();
});

// Exportamos el pool para usarlo en todos nuestros controladores y modelos
module.exports = pool;