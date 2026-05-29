#!/usr/bin/env node
/* ============================================================
 *  copy-dist.js
 *  Копіює ВМІСТ теки _site/ у цільову папку (DEST).
 *  Старі файли перезаписуються; зайві в цілі НЕ видаляються.
 *  Крос-платформенно (Windows / macOS / Linux) — без залежностей.
 *
 *  Куди копіювати — задається у змінній DEST нижче АБО через
 *  аргумент: node copy-dist.js "C:\\шлях\\до\\сайту"
 * ============================================================ */

const fs = require('fs');
const path = require('path');

// 🔧 ВКАЖИ СВІЙ ШЛЯХ. На Windows використовуй подвійні \\ або звичайні /.
// Приклади:
//   const DEST = 'C:/Users/Ти/site/public';
//   const DEST = 'C:\\Users\\Ти\\site\\public';
//   const DEST = '../slon-site/public';   // відносний шлях від цієї теки
const DEST = process.argv[2] || 'c:/Projects/personal/slon-site/';

const SRC = path.resolve(__dirname, '_site');

function fail(msg) {
  console.error('\n[copy-dist] ПОМИЛКА: ' + msg + '\n');
  process.exit(1);
}

if (DEST.includes('ШЛЯХ_ДО_ЦІЛЬОВОЇ_ПАПКИ')) {
  fail('Не вказано цільову папку. Відкрий copy-dist.js і впиши DEST,\n' +
       '       або запусти: node copy-dist.js "C:/шлях/до/папки"');
}

if (!fs.existsSync(SRC)) {
  fail('Тека _site не знайдена. Спершу збери проєкт (eleventy).');
}

const destAbs = path.resolve(__dirname, DEST);

// Запобіжник: не копіювати в саму _site чи в корінь проєкту
if (destAbs === SRC || destAbs === __dirname) {
  fail('Цільова папка не може бути _site або коренем проєкту.');
}

// Створюємо цільову теку, якщо її нема
fs.mkdirSync(destAbs, { recursive: true });

// Копіюємо ВМІСТ _site (не саму теку) у DEST. force:true — перезапис.
let count = 0;
function copyInto(srcDir, dstDir) {
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const s = path.join(srcDir, entry.name);
    const d = path.join(dstDir, entry.name);
    if (entry.isDirectory()) {
      fs.mkdirSync(d, { recursive: true });
      copyInto(s, d);
    } else {
      fs.copyFileSync(s, d); // перезаписує існуючий
      count++;
    }
  }
}

copyInto(SRC, destAbs);
console.log(`[copy-dist] Скопійовано ${count} файл(ів) з _site/ -> ${destAbs}`);
