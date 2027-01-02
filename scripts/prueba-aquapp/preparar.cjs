// Solo para la prueba en el celular virtual.
const fs = require('fs'), i = 'android/app/src/main/res/xml/' + fs.readdirSync('android/app/src/main/res/xml').find(f => /^wg/.test(f));
const [w, h] = (process.argv[2] || '4x3').split('x');
fs.writeFileSync(i, fs.readFileSync(i, 'utf8').replace(/targetCellWidth="\d+"/, `targetCellWidth="${w}"`).replace(/targetCellHeight="\d+"/, `targetCellHeight="${h}"`));
