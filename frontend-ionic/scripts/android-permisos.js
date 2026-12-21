// El plugin de geolocalización no declara sus permisos: hay que ponerlos en el AndroidManifest del proyecto.
// Como android/ no se guarda en el repositorio (se regenera con `npx cap add android`),
// este script los añade, y es seguro ejecutarlo varias veces.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const MANIFEST = 'android/app/src/main/AndroidManifest.xml';
const LINEAS = [
  '<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />',
  '<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />',
  '<uses-feature android:name="android.hardware.location.gps" />',
];

if (!existsSync(MANIFEST)) {
  console.error(`No existe ${MANIFEST}. Hay que ejecutar antes: npx cap add android`);
  process.exit(1);
}

let xml = readFileSync(MANIFEST, 'utf-8');
const faltan = LINEAS.filter((linea) => !xml.includes(linea.match(/android:name="([^"]+)"/)[1]));

if (faltan.length > 0) {
  const bloque = faltan.map((linea) => `    ${linea}\n`).join('');
  xml = xml.replace('</manifest>', `\n${bloque}</manifest>`);
  writeFileSync(MANIFEST, xml);
}
console.log(faltan.length > 0 ? `Permisos de ubicación añadidos (${faltan.length})` : 'Los permisos de ubicación ya estaban');
