/**
 * PSC Experiment Tracker - 后端服务
 * 钙钛矿光伏实验数据管理
 */
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const multer = require('multer');
const libre = require('libreoffice-convert');

const app = express();
const PORT = 5175;
const DATA_DIR = path.join(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'store.json');
const SEED_FILE = path.join(__dirname, 'seed.json');
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
const JWT_SECRET = 'psc-experiment-tracker-secret-key-2024';

// multer 文件上传配置
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    cb(null, UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});
const upload = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } });

app.use(cors());
app.use(express.json({ limit: '50mb' }));

// ─── API 路由（必须放在静态文件之前）───
function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

function loadData() {
  ensureDataDir();
  const defaultData = { 
    experiments: [], 
    devices: [], 
    settings: { structures: [], operators: [] }, 
    uploadLogs: [],
    users: [],
    inviteCodes: [],
    projects: [],  // 项目存储
    reports: []    // 工作汇报存储
  };
  if (!fs.existsSync(DATA_FILE)) return defaultData;
  const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
  // 确保有users数组
  if (!data.users) data.users = [];
  // 确保有inviteCodes数组
  if (!data.inviteCodes) data.inviteCodes = [];
  // 确保有projects数组
  if (!data.projects) data.projects = [];
  // 确保有reports数组
  if (!data.reports) data.reports = [];
  return data;
}

function saveData(data) {
  ensureDataDir();
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// ─── 密码工具 ───
function hashPassword(password, salt) {
  return crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
}

function generateToken(userId, tokenVersion) {
  const payload = { userId, tokenVersion, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 }; // 7天过期
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64');
  const signature = crypto.createHmac('sha256', JWT_SECRET).update(encoded).digest('hex');
  return `${encoded}.${signature}`;
}

function verifyToken(token) {
  try {
    const [encoded, signature] = token.split('.');
    const expectedSig = crypto.createHmac('sha256', JWT_SECRET).update(encoded).digest('hex');
    if (signature !== expectedSig) return null;
    const payload = JSON.parse(Buffer.from(encoded, 'base64').toString());
    if (payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

// ─── 认证中间件 ───
function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: '未登录或登录已过期' });
  }
  const token = authHeader.slice(7);
  const payload = verifyToken(token);
  if (!payload) {
    return res.status(401).json({ error: '无效的登录凭证' });
  }
  // 检查 token 版本号（单设备登录）
  if (payload.tokenVersion !== undefined) {
    const data = loadData();
    const user = data.users.find(u => u.id === payload.userId);
    if (!user || user.tokenVersion !== payload.tokenVersion) {
      return res.status(401).json({ error: '您的账号在其他设备登录，当前会话已失效' });
    }
  }
  req.userId = payload.userId;
  next();
}

function requireAdmin(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: '未登录或登录已过期' });
  }
  const token = authHeader.slice(7);
  const payload = verifyToken(token);
  if (!payload) {
    return res.status(401).json({ error: '无效的登录凭证' });
  }
  const data = loadData();
  const user = data.users.find(u => u.id === payload.userId);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '需要管理员权限' });
  }
  // 检查 token 版本号（单设备登录）
  if (payload.tokenVersion !== undefined && user.tokenVersion !== payload.tokenVersion) {
    return res.status(401).json({ error: '您的账号在其他设备登录，当前会话已失效' });
  }
  req.userId = payload.userId;
  req.user = user;
  next();
}

// ─── API: 健康检查 ───
app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

// ─── API: 用户注册 ───
app.post('/api/auth/register', (req, res) => {
  const { username, password, inviteCode } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: '用户名和密码不能为空' });
  }
  if (username.length < 3 || password.length < 6) {
    return res.status(400).json({ error: '用户名至少3位，密码至少6位' });
  }
  
  const data = loadData();
  
  // 检查邀请码
  if (!inviteCode) {
    return res.status(400).json({ error: '请输入邀请码' });
  }
  
  const codeIndex = data.inviteCodes.findIndex(c => c.code === inviteCode && !c.used);
  if (codeIndex === -1) {
    return res.status(400).json({ error: '邀请码无效或已使用' });
  }
  
  const invite = data.inviteCodes[codeIndex];
  
  // 检查邀请码是否过期
  if (invite.expiresAt && new Date(invite.expiresAt) < new Date()) {
    return res.status(400).json({ error: '邀请码已过期' });
  }
  
  // 检查用户名是否已存在
  if (data.users.find(u => u.username === username)) {
    return res.status(400).json({ error: '用户名已存在' });
  }
  
  const salt = crypto.randomBytes(32).toString('hex');
  const user = {
    id: uuidv4(),
    username,
    passwordHash: hashPassword(password, salt),
    salt,
    role: invite.role || 'user',  // 使用邀请码中指定的角色
    email: '',
    phone: '',
    lab: '',
    tokenVersion: 1,  // 单设备登录：初始版本号
    createdAt: new Date().toISOString()
  };
  
  // 标记邀请码已使用
  data.inviteCodes[codeIndex].used = true;
  data.inviteCodes[codeIndex].usedBy = username;
  data.inviteCodes[codeIndex].usedAt = new Date().toISOString();
  
  data.users.push(user);
  saveData(data);
  
  const token = generateToken(user.id, user.tokenVersion);
  res.json({ 
    token, 
    user: { id: user.id, username: user.username, role: user.role } 
  });
});

// ─── API: 用户登录 ───
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: '用户名和密码不能为空' });
  }
  
  const data = loadData();
  const user = data.users.find(u => u.username === username);
  
  if (!user) {
    return res.status(401).json({ error: '用户名或密码错误' });
  }
  
  const passwordHash = hashPassword(password, user.salt);
  if (passwordHash !== user.passwordHash) {
    return res.status(401).json({ error: '用户名或密码错误' });
  }
  
  // 单设备登录：每次登录递增 token 版本号，使旧 token 失效
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  saveData(data);
  
  const token = generateToken(user.id, user.tokenVersion);
  res.json({ 
    token, 
    user: { id: user.id, username: user.username, role: user.role } 
  });
});

