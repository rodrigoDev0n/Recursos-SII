const axios = require('axios');

/**
 * Función para autenticación en el SII con RUT y clave
 * Replica exactamente el comportamiento del ejemplo de Django
 * 
 * @param {string} rut - RUT completo del contribuyente (formato: 12345678-9)
 * @param {string} clave - Clave del contribuyente
 * @returns {Promise<Object>} Objeto con la información de la sesión autenticada
 */
const createSessionSII = async (rut, clave) => {
  try {
    console.log('🔐 Iniciando autenticación en el SII...');
    console.log(`📋 RUT: ${rut}, Clave: ${'*'.repeat(clave.length)}`);
    
    // Procesar RUT como en Django
    const division_rut = rut.replace(/\./g, "").split("-");
    
    if (division_rut.length !== 2) {
      throw new Error('Formato de RUT inválido. Debe ser: 12345678-9');
    }
    
    console.log(`🔢 RUT procesado: ${division_rut[0]}-${division_rut[1]}`);
    
    // Crear payload exactamente como en Django
    const payload = {
      'rut': division_rut[0],
      'dv': division_rut[1],
      'referencia': 'https://misiir.sii.cl/cgi_misii/siihome.cgi',
      '411': '',
      'rutcntr': rut,
      'clave': clave
    };
    
    console.log('📤 Payload de autenticación:', { ...payload, clave: '***' });
    
    // Paso 1: Obtener página principal para cookies iniciales
    console.log('📡 Paso 1: Obteniendo página principal del SII...');
    const mainPageResponse = await axios.get('https://zeusr.sii.cl/', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'es-ES,es;q=0.8,en-US;q=0.5,en;q=0.3',
        'Accept-Encoding': 'gzip, deflate, br',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1'
      },
      timeout: 30000
    });
    
    console.log('✅ Página principal obtenida');
    console.log(`📊 Status: ${mainPageResponse.status}`);
    
    // Extraer cookies iniciales
    const cookiesIniciales = mainPageResponse.headers['set-cookie'] || [];
    const cookieString = cookiesIniciales.map(cookie => cookie.split(';')[0]).join('; ');
    
    console.log(`🍪 Cookies iniciales: ${cookieString ? 'Sí' : 'No'}`);
    
    // Paso 2: Realizar autenticación
    console.log('📡 Paso 2: Realizando autenticación...');
    
    // Usar URLSearchParams para form-data como en Django
    const formData = new URLSearchParams();
    Object.keys(payload).forEach(key => {
      formData.append(key, payload[key]);
    });
    
    const authResponse = await axios.post(
      'https://zeusr.sii.cl/cgi_AUT2000/CAutInicio.cgi',
      formData,
      {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'es-ES,es;q=0.8,en-US;q=0.5,en;q=0.3',
          'Accept-Encoding': 'gzip, deflate, br',
          'Content-Type': 'application/x-www-form-urlencoded',
          'Connection': 'keep-alive',
          'Referer': 'https://zeusr.sii.cl/',
          'Cookie': cookieString,
          'Origin': 'https://zeusr.sii.cl'
        },
        timeout: 30000,
        maxRedirects: 5,
        validateStatus: function (status) {
          return status >= 200 && status < 400; // Aceptar redirecciones
        }
      }
    );
    
    console.log('✅ Autenticación completada');
    console.log(`📊 Status: ${authResponse.status}`);
    console.log(`📄 URL final: ${authResponse.request?.res?.responseUrl || authResponse.config.url}`);
    
    // Extraer cookies de autenticación
    const cookiesAuth = authResponse.headers['set-cookie'] || [];
    const todasLasCookies = [...cookiesIniciales, ...cookiesAuth];
    const cookieStringFinal = todasLasCookies.map(cookie => cookie.split(';')[0]).join('; ');
    
    console.log(`🍪 Total cookies: ${todasLasCookies.length}`);
    
    // Paso 3: Verificar autenticación exitosa
    console.log('📡 Paso 3: Verificando autenticación...');
    
    // Intentar acceder a página protegida para verificar
    const verifyResponse = await axios.get('https://misiir.sii.cl/cgi_misii/siihome.cgi', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'es-ES,es;q=0.8,en-US;q=0.5,en;q=0.3',
        'Accept-Encoding': 'gzip, deflate, br',
        'Connection': 'keep-alive',
        'Cookie': cookieStringFinal,
        'Referer': 'https://zeusr.sii.cl/cgi_AUT2000/CAutInicio.cgi'
      },
      timeout: 30000,
      validateStatus: function (status) {
        return status >= 200 && status < 400;
      }
    });
    
    console.log('✅ Verificación completada');
    console.log(`📊 Status: ${verifyResponse.status}`);
    
    // Determinar si la autenticación fue exitosa
    const esAutenticacionExitosa = verifyResponse.status === 200 && 
                                  !verifyResponse.data.includes('Error de autenticación') &&
                                  !verifyResponse.data.includes('Usuario o clave incorrecta');
    
    if (esAutenticacionExitosa) {
      console.log('🎉 Autenticación exitosa en el SII');
      
      const sessionInfo = {
        success: true,
        message: 'Autenticación exitosa en el SII',
        session: {
          cookies: cookieStringFinal,
          timestamp: new Date().toISOString(),
          rut: rut,
          autenticado: true,
          baseUrl: 'https://misiir.sii.cl'
        },
        details: {
          mainPageStatus: mainPageResponse.status,
          authStatus: authResponse.status,
          verifyStatus: verifyResponse.status,
          cookiesCount: todasLasCookies.length,
          autenticacionExitosa: true
        }
      };
      
      console.log('📋 Información de la sesión autenticada:', JSON.stringify(sessionInfo, null, 2));
      return sessionInfo;
      
    } else {
      console.log('❌ Autenticación fallida en el SII');
      
      const errorInfo = {
        success: false,
        error: 'Autenticación fallida en el SII',
        message: 'Usuario o clave incorrectos',
        details: {
          rut: rut,
          timestamp: new Date().toISOString(),
          authStatus: authResponse.status,
          verifyStatus: verifyResponse.status
        }
      };
      
      console.log('📋 Información del error:', JSON.stringify(errorInfo, null, 2));
      return errorInfo;
    }
    
  } catch (error) {
    console.error('❌ Error en autenticación del SII:', error.message);
    
    const errorInfo = {
      success: false,
      error: 'Error en autenticación del SII',
      message: error.message,
      details: {
        code: error.code,
        status: error.response?.status,
        timestamp: new Date().toISOString()
      }
    };
    
    console.log('📋 Información del error:', JSON.stringify(errorInfo, null, 2));
    return errorInfo;
  }
};

