// utils/mercadopago.js
const { MercadoPagoConfig, Preference, Payment } = require('mercadopago');

// Inicializamos el cliente con el Access Token de TU cuenta de MercadoPago (El dueño del SaaS)
const saasClient = new MercadoPagoConfig({ 
    accessToken: process.env.MP_ACCESS_TOKEN_SAAS 
});

module.exports = { saasClient, Preference, Payment, MercadoPagoConfig };