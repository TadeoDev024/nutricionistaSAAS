// controllers/turnosController.js
const pool = require('../config/db'); // Asumiendo que configuraste el pool de pg aquí

const turnosController = {
    // 1. Crear un turno validando disponibilidad
    crearTurno: async (req, res) => {
        const { startTime, endTime, notes } = req.body;
        const tenantId = req.currentTenantId; // Viene del middleware de la Fase 1
        const patientId = req.session.userId; 

        try {
            // Lógica Core: Validar que no haya otro turno activo en ese rango horario para este Nutricionista
            const checkQuery = `
                SELECT id FROM appointments 
                WHERE tenant_id = $1 
                AND status = 'scheduled'
                AND (start_time, end_time) OVERLAPS ($2::TIMESTAMP, $3::TIMESTAMP)
            `;
            const { rows: conflictos } = await pool.query(checkQuery, [tenantId, startTime, endTime]);

            if (conflictos.length > 0) {
                return res.status(400).json({ error: 'El horario seleccionado ya no está disponible.' });
            }

            // Si está libre, insertamos
            const insertQuery = `
                INSERT INTO appointments (tenant_id, patient_id, start_time, end_time, notes)
                VALUES ($1, $2, $3, $4, $5) RETURNING *
            `;
            const { rows: nuevoTurno } = await pool.query(insertQuery, [tenantId, patientId, startTime, endTime, notes]);

            res.status(201).json({ message: 'Turno agendado con éxito', turno: nuevoTurno[0] });
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: 'Error interno al crear el turno.' });
        }
    },

    // 2. Listar turnos disponibles/ocupados (Para renderizar el calendario)
    listarTurnos: async (req, res) => {
        const tenantId = req.currentTenantId;
        try {
            const query = `
                SELECT id, start_time, end_time, status 
                FROM appointments 
                WHERE tenant_id = $1 AND start_time >= NOW()
                ORDER BY start_time ASC
            `;
            const { rows: turnos } = await pool.query(query, [tenantId]);
            res.json(turnos);
        } catch (error) {
            res.status(500).json({ error: 'Error al obtener los turnos.' });
        }
    },

    // 3. Cancelar turno
    cancelarTurno: async (req, res) => {
        const { turnoId } = req.params;
        const patientId = req.session.userId;

        try {
            // Solo el paciente dueño del turno (o el admin/nutricionista) puede cancelarlo
            const query = `
                UPDATE appointments 
                SET status = 'cancelled' 
                WHERE id = $1 AND patient_id = $2 
                RETURNING id
            `;
            const { rowCount } = await pool.query(query, [turnoId, patientId]);

            if (rowCount === 0) return res.status(404).json({ error: 'Turno no encontrado o no autorizado.' });
            
            res.json({ message: 'Turno cancelado correctamente.' });
        } catch (error) {
            res.status(500).json({ error: 'Error al cancelar el turno.' });
        }
    }
};

module.exports = turnosController;