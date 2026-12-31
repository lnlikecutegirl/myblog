---
title: 用 Firefly 搭一个二次元博客并部署到自建 Ubuntu 服务器
published: 2026-12-25
description: 从选主题、装依赖、改配置，到打包上传、Nginx 配置、HTTPS 上线，完整记录一个 Astro 静态博客的自建部署流程，附踩坑清单与常见问题。
image: "./images/firefly1.avif"
tags: ["Astro", "Firefly", "Nginx", "Ubuntu", "部署", "建站"]
category: 建站记录
series: "建站记录"
seriesOrder: 1
pinned: true
---

> [!TLDR] 一句话概要
>
> 用 Astro 主题 **Firefly** 在本地构建静态站点，产出 `dist/` 后打包上传到 Ubuntu 服务器，由 Nginx 托管、Let's Encrypt 签发证书。整个过程服务器上**不需要安装 Node**，构建全部在本地完成。

## 环境与版本

版本号必须写清楚。静态站点构建对 Node 版本敏感，照抄命令却报错，八成是版本不一致。

| 组件 | 版本 | 说明 |
|---|---|---|
| Node.js | 24.18.0 | Firefly 要求 ≥ 22.23.4 |
| pnpm | 12.23.0 | 项目通过 `preinstall` 强制使用 pnpm |
| Firefly | 6.17.0 | Astro 博客主题模板 |
| Astro | 7.4.13 | 随主题锁定 |
| 服务器系统 | Ubuntu | Nginx + OpenSSH |
| Web 服务器 | Nginx | 负责静态文件托管与 HTTPS |

---

## 一、本地把站点跑起来

### 1. 选主题

选型阶段只看了三个硬指标：GitHub 近三个月的提交活跃度、是否有中文文档、默认视觉是否符合预期。

最终选了 Firefly。它基于 Fuwari 二次开发，Astro + Tailwind，自带樱花飘落、Spine 看板娘、音乐播放器这类二次元模块，且配置项基本都在 `src/config/` 下，改起来不需要动组件源码。

> [!NOTE] 排除项
>
> Fuwari 本体已数月未推送；Mizuki 原仓库处于 archived 归档状态，长期使用有风险。

### 2. 安装依赖

```bash
git clone --depth=1 https://github.com/CuteLeaf/Firefly.git myblog
cd myblog
npm install -g pnpm
pnpm install
```

> [!WARNING] 不要用 npm 装依赖
>
> 项目的 `preinstall` 脚本里写了 `npx only-allow pnpm`，用 `npm install` 会直接中断。

### 3. 改配置

Firefly 的配置全部集中在 `src/config/`，本次改动如下：

| 文件 | 作用 | 本次改动 |
|---|---|---|
| `siteConfig.ts` | 站点标题、域名、主题色、导航栏 | 站名、`site_url`、`hue: 345` |
| `profileConfig.ts` | 侧边栏头像、昵称、签名、社交链接 | 昵称、bio、GitHub、邮箱 |
| `backgroundWallpaper.ts` | 壁纸模式、横幅文案、背景视频 | 横幅标题、副标题、站内视频 |
| `sidebarConfig.ts` | 侧边栏组件与位置 | `position: "left"` |
| `effectsConfig.ts` | 樱花等特效 | 开启樱花飘落 |
| `pioConfig.ts` | 看板娘 | 开启 Spine 模型 |

其中 `site_url` 必须与最终域名完全一致（含协议）。写错会导致 RSS、`sitemap.xml`、分享卡片的链接全部指向错误地址。

### 4. 本地预览与构建

```bash
pnpm dev      # 开发服务器，localhost:4321，改配置会热更新
pnpm build    # 生产构建，产出 dist/
```

构建会串行执行多个脚本：GitHub 卡片缓存、LQIP 占位图、Astro 构建、看板娘资源裁剪、字体子集、内联脚本压缩、Pagefind 搜索索引。首次构建约 1 分钟。

> [!TIP] 构建产物核对
>
> 构建完成后 `dist/` 约 85 MB，其中 `assets/` 36 MB 是背景视频，`_astro/` 14 MB 是字体与样式。字体按 `unicode-range` 按需加载，访问者实际只下载用到的切片。

---

