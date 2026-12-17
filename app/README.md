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

## Cómo está organizado
```
src/
  app/              ← cada archivo es una pantalla (Expo Router)
    _layout.tsx     ← navegación y qué pantallas se ven con/sin sesión
    login.tsx, crear-perfil.tsx, perfil.tsx
    index.tsx       ← inicio: tus grupos
    crear-grupo.tsx, unirse/
    grupo/[id]/     ← un grupo: index (feed), entreno, pantalla, meta
  components/       ← piezas visuales reutilizables (botones, tarjetas, elegir fotos)
  lib/
    supabase.ts     ← conexión con RoadBase
    db.ts           ← TODAS las consultas a la base (el único archivo que habla con Supabase)
    session.tsx     ← quién está conectado
    dates.ts        ← fechas con hora de Argentina (semana de lunes a domingo)
```

## Notas
- La clave de Supabase que está en `lib/supabase.ts` es la pública: puede ir en la app.
  Los datos los protegen los permisos por fila (RLS) de la base. Nunca pongas la clave secreta acá.
- Fotos y capturas van al bucket privado `pruebas`, cada una en la carpeta del usuario.
- El link de invitación, mientras probamos con Expo Go, empieza con `exp://` y solo funciona con la
  compu prendida. Con la app instalada de verdad empezará con `roadtoprime://`.
