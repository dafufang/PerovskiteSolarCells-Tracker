# PSC Experiment Tracker 部署指南

> 钙钛矿光伏实验追踪系统 - 腾讯云服务器部署教程

---

## 目录

1. [环境要求](#1-环境要求)
2. [服务器连接](#2-服务器连接)
3. [安装 Node.js](#3-安装-nodejs)
4. [上传项目](#4-上传项目)
5. [安装依赖](#5-安装依赖)
6. [配置防火墙](#6-配置防火墙)
7. [启动服务](#7-启动服务)
8. [配置 PM2 进程管理](#8-配置-pm2-进程管理)
9. [配置 Nginx 反向代理](#9-配置-nginx-反向代理)
10. [配置域名与 HTTPS](#10-配置域名与-https)
11. [常见问题](#11-常见问题)

---

## 1. 环境要求

| 项目 | 要求 |
|------|------|
| 服务器系统 | Ubuntu 20.04+ / CentOS 7+ |
| 内存 | 最少 1GB |
| 磁盘 | 最少 10GB |
| Node.js | v18.x 或更高 |
| Nginx | 最新版（可选但推荐） |

---

## 2. 服务器连接

### 2.1 使用 SSH 连接

```bash
# 基本语法
ssh 用户名@服务器IP

# 示例（腾讯云默认用户名是 ubuntu 或 root）
ssh ubuntu@123.45.67.89

# 如果使用密钥文件
ssh -i /path/to/your-key.pem ubuntu@123.45.67.89
```

### 2.2 Windows 用户可选工具

- **PowerShell**: 直接使用上面的命令
- **PuTTY**: 下载 PuTTYgen 转换密钥格式
- **VS Code**: 安装 Remote - SSH 插件

### 2.3 首次登录设置

```bash
# 更新系统包
sudo apt update && sudo apt upgrade -y

# 创建新用户（可选，腾讯云默认已有 ubuntu 用户）
sudo adduser pscadmin
sudo usermod -aG sudo pscadmin

# 切换到新用户
su - pscadmin
```

---

## 3. 安装 Node.js

### 方法一：使用 NodeSource（推荐 Ubuntu）

```bash
# 1. 安装 Node.js 18.x
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# 2. 验证安装
node -v
# 输出应该是: v18.x.x

npm -v
# 输出应该是: 9.x.x

# 3. 设置淘宝镜像（国内加速）
npm config set registry https://registry.npmmirror.com
```

### 方法二：CentOS 用户

```bash
# 1. 安装 Node.js 18.x
curl -fsSL https://rpm.nodesource.com/setup_18.x | sudo bash -
sudo yum install -y nodejs

# 2. 验证安装
node -v
npm -v
```

### 方法三：使用 NVM（版本管理器）- 适合高级用户

```bash
# 1. 安装 NVM
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash

# 2. 重新加载 shell 配置
source ~/.bashrc

# 3. 安装 Node.js
nvm install 18
nvm use 18
nvm alias default 18

# 4. 验证安装
node -v
npm -v
```

---

## 4. 上传项目

### 方法一：SCP 命令上传（推荐）

```bash
# 在本地电脑上执行，不是服务器上！

# 上传整个项目文件夹
scp -r ./psc-experiment-tracker ubuntu@123.45.67.89:/home/ubuntu/

# 如果使用密钥文件
scp -i /path/to/key.pem -r ./psc-experiment-tracker ubuntu@123.45.67.89:/home/ubuntu/
```

### 方法二：Git 部署

```bash
# 1. 在服务器上安装 Git
sudo apt install -y git

# 2. 克隆你的仓库（替换为你的仓库地址）
cd /home/ubuntu
git clone https://github.com/你的用户名/psc-experiment-tracker.git

# 3. 如果是私有仓库，需要配置 SSH 密钥
ssh-keygen -t rsa -C "your_email@example.com"
cat ~/.ssh/id_rsa.pub  # 复制到 GitHub/Gitee 的 SSH Keys 设置中
```

### 方法三：使用 FTP/SFTP

1. 下载 FileZilla 或使用 VS Code 的 SFTP 插件
2. 连接到 `sftp://123.45.67.89`
3. 输入用户名和密码（或密钥）
4. 拖拽上传文件夹

---

## 5. 安装依赖

```bash
# 1. 进入项目目录
cd /home/ubuntu/psc-experiment-tracker

# 2. 安装项目依赖
npm install

# 3. 如果安装慢，使用淘宝镜像
npm install --registry=https://registry.npmmirror.com

# 4. 验证依赖安装成功
ls node_modules  # 应该看到很多文件夹
```

---

## 6. 配置防火墙

### 腾讯云控制台设置

1. 登录 [腾讯云控制台](https://console.cloud.tencent.com/)
2. 进入「云服务器」→「安全组」
3. 选择你的服务器关联的安全组
4. 添加规则：

| 类型 | 来源 | 协议端口 | 说明 |
|------|------|----------|------|
| HTTP | 0.0.0.0/0 | TCP:80 | 网页访问 |
| HTTPS | 0.0.0.0/0 | TCP:443 | 安全访问 |
| SSH | 你的IP/0 | TCP:22 | 服务器连接 |
| 自定义 | 0.0.0.0/0 | TCP:5175 | 应用端口 |

### 命令行设置（Ubuntu）

```bash
# 查看防火墙状态
sudo ufw status

# 开启防火墙
sudo ufw enable

# 开放必要端口
sudo ufw allow 22    # SSH
sudo ufw allow 80    # HTTP
sudo ufw allow 443   # HTTPS
sudo ufw allow 5175  # 应用端口

# 查看已开放端口
sudo ufw status verbose
```

---

## 7. 启动服务

### 7.1 直接启动（测试用）

```bash
# 进入项目目录
cd /home/ubuntu/psc-experiment-tracker

# 启动服务
npm start

# 或者直接运行
node server/index.js
```

看到以下输出说明启动成功：
```
Server is running on http://localhost:5175
```

按 `Ctrl + C` 可以停止服务。

### 7.2 测试访问

```bash
# 在服务器本地测试
curl http://localhost:5175

# 在浏览器访问
http://123.45.67.89:5175
```

---

## 8. 配置 PM2 进程管理

PM2 是一个进程管理器，可以让你的应用在后台持续运行。

### 8.1 安装 PM2

```bash
# 全局安装
npm install -g pm2

# 验证安装
pm2 --version
```

### 8.2 使用 PM2 启动应用

```bash
# 进入项目目录
cd /home/ubuntu/psc-experiment-tracker

# 启动应用
pm2 start server/index.js --name psc-tracker

# 查看运行状态
pm2 list

# 应该看到：
# ┌─────┬──────────────────┬─────────────┬──────┬──────────┬──────────────┐
# │ id  │ name             │ mode       │ ↺    │ status   │ cpu          │
# ├─────┼──────────────────┼─────────────┼──────┼──────────┼──────────────┤
# │ 0   │ psc-tracker      │ fork       │ 0    │ online   │ 0%           │
# └─────┴──────────────────┴─────────────┴──────┴──────────┴──────────────┘
```

### 8.3 PM2 常用命令

```bash
# 查看日志
pm2 logs psc-tracker

# 查看实时日志
pm2 logs psc-tracker --lines 100 --nostream

# 重启应用
pm2 restart psc-tracker

# 停止应用
pm2 stop psc-tracker

# 删除应用
pm2 delete psc-tracker

# 监控资源使用
pm2 monit
```

### 8.4 设置开机自启

```bash
# 保存当前进程列表
pm2 save

# 生成开机自启脚本
pm2 startup

# 腾讯云 Ubuntu 可能需要用 systemd
# 如果上面命令输出提示使用 systemd，运行：
sudo env PATH=$PATH:/usr/bin pm2 startup systemd -u ubuntu --hp /home/ubuntu

# 重启服务器测试
sudo reboot

# 重启后检查服务是否自动运行
pm2 list
```

### 8.5 配置文件方式启动（推荐）

```bash
# 创建 ecosystem 配置文件
nano ecosystem.config.js
```

输入以下内容：

```javascript
module.exports = {
  apps: [{
    name: 'psc-tracker',
    script: 'server/index.js',
    cwd: '/home/ubuntu/psc-experiment-tracker',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production',
      PORT: 5175
    },
    error_file: './logs/error.log',
    out_file: './logs/out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss'
  }]
};
```

```bash
# 创建日志目录
mkdir -p logs

# 使用配置文件启动
pm2 start ecosystem.config.js

# 保存并设置开机自启
pm2 save
pm2 startup
```

---

## 9. 配置 Nginx 反向代理

Nginx 可以让多个网站运行在同一台服务器上，并提供更好的性能和安全性。

### 9.1 安装 Nginx

```bash
# Ubuntu
sudo apt install -y nginx

# CentOS
sudo yum install -y nginx

# 启动 Nginx
sudo systemctl start nginx
sudo systemctl enable nginx

# 检查状态
sudo systemctl status nginx
```

### 9.2 配置反向代理

```bash
# 创建配置文件
sudo nano /etc/nginx/sites-available/psc-tracker
```

输入以下内容（将 `123.45.67.89` 替换为你的服务器 IP）：

```nginx
server {
    listen 80;
    server_name 123.45.67.89;

    # 请求日志
    access_log /var/log/nginx/psc-tracker-access.log;
    error_log /var/log/nginx/psc-tracker-error.log;

    location / {
        proxy_pass http://127.0.0.1:5175;
        proxy_http_version 1.1;
        
        # 设置主机头
        proxy_set_header Host $host;
        
        # 设置真实 IP
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # 超时设置
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
        
        # 关闭缓存
        proxy_buffering off;
    }
}
```

### 9.3 启用配置

```bash
# 创建软链接
sudo ln -s /etc/nginx/sites-available/psc-tracker /etc/nginx/sites-enabled/

# 删除默认配置（可选）
sudo rm /etc/nginx/sites-enabled/default

# 检查配置语法
sudo nginx -t

# 重新加载 Nginx
sudo systemctl reload nginx
```

### 9.4 现在可以通过 80 端口访问

```
http://123.45.67.89
```

不需要加 `:5175` 端口号了。

---

## 10. 配置域名与 HTTPS

### 10.1 购买域名（可选）

1. 在阿里云、腾讯云或其他服务商购买域名
2. 添加 DNS A 记录指向你的服务器 IP：

| 主机记录 | 记录类型 | 记录值 |
|----------|----------|--------|
| @ | A | 123.45.67.89 |
| www | A | 123.45.67.89 |

### 10.2 安装 SSL 证书（Let's Encrypt 免费）

```bash
# 安装 Certbot
sudo apt install -y certbot python3-certbot-nginx

# 获取并自动配置证书（交互式）
sudo certbot --nginx -d your-domain.com -d www.your-domain.com

# 或者使用非交互模式
sudo certbot --nginx -d your-domain.com --noninteractive --agree-tos --email your-email@example.com
```

### 10.3 手动配置 HTTPS（如果使用 certbot 自动配置可跳过）

```bash
# 编辑 Nginx 配置
sudo nano /etc/nginx/sites-available/psc-tracker
```

```nginx
server {
    listen 80;
    server_name your-domain.com www.your-domain.com;
    
    # 强制跳转到 HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com www.your-domain.com;

    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;
    ssl_trusted_certificate /etc/letsencrypt/live/your-domain.com/chain.pem;

    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256;
    ssl_prefer_server_ciphers off;

    location / {
        proxy_pass http://127.0.0.1:5175;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

```bash
# 重新加载配置
sudo nginx -t
sudo systemctl reload nginx
```

### 10.4 设置证书自动续期

Let's Encrypt 证书有效期为 90 天，Certbot 会自动续期：

```bash
# 测试自动续期（dry run）
sudo certbot renew --dry-run

# 如果测试成功，添加定时任务
sudo crontab -e
```

添加以下行：

```
0 0 * * * sudo certbot renew --quiet
```

---

## 11. 常见问题

### Q1: PM2 启动失败，显示 "script not found"

```bash
# 检查文件路径
ls -la /home/ubuntu/psc-experiment-tracker/server/index.js

# 如果使用 ecosystem.config.js，确保 cwd 正确
pm2 delete psc-tracker
pm2 start ecosystem.config.js
```

### Q2: Nginx 502 Bad Gateway

```bash
# 1. 检查后端服务是否运行
pm2 list

# 2. 检查端口是否正常监听
sudo netstat -tlnp | grep 5175

# 3. 查看 Nginx 错误日志
sudo tail -f /var/log/nginx/error.log
```

### Q3: 防火墙阻止访问

```bash
# 检查端口是否开放
sudo ufw status

# 开放端口
sudo ufw allow 80
sudo ufw allow 443
sudo ufw allow 5175
```

### Q4: 内存不足

```bash
# 查看内存使用
free -h

# 增加 swap 空间
sudo fallocate -l 1G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
```

### Q5: 如何更新项目代码

```bash
# 进入项目目录
cd /home/ubuntu/psc-experiment-tracker

# 拉取最新代码
git pull

# 重新安装依赖
npm install

# 重启服务
pm2 restart psc-tracker
```

### Q6: 查看访问日志

```bash
# PM2 日志
pm2 logs psc-tracker --lines 200

# Nginx 访问日志
sudo tail -f /var/log/nginx/psc-tracker-access.log
```

---

## 部署完成检查清单

- [ ] Node.js 已安装并验证
- [ ] 项目已上传到服务器
- [ ] 依赖已安装
- [ ] PM2 已安装并配置开机自启
- [ ] 防火墙已开放 80/443 端口
- [ ] Nginx 已配置反向代理
- [ ] 可通过 HTTP 访问
- [ ] HTTPS 证书已配置（如需要）
- [ ] 域名已解析（如使用域名）

---

## 快速命令速查

```bash
# 启动服务
pm2 start psc-tracker

# 查看状态
pm2 list

# 查看日志
pm2 logs psc-tracker

# 重启服务
pm2 restart psc-tracker

# 重载 Nginx
sudo systemctl reload nginx

# 检查 Nginx 配置
sudo nginx -t
```

---

**部署成功后，访问地址：**
- IP 访问：`http://123.45.67.89`
- 域名访问：`https://your-domain.com`

祝你部署顺利！🎉
