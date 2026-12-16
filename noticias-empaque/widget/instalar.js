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
  fs.writeFileSync(mf, m);
}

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
console.log('Widget agregado al proyecto Android');
