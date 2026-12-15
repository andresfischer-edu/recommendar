# Guía Técnica: Importación de Datos de Perfil desde LinkedIn y Google

Este documento detalla **qué datos se pueden extraer**, **qué scopes y permisos se necesitan**, las **limitaciones de privacidad de cada plataforma** y **cómo implementar la importación automática** (foto, bio, email, cargo y experiencia) hacia los perfiles de **Recommend.ar**.

---

## 1. Matriz Resumen de Disponibilidad de Datos

| Dato de Perfil | Google (OIDC Básico) | Google (People API) | LinkedIn (OIDC Básico) | LinkedIn (Partner / Alternativas) |
| :--- | :---: | :---: | :---: | :---: |
| **Email verificado** | ✅ Inmediato (`email`) | ✅ | ✅ Inmediato (`email`) | ✅ |
| **Nombre y Apellido** | ✅ Inmediato (`profile`) | ✅ | ✅ Inmediato (`profile`) | ✅ |
| **Foto de Perfil (Avatar)** | ✅ Inmediato (`picture`) | ✅ | ✅ Inmediato (`picture`) | ✅ |
| **Bio / Acerca de mí** | ❌ No en token base | ⚠️ Con People API (`aboutMe`) | ❌ No en OIDC estándar | ⚠️ Vía Partner / PDF / URL pública |
| **Titular / Especialidad** | ❌ | ⚠️ Con People API (`organizations`) | ❌ | ⚠️ Vía Partner / PDF / URL pública |
| **Teléfono** | ❌ | ⚠️ Scope sensible (`user.phonenumbers.read`) | ❌ No disponible | ❌ Restringido |
| **Ubicación / Ciudad** | ❌ | ⚠️ Con People API (`addresses`) | ⚠️ Código país (`locale`) | ⚠️ Vía Partner / PDF |
| **Experiencia / Trayectoria**| ❌ | ⚠️ Con People API (`organizations`) | ❌ | ⚠️ Vía Partner / PDF de perfil |

---

## 2. Importación desde Google

Google permite dos niveles de extracción:
1. **Nivel 1 (Inmediato - Sin revisiones complejas):** Mediante los scopes estándar de OpenID Connect.
2. **Nivel 2 (Extendido):** Mediante la **Google People API** consultando datos de perfil adicionales.

### 2.1 Datos Inmediatos (Scopes Estándar OIDC)
Configurados en la autenticación actual:
- Scopes: `openid`, `profile`, `email`
- **Campos obtenidos directamente en `user_metadata`:**
  - `name`: Nombre completo
  - `given_name`: Nombre de pila
  - `family_name`: Apellido
  - `picture`: URL pública de la foto en alta resolución
  - `email`: Correo verificado por Google (`email_verified: true`)

### 2.2 Datos Extendidos (Bio, Organización y Teléfono vía People API)
Para obtener el texto biográfico o la empresa/profesión declarada en la cuenta de Google:

1. **Habilitar en Google Cloud Console:**
   - Activar la **Google People API** en la biblioteca de APIs.
2. **Agregar Scopes Adicionales:**
   - `https://www.googleapis.com/auth/userinfo.profile` (incluye biografía pública).
   - `https://www.googleapis.com/auth/user.organization.read` (organizaciones, cargos y títulos profesionales).
   - `https://www.googleapis.com/auth/user.phonenumbers.read` (teléfono - *requiere verificación de app en Google si pasa a producción*).

3. **Ejemplo de Código para consultar Google People API:**
   ```typescript
   // Con el provider_token (access token de Google entregado por Supabase Auth)
   export async function fetchGoogleExtraProfile(providerToken: string) {
     const response = await fetch(
       'https://people.googleapis.com/v1/people/me?personFields=biographies,organizations,photos,names,emailAddresses,phoneNumbers',
       {
         headers: {
           Authorization: `Bearer ${providerToken}`,
         },
       }
     );

     const data = await response.json();

     // Extraer Bio (si el usuario la completó en su cuenta Google)
     const bio = data.biographies?.[0]?.value || '';

     // Extraer Cargo / Profesión
     const currentOrg = data.organizations?.find((org: any) => org.current) || data.organizations?.[0];
     const jobTitle = currentOrg?.title || '';
     const company = currentOrg?.name || '';

     // Extraer Teléfono
     const phone = data.phoneNumbers?.[0]?.value || '';

     return {
       bio,
       jobTitle,
       company,
       phone,
     };
   }
   ```

---

## 3. Importación desde LinkedIn

> ⚠️ **Realidad Técnica de LinkedIn:**  
> Desde 2023, LinkedIn **depreció** los accesos abiertos a la trayectoria laboral completa (`r_fullprofile` y `r_basicprofile`) por políticas estrictas de privacidad (GDPR/California). El producto estándar disponible para desarrolladores es **Sign In with LinkedIn using OpenID Connect**.

