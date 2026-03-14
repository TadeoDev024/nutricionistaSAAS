CREATE TABLE consultation_chats (
    id SERIAL PRIMARY KEY,
    appointment_id INTEGER REFERENCES appointments(id) ON DELETE CASCADE,
    sender_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    sender_name VARCHAR(100), -- Guardamos el nombre para no hacer JOINs costosos en el chat en vivo
    message TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índice para cargar el historial rápido al abrir la sala
CREATE INDEX idx_chat_appointment ON consultation_chats(appointment_id);