// Agrega la entrada con huella al proyecto Android que crea "npx cap add android".
// Se ejecuta después de "npx cap sync android". No usa paquetes externos: solo el diálogo biométrico de Android.
const fs = require('fs'), path = require('path');
const main = path.join(__dirname, '..', 'android', 'app', 'src', 'main');
if (!fs.existsSync(main)) throw new Error('No existe el proyecto Android. Ejecuta antes: npx cap add android');
const pkg = path.join(main, 'java', 'co', 'cardumen', 'app');
fs.copyFileSync(path.join(__dirname, 'HuellaPlugin.java'), path.join(pkg, 'HuellaPlugin.java'));

const mf = path.join(main, 'AndroidManifest.xml');
let m = fs.readFileSync(mf, 'utf8');
if (!m.includes('android.permission.USE_BIOMETRIC')) m = m.replace('<application', '<uses-permission android:name="android.permission.USE_BIOMETRIC" />\n\n    <application');
fs.writeFileSync(mf, m);

const ma = path.join(pkg, 'MainActivity.java');
let a = fs.readFileSync(ma, 'utf8');
if (!a.includes('HuellaPlugin')) {
  const antes = 'super.onCreate(savedInstanceState);';
  if (a.includes(antes)) a = a.replace(antes, 'registerPlugin(HuellaPlugin.class);\n        ' + antes);
  else if (/extends BridgeActivity\s*\{\s*\}/.test(a)) a = a.replace(/extends BridgeActivity\s*\{\s*\}/, `extends BridgeActivity {
    @Override
    protected void onCreate(android.os.Bundle savedInstanceState) {
        registerPlugin(HuellaPlugin.class);
        super.onCreate(savedInstanceState);
    }
}`);
  else throw new Error('No pude registrar la huella en MainActivity.java');
  fs.writeFileSync(ma, a);
}
console.log('Entrada con huella agregada al proyecto Android');

/* Widget de pantalla de inicio y notificaciones */
{
  const w = path.join(__dirname, 'widget');
  for (const f of fs.readdirSync(w)) if (f.endsWith('.java')) fs.copyFileSync(path.join(w, f), path.join(pkg, f));
  fs.cpSync(path.join(w, 'res'), path.join(main, 'res'), { recursive: true });
  let m2 = fs.readFileSync(mf, 'utf8');
  const enApp = (marca, xml) => { if (!m2.includes(marca)) m2 = m2.replace('</application>', xml.trim().split('\n').map(l => '        ' + l).join('\n') + '\n    </application>'); };
  enApp('.AquappWidget', `
<receiver android:name=".AquappWidget" android:exported="false" android:label="@string/wg_nombre">
    <intent-filter>
        <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
    </intent-filter>
    <meta-data android:name="android.appwidget.provider" android:resource="@xml/wg_aquapp_info" />
</receiver>`);
  enApp('.AvisoReceiver', `
<receiver android:name=".AvisoReceiver" android:exported="false">
    <intent-filter>
        <action android:name="android.intent.action.BOOT_COMPLETED" />
        <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
        <action android:name="android.intent.action.TIME_SET" />
        <action android:name="android.intent.action.TIMEZONE_CHANGED" />
    </intent-filter>
</receiver>`);
  for (const p of ['android.permission.POST_NOTIFICATIONS', 'android.permission.RECEIVE_BOOT_COMPLETED']) if (!m2.includes(p)) m2 = m2.replace('<application', `<uses-permission android:name="${p}" />\n\n    <application`);
  fs.writeFileSync(mf, m2);
  let a2 = fs.readFileSync(ma, 'utf8');
  if (!a2.includes('WidgetPlugin')) {
    a2 = a2.replace('registerPlugin(HuellaPlugin.class);', 'registerPlugin(HuellaPlugin.class);\n        registerPlugin(WidgetPlugin.class);');
    a2 = a2.replace('super.onCreate(savedInstanceState);', `super.onCreate(savedInstanceState);
        WidgetPlugin.guardarRuta(this, getIntent());`);
    a2 = a2.replace(/\}\s*$/, `
    @Override
    protected void onNewIntent(android.content.Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        WidgetPlugin.guardarRuta(this, intent);
    }
}
`);
    if (!a2.includes('registerPlugin(WidgetPlugin.class)') || !a2.includes('onNewIntent')) throw new Error('No pude registrar el widget en MainActivity.java');
    fs.writeFileSync(ma, a2);
  }
  console.log('Widget y notificaciones agregados al proyecto Android');
}
/* Versión de la APK: el código de versión sube con cada compilación para que cada APK se instale encima de la anterior */
const raizE = path.join(__dirname, '..'), bg = path.join(raizE, 'android', 'app', 'build.gradle');
if (fs.existsSync(bg)) {
  const info = JSON.parse(fs.readFileSync(path.join(raizE, 'package.json'), 'utf8')), cod = 300 + (+process.env.GITHUB_RUN_NUMBER || 0);
  let g = fs.readFileSync(bg, 'utf8').replace(/versionCode\s+\d+/, 'versionCode ' + cod).replace(/versionName\s+"[^"]*"/, `versionName "${info.version}"`);
  fs.writeFileSync(bg, g); console.log('Versión', info.version, 'código', cod);
}
