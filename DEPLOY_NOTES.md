# PSC Experiment Tracker 部署文档

> 腾讯云服务器 + Nginx + PM2 部署指南

---

## 服务器信息

- **服务器IP**: `119.91.102.117`
- **系统**: TencentOS
- **项目路径**: `/opt/psc-tracker`
- **前端端口**: `5175`
- **网站端口**: `80`

---

## 一、首次部署

### 1.1 安装 Node.js

```bash
# 使用 NVM 安装（通用方法）
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
source ~/.bashrc
nvm install 18
nvm alias default 18

# 验证
node -v
npm -v
```

### 1.2 安装依赖工具

```bash
# 安装 Git（如果没有）
yum install -y git

# 安装 Nginx
yum install -y nginx

# 安装 PM2
npm install -g pm2
```

### 1.3 上传项目

**方式一：本地压缩后上传**

```powershell
# 本地 PowerShell 执行
cd C:\Users\dafuf\CodeBuddy\20260511152323
Compress-Archive -Path * -DestinationPath C:\Users\dafuf\psc-tracker.zip -Exclude *.zip,node_modules,.git

scp C:\Users\dafuf\psc-tracker.zip root@119.91.102.117:/root/
```

**方式二：直接上传**

```powershell
# 本地 PowerShell 执行
cd C:\Users\dafuf\CodeBuddy\20260511152323
scp -r . root@119.91.102.117:/root/psc-tracker
```

### 1.4 服务器解压和安装

```bash
# 解压（如果用压缩包方式）
cd /root
unzip psc-tracker.zip -d /opt
mv psc-tracker.zip psc-tracker

# 移动到 /opt 目录（解决 Nginx 权限问题）
cp -r /root/psc-tracker /opt/psc-tracker

# 安装依赖
cd /opt/psc-tracker
npm install

# 修改文件权限
chmod -R 755 /opt/psc-tracker
```

### 1.5 启动后端服务

```bash
# 启动 PM2
cd /opt/psc-tracker
pm2 start server/index.js --name psc-tracker

# 设置开机自启
pm2 save
pm2 startup systemd -u root --hp /root

# 查看状态
pm2 list
```

### 1.6 配置 Nginx

```bash
# 创建配置文件
cat > /etc/nginx/conf.d/psc-tracker.conf << 'EOF'
server {
    listen 80;
    server_name 119.91.102.117;

    # 前端静态文件
    location / {
        root /opt/psc-tracker/public;
        index index.html;
        try_files $uri $uri/ /index.html;
    }

    # API 代理
    location /api/ {
        proxy_pass http://127.0.0.1:5175/api/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
EOF

# 重载 Nginx
nginx -t
systemctl reload nginx
```

### 1.7 开放端口（腾讯云安全组）

在腾讯云控制台添加入站规则：

| 协议 | 端口 | 来源 |
|------|------|------|
| TCP | 80 | 0.0.0.0/0 |
| TCP | 443 | 0.0.0.0/0 |
| TCP | 22 | 你的IP/0 |

### 1.8 访问测试

```
http://119.91.102.117
```

---

## 二、日常维护命令

### 查看服务状态

```bash
# 查看 PM2 状态
pm2 list

# 查看 PM2 日志
pm2 logs psc-tracker

# 查看 Nginx 状态
systemctl status nginx
```

### 重启服务

```bash
# 重启后端
pm2 restart psc-tracker

# 重载 Nginx
systemctl reload nginx

# 完全重启 Nginx
systemctl restart nginx
```

### 查看日志

```bash
# PM2 日志
pm2 logs psc-tracker --lines 100

# Nginx 访问日志
tail -f /var/log/nginx/access.log

# Nginx 错误日志
tail -f /var/log/nginx/error.log
```

---

## 三、更新代码

### 3.1 更新前端文件

**本地 PowerShell 执行：**

```powershell
# 上传 index.html
scp C:\Users\dafuf\CodeBuddy\20260511152323\public\index.html root@119.91.102.117:/opt/psc-tracker/public/index.html

# 或上传整个 public 目录
scp -r C:\Users\dafuf\CodeBuddy\20260511152323\public\* root@119.91.102.117:/opt/psc-tracker/public/
```

**服务器执行：**

```bash
# 修改权限（如果需要）
chmod 644 /opt/psc-tracker/public/index.html
```

### 3.2 更新后端文件