// ─── API: 获取当前用户信息 ───
app.get('/api/auth/me', requireAuth, (req, res) => {
  const data = loadData();
  const user = data.users.find(u => u.id === req.userId);
  if (!user) {
    return res.status(404).json({ error: '用户不存在' });
  }
  res.json({ 
    id: user.id, 
    username: user.username, 
    role: user.role,
    email: user.email || '',
    phone: user.phone || '',
    lab: user.lab || '',
    createdAt: user.createdAt
  });
});

// ─── API: 更新个人资料 ───
app.put('/api/auth/profile', requireAuth, (req, res) => {
  const { email, phone, lab } = req.body;
  const data = loadData();
  const user = data.users.find(u => u.id === req.userId);
  if (!user) {
    return res.status(404).json({ error: '用户不存在' });
  }
  
  // 验证邮箱格式
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: '邮箱格式不正确' });
  }
  
  // 更新字段
  user.email = (email || '').trim();
  user.phone = (phone || '').trim();
  user.lab = (lab || '').trim();
  
  saveData(data);
  res.json({ 
    id: user.id, 
    username: user.username, 
    role: user.role,
    email: user.email,
    phone: user.phone,
    lab: user.lab,
    createdAt: user.createdAt
  });
});

// ─── API: 获取所有用户（仅管理员）───
app.get('/api/users', requireAdmin, (req, res) => {
  const data = loadData();
  const users = data.users.map(u => ({
    id: u.id,
    username: u.username,
    role: u.role,
    email: u.email || '',
    phone: u.phone || '',
    lab: u.lab || '',
    createdAt: u.createdAt
  }));
  res.json(users);
});

// ─── API: 删除用户（仅管理员，不能删除自己）───
app.delete('/api/users/:id', requireAdmin, (req, res) => {
  if (req.params.id === req.userId) {
    return res.status(400).json({ error: '不能删除自己' });
  }
  const data = loadData();
  const idx = data.users.findIndex(u => u.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ error: '用户不存在' });
  }
  data.users.splice(idx, 1);
  saveData(data);
  res.json({ ok: true });
});

// ─── API: 生成邀请码（仅管理员）───
app.post('/api/invite-codes', requireAdmin, (req, res) => {
  const { count = 1, role = 'user', expiresInDays = 30 } = req.body;
  
  if (count < 1 || count > 50) {
    return res.status(400).json({ error: '每次最多生成50个邀请码' });
  }
  
  const data = loadData();
  const codes = [];
  const prefix = 'PSC';
  const year = new Date().getFullYear().toString().slice(-2);
  
  for (let i = 0; i < count; i++) {
    const randomPart = crypto.randomBytes(4).toString('hex').toUpperCase();
    const code = `${prefix}-${year}-${randomPart}`;
    
    const expiresAt = expiresInDays > 0 
      ? new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000).toISOString()
      : null;
    
    const inviteCode = {
      id: uuidv4(),
      code,
      role,  // user 或 admin
      createdBy: req.user.username,
      createdAt: new Date().toISOString(),
      expiresAt,
      used: false,
      usedBy: null,
      usedAt: null
    };
    
    data.inviteCodes.push(inviteCode);
    codes.push(inviteCode);
  }
  
  saveData(data);
  res.json({ codes, count: codes.length });
});

// ─── API: 获取邀请码列表（仅管理员）───
app.get('/api/invite-codes', requireAdmin, (req, res) => {
  const data = loadData();
  const codes = data.inviteCodes.map(c => ({
    id: c.id,
    code: c.code,
    role: c.role,
    createdBy: c.createdBy,
    createdAt: c.createdAt,
    expiresAt: c.expiresAt,
    used: c.used,
    usedBy: c.usedBy,
    usedAt: c.usedAt
  }));
  // 按创建时间倒序排列
  codes.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(codes);
});

// ─── API: 删除邀请码（仅管理员）───
app.delete('/api/invite-codes/:id', requireAdmin, (req, res) => {
  const data = loadData();
  const idx = data.inviteCodes.findIndex(c => c.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ error: '邀请码不存在' });
  }
  data.inviteCodes.splice(idx, 1);
  saveData(data);
  res.json({ ok: true });
});

// ─── API: 获取实验批次列表 ───
app.get('/api/experiments', requireAuth, (req, res) => {
  const data = loadData();
  res.json(data.experiments || []);
});

// ─── API: 新增单条实验批次 ───
app.post('/api/experiments', requireAuth, (req, res) => {
  const data = loadData();
  const exp = {
    id: uuidv4(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...req.body
  };
  // 保存常用结构
  if (exp.deviceStructure) {
    data.settings = data.settings || { structures: [], operators: [] };
    const structs = data.settings.structures || [];
    if (!structs.includes(exp.deviceStructure)) {
      data.settings.structures = [exp.deviceStructure, ...structs].slice(0, 30);
    }
  }
  // 保存操作者
  if (exp.operator) {
    data.settings = data.settings || { structures: [], operators: [] };
    const ops = data.settings.operators || [];
    if (!ops.includes(exp.operator)) {
      data.settings.operators = [exp.operator, ...ops].slice(0, 30);
    }
  }
  data.experiments.unshift(exp);
  saveData(data);
  res.json(exp);
});

// ─── API: 更新实验批次 ───
app.put('/api/experiments/:id', requireAuth, (req, res) => {
  const data = loadData();
  const idx = data.experiments.findIndex(e => e.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: '实验批次不存在' });
  
  // 验证 projectId 是否存在
  if (req.body.projectId !== undefined && req.body.projectId !== null) {
    const projectExists = data.projects.some(p => p.id === req.body.projectId);
    if (!projectExists) {
      return res.status(400).json({ error: '指定的项目不存在' });
    }
  }
  
  // 验证 taskId 是否存在（需要在对应的项目中）
  if (req.body.taskId !== undefined && req.body.taskId !== null) {
    const projectId = req.body.projectId || data.experiments[idx].projectId;
    if (!projectId) {
      return res.status(400).json({ error: '请先选择所属项目' });
    }
    const project = data.projects.find(p => p.id === projectId);
    if (!project) {
      return res.status(400).json({ error: '指定的项目不存在' });
    }
    const taskExists = (project.tasks || []).some(t => t.id === req.body.taskId);
    if (!taskExists) {
      return res.status(400).json({ error: '指定的任务不存在' });
    }
  }
  
  data.experiments[idx] = { ...data.experiments[idx], ...req.body, updatedAt: new Date().toISOString() };
  saveData(data);
  res.json(data.experiments[idx]);
});

