# 个人简历网站

海洋学术风个人简历网站，使用原生 HTML、CSS 和 JavaScript 完成，不依赖框架、CDN 或外部字体。适用于课程作业展示，也可以直接部署到 GitHub Pages。

**在线访问：** <https://hahe07.github.io/resume/>

## 相关项目

- [Agent Workbench · 智能体工作台](https://hahe07.github.io/agent-workbench/)
- [深海贪吃蛇 · Deep Sea Snake](https://hahe07.github.io/ocean-snake/)

## 预览

直接双击 `index.html` 即可打开；也可以在当前目录启动本地服务器：

```bash
python -m http.server 8000
```

然后访问 <http://127.0.0.1:8000/>。

## 修改简历内容

所有简历数据集中在 [assets/js/profile.js](assets/js/profile.js) 的 `window.PROFILE` 对象中：

- 姓名、性别、出生年月、政治面貌、现居城市、求职意向
- 电话、邮箱、微信、QQ
- 教育背景、主修课程、排名
- 荣誉奖项
- 项目经历、校园经历
- 技能、证书、自我评价
- GitHub 地址与网站地址

需要修改头像时，把照片放入 `assets/img/`，然后在 `profile.js` 中填写：

```js
photo: "assets/img/photo.jpg",
```

留空时会显示姓名首字母徽章。

## 主要文件

```text
index.html              页面结构
assets/css/style.css    样式、动画、响应式与打印样式
assets/js/profile.js    简历数据
assets/js/main.js       数据渲染与交互
assets/img/             校名标识、图标、二维码
```

## 部署到 GitHub Pages

1. 在 GitHub 新建公开仓库 `resume`。
2. 把本目录中的文件推送到仓库的 `main` 分支。
3. 打开仓库的 `Settings → Pages`，Source 选择 `Deploy from a branch`，分支选择 `main`，目录选择 `/ (root)`。
4. 等待 Pages 构建完成，访问 `https://<你的用户名>.github.io/resume/`。

## 生成访问二维码

部署完成后，把最终网址生成二维码并替换 `assets/img/qr.png`。网站页脚会自动使用这张图片。也可以在实验报告的二维码处使用同一张图。

## 注意

- 网站是纯静态站点，没有后端，不会收集或保存访客数据。
- 电话、邮箱、微信、QQ 等个人信息会随网站公开展示，提交前请确认是否愿意公开。
- 项目面板中的图表是示意图形，不是项目真实数据截图。