## 二、部署到 Ubuntu 服务器

### 1. 域名解析

在域名服务商后台添加 `A` 记录，主机记录 `@` 指向服务器公网 IP；需要 `www` 再加一条 `A` 记录指向同一 IP。

> [!IMPORTANT] 备案
>
> 服务器位于中国大陆时，域名必须完成 ICP 备案，否则 80/443 会被拦截。海外或香港服务器不需要。

### 2. 服务器安装 Nginx

```bash
sudo apt update && sudo apt install -y nginx
sudo systemctl enable --now nginx
sudo mkdir -p /var/www/likecutegirl
```

### 3. 打包上传

在本地项目目录执行。先压缩再传输，比直接 `scp -r` 一个上万个文件的目录快得多。

```bash
pnpm build
tar -czf site.tar.gz -C dist .
scp site.tar.gz root@服务器IP:/tmp/
```

服务器端解压并修正属主：

```bash
sudo tar -xzf /tmp/site.tar.gz -C /var/www/likecutegirl
sudo chown -R www-data:www-data /var/www/likecutegirl
sudo chmod -R 755 /var/www/likecutegirl
```

解压后确认 `index.html` 就在 `/var/www/likecutegirl` 根下。如果多套了一层目录（例如 `dist/`），需要把内层文件上移，否则 Nginx 会返回 404。

### 4. Nginx 站点配置

写入 `/etc/nginx/conf.d/likecutegirl.conf`：

```nginx
server {
    listen 80;
    server_name likecutegirl.top www.likecutegirl.top;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl;
    server_name likecutegirl.top www.likecutegirl.top;

    ssl_certificate      /etc/nginx/ssl/likecutegirl.top_bundle.crt;
    ssl_certificate_key  /etc/nginx/ssl/likecutegirl.top.key;

    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 10m;

    root /var/www/likecutegirl;
    index index.html;

    location / {
        try_files $uri $uri/ $uri.html =404;
    }

    error_page 404 /404.html;

    location ~* \.(css|js|woff2|woff|webp|avif|png|jpg|jpeg|svg|mp4)$ {
        expires 30d;
        add_header Cache-Control "public, max-age=2592000";
    }

    gzip on;
    gzip_min_length 1024;
    gzip_types text/plain text/css application/javascript application/json image/svg+xml;
}
```

配置里有三处关键点：

- **`root` 必须指向解压目录**，默认值 `/var/www/html` 是 Nginx 自带的欢迎页目录。
- **`try_files $uri $uri/ $uri.html =404`**：Astro 生成的是目录式路由（`/about/index.html`），访问 `/about` 时靠 `$uri/` 命中目录再跳转。
- **静态资源单独设长缓存**，HTML 不缓存，这样改版后访客能立刻拿到新页面。

重载配置：

```bash
sudo nginx -t && sudo systemctl reload nginx
```

`nginx -t` 必须输出 `test is successful` 且**没有任何 `conflicting server name` 警告**，否则说明同名域名被定义了两次。

### 5. 启用 HTTPS

