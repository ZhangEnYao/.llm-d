// 重新產生 docs/llm-d-explainer.html 裡由資料驅動的部分，其餘內容直接編輯 HTML。
//
//   node docs/tools/build.mjs           就地更新頁面
//   node docs/tools/build.mjs --check   只檢查；頁面需要更新時以代碼 1 結束
//
// 會處理的部分：
//   #guides  指南組合矩陣   ← guides.mjs
//   #hw      硬體支援表     ← hw.mjs
//   RAW      repo 全景圖與索引表的資料 ← repos.txt
//   GitHub 固定連結的 SHA  ← 各 submodule 目前的 HEAD（links.mjs）
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { renderGuides } from './guides.mjs';
import { renderHw } from './hw.mjs';
import { syncLinks } from './links.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, '..', '..');
const PAGE = path.join(ROOT, 'docs', 'llm-d-explainer.html');
const check = process.argv.includes('--check');

function replaceSection(html, id, fragment) {
  const open = `<section class="wrap" id="${id}">`;
  const start = html.indexOf(open);
  if (start < 0 || html.indexOf(open, start + 1) >= 0) throw new Error(`找不到唯一的 #${id} 區段`);
  const end = html.indexOf('</section>', start) + '</section>'.length;
  return html.slice(0, start) + fragment.trimEnd() + html.slice(end);
}

function replaceRaw(html, text) {
  const open = 'const RAW=`';
  const start = html.indexOf(open);
  if (start < 0) throw new Error('找不到 const RAW=`');
  const end = html.indexOf('`;', start + open.length);
  const body = text.replace(/\r\n/g, '\n').trim().replace(/[\\`]|\$\{/g, m => '\\' + m);
  return html.slice(0, start + open.length) + '\n' + body + '\n' + html.slice(end);
}

const before = fs.readFileSync(PAGE, 'utf8');
let html = before;
html = replaceSection(html, 'guides', renderGuides());
html = replaceSection(html, 'hw', renderHw());
html = replaceRaw(html, fs.readFileSync(path.join(here, 'repos.txt'), 'utf8'));
const links = syncLinks(html, ROOT);
html = links.html;

for (const [p, n] of links.changed) console.log(`連結改指向 ${p} 目前的 HEAD：${n} 處`);
for (const u of links.unpinned) console.warn(`警告：連結沒有固定 commit：${u}`);
if (links.outside.size) console.log(`不在 submodule 裡、未檢查的 repo：${[...links.outside].join('、')}`);

if (html === before) {
  console.log(links.unpinned.size ? '頁面已是最新，但有未固定的連結' : '頁面已是最新');
  process.exit(check && links.unpinned.size ? 1 : 0);
}
if (check) {
  console.error('頁面需要重新產生：執行 node docs/tools/build.mjs');
  process.exit(1);
}
fs.writeFileSync(PAGE, html);
console.log('已更新 docs/llm-d-explainer.html');