// ─── API: 删除实验批次 ───
app.delete('/api/experiments/:id', requireAuth, (req, res) => {
  const data = loadData();
  const experiment = data.experiments.find(e => e.id === req.params.id);
  if (!experiment) return res.status(404).json({ error: '实验批次不存在' });
  
  // 权限检查：仅管理员或创建者可删除
  if (experiment.createdBy !== req.user.username && req.user.role !== 'admin') {
    return res.status(403).json({ error: '无权限删除此实验批次' });
  }
  
  const before = data.experiments.length;
  data.experiments = data.experiments.filter(e => e.id !== req.params.id);
  data.devices = (data.devices || []).filter(d => d.experimentId !== req.params.id);
  saveData(data);
  res.json({ deleted: before - data.experiments.length });
});

// ─── API: 变量梯度批量导入（核心功能）───
app.post('/api/series/import', requireAuth, (req, res) => {
  const { title, purpose, operator, deviceStructure, variableName, variableUnit = '', rows = [] } = req.body;
  if (!title || !variableName) return res.status(400).json({ error: '缺少 title 或 variableName' });

  const data = loadData();
  const seriesId = uuidv4();
  const now = new Date().toISOString();

  // 按 level 分组
  const groups = {};
  for (const row of rows) {
    const level = String(row.level).trim();
    if (!level) continue;
    if (!groups[level]) groups[level] = [];
    groups[level].push(row);
  }

  const levels = Object.keys(groups).sort((a, b) => {
    const na = parseFloat(a), nb = parseFloat(b);
    return isNaN(na) || isNaN(nb) ? a.localeCompare(b) : na - nb;
  });

  // 保存常用结构
  if (deviceStructure) {
    data.settings = data.settings || { structures: [], operators: [] };
    const structs = data.settings.structures || [];
    if (!structs.includes(deviceStructure)) {
      data.settings.structures = [deviceStructure, ...structs].slice(0, 30);
    }
  }
  if (operator) {
    const ops = data.settings.operators || [];
    if (!ops.includes(operator)) {
      data.settings.operators = [operator, ...ops].slice(0, 30);
    }
  }

  // 创建单个实验批次
  const experiment = {
    id: seriesId,
    seriesId,
    title: title.trim(),
    purpose: (purpose || '').trim(),
    operator: (operator || '').trim(),
    deviceStructure: (deviceStructure || '').trim(),
    variableName: variableName.trim(),
    variableUnit: variableUnit.trim(),
    levels,
    status: 'active',
    createdBy: req.user.username,
    createdAt: now,
    updatedAt: now,
  };

  data.experiments.unshift(experiment);

  // 创建器件记录
  const devices = [];
  for (const [level, devRows] of Object.entries(groups)) {
    for (const row of devRows) {
      const getVal = (row, ...keys) => {
        const normalizedKeys = keys.map(k => k.toLowerCase().replace(/[^a-z0-9]/g, ''));
        for (const key of Object.keys(row)) {
          const normKey = key.toLowerCase().replace(/[^a-z0-9]/g, '');
          if (normalizedKeys.includes(normKey)) {
            const val = row[key];
            return parseFloat(val) || val || 0;
          }
        }
        return 0;
      };

      devices.push({
        id: uuidv4(),
        experimentId: seriesId,
        level: String(level).trim(),
        pixel: (row.pixel || '').trim(),
        scanDirection: (row.scanDirection || 'reverse').toLowerCase().includes('for') ? 'forward' : 'reverse',
        voc_V: parseFloat(row.Voc) || parseFloat(row.voc_V) || 0,
        jsc_mA_cm2: parseFloat(row.Jsc) || parseFloat(row.jsc_mA_cm2) || 0,
        ff: parseFloat(row.FF) || parseFloat(row.ff) || 0,
        pce_percent: parseFloat(row.PCE) || parseFloat(row.pce_percent) || 0,
        stabilizedPCE_percent: parseFloat(row.stabilizedPCE) || parseFloat(row.stabilizedPCE_percent) || 0,
        rs_ohm: getVal(row, 'rs', 'rsohm', 'series resistance', '串联电阻'),
        rsh_ohm: getVal(row, 'rsh', 'rshohm', 'rshunt', 'shunt', 'shunt resistance', '并联电阻', '分流电阻'),
        failureTags: row.failureTags ? String(row.failureTags).split(',').map(t => t.trim()).filter(Boolean) : [],
        notes: (row.notes || '').trim(),
        createdAt: now,
      });
    }
  }

  data.devices = [...devices, ...(data.devices || [])];
  saveData(data);
  res.json({ experiment, devices });
});

