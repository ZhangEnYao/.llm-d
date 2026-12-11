# llm-d 文件 repo

這個 repo 收的是 llm-d 架構導讀頁，以及它所依據的 102 個上游 repo。每個上游 repo 都是 submodule，記錄的 commit 就是文件描述的版本，所以任何一個 commit 都同時包含「這版文件」和「它所描述的程式碼版本」。

## 閱讀

線上版：<https://zhangenyao.github.io/.llm-d/>。main 上的 `documentation/*.html` 有變更時，`.github/workflows/pages.yml` 會自動重新發佈。

在本機閱讀時，直接用瀏覽器開 `documentation/llm-d-explainer.html`。頁面是單一檔案，不需要伺服器。頁面裡的原始碼連結都指向 GitHub 上與 submodule 相同的 commit。

## 目錄

```
.github/workflows/pages.yml  把 documentation/*.html 發佈到 GitHub Pages（不抓 submodule）
.gitmodules                102 個 submodule：url、branch、shallow、ignore
documentation/
  llm-d-explainer.html     導讀頁（直接編輯）
  tools/
    build.mjs              重新產生資料驅動的段落，並把連結對齊到 submodule
    guides.mjs             指南組合矩陣（#guides）的資料
    hardware.mjs           硬體支援表（#hardware）的資料
    repositories.txt       102 個 repository 的分類、層級與角色說明（全景圖與索引表）
    links.mjs              GitHub 連結的 commit 同步
<各上游 repository>/       submodule
```

## 追上游的流程

1. 在 clone 裡更新，clone 會留在原本的分支上：`git -C llm-d-router pull --ff-only`
2. 看這段期間上游改了什麼：`git diff --submodule=log llm-d-router`
3. 依變更修改頁面。動到表格資料的話，改 `documentation/tools/` 裡對應的檔案。
4. 重新產生段落，並把連結對齊到新的 HEAD：`node documentation/tools/build.mjs`
5. 一起 commit：`git add llm-d-router documentation && git commit`

commit 前可以用 `node documentation/tools/build.mjs --check` 確認頁面和 submodule 一致；不一致時以代碼 1 結束。

## 查看舊版文件依據的程式碼

- `git ls-tree <commit> llm-d-router` 會印出那一版記錄的 SHA。
- 切過去看：`git -C llm-d-router checkout <sha>`，看完用 `git -C llm-d-router switch <分支>` 回來。
- 淺層 clone 裡可能沒有舊的 commit，要先 `git -C <repo> fetch --depth 1 origin <sha>`。

## 注意

- **不要執行 `git submodule update`，也不要設 `submodule.recurse=true`。** 它會把 clone 切到記錄的 commit，變成 detached HEAD。更新方向一律是「clone → 這個 repo」：在 clone 裡 pull，再回到這裡 `git add`。
- **每個 submodule 都設了 `ignore = dirty`。** 這個 repo 的 `git status` 不會掃描各 clone 的工作目錄，否則一次要掃 102 個 repo，在這台機器上要好幾分鐘。只有 clone 的 HEAD 移動時才會顯示為變更；clone 裡未 commit 的修改，要到該 clone 裡用 `git status` 查看。
- **57 個 clone 是淺層 clone（`shallow = true`）。** `git log` 和 `git blame` 只看得到最近的 commit；需要完整歷史時執行 `git -C <repo> fetch --unshallow`。
- **各 clone 的 `.git` 仍是自己資料夾裡的目錄**，沒有做 `absorbgitdirs`。刪掉這個 repo 的 `.git`，不會影響任何 clone。
