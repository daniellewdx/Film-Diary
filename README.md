# Film Diary

一本可以放在浏览器里的私人观影日记：把看过的电影铺成一面海报墙，按国家放到真实的世界地图上，按年代、按海报色调重新排列，随手记下截图和感受。

A personal film diary that runs entirely in your browser — a poster wall, a world map of where your films come from, colour and decade views, notes and screenshots. No account, no server.

## 功能

- **片墙**：每部片一张亚克力卡片，完整的原语言海报 + 从海报里取的三种颜色。
- **世界地图**：每个国家/地区一个标签，点进去看那里的全部片子。
- **按年代 / 按色调 / 自由画布**：同一批片子换一种摆法；自由画布可以拖动摆放。
- **筛选和搜索**：国家、年代、色调、类型、视觉、情绪……筛选项可以自己增删。
- **导入 Letterboxd**：直接选 Letterboxd 导出的 zip，评分、观看日期、影评都会带进来。
- **TMDB 自动补全（可选）**：填一个免费的 TMDB key，自动补上国家、导演、原名、类型和原语言海报。
- **截图和笔记**：每部片可以贴截图、写笔记、打标签。
- **备份**：一键下载 / 恢复 JSON 备份。

## 数据存在哪

全部存在你自己浏览器的 IndexedDB 里，不会上传到任何服务器。
所以：换浏览器或换设备看不到之前的记录；清除浏览器数据会删掉片库。记得偶尔点「更多 → 下载备份」。

唯一的外部请求是你在设置里打开的 TMDB 查询（以及 Google Fonts 字体）。

## 怎么用

在线打开部署好的网页即可（见下方「部署到 GitHub Pages」）。

本地运行需要一个简单的本地服务器（直接双击 `index.html` 会因为浏览器限制读不到地图数据）：

```bash
cd film-diary
python3 -m http.server 8000
# 然后打开 http://localhost:8000
```

### 设置 TMDB（可选但推荐）

1. 在 https://www.themoviedb.org/signup 注册
2. 打开 https://www.themoviedb.org/settings/api 申请 API key（用途选 Personal）
3. 在 Film Diary 里点「更多 → 设置 TMDB」，粘贴 API Key 或 API Read Access Token
4. 「更多 → 自动补全资料」就会把片库补全

key 只保存在你的浏览器里。

## 部署到 GitHub Pages

1. 在 GitHub 新建一个公开仓库，把这个文件夹里的文件上传进去
2. 仓库 Settings → Pages → Source 选 `Deploy from a branch`，Branch 选 `main` 和 `/ (root)`，保存
3. 一两分钟后页面顶部会出现网址，形如 `https://<你的用户名>.github.io/<仓库名>/`

## 文件

| 文件 | 作用 |
|---|---|
| `index.html` | 整个应用 |
| `local-runtime.js` | 把数据存到浏览器 IndexedDB 的存储层 |
| `world.json` | 世界地图（Natural Earth 1:110m，经 world-atlas 投影） |

## 致谢

- 地图数据：[Natural Earth](https://www.naturalearthdata.com/)（公有领域），经 [world-atlas](https://github.com/topojson/world-atlas) 处理
- 影片资料与海报：[TMDB](https://www.themoviedb.org/)。This product uses the TMDB API but is not endorsed or certified by TMDB.
- 字体：Google Fonts（Noto Sans SC、Noto Serif SC、Michroma、Space Mono）

## License

MIT