// ─── API: 批量导入实验批次（兼容旧格式）───
app.post('/api/experiments/import', requireAuth, (req, res) => {
  const { experiments } = req.body;
  if (!Array.isArray(experiments)) return res.status(400).json({ error: 'experiments 必须是数组' });
  const data = loadData();
  const now = new Date().toISOString();
  const created = experiments.map(e => {
    const exp = { id: uuidv4(), createdAt: now, updatedAt: now, ...e };
    if (exp.deviceStructure) {
      data.settings = data.settings || { structures: [], operators: [] };
      const structs = data.settings.structures || [];
      if (!structs.includes(exp.deviceStructure)) {
        data.settings.structures = [exp.deviceStructure, ...structs].slice(0, 30);
      }
    }
    return exp;
  });
  data.experiments = [...created, ...data.experiments];
  saveData(data);
  res.json(created);
});

// ─── API: 获取器件结果 ───
app.get('/api/devices', requireAuth, (req, res) => {
  const { experimentId } = req.query;
  const data = loadData();
  let devices = data.devices || [];
  if (experimentId) devices = devices.filter(d => d.experimentId === experimentId);
  res.json(devices);
});

// ─── API: 新增/更新器件 ───
app.post('/api/devices', requireAuth, (req, res) => {
  const data = loadData();
  const device = { id: uuidv4(), createdAt: new Date().toISOString(), ...req.body };
  data.devices.unshift(device);
  saveData(data);
  res.json(device);
});

// ─── API: 获取单个器件 ───
app.get('/api/devices/:id', requireAuth, (req, res) => {
  const data = loadData();
  const device = data.devices.find(d => d.id === req.params.id);
  if (!device) return res.status(404).json({ error: '器件不存在' });
  res.json(device);
});

app.put('/api/devices/:id', requireAuth, (req, res) => {
  const data = loadData();
  const idx = data.devices.findIndex(d => d.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: '器件不存在' });
  data.devices[idx] = { ...data.devices[idx], ...req.body };
  saveData(data);
  res.json(data.devices[idx]);
});

app.delete('/api/devices/:id', requireAuth, (req, res) => {
  const data = loadData();
  data.devices = data.devices.filter(d => d.id !== req.params.id);
  saveData(data);
  res.json({ ok: true });
});

// ─── API: 获取看板统计 ───
app.get('/api/dashboard', requireAuth, (req, res) => {
  const data = loadData();
  const devices = data.devices || [];
  const experiments = data.experiments || [];

  const stats = {
    totalExperiments: experiments.length,
    totalDevices: devices.length,
    bestPCE: devices.length ? Math.max(...devices.map(d => d.pce_percent).filter(v => v > 0)) : 0,
    avgPCE: devices.length ? (devices.reduce((s, d) => s + (d.pce_percent || 0), 0) / devices.filter(d => d.pce_percent > 0).length) || 0 : 0,
    totalLevels: new Set(devices.map(d => `${d.experimentId}-${d.level}`)).size,
    pceDistribution: devices.filter(d => d.pce_percent > 0).map(d => d.pce_percent),
    topDevices: [...devices].sort((a, b) => b.pce_percent - a.pce_percent).slice(0, 10),
    failureStats: {},
    byExperiment: {},
    pceByDate: [],
    recentExperiments: experiments.slice(0, 10),
  };

  // 失败标签统计
  for (const d of devices) {
    if (d.failureTags && d.failureTags.length) {
      for (const tag of d.failureTags) {
        stats.failureStats[tag] = (stats.failureStats[tag] || 0) + 1;
      }
    }
  }

  // 每个实验的变量水平统计
  for (const exp of experiments) {
    const expDevices = devices.filter(d => d.experimentId === exp.id);
    if (!exp.levels || !exp.levels.length) continue;
    stats.byExperiment[exp.id] = {
      title: exp.title,
      variableName: exp.variableName,
      variableUnit: exp.variableUnit,
      levels: {},
    };
    for (const level of exp.levels) {
      const levelDevices = expDevices.filter(d => String(d.level) === String(level));
      const validPCEs = levelDevices.map(d => d.pce_percent).filter(v => v > 0);
      if (!levelDevices.length) continue;
      stats.byExperiment[exp.id].levels[level] = {
        count: levelDevices.length,
        best: validPCEs.length ? Math.max(...validPCEs) : 0,
        avg: validPCEs.length ? validPCEs.reduce((s, v) => s + v, 0) / validPCEs.length : 0,
        min: validPCEs.length ? Math.min(...validPCEs) : 0,
        std: validPCEs.length > 1 ? Math.sqrt(validPCEs.reduce((s, v) => s + Math.pow(v - validPCEs.reduce((a, b) => a + b, 0) / validPCEs.length, 2), 0) / validPCEs.length) : 0,
      };
    }
  }

  // 按日期的PCE趋势
  const byDate = {};
  for (const exp of experiments) {
    const date = exp.createdAt.split('T')[0];
    const expDevices = devices.filter(d => d.experimentId === exp.id);
    const validPCEs = expDevices.map(d => d.pce_percent).filter(v => v > 0);
    if (!byDate[date]) byDate[date] = [];
    if (validPCEs.length) byDate[date].push(Math.max(...validPCEs));
  }
  for (const [date, pces] of Object.entries(byDate)) {
    stats.pceByDate.push({ date, best: Math.max(...pces), avg: pces.reduce((s, v) => s + v, 0) / pces.length, count: pces.length });
  }
  stats.pceByDate.sort((a, b) => a.date.localeCompare(b.date));

  res.json(stats);
});

// ─── API: 获取设置（常用结构、操作者等）───
app.get('/api/settings', requireAuth, (req, res) => {
  const data = loadData();
  res.json(data.settings || { structures: [], operators: [] });
});

// ─── API: 文件上传 ───
app.post('/api/upload', requireAuth, upload.array('files', 10), (req, res) => {
  const data = loadData();
  const files = (req.files || []).map(f => ({
    id: uuidv4(),
    filename: f.originalname,
    path: `/uploads/${f.filename}`,
    size: f.size,
    uploadedAt: new Date().toISOString(),
  }));
  data.uploadLogs = [...files, ...(data.uploadLogs || [])];
  saveData(data);
  res.json(files);
});