// Función principal que se ejecuta al correr el archivo
async function main() {
  console.log('🚀 FUNCIÓN DE CREACIÓN DE SESIÓN EN EL SII');
  console.log('=' .repeat(50));
  
  // Solicitar credenciales por consola
  const readline = require('readline');
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
  
  const pregunta = (query) => new Promise((resolve) => rl.question(query, resolve));
  
  try {
    console.log('🔐 INGRESA TUS CREDENCIALES DEL SII');
    console.log('-' .repeat(40));
    
    const rut = await pregunta('📝 RUT (formato: 12345678-9): ');
    const clave = await pregunta('🔑 Clave: ');
    
    console.log('\n🔄 Iniciando autenticación...');
    console.log(`📋 RUT: ${rut}`);
    console.log(`🔑 Clave: ${'*'.repeat(clave.length)}`);
    
    // Crear sesión autenticada
    const resultado = await createSessionSII(rut, clave);
    
    if (resultado.success) {
      console.log('\n🎉 AUTENTICACIÓN EXITOSA');
      console.log('=' .repeat(40));
      console.log(`✅ Mensaje: ${resultado.message}`);
      console.log(`👤 RUT: ${resultado.session.rut}`);
      console.log(`⏰ Timestamp: ${resultado.session.timestamp}`);
      console.log(`🌐 Base URL: ${resultado.session.baseUrl}`);
      console.log(`🍪 Cookies (${resultado.details.cookiesCount}):`);
      console.log(resultado.session.cookies);
      console.log('\n📊 Detalles técnicos:');
      console.log(`   - Status página principal: ${resultado.details.mainPageStatus}`);
      console.log(`   - Status autenticación: ${resultado.details.authStatus}`);
      console.log(`   - Status verificación: ${resultado.details.verifyStatus}`);
      console.log(`   - Autenticación exitosa: ${resultado.details.autenticacionExitosa}`);
    } else {
      console.log('\n❌ ERROR EN AUTENTICACIÓN');
      console.log('=' .repeat(40));
      console.log(`❌ Error: ${resultado.error}`);
      console.log(`📝 Mensaje: ${resultado.message}`);
      if (resultado.details) {
        console.log('\n📊 Detalles del error:');
        console.log(`   - RUT: ${resultado.details.rut}`);
        console.log(`   - Timestamp: ${resultado.details.timestamp}`);
        if (resultado.details.authStatus) {
          console.log(`   - Status autenticación: ${resultado.details.authStatus}`);
        }
        if (resultado.details.verifyStatus) {
          console.log(`   - Status verificación: ${resultado.details.verifyStatus}`);
        }
      }
    }
    
  } catch (error) {
    console.error('\n💥 ERROR GENERAL:', error.message);
  } finally {
    rl.close();
  }
}

// Acá puedes probar la función debes pasarle el rut y la clave
createSessionSII("", "");