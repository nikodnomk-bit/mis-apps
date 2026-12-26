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
/* Versión de la APK: el código de versión sube con cada compilación para que cada APK se instale encima de la anterior */
const raizE = path.join(__dirname, '..'), bg = path.join(raizE, 'android', 'app', 'build.gradle');
if (fs.existsSync(bg)) {
  const info = JSON.parse(fs.readFileSync(path.join(raizE, 'package.json'), 'utf8')), cod = 300 + (+process.env.GITHUB_RUN_NUMBER || 0);
  let g = fs.readFileSync(bg, 'utf8').replace(/versionCode\s+\d+/, 'versionCode ' + cod).replace(/versionName\s+"[^"]*"/, `versionName "${info.version}"`);
  fs.writeFileSync(bg, g); console.log('Versión', info.version, 'código', cod);
}