// ─── API: PPTX 转 PDF（无需认证，仅做格式转换）───
app.post('/api/convert/pptx-to-pdf', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: '请上传 PPTX 文件' });
    }
    
    const filePath = req.file.path;
    const outputPath = path.join(UPLOAD_DIR, `converted-${Date.now()}.pdf`);
    
    // 转换 PPTX 为 PDF
    const result = await new Promise((resolve, reject) => {
      libre.convert(filePath, outputPath, '.pdf', (err, converted) => {
        if (err) reject(err);
        else resolve(converted);
      });
    });
    
    // 读取转换后的 PDF
    const pdfBuffer = fs.readFileSync(outputPath);
    const base64 = pdfBuffer.toString('base64');
    
    // 清理临时文件
    fs.unlinkSync(filePath);
    fs.unlinkSync(outputPath);
    
    res.json({
      success: true,
      pdf: `data:application/pdf;base64,${base64}`
    });
  } catch (error) {
    console.error('PPTX 转 PDF 失败:', error);
    res.status(500).json({ error: '转换失败: ' + error.message });
  }
});

// ─── API: 种子数据（从外部文件加载）───
app.post('/api/seed', requireAuth, (req, res) => {
  const data = loadData();
  if ((data.experiments || []).length > 0) return res.json({ message: '已有数据，跳过种子' });

  try {
    // 从 seed.json 文件加载示例数据
    if (!fs.existsSync(SEED_FILE)) {
      return res.status(500).json({ error: '种子数据文件不存在' });
    }

    const seedData = JSON.parse(fs.readFileSync(SEED_FILE, 'utf-8'));
    const now = new Date().toISOString();

    // 为种子数据生成新的 UUID（避免与现有数据冲突）
    const idMap = {}; // 旧ID -> 新ID 的映射

    // 处理实验批次
    const seedExperiments = (seedData.experiments || []).map(exp => {
      const newId = uuidv4();
      idMap[exp.id] = newId;
      return {
        ...exp,
        id: newId,
        isSeed: true, // 标记为示例数据
        createdAt: exp.createdAt || now,
        updatedAt: now,
      };
    });

    // 处理项目
    const seedProjects = (seedData.projects || []).map(proj => {
      const newId = uuidv4();
      idMap[proj.id] = newId;
      // 处理项目中的任务 ID 映射
      const taskIdMap = {};
      const newTasks = (proj.tasks || []).map(task => {
        const newTaskId = uuidv4();
        taskIdMap[task.id] = newTaskId;
        return { ...task, id: newTaskId };
      });
      return {
        ...proj,
        id: newId,
        tasks: newTasks,
        isSeed: true, // 标记为示例数据
        createdAt: proj.createdAt || now,
        updatedAt: now,
      };
    });

    // 更新实验批次中的 projectId 和 taskId
    seedExperiments.forEach(exp => {
      if (exp.projectId && idMap[exp.projectId]) {
        exp.projectId = idMap[exp.projectId];
      }
      if (exp.taskId && exp.taskId.startsWith('task-seed-')) {
        // 找到对应的项目并获取新的 taskId
        const proj = seedProjects.find(p => p.id === idMap[exp.projectId]);
        const oldTask = (proj?.tasks || []).find(t => t.name === exp.taskName);
        if (oldTask) {
          exp.taskId = oldTask.id;
        }
      }
    });

    // 处理汇报
    const seedReports = (seedData.reports || []).map(report => {
      let newProjectId = report.projectId;
      if (report.projectId && idMap[report.projectId]) {
        newProjectId = idMap[report.projectId];
      }
      return {
        ...report,
        id: uuidv4(),
        projectId: newProjectId,
        projectName: report.projectName || '',
        taskId: report.taskId || null,
        taskName: report.taskName || '',
        authorId: req.userId, // 使用当前用户的 ID
        authorName: req.user?.username || '用户',
        isSeed: true, // 标记为示例数据
        createdAt: report.createdAt || now,
        updatedAt: now,
      };
    });

    // 处理器件（更新 experimentId）
    const seedDevices = (seedData.devices || []).map(dev => {
      const newExpId = idMap[dev.experimentId];
      if (!newExpId) return null;
      return {
        ...dev,
        id: uuidv4(),
        experimentId: newExpId,
        isSeed: true, // 标记为示例数据
        createdAt: dev.createdAt || now,
      };
    }).filter(Boolean);

    // 合并到现有数据
    data.experiments = [...seedExperiments, ...(data.experiments || [])];
    data.devices = [...seedDevices, ...(data.devices || [])];
    data.projects = [...seedProjects, ...(data.projects || [])];
    data.reports = [...seedReports, ...(data.reports || [])];
    data.settings = seedData.settings || { structures: [], operators: [] };

    saveData(data);
    res.json({
      message: '示例数据已导入',
      experiments: seedExperiments.length,
      devices: seedDevices.length,
      projects: seedProjects.length,
      reports: seedReports.length,
    });
  } catch (e) {
    console.error('加载种子数据失败:', e);
    res.status(500).json({ error: '加载示例数据失败: ' + e.message });
  }
});

// ─── API: 清除示例数据 ───
app.post('/api/seed/clear', requireAuth, (req, res) => {
  const data = loadData();
  
  const expCount = (data.experiments || []).filter(e => e.isSeed).length;
  const devCount = (data.devices || []).filter(d => d.isSeed).length;
  const projCount = (data.projects || []).filter(p => p.isSeed).length;
  const reportCount = (data.reports || []).filter(r => r.isSeed).length;

  data.experiments = (data.experiments || []).filter(e => !e.isSeed);
  data.devices = (data.devices || []).filter(d => !d.isSeed);
  data.projects = (data.projects || []).filter(p => !p.isSeed);
  data.reports = (data.reports || []).filter(r => !r.isSeed);

  saveData(data);
  res.json({
    message: '示例数据已清除',
    experiments: expCount,
    devices: devCount,
    projects: projCount,
    reports: reportCount,
  });
});