### 3.1 Lo que entrega el OpenID Connect Estándar de LinkedIn
Con los scopes aprobados automáticamente (`openid`, `profile`, `email`):
- `sub`: Identificador único de miembro
- `name`, `given_name`, `family_name`: Nombre y apellido
- `picture`: Foto de perfil original (formato 800x800 px o CDN oficial de LinkedIn)
- `email`: Correo principal verificado
- `locale`: País e idioma configurado

### 3.2 ¿Cómo obtener Bio, Especialidad, Cargo y Trayectoria de LinkedIn?

Existen tres caminos profesionales para Recommend.ar:

#### Camino A: Programa de Partners de LinkedIn (*LinkedIn Enterprise Partner*)
- Si la plataforma aplica al programa **"Apply with LinkedIn"** o **"LinkedIn Talent Solutions"**, LinkedIn habilita endpoints para consultar el resumen (`summary`), posiciones actuales (`positions`), certificaciones y educación.
- **Requisito:** Requiere contrato comercial con LinkedIn y revisión legal de compliance de datos.

#### Camino B: Importación por Carga de "Exportar a PDF de LinkedIn" (Recomendado ⭐)
LinkedIn permite a cualquier profesional descargar su perfil completo en 1 clic:  
*Perfil de LinkedIn -> "Más" -> "Guardar como PDF"*.

Este archivo PDF contiene:
- Titular profesional (ej: *"Médico Cardiólogo - Hospital Italiano"*).
- Extracto / Acerca de (Bio completa).
- Experiencia laboral con fechas y lugares.
- Educación y Matrículas.

**Implementación en Recommend.ar:**
Un botón en el Dashboard: **"Importar datos desde mi perfil de LinkedIn (PDF)"**.
1. El usuario sube el archivo descargado de LinkedIn.
2. Un parser en el frontend/backend extrae texto:
   - Extrae el bloque `Resumen / Summary` -> se guarda en `person.bio`.
   - Extrae el cargo actual -> se sugiere en `declared_professions` y `declared_specialties`.
   - Extrae las instituciones previas -> se precargan en los lugares o experiencia.

#### Camino C: Enlace al Perfil Público + Enriquecimiento de Datos
- Al iniciar sesión con LinkedIn, se le solicita al profesional que confirme su URL pública de LinkedIn (ej: `https://www.linkedin.com/in/dr-fernando-morales`).
- Mediante un servicio de enriquecimiento de perfiles profesionales con API autorizada (ej. Proxycurl API o People Data Labs), se sincronizan automáticamente:
  - `headline` (Especialidad / Título)
  - `summary` (Bio)
  - `experiences` (Lugares de atención y cargos)

---

## 4. Mapeo hacia el Modelo de Datos de Recommend.ar

A continuación se muestra cómo se mapean los datos importados directamente a la interfaz `Person` de `src/types.ts`:

```typescript
// Objeto que se actualiza en AppContext / persistPerson
const updatedPerson: Partial<Person> = {
  // 1. Foto de perfil (Google / LinkedIn)
  avatar_url: socialProfile.picture || existingPerson.avatar_url,

  // 2. Nombre y Apellido oficiales verificados
  first_name: socialProfile.given_name || existingPerson.first_name,
  last_name: socialProfile.family_name || existingPerson.last_name,

  // 3. Biografía profesional (People API o extracto de LinkedIn)
  bio: socialProfile.bio || existingPerson.bio,

  // 4. Profesión y Especialidad declarada (desde Titular / Cargo)
  declared_professions: socialProfile.detectedProfession
    ? Array.from(new Set([...existingPerson.declared_professions, socialProfile.detectedProfession]))
    : existingPerson.declared_professions,

  // 5. Nivel de verificación
  // Al autenticarse por OIDC, se eleva automáticamente a nivel 2 (identidad de contacto verificada)
  verification_level: Math.max(existingPerson.verification_level, 2),

  // 6. Enlace público a su perfil social
  website_url: socialProfile.linkedinUrl || existingPerson.website_url,
};
```

---

## 5. Próximos Pasos para Habilitar la Importación Completa

1. **En Supabase Dashboard:**
   - En el proveedor **Google**: marcar la casilla de solicitar `provider_token` para poder utilizar el token en llamadas hacia la People API.
   - En el proveedor **LinkedIn (OIDC)**: verificar que los scopes `openid profile email` estén seleccionados.

2. **En la Pantalla de Perfil del Profesional (`DashboardView`):**
   - Incorporar una tarjeta con botón:
     - 📥 **"Sincronizar foto y datos desde Google"**
     - 📥 **"Sincronizar foto desde LinkedIn"**
     - 📄 **"Autocompletar Bio y Experiencia subiendo PDF de LinkedIn"**
