# MineClaw 参赛介绍页 · 部署说明

这个文件夹就是完整的静态网页发布包，不需要 Node.js、后端、数据库或 Minecraft 服务器。发布包包含宣传首页 `index.html`、独立框架实现页 `architecture.html` 和 WebGL 游戏《林间中继站》`relay.html`。用支持 WebGL 2 的浏览器打开游戏，点击场景里的终端即可调谐发报。

## 部署

1. 将 `mineclaw-showcase/` 文件夹内的全部内容上传到任意静态网站服务。
2. 可以直接部署到域名根目录，也可以部署到 `/mineclaw-showcase/` 等子目录。
3. 服务器只需按原目录结构提供静态文件；不需要 rewrite 或代理规则。

完整站点包含 `index.html`、`architecture.html`、`relay.html`、`assets/`、`media/` 与 `media-config.js`。框架页和游戏页均使用显式 `.html` 地址。

## 补充视频

1. 把录制好的 MP4 或 WebM 放入 `media/videos/`。
2. 打开发布包根目录的 `media-config.js`。
3. 将对应条目的 `src` 改为相对路径，例如：

```js
src: './media/videos/overview.mp4'
```

页面会把原来的“待录制”卡片自动替换为播放器，不需要重新修改 HTML、CSS 或 JavaScript。

建议文件名与镜头要求见 `media/videos/README.md`。

## 本地预览

从源码预览时，在 `apps/minefriend-site` 目录运行以下命令。

```bash
npm ci
npm run build
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

打开 [林间中继站](http://127.0.0.1:4173/relay.html) 或 [站点首页](http://127.0.0.1:4173/)。

单独托管静态发布包时，请让服务器以 JavaScript MIME 类型（如 `text/javascript`）提供 `.js` 文件。浏览器按 ES Module 加载游戏。