// ─── API: 获取所有项目 ───
app.get('/api/projects', requireAuth, (req, res) => {
  const data = loadData();
  res.json(data.projects || []);
});

// ─── API: 创建项目 ───
app.post('/api/projects', requireAuth, (req, res) => {
  const { name, description, leader, members, priority, startDate, endDate } = req.body;
  if (!name) {
    return res.status(400).json({ error: '项目名称不能为空' });
  }
  
  const data = loadData();
  const project = {
    id: uuidv4(),
    name: name.trim(),
    description: (description || '').trim(),
    leader: (leader || '').trim(),
    members: Array.isArray(members) ? members.map(m => m.trim()).filter(Boolean) : [],
    priority: ['p0', 'p1', 'p2', 'p3', 'high', 'medium', 'low'].includes(priority) ? priority : 'p2',
    startDate: startDate || null,
    endDate: endDate || null,
    status: 'active',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  data.projects.unshift(project);
  saveData(data);
  res.json(project);
});

// ─── API: 更新项目 ───
app.put('/api/projects/:id', requireAuth, (req, res) => {
  const data = loadData();
  const idx = data.projects.findIndex(p => p.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ error: '项目不存在' });
  }
  
  const { name, description, leader, members, priority, startDate, endDate, status } = req.body;
  
  if (name !== undefined) data.projects[idx].name = name.trim();
  if (description !== undefined) data.projects[idx].description = description.trim();
  if (leader !== undefined) data.projects[idx].leader = leader.trim();
  if (members !== undefined) {
    data.projects[idx].members = Array.isArray(members) ? members.map(m => m.trim()).filter(Boolean) : [];
  }
  if (priority !== undefined && ['p0', 'p1', 'p2', 'p3', 'high', 'medium', 'low'].includes(priority)) {
    data.projects[idx].priority = priority;
  }
  if (startDate !== undefined) data.projects[idx].startDate = startDate;
  if (endDate !== undefined) data.projects[idx].endDate = endDate;
  if (status !== undefined && ['active', 'completed', 'paused'].includes(status)) {
    data.projects[idx].status = status;
  }
  
  data.projects[idx].updatedAt = new Date().toISOString();
  saveData(data);
  res.json(data.projects[idx]);
});

// ─── API: 删除项目 ───
app.delete('/api/projects/:id', requireAuth, (req, res) => {
  const data = loadData();
  const idx = data.projects.findIndex(p => p.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ error: '项目不存在' });
  }
  
  data.projects.splice(idx, 1);
  saveData(data);
  res.json({ ok: true });
});

