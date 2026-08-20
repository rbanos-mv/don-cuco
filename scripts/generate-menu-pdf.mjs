import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'menu.pdf');

const TERRA = '0.757 0.306 0.165';
const CAFE = '0.251 0.161 0.110';

const ops = [];
function line(x, y, size, font, text, color = CAFE) {
  const esc = text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  ops.push(`${color} rg BT /${font} ${size} Tf 1 0 0 1 ${x} ${y} Tm (${esc}) Tj ET`);
}
function precio(y, text) {
  line(480, y, 12, 'F2', text);
}

let y = 730;
line(72, y, 26, 'F2', 'POLLOS ASADOS DON CUCO', TERRA);
y -= 24;
line(72, y, 12, 'F1', 'El aut\xE9ntico sabor a carb\xF3n de la Obrera \xB7 desde 1987');
y -= 40;

line(72, y, 16, 'F2', 'DEL ASADOR', TERRA);
y -= 24;
line(72, y, 12, 'F1', 'Pollo entero'); precio(y, '$180');
y -= 20;
line(72, y, 12, 'F1', 'Medio pollo'); precio(y, '$100');
y -= 34;

line(72, y, 16, 'F2', 'COMPLEMENTOS', TERRA);
y -= 24;
line(72, y, 12, 'F1', 'Papas fritas'); precio(y, '$50');
y -= 20;
line(72, y, 12, 'F1', 'Ensalada'); precio(y, '$40');
y -= 20;
line(72, y, 12, 'F1', 'Refresco embotellado'); precio(y, '$25');
y -= 20;
line(72, y, 12, 'F1', 'Salsas caseras'); precio(y, 'Incluidas');
y -= 34;

line(72, y, 16, 'F2', 'COMBOS FAMILIARES', TERRA);
y -= 24;
line(72, y, 12, 'F1', 'Familiar 1 \xB7 Pollo entero + 2 complementos'); precio(y, '$240');
y -= 20;
line(72, y, 12, 'F1', 'Familiar 2 \xB7 Pollo y medio + 4 complementos'); precio(y, '$390');
y -= 20;
line(72, y, 12, 'F1', 'Familiar 3 \xB7 2 pollos + 6 complementos'); precio(y, '$480');
y -= 34;

line(72, y, 16, 'F2', 'PIDE Y RECOGE', TERRA);
y -= 24;
line(72, y, 12, 'F1', 'Horario: domingo a viernes, 11:00 am \x96 9:00 pm \xB7 s\xE1bados cerrado');
y -= 20;
line(72, y, 12, 'F1', 'Calle Agust\xEDn Melgar, entre Adolfo Prieto e Isaac Garza');
y -= 20;
line(72, y, 12, 'F1', 'Col. Obrera, Monterrey, Nuevo Le\xF3n');
y -= 20;
line(72, y, 12, 'F1', 'Pedidos: 81 1234 5678 (llamada o WhatsApp)');
y -= 20;
line(72, y, 12, 'F1', 'Facebook e Instagram: @Pollos_DonCuco_Mty');

const stream = ops.join('\n');
const streamBytes = Buffer.from(stream, 'latin1');

const objects = [
  '<< /Type /Catalog /Pages 2 0 R >>',
  '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> /Contents 4 0 R >>',
  `<< /Length ${streamBytes.length} >>\nstream\n${stream}\nendstream`,
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
];

let pdf = '%PDF-1.4\n';
const offsets = [0];
objects.forEach((body, i) => {
  offsets.push(Buffer.byteLength(pdf, 'latin1'));
  pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
});
const xref = Buffer.byteLength(pdf, 'latin1');
pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
for (let i = 1; i <= objects.length; i++) {
  pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
}
pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;

writeFileSync(out, Buffer.from(pdf, 'latin1'));
console.log('PDF escrito en', out);
