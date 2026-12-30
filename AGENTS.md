# AGENTS.md

本文件提供在 `adocmd-forge` 儲存庫中協作與維護的實際指引，內容以目前程式碼、腳本與測試為準。

## 專案概覽

- **名稱**：AdocMD Forge（VS Code 擴充套件，Publisher：`BucketHsu`，授權：MIT）
- **支援語言**：AsciiDoc（`.adoc`、`.asciidoc`）與 Markdown（`.md`）
- **主要功能**：即時 Webview 預覽與游標／區塊同步定位、原生 AsciiDoc 語法醒目提示／Snippet／Document Symbol／Folding、受信任工作區語意索引（補全、Definition、Document Link、References、明確 Anchor 安全 Rename、Quick Fix）、圖片拖曳／貼上／匯入、Outline Tree View、本機連結檢查（Diagnostics）、HTML／Standalone HTML／Embedded HTML 與外部 `asciidoctor-pdf` PDF 匯出。
- **相容性基準**：
  - VS Code API：`^1.97.0`
  - Extension Host 產物目標：Node 20（`scripts/esbuild.mjs` 以 `target: 'node20'` 打包；即使開發機使用較新 Node，也不得在 Extension Host bundle 使用 Node 20 不支援的 API）
  - AsciiDoc engine：`@asciidoctor/core` `3.0.4`（`package.json` 透過 `overrides` 將 `@asciidoctor/opal-runtime` 的 `glob` 鎖定在 `13.0.6`）
  - Markdown engine：`markdown-it` `14.3.0`
  - Sanitizer：`sanitize-html` `2.17.6`
  - TypeScript `5.9.3`（`strict`、`noUncheckedIndexedAccess`、`exactOptionalPropertyTypes`）、ESLint `10.8.0`（`strictTypeChecked` + `stylisticTypeChecked` + `explicit-function-return-type`）、Vitest `4.1.10`、esbuild `0.28.1`

## 目錄結構與依賴規則

以下列出實際的 `src/` 模組責任（若與 `Architecture.md` 舊目錄示意不同，以實際檔案為準）：

- `src/extension.ts`：組合根（Composition Root），只負責建立物件、注入依賴與註冊 `Disposable`。
- `src/commands/`：`commandExecutor.ts`、`textFormattingCore.ts`、`textFormatting.ts`、`registerFormattingCommands.ts`、`registerLanguageCommands.ts`、`registerPreviewCommands.ts`。
- `src/diagnostics/`：`linkReferenceParser.ts`、`linkPathPolicy.ts`、`linkCheckerService.ts`（純核心，不依賴 `vscode`）、`linkDiagnosticProvider.ts`（VS Code adapter）。
- `src/export/`：`exportTypes.ts`、`exportPathPolicy.ts`、`exportHtmlBuilder.ts`、`exportService.ts`、`asciidocCli.ts`、`exportProvider.ts`、`pdfExportProvider.ts`。
- `src/images/`：`imageTypes.ts`、`imagePathPolicy.ts`、`imageSyntaxBuilder.ts`、`imageDataTransfer.ts`、`imageService.ts`、`imageDropProvider.ts`、`registerImageProviders.ts`。
- `src/language/`：`asciidocSyntax.ts`、`asciidocAttributes.ts`、`asciidocReferenceContext.ts`、`asciidocCompletion.ts`、`asciidocHover.ts`、`asciidocSyntaxGuide.ts`、`linkQuickFix.ts`、`workspaceDocumentIndex.ts`（純核心）、`workspaceLanguageService.ts`、`asciidocCompletionProvider.ts`、`asciidocHoverProvider.ts`、`asciidocWorkspaceProviders.ts`、`registerAsciiDocLanguage.ts`。
- `src/models/`：`documentAnalysis.ts`、`documentKind.ts`、`renderMessage.ts`、`renderRequest.ts`、`renderResult.ts`。
- `src/outline/`：`outlineParser.ts`、`documentStructure.ts`（純核心）、`outlineProvider.ts`、`asciidocDocumentProvider.ts`。
- `src/preview/`：`hostFileSystemUri.ts`、`previewDocument.ts`、`previewHtml.ts`、`previewHtmlFactory.ts`、`previewLayout.ts`、`previewLinkOpener.ts`、`previewMessage.ts`、`previewNavigation.ts`、`previewResource.ts`、`renderMessageLog.ts`、`sourceLine.ts`、`sourceLineFragment.ts`、`webviewDeliveryState.ts`、`previewSession.ts`、`previewManager.ts`。
- `src/renderer/`：`documentRenderer.ts`、`markdownRenderer.ts`、`asciidocRenderer.ts`、`asciidoctorRuntime.cjs`、`htmlSanitizer.ts`、`renderFinalizer.ts`、`rendererWorkerRuntime.ts`、`workerProtocol.ts`、`include/`（安全 IncludeResolver 與 selectors）、`workers/`（`asciidocRendererWorker.ts`、`markdownRendererWorker.ts`）。
- `src/services/`：`documentAnalysisService.ts`、`rendererWorkerService.ts`。
- `src/settings/`：`extensionSettings.ts`（統一讀取 `adocmdForge.*` 設定）。
- `src/utility/`：`asyncDebouncer.ts`、`errorMessage.ts`、`nonce.ts`。
- `src/webview/`：`preview.ts`、`previewRuntime.ts`（Webview 端，不得匯入 Node 或 `vscode` 模組）。
- `media/`：`preview.css`（外框樣式）與 `preview-document.css`（無自訂 `:stylesheet:` 時的預設文件樣式，打包至 `dist/media/`，**須納入 Git 版控**）。
- `syntaxes/asciidoc.tmLanguage.json`、`snippets/asciidoc.json`、`language-configuration.json`：原生語言貢獻資產。
- `scripts/`：`esbuild.mjs`、`package-readme.mjs`、`package-list.mjs`、`package-vsix.mjs`、`run-integration-tests.mjs`。
- `test/unit/`：純 Node 單元測試（Vitest）。`test/integration/`：`@vscode/test-electron` Extension Host 整合測試（VS Code `1.97.2`）。

