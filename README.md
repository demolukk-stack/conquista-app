# Conquista · app Android

Es el juego de caminar de Linkshop, empaquetado como app de Android para que siga registrando la caminata **con el celular bloqueado**. Usa una notificación fija, como Strava.

- **El juego:** está en `www/`. Es el mismo código que la web de linkshop.com.ar/conquista. Dentro de la app se activan el GPS en segundo plano y el botón "Empezar".
- **El backend:** es el Supabase de Linkshop, el mismo que usa la web.
- **La compilación:** la hace GitHub en la nube (`.github/workflows/android.yml`). No hace falta instalar Android Studio.

## Primera vez (una sola vez)

1. En GitHub: **New repository** → nombre `conquista-app` → **Public**. Tiene que ser público para que el link de descarga funcione sin iniciar sesión. → **Create repository**.
2. En el repositorio nuevo: **uploading an existing file** (o *Add file → Upload files*). Arrastrá **todo el contenido** de esta carpeta, incluida la carpeta `.github`, y tocá **Commit changes**.
3. Cargá la clave de firma: **Settings → Secrets and variables → Actions → New repository secret**. Creá dos secretos:
   - `KEYSTORE_BASE64`: pegá todo el contenido de `conquista.jks.base64.txt`.
   - `KEYSTORE_PASSWORD`: pegá el contenido de `password.txt`.

   Estos archivos van aparte, en `conquista-clave-firma.zip`, y **no se suben al repositorio**.
4. Andá a **Actions → Compilar app Android → Run workflow**. En 5 a 10 minutos aparece el APK en **Releases**.

El link para descargar la última versión siempre es:

`https://github.com/TU-USUARIO/conquista-app/releases/latest/download/conquista.apk`

Ese link va en `APK_URL`, dentro de `conquista/config.js` del sitio.

## Para actualizar la app

Cambiá los archivos de `www/` y subilos al repositorio. GitHub compila solo una versión nueva con un número más alto, y los jugadores la instalan encima de la anterior sin perder nada.

## Importante: la clave de firma

Guardá `conquista.jks` y su contraseña en un lugar seguro, por ejemplo en un pendrive y en tu Drive. **Si la perdés, no vas a poder publicar actualizaciones**: Android rechaza una app firmada con otra clave, y los jugadores tendrían que desinstalar e instalar de nuevo.

## Qué permisos pide

- **Ubicación:** para saber qué cuadras caminaste. Mientras caminás, aparece una notificación fija "Conquista está registrando tu caminata".
- **Notificaciones:** para mostrar esa notificación en Android 13 o más nuevo.

## Play Store (más adelante)

El mismo proyecto sirve para publicar en Play Store. Hace falta:
- la cuenta de desarrollador (USD 25, un solo pago);
- cambiar `assembleRelease` por `bundleRelease` en el workflow para generar el `.aab`;
- explicar en la ficha por qué la app usa ubicación con una notificación en primer plano.
