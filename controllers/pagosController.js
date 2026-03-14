// controllers/pagosController.js
const { saasClient, Preference, Payment, MercadoPagoConfig } = require('../utils/mercadopago');
const pool = require('../config/db');

const pagosController = {

    // 1. Endpoint: El Nutricionista paga su suscripción a tu SaaS
    generarPagoSuscripcion: async (req, res) => {
        const tenantId = req.currentTenantId; // ID de la clínica/profesional

        try {
            const preference = new Preference(saasClient);
            const result = await preference.create({
                body: {
                    items: [{
                        id: 'plan_mensual_pro',
                        title: 'Suscripción Mensual Profesional - Mi SaaS Nutrición',
                        quantity: 1,
                        unit_price: 25000, // Precio en ARS (25.000)
                        currency_id: 'ARS'
                    }],
                    // CLAVE: Pasamos el tenantId como referencia para saber quién pagó cuando llegue el Webhook
                    external_reference: tenantId.toString(), 
                    back_urls: {
                        success: 'https://tudominio.com/dashboard?pago=exito',
                        failure: 'https://tudominio.com/dashboard?pago=error',
                        pending: 'https://tudominio.com/dashboard?pago=pendiente'
                    },
                    auto_return: 'approved',
                    notification_url: 'https://tudominio.com/api/pagos/webhook-suscripcion'
                }
            });

            // Devolvemos la URL a la que el frontend debe redirigir al nutricionista
            res.json({ init_point: result.init_point });
        } catch (error) {
            console.error('Error al generar preferencia:', error);
            res.status(500).json({ error: 'Error al procesar el pago' });
        }
    },

    // 2. Endpoint Webhook: Escucha silenciosamente a MercadoPago
    webhookSuscripcion: async (req, res) => {
        // MP envía un POST cuando hay una actualización de estado
        const { type, data } = req.body;

        if (type === 'payment') {
            try {
                // Por seguridad, NO confiamos en el body. Consultamos a MP con el ID recibido:
                const paymentInstance = new Payment(saasClient);
                const paymentInfo = await paymentInstance.get({ id: data.id });

                if (paymentInfo.status === 'approved') {
                    const tenantId = paymentInfo.external_reference;

                    // Actualizamos la base de datos: El profesional ya puede usar el sistema
                    const query = `UPDATE tenants SET status = 'active' WHERE id = $1`;
                    await pool.query(query, [tenantId]);
                    
                    console.log(`✅ Tenant ${tenantId} activado exitosamente por pago.`);
                }
            } catch (error) {
                console.error('Error procesando el webhook:', error);
                return res.status(500).send('Error interno');
            }
        }
        
        // Siempre hay que responder 200 rápido a MercadoPago para que no reintente
        res.status(200).send('Webhook recibido');
    },

    // 3. Endpoint: El Paciente le paga una consulta directamente al Nutricionista
    generarPagoConsulta: async (req, res) => {
        const tenantId = req.currentTenantId;
        const { turnoId, precioConsulta } = req.body;

        try {
            // Buscamos las credenciales de MercadoPago DEL NUTRICIONISTA en la BD
            const credencialesQuery = `SELECT mp_access_token FROM tenants WHERE id = $1`;
            const { rows } = await pool.query(credencialesQuery, [tenantId]);
            
            if (!rows[0] || !rows[0].mp_access_token) {
                return res.status(400).json({ error: 'El profesional no tiene configurado MercadoPago' });
            }

            // Inicializamos un cliente TEMPORAL usando el token del profesional
            const tenantClient = new MercadoPagoConfig({ accessToken: rows[0].mp_access_token });
            const preference = new Preference(tenantClient);

            const result = await preference.create({
                body: {
                    items: [{
                        title: `Consulta Nutricional - Turno #${turnoId}`,
                        quantity: 1,
                        unit_price: Number(precioConsulta),
                        currency_id: 'ARS'
                    }],
                    // El dinero va directo a la cuenta del nutricionista.
                    back_urls: { success: 'https://tudominio.com/paciente/turnos?pago=exito' },
                    auto_return: 'approved'
                }
            });

            res.json({ init_point: result.init_point });
        } catch (error) {
            console.error('Error al generar pago de consulta:', error);
            res.status(500).json({ error: 'No se pudo generar el link de pago' });
        }
    }
};

module.exports = pagosController;