**本地 PowerShell 执行：**

```powershell
# 上传 server 目录
scp -r C:\Users\dafuf\CodeBuddy\20260511152323\server\* root@119.91.102.117:/opt/psc-tracker/server/
```

**服务器执行：**

```bash
# 重启后端服务
pm2 restart psc-tracker
```

### 3.3 完整更新（所有文件）

**本地 PowerShell 执行：**

```powershell
# 压缩
cd C:\Users\dafuf\CodeBuddy\20260511152323
Compress-Archive -Path * -DestinationPath C:\Users\dafuf\update.zip -Exclude *.zip,node_modules,.git

# 上传
scp C:\Users\dafuf\update.zip root@119.91.102.117:/root/
```

**服务器执行：**

```bash
# 备份当前版本
cp -r /opt/psc-tracker /opt/psc-tracker.bak

# 解压覆盖
cd /root
unzip -o update.zip -d /opt/psc-tracker

# 重新安装依赖（如果有新增）
cd /opt/psc-tracker
npm install

# 重启服务
pm2 restart psc-tracker
```

---

## 四、验证部署

### 检查文件是否存在

```bash
# 检查前端文件
ls -la /opt/psc-tracker/public/index.html

# 检查后端文件
ls -la /opt/psc-tracker/server/index.js

# 检查行数
wc -l /opt/psc-tracker/public/index.html
```

### 测试 API

```bash
# 本地测试
curl http://127.0.0.1:5175/api/experiments

# 远程测试
curl http://119.91.102.117/api/experiments
```

### 浏览器访问

```
http://119.91.102.117
```

按 F12 打开开发者工具，查看 Console 和 Network 是否有报错。

---

## 五、常见问题

### Q1: Nginx 502 Bad Gateway

```bash
# 1. 检查 PM2 是否运行
pm2 list

# 2. 如果没运行，启动它
pm2 start /opt/psc-tracker/server/index.js --name psc-tracker

# 3. 检查 Nginx 配置
nginx -t
```

### Q2: 权限拒绝 Permission denied

```bash
# 修改权限
chmod -R 755 /opt/psc-tracker
chown -R nginx:nginx /opt/psc-tracker
```

### Q3: API 请求失败

```bash
# 检查后端是否在 5175 端口监听
netstat -tlnp | grep 5175

# 检查 Nginx 日志
tail -20 /var/log/nginx/error.log
```

### Q4: PM2 服务消失（重启后）

```bash
# 重新设置开机自启
pm2 save
pm2 startup systemd -u root --hp /root
```

---

## 六、Nginx 配置说明

```nginx
server {
    listen 80;                          # 监听 80 端口
    server_name 119.91.102.117;         # 服务器IP或域名

    # 静态文件服务
    location / {
        root /opt/psc-tracker/public;    # 前端文件目录
        index index.html;                # 默认首页
        try_files $uri $uri/ /index.html;# SPA 路由支持
    }

    # API 代理
    location /api/ {
        proxy_pass http://127.0.0.1:5175/api/;  # 转发到后端
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

---

## 七、快速命令速查

```bash
# ===== 启动服务 =====
pm2 start /opt/psc-tracker/server/index.js --name psc-tracker

# ===== 查看状态 =====
pm2 list
pm2 logs psc-tracker

# ===== 重启服务 =====
pm2 restart psc-tracker
systemctl reload nginx

# ===== 查看日志 =====
pm2 logs psc-tracker --lines 50
tail -f /var/log/nginx/error.log

# ===== 文件操作 =====
ls -la /opt/psc-tracker/public/
chmod -R 755 /opt/psc-tracker
```

```powershell
# ===== 上传文件 =====
scp C:\path\to\file root@119.91.102.117:/opt/psc-tracker/path/

# ===== 上传目录 =====
scp -r C:\path\to\folder root@119.91.102.117:/opt/psc-tracker/
```

---

## 八、服务器信息记录

| 项目 | 值 |
|------|-----|
| 服务器IP | 119.91.102.117 |
| SSH端口 | 22 |
| SSH用户 | root |
| 项目路径 | /opt/psc-tracker |
| 前端路径 | /opt/psc-tracker/public |
| 后端端口 | 5175 |
| 网站端口 | 80 |
| 数据库 | JSON文件存储 |
| 进程管理 | PM2 |
| Web服务 | Nginx |

---

**最后更新**: 2026-05-20
