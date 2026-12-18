# Road To Prime · app (primera versión)

App para iPhone y Android hecha con **Expo** (React Native), conectada a la base **RoadBase** en Supabase.
Es la primera versión funcional: simple a propósito, para probar la idea de punta a punta.

## Qué se puede hacer
- Crear cuenta / entrar (mail y contraseña) y armar tu perfil (nombre + metas a largo plazo).
- Crear grupos de **Entrenamiento** o **Menos pantalla** y estar en varios a la vez.
- Invitar por link (botón "Invitar" adentro del grupo) o unirse pegando el link/código.
- Entrenamiento: cargar un entreno con foto de prueba obligatoria y elegir en qué grupos publicarlo;
  ver la actividad del grupo y reaccionar (🔥💪👏🙌).
- Menos pantalla: cargar el tiempo de un día con la captura del reporte; ver el de todos.
- Metas semanales propias (de una semana o "todas las semanas") y el resumen "Esta semana".

## Cómo abrirla en tu celular (Windows)
1. Instalá **Expo Go** en el celular (App Store o Google Play).
2. En la compu, en esta carpeta:
   ```
   cd app
   npm install
   npx expo start
   ```
3. Escaneá el código QR que aparece: en iPhone con la cámara, en Android desde Expo Go.
   La compu y el celular tienen que estar en el mismo Wi-Fi. Si no conecta: `npx expo start --tunnel`.
4. Cada vez que guardás un archivo, la app del celular se actualiza sola.

También se puede ver en el navegador apretando `w` en la terminal (útil para probar rápido).

## Versión web (para usarla sin la compu)
El mismo código se publica como página web, que en el celular se "instala" en la pantalla de inicio.
Es gratis (hosting de Expo, plan Free) y sirve para probar con amigos mientras no hay app en las tiendas.

Publicar (desde la carpeta `app`, con la sesión de Expo iniciada: `npx expo login`):
```
npm run web:deploy
```
La primera vez pregunta si crear el proyecto en Expo (sí) y qué nombre usar en la dirección
(ej. `road-to-prime` → https://road-to-prime.expo.app). Cada vez que cambies algo, volvé a correrlo.

Instalarla en el iPhone: abrí la dirección en **Safari** → botón Compartir → **Agregar a pantalla de inicio**.
En Android: abrila en Chrome → menú ⋮ → **Instalar app** / Agregar a pantalla principal.

Lo que define cómo se ve al instalarla (ícono, nombre, colores) está en `public/`.

## Cómo está organizado
```
src/
  app/                ← cada archivo es una pantalla (Expo Router)
    _layout.tsx       ← navegación y qué pantallas se ven con/sin sesión
    (tabs)/           ← las 3 pestañas de abajo: index (Grupos), cargar, perfil
    login.tsx, crear-perfil.tsx, crear-grupo.tsx, unirse/
    grupo/[id]/       ← un grupo: index (resumen de la semana + actividad) y meta
    nuevo-entreno.tsx, nueva-pantalla.tsx  ← formularios de carga
  components/
    theme.ts          ← colores, tamaños y sombras: el estilo de toda la app
    ui.tsx            ← piezas reutilizables (botones, tarjetas, avatares, barras)
    photo-picker.tsx, photo-pager.tsx, profile-form.tsx
  lib/
    supabase.ts       ← conexión con RoadBase
    db.ts             ← TODAS las consultas a la base (el único archivo que habla con Supabase)
    session.tsx       ← quién está conectado
    dates.ts          ← fechas con hora de Argentina (semana de lunes a domingo)
```

## Notas
- La clave de Supabase que está en `lib/supabase.ts` es la pública: puede ir en la app.
  Los datos los protegen los permisos por fila (RLS) de la base. Nunca pongas la clave secreta acá.
- Fotos y capturas van al bucket privado `pruebas`, cada una en la carpeta del usuario.
- El link de invitación depende de dónde abras la app: en la web es la dirección https de la página
  (lo puede abrir cualquiera); en Expo Go empieza con `exp://` y solo anda con la compu prendida;
  en la app instalada desde las tiendas empezará con `roadtoprime://`.
