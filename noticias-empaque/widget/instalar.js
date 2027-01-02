// Agrega el widget de pantalla de inicio al proyecto Android que crea "npx cap add android".
// Se ejecuta después de "npx cap sync android".
const fs = require('fs'), path = require('path');
const main = path.join(__dirname, '..', 'android', 'app', 'src', 'main');
if (!fs.existsSync(main)) throw new Error('No existe el proyecto Android. Ejecuta antes: npx cap add android');

const pkg = path.join(main, 'java', 'co', 'misnoticias', 'app');
for (const f of fs.readdirSync(path.join(__dirname, 'java'))) {
  fs.copyFileSync(path.join(__dirname, 'java', f), path.join(pkg, f));
}
fs.cpSync(path.join(__dirname, 'res'), path.join(main, 'res'), { recursive: true });

// Registrar el widget en el manifiesto.
const mf = path.join(main, 'AndroidManifest.xml');
let m = fs.readFileSync(mf, 'utf8');
if (!m.includes('</application>')) throw new Error('No encontré </application> en AndroidManifest.xml');
if (!m.includes('.MisNoticiasWidget')) {
  m = m.replace('</application>', `    <receiver android:name=".MisNoticiasWidget" android:exported="false" android:label="@string/wg_nombre">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data android:name="android.appwidget.provider" android:resource="@xml/wg_mis_noticias_info" />
        </receiver>
    </application>`);
}
const enApp = (marca, xml) => {
  if (!m.includes(marca)) m = m.replace('</application>', xml.trim().split('\n').map(l => '        ' + l).join('\n') + '\n    </application>');
};
// Avisos: resumen diario, recordatorios y alertas por palabras.
enApp('.AvisoReceiver', `
<receiver android:name=".AvisoReceiver" android:exported="false">
    <intent-filter>
        <action android:name="android.intent.action.BOOT_COMPLETED" />
        <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
        <action android:name="android.intent.action.TIME_SET" />
        <action android:name="android.intent.action.TIMEZONE_CHANGED" />
    </intent-filter>
</receiver>`);
enApp('.AlertasJob', `
<service android:name=".AlertasJob" android:exported="false" android:permission="android.permission.BIND_JOB_SERVICE" />`);
enApp('.PortadaJob', `
<service android:name=".PortadaJob" android:exported="false" android:permission="android.permission.BIND_JOB_SERVICE" />`);
// Android 11 o superior: hay que declarar que se usa la voz instalada en el teléfono.
if (!m.includes('TTS_SERVICE')) m = m.replace('<application', `<queries>
        <intent><action android:name="android.intent.action.TTS_SERVICE" /></intent>
    </queries>

    <application`);
// ACCESS_NETWORK_STATE: los trabajos que piden internet lo necesitan; sin él, Android los rechaza.
for (const p of ['android.permission.POST_NOTIFICATIONS', 'android.permission.RECEIVE_BOOT_COMPLETED', 'android.permission.ACCESS_NETWORK_STATE']) {
  if (!m.includes(p)) m = m.replace('<application', `<uses-permission android:name="${p}" />\n\n    <application`);
}
fs.writeFileSync(mf, m);

// Registrar el puente entre la app web y el widget.
const ma = path.join(pkg, 'MainActivity.java');
let a = fs.readFileSync(ma, 'utf8');
if (!a.includes('WidgetPlugin')) {
  const antes = 'super.onCreate(savedInstanceState);';
  if (a.includes(antes)) {
    a = a.replace(antes, 'registerPlugin(WidgetPlugin.class);\n        ' + antes);
  } else if (/extends BridgeActivity\s*\{\s*\}/.test(a)) {
    a = a.replace(/extends BridgeActivity\s*\{\s*\}/, `extends BridgeActivity {
    @Override
    protected void onCreate(android.os.Bundle savedInstanceState) {
        registerPlugin(WidgetPlugin.class);
        super.onCreate(savedInstanceState);
    }
}`);
  } else {
    throw new Error('No pude registrar el widget en MainActivity.java');
  }
  fs.writeFileSync(ma, a);
}
console.log('Widget, avisos e ícono agregados al proyecto Android');

// Versión de la APK: el código sube con cada compilación para que cada APK se instale encima de la anterior.
const raizN = path.join(__dirname, '..'), bg = path.join(raizN, 'android', 'app', 'build.gradle');
const info = JSON.parse(fs.readFileSync(path.join(raizN, 'package.json'), 'utf8')), cod = 100 + (+process.env.GITHUB_RUN_NUMBER || 0);
let g = fs.readFileSync(bg, 'utf8');
if (!/versionCode\s+\d+/.test(g)) throw new Error('No encontré versionCode en build.gradle');
fs.writeFileSync(bg, g.replace(/versionCode\s+\d+/, 'versionCode ' + cod).replace(/versionName\s+"[^"]*"/, `versionName "${info.version}"`));
console.log('Versión', info.version, 'código', cod);
