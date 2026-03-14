-- 1. Tabla de Tenants (Nutricionistas independientes o Clínicas)
CREATE TABLE tenants (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    subdomain VARCHAR(50) UNIQUE, -- Ej: 'dra-perez.misaas.com'
    status VARCHAR(20) DEFAULT 'active', -- active, inactive, pending_payment
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Roles del Sistema
CREATE TYPE user_role AS ENUM ('admin', 'nutricionista', 'paciente');

-- 3. Tabla Central de Usuarios
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    tenant_id INTEGER REFERENCES tenants(id) ON DELETE CASCADE,
    role user_role NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    -- REGLA CLAVE: El email debe ser único POR tenant. 
    -- Un paciente podría atenderse con dos nutricionistas distintos (2 tenants) usando el mismo email.
    CONSTRAINT unique_email_per_tenant UNIQUE (tenant_id, email)
);

-- 4. Tabla de Pacientes (Información Clínica)
CREATE TABLE patients_profiles (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    tenant_id INTEGER REFERENCES tenants(id) ON DELETE CASCADE,
    birth_date DATE,
    phone VARCHAR(20),
    clinical_notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices cruciales para el rendimiento de las consultas Multi-Tenant
CREATE INDEX idx_users_tenant ON users(tenant_id);
CREATE INDEX idx_patients_tenant ON patients_profiles(tenant_id);