// ─── API: 添加任务到项目 ───
app.post('/api/projects/:id/tasks', requireAuth, (req, res) => {
  const { name, status, priority, owner, startDate, endDate, remark } = req.body;
  
  if (!name) {
    return res.status(400).json({ error: '任务名称不能为空' });
  }
  
  const data = loadData();
  const projectIdx = data.projects.findIndex(p => p.id === req.params.id);
  if (projectIdx === -1) {
    return res.status(404).json({ error: '项目不存在' });
  }
  
  const task = {
    id: uuidv4(),
    name: name.trim(),
    status: ['pending', 'in-progress', 'at-risk', 'completed'].includes(status) ? status : 'pending',
    priority: ['low', 'medium', 'high', 'urgent'].includes(priority) ? priority : 'low',
    owner: (owner || '').trim(),
    startDate: startDate || null,
    endDate: endDate || null,
    remark: (remark || '').trim(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  if (!data.projects[projectIdx].tasks) {
    data.projects[projectIdx].tasks = [];
  }
  data.projects[projectIdx].tasks.push(task);
  data.projects[projectIdx].updatedAt = new Date().toISOString();
  saveData(data);
  res.json(task);
});

// ─── API: 更新项目任务 ───
app.put('/api/projects/:id/tasks/:taskId', requireAuth, (req, res) => {
  const { name, status, priority, owner, startDate, endDate, remark } = req.body;
  
  const data = loadData();
  const projectIdx = data.projects.findIndex(p => p.id === req.params.id);
  if (projectIdx === -1) {
    return res.status(404).json({ error: '项目不存在' });
  }
  
  const project = data.projects[projectIdx];
  if (!project.tasks) {
    return res.status(404).json({ error: '任务不存在' });
  }
  
  const taskIdx = project.tasks.findIndex(t => t.id === req.params.taskId);
  if (taskIdx === -1) {
    return res.status(404).json({ error: '任务不存在' });
  }
  
  const task = project.tasks[taskIdx];
  if (name !== undefined) task.name = name.trim();
  if (status !== undefined && ['pending', 'in-progress', 'at-risk', 'completed'].includes(status)) {
    task.status = status;
  }
  if (priority !== undefined && ['low', 'medium', 'high', 'urgent'].includes(priority)) {
    task.priority = priority;
  }
  if (owner !== undefined) task.owner = owner.trim();
  if (startDate !== undefined) task.startDate = startDate;
  if (endDate !== undefined) task.endDate = endDate;
  if (remark !== undefined) task.remark = remark.trim();
  task.updatedAt = new Date().toISOString();
  
  data.projects[projectIdx].updatedAt = new Date().toISOString();
  saveData(data);
  res.json(task);
});

// ─── API: 删除项目任务 ───
app.delete('/api/projects/:id/tasks/:taskId', requireAuth, (req, res) => {
  const data = loadData();
  const projectIdx = data.projects.findIndex(p => p.id === req.params.id);
  if (projectIdx === -1) {
    return res.status(404).json({ error: '项目不存在' });
  }
  
  const project = data.projects[projectIdx];
  if (!project.tasks) {
    return res.status(404).json({ error: '任务不存在' });
  }
  
  const taskIdx = project.tasks.findIndex(t => t.id === req.params.taskId);
  if (taskIdx === -1) {
    return res.status(404).json({ error: '任务不存在' });
  }
  
  project.tasks.splice(taskIdx, 1);
  data.projects[projectIdx].updatedAt = new Date().toISOString();
  saveData(data);
  res.json({ ok: true });
});

// ─── API: 获取汇报列表 ───
app.get('/api/reports', requireAuth, (req, res) => {
  const data = loadData();
  const user = data.users.find(u => u.id === req.userId);
  
  // 过滤：普通用户只看自己的汇报，管理员看全部
  let reports = data.reports;
  if (!user || user.role !== 'admin') {
    reports = reports.filter(r => r.authorId === req.userId);
  }
  
  // 支持按项目筛选
  const { projectId, startDate, endDate } = req.query;
  if (projectId) {
    reports = reports.filter(r => r.projectId === projectId);
  }
  if (startDate) {
    reports = reports.filter(r => r.reportDate >= startDate);
  }
  if (endDate) {
    reports = reports.filter(r => r.reportDate <= endDate);
  }
  
  // 按日期倒序
  reports.sort((a, b) => new Date(b.reportDate) - new Date(a.reportDate));
  
  res.json(reports);
});

// ─── API: 获取可关联的项目列表（必须放在 /:id 之前）───
app.get('/api/reports/available-projects', requireAuth, (req, res) => {
  const data = loadData();
  const user = data.users.find(u => u.id === req.userId);
  
  // 管理员可以关联所有项目
  if (!user || user.role === 'admin') {
    return res.json(data.projects);
  }
  
  // 普通用户只能关联自己有权限的项目（作为负责人或成员）
  const projects = data.projects.filter(p => 
    p.leader === user.username || 
    (p.members && p.members.includes(user.username))
  );
  
  res.json(projects);
});

// ─── API: 预览汇报统计数据 ───
app.get('/api/reports/preview', requireAuth, (req, res) => {
  const { projectId, startDate, endDate } = req.query;
  const data = loadData();
  
  if (!projectId || !startDate || !endDate) {
    return res.json({ stats: null });
  }
  
  const experiments = data.experiments.filter(e => 
    e.projectId === projectId &&
    new Date(e.createdAt) >= new Date(startDate) &&
    new Date(e.createdAt) <= new Date(endDate)
  );
  
  const expIds = experiments.map(e => e.id);
  const devices = data.devices.filter(d => expIds.includes(d.experimentId));
  
  const tasks = (data.projects.find(p => p.id === projectId)?.tasks || []).filter(t =>
    new Date(t.createdAt) >= new Date(startDate) &&
    new Date(t.createdAt) <= new Date(endDate)
  );
  
  res.json({
    stats: {
      experiments: experiments.length,
      devices: devices.length,
      bestPce: devices.length ? Math.max(...devices.map(d => d.pce_percent).filter(v => v > 0), 0) : 0,
      tasks: tasks.length,
      completedTasks: tasks.filter(t => t.status === 'done').length
    }
  });
});

// ─── API: 获取单个汇报详情 ───
app.get('/api/reports/:id', requireAuth, (req, res) => {
  const data = loadData();
  const report = data.reports.find(r => r.id === req.params.id);
  
  if (!report) {
    return res.status(404).json({ error: '汇报不存在' });
  }
  
  // 获取关联的项目信息
  const project = data.projects.find(p => p.id === report.projectId);
  
  // 获取关联的实验批次
  const relatedExperiments = data.experiments.filter(e => 
    e.projectId === report.projectId &&
    new Date(e.createdAt) >= new Date(report.dateRangeStart) &&
    new Date(e.createdAt) <= new Date(report.dateRangeEnd)
  );
  
  // 获取关联的任务
  const relatedTasks = project?.tasks?.filter(t =>
    new Date(t.createdAt) >= new Date(report.dateRangeStart) &&
    new Date(t.createdAt) <= new Date(report.dateRangeEnd)
  ) || [];
  
  res.json({
    ...report,
    project,
    relatedExperiments,
    relatedTasks
  });
});

// ─── API: 创建汇报 ───
app.post('/api/reports', requireAuth, (req, res) => {
  const { projectId, reportDate, dateRangeStart, dateRangeEnd, summary, content, analysis, nextPlan, expectedResult, solution, projectName, taskId, taskName, pasteContent, attachments } = req.body;
  
  if (!reportDate) {
    return res.status(400).json({ error: '请选择汇报日期' });
  }
  
  const data = loadData();
  const user = data.users.find(u => u.id === req.userId);
  
  // 计算关联统计数据
  let stats = { experiments: 0, devices: 0, bestPce: 0, tasks: 0, completedTasks: 0 };
  
  if (projectId && dateRangeStart && dateRangeEnd) {
    // 关联项目的实验批次
    const relatedExps = data.experiments.filter(e => 
      e.projectId === projectId &&
      new Date(e.createdAt) >= new Date(dateRangeStart) &&
      new Date(e.createdAt) <= new Date(dateRangeEnd)
    );
    stats.experiments = relatedExps.length;
    
    // 关联的器件
    const expIds = relatedExps.map(e => e.id);
    const relatedDevices = data.devices.filter(d => expIds.includes(d.experimentId));
    stats.devices = relatedDevices.length;
    
    // 最佳PCE
    if (relatedDevices.length > 0) {
      const bestDevice = relatedDevices.reduce((best, d) => {
        const pce = parseFloat(d.pce) || 0;
        const bestPce = parseFloat(best?.pce) || 0;
        return pce > bestPce ? d : best;
      }, relatedDevices[0]);
      stats.bestPce = parseFloat(bestDevice.pce) || 0;
    }
    
    // 关联的任务
    const project = data.projects.find(p => p.id === projectId);
    if (project?.tasks) {
      const relatedTasks = project.tasks.filter(t =>
        new Date(t.createdAt) >= new Date(dateRangeStart) &&
        new Date(t.createdAt) <= new Date(dateRangeEnd)
      );
      stats.tasks = relatedTasks.length;
      stats.completedTasks = relatedTasks.filter(t => t.status === 'completed').length;
    }
  }
  
  const report = {
    id: uuidv4(),
    projectId: projectId || null,
    projectName: projectName || '',
    taskId: taskId || null,
    taskName: taskName || '',
    reportDate,
    dateRangeStart: dateRangeStart || reportDate,
    dateRangeEnd: dateRangeEnd || reportDate,
    summary: summary || '',
    content: content || '',
    analysis: analysis || '',
    nextPlan: nextPlan || '',
    expectedResult: expectedResult || '',
    solution: solution || '',
    pasteContent: pasteContent || '',
    attachments: attachments || '',
    stats,
    authorId: req.userId,
    authorName: user?.username || '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  data.reports.unshift(report);
  saveData(data);
  res.json(report);
});

// ─── API: 更新汇报 ───
app.put('/api/reports/:id', requireAuth, (req, res) => {
  const data = loadData();
  const idx = data.reports.findIndex(r => r.id === req.params.id);
  
  if (idx === -1) {
    return res.status(404).json({ error: '汇报不存在' });
  }
  
  const report = data.reports[idx];
  
  // 检查权限：只有作者或管理员可以修改
  const user = data.users.find(u => u.id === req.userId);
  if (report.authorId !== req.userId && user?.role !== 'admin') {
    return res.status(403).json({ error: '您没有权限修改此汇报' });
  }
  
  const { projectId, reportDate, dateRangeStart, dateRangeEnd, summary, content, analysis, nextPlan, expectedResult, solution, projectName, taskId, taskName, pasteContent, attachments } = req.body;
  
  if (projectId !== undefined) report.projectId = projectId;
  if (projectName !== undefined) report.projectName = projectName;
  if (taskId !== undefined) report.taskId = taskId || null;
  if (taskName !== undefined) report.taskName = taskName || '';
  if (reportDate) report.reportDate = reportDate;
  if (dateRangeStart) report.dateRangeStart = dateRangeStart;
  if (dateRangeEnd) report.dateRangeEnd = dateRangeEnd;
  if (summary !== undefined) report.summary = summary;
  if (content !== undefined) report.content = content;
  if (analysis !== undefined) report.analysis = analysis;
  if (nextPlan !== undefined) report.nextPlan = nextPlan;
  if (expectedResult !== undefined) report.expectedResult = expectedResult;
  if (solution !== undefined) report.solution = solution;
  if (pasteContent !== undefined) report.pasteContent = pasteContent;
  if (attachments !== undefined) report.attachments = attachments;
  
  report.updatedAt = new Date().toISOString();
  
  saveData(data);
  res.json(report);
});

// ─── API: 删除汇报 ───
app.delete('/api/reports/:id', requireAuth, (req, res) => {
  const data = loadData();
  const idx = data.reports.findIndex(r => r.id === req.params.id);
  
  if (idx === -1) {
    return res.status(404).json({ error: '汇报不存在' });
  }
  
  const report = data.reports[idx];
  
  // 检查权限：只有作者或管理员可以删除
  const user = data.users.find(u => u.id === req.userId);
  if (report.authorId !== req.userId && user?.role !== 'admin') {
    return res.status(403).json({ error: '您没有权限删除此汇报' });
  }
  
  data.reports.splice(idx, 1);
  saveData(data);
  res.json({ ok: true });
});

// ─── API: 清除所有数据 ───
app.post('/api/reset', requireAdmin, (req, res) => {
  const data = loadData();
  saveData({ experiments: [], devices: [], settings: { structures: [], operators: [] }, uploadLogs: [], users: data.users, projects: [], reports: [] });
  res.json({ ok: true });
});

// ─── API: 创建默认管理员 ───
app.post('/api/auth/init-admin', (req, res) => {
  const data = loadData();
  if (data.users.length > 0) {
    return res.status(400).json({ error: '已存在用户，跳过初始化' });
  }
  
  const username = 'admin';
  const password = 'admin123';
  const salt = crypto.randomBytes(32).toString('hex');
  
  const user = {
    id: uuidv4(),
    username,
    passwordHash: hashPassword(password, salt),
    salt,
    role: 'admin',
    email: '',
    phone: '',
    lab: '',
    tokenVersion: 1,
    createdAt: new Date().toISOString()
  };
  
  data.users.push(user);
  saveData(data);
  
  res.json({ 
    message: '默认管理员已创建',
    credentials: { username, password }
  });
});

// ─── 静态文件（必须放在 API 路由之后）───
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use('/uploads', express.static(UPLOAD_DIR));

// ─── 启动 ───
app.listen(PORT, () => {
  // 启动时检查是否需要创建默认管理员
  const data = loadData();
  if (data.users.length === 0) {
    const salt = crypto.randomBytes(32).toString('hex');
    const defaultAdmin = {
      id: uuidv4(),
      username: 'admin',
      passwordHash: hashPassword('admin123', salt),
      salt,
      role: 'admin',
      email: '',
      phone: '',
      lab: '',
      tokenVersion: 1,
      createdAt: new Date().toISOString()
    };
    data.users.push(defaultAdmin);
    saveData(data);
    console.log('\n✅ 默认管理员账户已创建');
    console.log('   用户名: admin');
    console.log('   密码: admin123\n');
  }
  
  console.log(`\n🔬 PSC Experiment Tracker 已启动`);
  console.log(`   📍 http://localhost:${PORT}\n`);
});
