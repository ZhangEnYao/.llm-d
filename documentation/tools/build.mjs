// 重新產生 documentation/llm-d-explainer.html 裡由資料驅動的部分，其餘內容直接編輯 HTML。
//
//   node documentation/tools/build.mjs           就地更新頁面
//   node documentation/tools/build.mjs --check   只檢查；頁面需要更新時以代碼 1 結束
//
// 會處理的部分：
//   #guides  指南組合矩陣                         ← guides.mjs
//   #hardware  硬體支援表                         ← hardware.mjs
//   REPOSITORY_DATA  repository 全景圖與索引表的資料 ← repositories.txt
//   GitHub 固定連結的 commit                      ← 各 submodule 目前的 HEAD（links.mjs）
// #guides、#hardware 是頁面裡的區段 id，REPOSITORY_DATA 是頁面腳本裡的常數。
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { renderGuides } from './guides.mjs';
import { renderHardware } from './hardware.mjs';
import { syncLinks } from './links.mjs';

const toolsDirectory = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(toolsDirectory, '..', '..');
const pagePath = path.join(repositoryRoot, 'documentation', 'llm-d-explainer.html');
const checkOnly = process.argv.includes('--check');

function replaceSection(html, sectionName, fragment) {
  const openingTag = `<section class="wrap" id="${sectionName}">`;
  const start = html.indexOf(openingTag);
  if (start < 0 || html.indexOf(openingTag, start + 1) >= 0) throw new Error(`找不到唯一的 #${sectionName} 區段`);
  const end = html.indexOf('</section>', start) + '</section>'.length;
  return html.slice(0, start) + fragment.trimEnd() + html.slice(end);
}

function replaceRepositoryData(html, text) {
  const opening = 'const REPOSITORY_DATA=`';
  const start = html.indexOf(opening);
  if (start < 0) throw new Error('找不到 const REPOSITORY_DATA=`');
  const end = html.indexOf('`;', start + opening.length);
  const body = text.replace(/\r\n/g, '\n').trim().replace(/[\\`]|\$\{/g, match => '\\' + match);
  return html.slice(0, start + opening.length) + '\n' + body + '\n' + html.slice(end);
}

const originalHtml = fs.readFileSync(pagePath, 'utf8');
let html = originalHtml;
html = replaceSection(html, 'guides', renderGuides());
html = replaceSection(html, 'hardware', renderHardware());
html = replaceRepositoryData(html, fs.readFileSync(path.join(toolsDirectory, 'repositories.txt'), 'utf8'));
const linkResult = syncLinks(html, repositoryRoot);
html = linkResult.html;

for (const [submodulePath, count] of linkResult.changedLinkCounts) {
  console.log(`連結改指向 ${submodulePath} 目前的 HEAD：${count} 處`);
}
for (const link of linkResult.unpinnedLinks) console.warn(`警告：連結沒有固定 commit：${link}`);
if (linkResult.repositoriesOutsideSubmodules.size) {
  console.log(`不在 submodule 裡、未檢查的 repository：${[...linkResult.repositoriesOutsideSubmodules].join('、')}`);
}

if (html === originalHtml) {
  console.log(linkResult.unpinnedLinks.size ? '頁面已是最新，但有未固定的連結' : '頁面已是最新');
  process.exit(checkOnly && linkResult.unpinnedLinks.size ? 1 : 0);
}
if (checkOnly) {
  console.error('頁面需要重新產生：執行 node documentation/tools/build.mjs');
  process.exit(1);
}
fs.writeFileSync(pagePath, html);
console.log('已更新 documentation/llm-d-explainer.html');
