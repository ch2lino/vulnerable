// error-handling.js
const fs = require('fs');
const path = require('path');
const util = require('util');

// Logger simple: escribe JSON por línea en app-errors.log
function logError(err, context = {}) {
  const logPath = path.join(__dirname, 'app-errors.log');
  const entry = {
    time: new Date().toISOString(),
    message: err && err.message,
    stack: err && err.stack,
    code: err && err.code,
    context
  };
  // append sync para simplicidad en el ejemplo (en prod usar pino/winston y rotación)
  fs.appendFileSync(logPath, JSON.stringify(entry) + '\n', { encoding: 'utf8' });
}

// Simula una llamada a una API que falla
async function fakeApiCall(userId) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      // Simulamos un error: por ejemplo respuesta 502 del servicio externo
      const err = new Error('Simulated API error: 502 Bad Gateway');
      err.code = 'E_API_502';
      err.context = { endpoint: 'https://api.example.com/users/' + userId, userId };
      reject(err);
    }, 100);
  });
}

// Handler público (simula un endpoint)
async function handleRequestMock(req) {
  // req: { userId, verbose } (verbose solo para dev; no exponer al usuario final)
  try {
    if (!req || !req.userId) {
      throw new TypeError('userId is required');
    }

    const data = await fakeApiCall(req.userId);

    // respuesta "exitosa" simulada
    return { status: 200, json: { ok: true, data } };

  } catch (err) {
    // 1) Registrar error completo localmente
    const context = {
      requestId: req && req.requestId || null,
      input: { userId: req && req.userId },
      timestamp: new Date().toISOString()
    };
    logError(err, context);

    // 2) Retornar mensaje seguro al "usuario"
    return {
      status: 500,
      json: {
        error: 'Ha ocurrido un error al procesar la solicitud. Intenta más tarde.',
        code: 'SERVICE_ERROR'
      }
    };
  }
}

// Demo: correr varios casos
(async () => {
  console.log('--- Simulación 1: falta userId ---');
  const res1 = await handleRequestMock({});
  console.log('Respuesta usuario:', res1);

  console.log('--- Simulación 2: userId provisto -> error API simulado ---');
  const res2 = await handleRequestMock({ userId: '123', requestId: 'req-1' });
  console.log('Respuesta usuario:', res2);

  console.log('\nRevisa app-errors.log en el directorio del proyecto para ver los logs detallados.');
})();
