# Trident 单进程部署

生产环境只有一个 Node/Nitro 服务，负责页面、API、SSE 与引擎任务：

```text
nginx :80 → Nuxt/Nitro :3000 → SQLite + engine tasks
```

## 安装与构建

目标机器需要 Node.js 20、npm、nginx 和 git：

```bash
sudo apt update
sudo apt install -y nginx git
sudo useradd --system --home /opt/trident --shell /usr/sbin/nologin trident
sudo mkdir -p /opt/trident
sudo chown -R trident:trident /opt/trident
sudo -u trident git clone <repository> /opt/trident
cd /opt/trident
sudo -u trident cp .env.example .env
sudo -u trident editor .env
sudo -u trident npm ci
sudo -u trident npm run build
```

生产部署必须执行 `npm run build`；本地验证阶段不要求运行 build。

`better-sqlite3` 是原生模块。目标机器使用受支持的 Node.js 20 ABI 时，`npm ci` 会使用对应 prebuild。若目标平台没有 prebuild，需要安装编译工具链并执行：

```bash
npm rebuild better-sqlite3
```

## systemd

```bash
sudo cp deploy/trident.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now trident.service
```

`.env` 通过 unit 的 `EnvironmentFile` 加载，密钥不要提交到 Git。

## Nginx

```bash
sudo cp deploy/nginx.conf.example /etc/nginx/sites-available/trident
sudo editor /etc/nginx/sites-available/trident
sudo ln -s /etc/nginx/sites-available/trident /etc/nginx/sites-enabled/trident
sudo nginx -t
sudo systemctl reload nginx
```

所有路径（包括 `/api/*` 和 SSE `/api/events/stream`）都反代到 `127.0.0.1:3000`。

## 运维

```bash
systemctl status trident
journalctl -u trident -f
curl http://127.0.0.1:3000/api/health
curl -N http://127.0.0.1:3000/api/events/stream
```
