# 阅读材料抓取设计

## 目标

新增独立的 `/reading` 页面，允许登录用户输入公开网页 URL，服务端抓取并提取文章正文，在安全的阅读视图中展示，并支持选中文本后调用现有日语查词接口。

## 范围

第一阶段只支持公开的 HTTP/HTTPS 网页，不支持 EPUB、TXT、SRT 上传，不实现登录绕过、验证码、付费墙、复杂反爬或浏览器自动化。第一阶段不持久化文章内容，先验证抓取和阅读体验。

## 架构

- `src/app/api/reading/fetch/route.ts`：鉴权、请求参数校验和错误映射。
- `src/lib/reading/url-validator.ts`：限制协议、拒绝 localhost、内网 IP 和云元数据地址。
- `src/lib/reading/fetcher.ts`：服务端 fetch，8 秒超时，响应体限制 2 MB。
- `src/lib/reading/extractor.ts`：使用 Readability 提取标题、作者、站点、发布时间和正文。
- `src/components/reading-page.tsx`：URL 输入、加载状态、错误状态和文章展示。
- `src/components/reading-article.tsx`：安全正文渲染、选中文本和查词入口。

提取后的 HTML 必须移除脚本、iframe、表单、事件属性和危险协议链接；不向浏览器执行目标网页脚本。相对链接和图片地址在服务端转换为绝对地址。响应只返回清理后的内容和必要元数据，不保存原始 HTML。

## 查词联动

用户选中文本后显示“查词”操作，调用现有 `/api/dictionary/search`，复用已有读音、释义、例句和发音展示；加入词表沿用现有词条创建接口，不在阅读页面嵌入词表管理模块。

## 测试与验收

覆盖正文抽取、危险 HTML 清理、URL/SSRF 校验、超时和超大响应、鉴权、前端标题和正文展示。浏览器验收使用公开静态日语文章 URL，确认成功解析、错误提示、选词查词和刷新后的页面状态。

## 后续扩展

抓取流程稳定后，再增加 `ReadingMaterial` 用户私有模型和“保存材料”；再考虑句子分段、词语高亮和阅读历史。
