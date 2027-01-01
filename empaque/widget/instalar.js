// Agrega el widget de pantalla de inicio al proyecto Android que crea "npx cap add android".
// Se ejecuta después de "npx cap sync android".
const fs = require('fs'), path = require('path');
const main = path.join(__dirname, '..', 'android', 'app', 'src', 'main');
if (!fs.existsSync(main)) throw new Error('No existe el proyecto Android. Ejecuta antes: npx cap add android');

const pkg = path.join(main, 'java', 'co', 'misfinanzas', 'app');
for (const f of fs.readdirSync(path.join(__dirname, 'java'))) {
  fs.copyFileSync(path.join(__dirname, 'java', f), path.join(pkg, f));
}
fs.cpSync(path.join(__dirname, 'res'), path.join(main, 'res'), { recursive: true });
// Ícono de Qullqi (columnas que suben): reemplaza el de Capacitor.
fs.cpSync(path.join(__dirname, '..', 'icono', 'res'), path.join(main, 'res'), { recursive: true });

// Registrar en el manifiesto el widget, sus ventanas y lo que necesitan el Excel y la voz.
const mf = path.join(main, 'AndroidManifest.xml');
let m = fs.readFileSync(mf, 'utf8');
if (!m.includes('</application>')) throw new Error('No encontré </application> en AndroidManifest.xml');
const enApp = (marca, xml) => {
  if (!m.includes(marca)) m = m.replace('</application>', xml.trim().split('\n').map(l => '        ' + l).join('\n') + '\n    </application>');
};
enApp('.MisFinanzasWidget', `
<receiver android:name=".MisFinanzasWidget" android:exported="false" android:label="Qullqi">
    <intent-filter>
        <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
    </intent-filter>
    <meta-data android:name="android.appwidget.provider" android:resource="@xml/wg_mis_finanzas_info" />
</receiver>`);
enApp('.AnotarActivity', `
<activity
    android:name=".AnotarActivity"
    android:exported="false"
    android:excludeFromRecents="true"
    android:taskAffinity=""
    android:theme="@style/WgAnotar"
    android:windowSoftInputMode="stateVisible|adjustResize" />`);
enApp('.VozActivity', `
<activity
    android:name=".VozActivity"
    android:exported="false"
    android:excludeFromRecents="true"
    android:taskAffinity=""
    android:theme="@style/WgVoz" />`);
enApp('.ArchivosProvider', `
<provider
    android:name=".ArchivosProvider"
    android:authorities="\${applicationId}.misfinanzas.archivos"
    android:exported="false"
    android:grantUriPermissions="true">
    <meta-data android:name="android.support.FILE_PROVIDER_PATHS" android:resource="@xml/wg_archivos" />
</provider>`);
enApp('.AvisoReceiver', `
<receiver android:name=".AvisoReceiver" android:exported="false">
    <intent-filter>
        <action android:name="android.intent.action.BOOT_COMPLETED" />
        <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
        <action android:name="android.intent.action.TIME_SET" />
        <action android:name="android.intent.action.TIMEZONE_CHANGED" />
    </intent-filter>
</receiver>`);
enApp('.PreciosJob', `
<service android:name=".PreciosJob" android:exported="false" android:permission="android.permission.BIND_JOB_SERVICE" />`);
// Permisos de los avisos: notificaciones y volver a programarlos al encender el celular.
// ACCESS_NETWORK_STATE: la revisión de precios pide internet a JobScheduler, y sin este permiso Android la rechaza.
for (const p of ['android.permission.POST_NOTIFICATIONS', 'android.permission.RECEIVE_BOOT_COMPLETED', 'android.permission.ACCESS_NETWORK_STATE']) {
  if (!m.includes(p)) m = m.replace('<application', `<uses-permission android:name="${p}" />\n\n    <application`);
}
// Android 11 o más nuevo: permite ver si hay reconocimiento de voz instalado.
if (!m.includes('android.speech.action.RECOGNIZE_SPEECH')) {
  const q = '    <queries>\n        <intent>\n            <action android:name="android.speech.action.RECOGNIZE_SPEECH" />\n        </intent>\n    </queries>\n\n';
  const i = m.indexOf('<application');
  if (i < 0) throw new Error('No encontré <application en AndroidManifest.xml');
  m = m.slice(0, i) + q.trimStart() + '    ' + m.slice(i);
}
fs.writeFileSync(mf, m);

// Registrar el puente entre la app web y el widget.
const ma = path.join(pkg, 'MainActivity.java');
let a = fs.readFileSync(ma, 'utf8');
if (!a.includes('WidgetPlugin')) {
  const antes = 'super.onCreate(savedInstanceState);';
  if (a.includes(antes)) {
    a = a.replace(antes, 'Errores.instalar(this);\n        registerPlugin(WidgetPlugin.class);\n        registerPlugin(HerramientasPlugin.class);\n        ' + antes);
  } else if (/extends BridgeActivity\s*\{\s*\}/.test(a)) {
    a = a.replace(/extends BridgeActivity\s*\{\s*\}/, `extends BridgeActivity {
    @Override
    protected void onCreate(android.os.Bundle savedInstanceState) {
        Errores.instalar(this);
        registerPlugin(WidgetPlugin.class);
        registerPlugin(HerramientasPlugin.class);
        super.onCreate(savedInstanceState);
    }
}`);
  } else {
    throw new Error('No pude registrar el widget en MainActivity.java');
  }
  fs.writeFileSync(ma, a);
}
console.log('Widget, Excel, voz y avisos agregados al proyecto Android');

// Versión de la APK: el código sube con cada compilación, para que cada versión se instale encima de la anterior.
const raizE = path.join(__dirname, '..'), bg = path.join(raizE, 'android', 'app', 'build.gradle');
const info = JSON.parse(fs.readFileSync(path.join(raizE, 'package.json'), 'utf8')), cod = 100 + (+process.env.GITHUB_RUN_NUMBER || 0);
let g = fs.readFileSync(bg, 'utf8');
if (!/versionCode\s+\d+/.test(g)) throw new Error('No encontré versionCode en build.gradle');
g = g.replace(/versionCode\s+\d+/, 'versionCode ' + cod).replace(/versionName\s+"[^"]*"/, `versionName "${info.version}"`);
fs.writeFileSync(bg, g);
console.log('Versión', info.version, 'código', cod);