### 核心設計原則

1. Parser、Renderer、Resolver、Path Policy、Export Service 與 `WorkspaceDocumentIndex` 等核心模組不得匯入 `vscode`，確保可直接以 Vitest 單元測試。
2. VS Code Provider 與 Command Handler 保持輕薄，只負責型別轉換、事件訂閱、取消與呼叫應用服務。
3. 所有非同步工作須帶版本或 `revision`／`generation`，過期結果不得覆蓋新狀態；取消（`AbortSignal`／`CancellationError`）不得回報為失敗。
4. 所有 Event、Timer、`WebviewPanel`、`DiagnosticCollection`、`FileSystemWatcher` 與 `OutputChannel` 均須納入 `Disposable` 釋放。
5. 指令執行一律經過 `CommandExecutor`；正式程式不得使用 `console.log`／`console.error`，改寫入 `AdocMD Forge` OutputChannel，且不得記錄文件全文、圖片 bytes 或含機密的 URI query。
6. 避免過度設計：只撰寫解決問題所需的最小程式碼，不預先新增未使用的介面或抽象層。

## 常用指令

- `npm run typecheck`：執行 `tsc --noEmit` 嚴格型別檢查。
- `npm run lint`：執行 ESLint typed lint（含 `scripts/**/*.mjs` 與 `src/`、`test/`）。
- `npm run test:unit`：執行純 Node 單元測試。
- `npm run test:unit:coverage`：執行單元測試並檢查覆蓋率門檻（branches `85%`、functions `95%`、lines `90%`、statements `90%`）。
- `npm run build`：透過 `scripts/esbuild.mjs` 建置 `dist/`（Extension、兩個 renderer worker、Webview script 與 `dist/media/preview-document.css`）。
- `npm run package:list`：透過 `scripts/package-list.mjs` 驗證 VSIX 封裝內容完全符合白名單。
- `npm run test:integration`：建置並啟動隔離的 VS Code `1.97.2` Extension Host 跑整合測試（需可下載或已快取 VS Code 並支援執行 Electron）。
- `npm run check`：`typecheck` → `lint` → `test:unit:coverage` → `build` → `package:list`。
- `npm run verify`：`check` → `test:integration`。
- `npm run package:vsix`：呼叫 `scripts/package-vsix.mjs` 產生 `artifacts/adocmd-forge-<version>.vsix`。注意 `@vscode/vsce` 的 `createVSIX()` 會自動觸發 `package.json` 的 `vscode:prepublish`（即 `npm run verify`，包含 `check` 與 `test:integration`），因此必須在可執行 VS Code Electron 整合測試（具 X server／`$DISPLAY` 或 GUI 環境）的環境下執行。