已有商业证书时，把 `ssl_certificate` 与 `ssl_certificate_key` 指向自己的证书文件即可。想让证书自动续期，改用 Let's Encrypt：

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d likecutegirl.top -d www.likecutegirl.top
```

验证：

```bash
curl -I -L https://likecutegirl.top
curl -s https://likecutegirl.top | grep -o "站点标题" | head -1
```

期望结果是 `HTTP/2 200`，并且能从 HTML 中匹配到站点标题。

---

## 三、踩坑记录

### 1. 构建卡在字体下载

报错 `CannotFetchFontFile`，指向上游 CDN 的 `woff2` 文件。原因是 Firefly 默认用 `fontsource` provider，字体走 jsDelivr，而该域名在部分网络环境下不可达。

改法：编辑 `src/config/fontConfig.ts`，把 `provider` 从 `fontsource` 换成 `google`，并把 `subsets` 收敛为 `["latin"]`——原配置里的 `cyrillic` 对 Zen Maru Gothic 并不存在，会额外触发权重校验警告。

```ts
{
	name: "Inter",
	cssVariable: "--font-inter",
	provider: "google",
	weights: ["300", "400", "500", "600", "700"],
	styles: ["normal"],
	subsets: ["latin"],
	fallbacks: ["sans-serif"],
}
```

### 2. `conflicting server name` 警告

`nginx -t` 通过但带两条警告：同名域名在 80 端口被定义了两次，Nginx 只认先加载的那份，后一份被静默忽略。

根因是存在两份配置：`conf.d/*.conf` 与 `sites-enabled/*`。`nginx.conf` 中 `include conf.d/*.conf` 在前，所以真正生效的是 `conf.d` 里的那一份。

排查：

```bash
sudo grep -rn "你的域名" /etc/nginx/
ls -l /etc/nginx/sites-enabled/ /etc/nginx/conf.d/
```

处理原则是只留一份。若 `conf.d` 里已有带证书的完整配置，删除 `sites-enabled` 里的重复文件即可。

### 3. 站点打开是 Nginx 欢迎页

`server_name` 匹配上了，但 `root` 仍指向 `/var/www/html`。改成实际解压目录后恢复正常。

> [!BUG] 这个坑最隐蔽
>
> 因为 Nginx 默认站点同样是 `listen 80`，域名解析或配置顺序稍有偏差，请求就会落到默认站点，表现为「域名能打开但内容不对」，而不是报错。

### 4. 首页出现 `Image API Error`

示例文章的封面写成了 `image: api`，走随机图接口。该接口已不可用，卡片就显示错误占位。

改法：把 `image` 换成站内图片路径。若要长期使用随机封面，需在 `src/config/coverImageConfig.ts` 里把 `randomCoverImage.enable` 打开，并填入仍可用的接口地址。

### 5. 背景视频加载失败

主题默认的 `playerUrl` 指向作者自己的对象存储。换成自己的素材最稳妥的做法是下载到本地：

```bash
mkdir -p public/assets/videos
# 把视频放到 public/assets/videos/ 下
```

然后修改 `src/config/backgroundWallpaper.ts`：

```ts
playerUrl: "/assets/videos/firefly.mp4",
```

视频只在点击导航栏播放按钮时加载，不影响首屏速度。

---

## 四、FAQ

### 服务器在国内，一定要备案吗？

要。未备案的域名指向大陆节点，80/443 会被运营商侧拦截，表现为超时而非拒绝连接。

### 每次写文章都要手动上传吗？

静态站点至少需要「构建 → 上传」两步。想省掉手工步骤，可以配 GitHub Actions：推送触发构建，再用 `rsync` 同步到服务器。代价是前期要配 SSH 密钥与 Secrets。

### 为什么一定要本地构建？

服务器只跑 Nginx 的话，内存占用可以压到几十 MB。在 1C1G 的小机器上装 Node 跑构建，容易在依赖安装阶段被 OOM Killer 杀掉。

### 改完配置为什么页面没变化？

两个可能：改的是需要重启服务的项（如 Admonitions 主题），重启 `pnpm dev` 即可；或者浏览器缓存了 HTML，用硬刷新。

### 访问 `/about` 出现 404，但 `/about/` 正常？

`trailingSlash` 被设为 `always`，规范地址带斜杠。`try_files` 里补上 `$uri/` 后，`/about` 会 301 到 `/about/`。

### `dist` 有 85 MB，会不会太慢？

不会。85 MB 里 36 MB 是背景视频（按需加载），14 MB 是字体切片（按 `unicode-range` 按需加载），首屏实际传输通常不到 1 MB。

### 想加评论功能？

`src/config/commentConfig.ts` 支持多种评论系统。自建场景推荐 Twikoo，一个 Docker 容器加一段前端配置即可，不需要备案第三方域名。

---

## 五、日常更新流程

改文章、改配置之后，重复这三步：

```bash
pnpm build
tar -czf site.tar.gz -C dist .
scp site.tar.gz root@服务器IP:/tmp/ && ssh root@服务器IP "sudo tar -xzf /tmp/site.tar.gz -C /var/www/likecutegirl"
```

新增文章用脚手架生成，避免手写 frontmatter 出错：

```bash
pnpm new-post 文章标题
```

> [!TIP] 写完先本地看
>
> `pnpm dev` 的热更新比「构建 + 上传」快得多。排版、代码块折叠、图片路径这些问题都应在本地解决，不要带到线上排查。
