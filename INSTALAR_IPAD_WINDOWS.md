# Instalar Vela como aplicación independiente (Windows e iPad)

Este proyecto ya quedó preparado para empaquetarse como aplicación nativa **fuera de Chrome, Safari o Edge** sin cambiar la app web.

---

## 1. Windows (`.exe` instalable y portable)

### Opción A — Sin instalar nada en tu PC (usando tu GitHub)
1. Sube estos últimos cambios desde AI Studio a tu repositorio de GitHub (`Danisarov/AGENDA-`).
2. Entra a tu repositorio en GitHub y abre la pestaña **Actions**.
3. En el menú izquierdo selecciona **Build Windows Installer (Vela)**.
4. Haz clic en **Run workflow → Run workflow** y espera unos 3–4 minutos.
5. Cuando termine con check verde, entra a la ejecución y descarga **Vela-Windows-Installer** (contiene `Vela-Setup-1.0.0.exe` para instalar en Windows y `Vela-Portable-1.0.0.exe`).

### Opción B — Generar el `.exe` en tu propio PC con Windows
Requisitos: **Node.js 20 o superior**.
```bash
npm install --legacy-peer-deps
npm run build
cd electron
npm install
npm run dist:win
```
El instalador quedará en la carpeta `release/`.

> **Nota sobre Google Sign-In en Windows:** el empaquetado local corre en `http://localhost:4173`. Si Google bloquea el inicio de sesión dentro de la ventana de escritorio, agrega `localhost` en *Firebase Console → Authentication → Settings → Authorized domains*. Si aun así Google rechaza la ventana emergente interna, la alternativa nativa oficial en Windows con acceso completo a Google es descargar el paquete **`.msix`** desde `pwabuilder.com` usando la URL publicada de Vela.

---

## 2. iPad (aplicación nativa vía Capacitor + Xcode)

Apple no permite instalar apps independientes en iPad desde un archivo suelto como `.exe`. Para tener **Vela** como app nativa en tu iPad:

Requisitos: **un Mac con Xcode** y **Node.js 20+**.

```bash
npm install --legacy-peer-deps
npm run build
npm install @capacitor/core @capacitor/cli @capacitor/ios
npx cap add ios
npx cap sync ios
npx cap open ios
```

Dentro de **Xcode**:
1. Selecciona el proyecto **App** → pestaña **Signing & Capabilities**.
2. Elige tu cuenta de Apple (**Team**).
3. Conecta tu iPad por cable (o usa TestFlight si tienes cuenta Apple Developer).
4. Pulsa **Run (▶)** para instalar **Vela** directamente en tu iPad.

> **Nota sobre Google Sign-In en iPad:** dentro de un WebView nativo de iOS, Google suele bloquear el popup web tradicional. Si ocurre al iniciar sesión en la app compilada, instala el plugin nativo de Google Auth para Capacitor (por ejemplo `@codetrix-studio/capacitor-google-auth` o `@capacitor-firebase/authentication`) y configura el **iOS URL Scheme** desde Firebase Console.