## 安全與信任邊界

- Webview CSP 預設 `default-src 'none'`；外部 bundle 搭配每次建立的 nonce；`enableCommandUris` 維持關閉；`retainContextWhenHidden` 維持關閉。
- Extension Host 與 Webview 雙向訊息均採 discriminated union，並在 `src/preview/previewMessage.ts` 執行嚴格 runtime 驗證。
- `htmlSanitizer.ts` 的白名單不可由呼叫端覆寫；一般預覽不允許 `data:` 圖片，僅 Standalone HTML 匯出針對已驗證的本機圖片 bytes 開放。
- 本機 `include::`、本機圖片、本機連結導航、跨文件索引、圖片寫入與匯出僅在受信任工作區啟用；所有路徑皆須通過工作區根目錄與 `realpath` 邊界檢查，且不得靜默覆寫既有檔案。
- 未受信任工作區僅保留純預覽與允許範圍內的本機 `:stylesheet:`／`:stylesdir:`（副檔名限 `.css`），其餘本機檔案讀取與遠端圖片維持停用。
- `asciidoctor-pdf` 外部 CLI 採 `spawn` 與參數陣列執行，禁止 `shell: true`，並以來源文件目錄作為 `cwd`；Windows 上透過 `where.exe` 配對同目錄 `ruby.exe` 與 gem 腳本。
- Link Checker 不對 HTTP／HTTPS 網址發送網路探測請求。

## 程式碼、文件與測試規範

- 編碼與格式：UTF-8、LF、2 個空白縮排（遵循 `.editorconfig` 與 `.gitattributes`）。
- 語言：使用者文件、註解、錯誤訊息與回覆採繁體中文（台灣），避免簡體中文與中國用語；禁止在程式碼、註解、文件與回覆使用 emoji；UI 圖示一律使用 VS Code Codicon。
- TypeScript：函式必須標註明確回傳型別（ESLint 強制）；新增或修改功能時須符合 ESLint strictTypeChecked 與 Vitest coverage 門檻。
- 編輯器資產：`README.adoc` 是唯一可編輯的 README 來源；封裝時由 `scripts/package-readme.mjs` 暫時轉出 Marketplace 用 `README.md` 並在完成後復原。
- AsciiDoc 參考解析／補全／Hover 規則一致：修改 `linkReferenceParser.ts` 時，同步確認 `asciidocReferenceContext.ts`、`asciidocHover.ts`、`workspaceDocumentIndex.ts` 與 `linkCheckerService.ts` 的路徑與邊界規則（特別是含空格路徑、跳脫前綴與註解／delimited block 忽略規則）。
- Bug 修正應補上對應的 regression test；公開命令、設定、語言貢獻或封裝資產變動時，須同步更新 `test/unit/manifest.test.ts`、`scripts/package-list.mjs`（若影響 VSIX 白名單）、`CHANGELOG.md` 與相關文件。
- Git commit：使用祈使語氣，不以 AI 助理作為 author、committer 或 co-author。

## 發版與 VSIX 封裝檢核

1. 同步更新版本號：`package.json`、`package-lock.json`（頂層與 `packages[""]`）、`CHANGELOG.md`、`test/unit/manifest.test.ts`。`README.adoc` 不寫死版本號。
2. 執行 `npm run check`（建議環境允許時跑 `npm run verify`）。
3. 執行 `npm run package:vsix`，產出 `artifacts/adocmd-forge-<version>.vsix`。
4. 確認 `scripts/package-list.mjs` 白名單包含所有執行期必要檔案（例如 `dist/media/preview-document.css`），且不包含 `src/`、`test/`、`README.adoc`、`Architecture.md`、`DeveloperGuide.md`、`CONTRIBUTING.md` 或 `AGENTS.md`。
5. 若要檢查已安裝行為，使用隔離目錄（`--extensions-dir .vscode-test/installed-extensions`）安裝 VSIX，避免影響開發者日常環境。
