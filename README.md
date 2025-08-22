# Guía con Recursos para Extraer Información del SII

Este proyecto contiene funciones simples de Node.js para interactuar con los servicios del SII de Chile. **NO es un backend completo**, solo funciones independientes que se ejecutan por consola.

## 📋 Archivos del Proyecto

- **`sii-session.js`** - Función para crear sesiones autenticadas en el SII
- **`package.json`** - Dependencias y scripts del proyecto

## 🚀 Instalación y Uso

### 1. **Instala las dependencias:**
```bash
npm install
```

### 2. **Ejecuta las funciones independientemente:**

#### Para crear sesión (con autenticación):
```bash
npm run session
# o
node sii-session.js
```

## 🔎 Flujo de Ejecución Detallado

### **Paso 1: Procesamiento del RUT**
- **Limpia puntos** y divide el RUT en número y dígito verificador
- **Ejemplo:** `"12.345.678-1"` → `"12345678"` (RUT), `"1"` (DV)
- **Validación:** Verifica que el formato sea correcto

### **Paso 2: Creación del Payload**
- Prepara los **mismos campos** que se envían en el formulario del SII
- **Incluye:** `rut`, `dv`, `clave`, `referencia`, `411`, `rutcntr`
- **Replica exactamente** el comportamiento del formulario web

### **Paso 3: Obtención de Cookies Iniciales**
- **GET** a `https://zeusr.sii.cl/`
- **Devuelve:** Cookies iniciales de sesión
- **Simula:** Abrir el sitio en un navegador real

### **Paso 4: Envío del Formulario de Autenticación**
- **POST** a `https://zeusr.sii.cl/cgi_AUT2000/CAutInicio.cgi`
- **Payload:** RUT, clave y parámetros de autenticación
- **Cookies:** Usa las cookies iniciales del paso anterior
- **Respuesta:** Cookies de autenticación si las credenciales son correctas

### **Paso 5: Verificación de Autenticación**
- **Accede** a `https://misiir.sii.cl/cgi_misii/siihome.cgi` (URL protegida)
- **Criterio de éxito:** Status 200 + sin mensajes de error
- **Confirmación:** La autenticación fue exitosa

## 📤 Respuesta de la Función

### **✅ En caso de éxito:**
```javascript
{
  success: true,
  message: 'Autenticación exitosa en el SII',
  session: {
    cookies: 'cookie1=valor1; cookie2=valor2',
    timestamp: '2024-12-18T10:30:00.000Z',
    rut: '12345678-1',
    autenticado: true,
    baseUrl: 'https://misiir.sii.cl'
  },
  details: {
    mainPageStatus: 200,
    authStatus: 200,
    verifyStatus: 200,
    cookiesCount: 3,
    autenticacionExitosa: true
  }
}
```

### **❌ En caso de error:**
```javascript
{
  success: false,
  error: 'Autenticación fallida en el SII',
  message: 'Usuario o clave incorrectos',
  details: {
    rut: '12345678-1',
    timestamp: '2024-12-18T10:30:00.000Z',
    authStatus: 401,
    verifyStatus: 403
  }
}
```

## 🎯 Campos de Respuesta

| Campo | Descripción | Ejemplo |
|-------|-------------|---------|
| `success` | Indica si la operación fue exitosa | `true` / `false` |
| `session.cookies` | Cookies de sesión para usar en consultas | `'JSESSIONID=ABC123;...'` |
| `session.rut` | RUT del usuario autenticado | `'12345678-1'` |
| `session.timestamp` | Momento de la autenticación | `'2024-12-18T10:30:00.000Z'` |
| `details.cookiesCount` | Cantidad de cookies obtenidas | `3` |
| `details.authStatus` | Status HTTP de la autenticación | `200` |

## 🔧 Scripts Disponibles

Revisa los scripts disponibles en `package.json`:

```json
{
  "scripts": {
    "session": "node sii-session.js"
  }
}
```

### **Ejemplo de uso:**
```bash
npm run session
```

## 📚 Funciones Disponibles

### **`createSessionSII(rut, clave)`**
- **Descripción:** Crea una sesión autenticada en el SII usando RUT y clave
- **Parámetros:** 
  - `rut`: RUT completo (formato: 12345678-9)
  - `clave`: Clave del contribuyente
- **Retorna:** Objeto con información de la sesión o error

## ⚠️ Consideraciones Importantes

- **Rate Limiting:** No sobrecargues el servidor con muchas consultas

## 🚨 Casos de Error

### **Credenciales Incorrectas:**
- RUT o clave inválidos
- Usuario bloqueado o inactivo
- Sesión expirada

### **Problemas de Conexión:**
- Timeout en las peticiones
- Servidor del SII no disponible
- Problemas de red

### **Errores del Sistema:**
- Cambios en la API del SII
- Captchas implementados
- Bloqueos por IP

