const pptxgen = require("pptxgenjs");

let pres = new pptxgen();
pres.layout = 'LAYOUT_16x9';
pres.title = 'PSC Experiment Tracker - 钙钛矿光伏实验数据库';
pres.author = 'PSC Team';

// 配色方案 - 科技蓝绿色系
const colors = {
  primary: "0D4F6E",      // 深蓝绿
  secondary: "1A7A8C",    // 中蓝绿
  accent: "2DB5A3",      // 亮青绿
  light: "E8F4F3",        // 浅背景
  dark: "0A3A4F",         // 深色背景
  text: "1E3A4F",         // 主文字
  textLight: "FFFFFF",     // 白色文字
  textMuted: "5A7A8A",    // 灰色文字
  cardBg: "FFFFFF",       // 卡片背景
  success: "10B981",      // 绿色
  warning: "F59E0B",      // 橙色
  danger: "EF4444"        // 红色
};

// 阴影工厂函数
const makeShadow = () => ({ type: "outer", blur: 8, offset: 3, angle: 135, color: "000000", opacity: 0.12 });

// ==================== 封面页 ====================
let slide1 = pres.addSlide();
slide1.background = { color: colors.dark };

// 装饰圆形
slide1.addShape(pres.shapes.OVAL, { x: -1.5, y: -1.5, w: 4, h: 4, fill: { color: colors.secondary, transparency: 70 } });
slide1.addShape(pres.shapes.OVAL, { x: 7.5, y: 3.5, w: 4, h: 4, fill: { color: colors.accent, transparency: 60 } });
slide1.addShape(pres.shapes.OVAL, { x: 8.5, y: -1, w: 2.5, h: 2.5, fill: { color: colors.primary, transparency: 50 } });

// 主标题
slide1.addText("PSC Experiment Tracker", {
  x: 0.5, y: 1.8, w: 9, h: 1.2,
  fontSize: 44, fontFace: "Arial Black", color: colors.textLight, bold: true
});

// 副标题
slide1.addText("钙钛矿光伏实验数据管理系统", {
  x: 0.5, y: 3.0, w: 9, h: 0.7,
  fontSize: 28, fontFace: "Arial", color: colors.accent
});

// 描述
slide1.addText("Perovskite Solar Cell Experiment Database", {
  x: 0.5, y: 3.7, w: 9, h: 0.5,
  fontSize: 16, fontFace: "Arial", color: colors.textLight, italic: true
});

// 底部信息
slide1.addShape(pres.shapes.RECTANGLE, { x: 0, y: 5.1, w: 10, h: 0.525, fill: { color: colors.accent } });
slide1.addText("实验批次管理 · 器件性能追踪 · 项目任务管理 · 工作汇报", {
  x: 0.5, y: 5.15, w: 9, h: 0.45,
  fontSize: 14, fontFace: "Arial", color: colors.textLight, align: "center"
});

// ==================== 项目概述 ====================
let slide2 = pres.addSlide();
slide2.background = { color: colors.light };

// 顶部色带
slide2.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 10, h: 0.15, fill: { color: colors.primary } });

// 标题
slide2.addText("项目概述", {
  x: 0.5, y: 0.4, w: 9, h: 0.8,
  fontSize: 36, fontFace: "Arial Black", color: colors.primary, bold: true
});

// 主要内容卡片
slide2.addShape(pres.shapes.RECTANGLE, { x: 0.5, y: 1.4, w: 9, h: 3.8, fill: { color: colors.cardBg }, shadow: makeShadow() });
slide2.addShape(pres.shapes.RECTANGLE, { x: 0.5, y: 1.4, w: 0.1, h: 3.8, fill: { color: colors.accent } });

slide2.addText("PSC Experiment Tracker", {
  x: 0.8, y: 1.6, w: 8.5, h: 0.5,
  fontSize: 22, fontFace: "Arial", color: colors.primary, bold: true
});

slide2.addText([
  { text: "本系统提供钙钛矿光伏（Perovskite Solar Cell）实验数据的", options: { breakLine: false } },
  { text: "完整管理解决方案", options: { bold: true, color: colors.accent, breakLine: true } },
  { text: "", options: { breakLine: true } },
  { text: "涵盖四大核心模块：", options: { breakLine: true } },
  { text: "", options: { breakLine: true } },
  { text: "• 实验批次记录 —— 以变量优化为中心的器件数据库", options: { breakLine: true } },
  { text: "• 器件性能追踪 —— Voc, Jsc, FF, PCE 等参数全面记录", options: { breakLine: true } },
  { text: "• 项目任务管理 —— 项目进度与任务看板", options: { breakLine: true } },
  { text: "• 工作汇报 —— 周期性工作汇报与统计分析", options: { breakLine: false } }
], {
  x: 0.8, y: 2.2, w: 8.5, h: 2.8,
  fontSize: 16, fontFace: "Arial", color: colors.text, valign: "top"
});

// 访问地址
slide2.addShape(pres.shapes.RECTANGLE, { x: 6.5, y: 5.0, w: 3, h: 0.45, fill: { color: colors.primary } });
slide2.addText("访问地址: localhost:5175", {
  x: 6.5, y: 5.0, w: 3, h: 0.45,
  fontSize: 12, fontFace: "Arial", color: colors.textLight, align: "center", valign: "middle"
});

// ==================== 技术架构 ====================
let slide3 = pres.addSlide();
slide3.background = { color: colors.light };

slide3.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 10, h: 0.15, fill: { color: colors.primary } });

slide3.addText("技术架构", {
  x: 0.5, y: 0.4, w: 9, h: 0.8,
  fontSize: 36, fontFace: "Arial Black", color: colors.primary, bold: true
});

// 三个技术卡片
const techCards = [
  { title: "前端", icon: "🌐", items: ["原生 JavaScript", "HTML5 / CSS3", "Chart.js 图表", "响应式布局"] },
  { title: "后端", icon: "⚙️", items: ["Node.js", "Express 框架", "RESTful API", "JWT 认证"] },
  { title: "数据", icon: "💾", items: ["JSON 文件存储", "无数据库依赖", "数据持久化", "种子数据支持"] }
];

techCards.forEach((card, i) => {
  const x = 0.5 + i * 3.1;
  
  // 卡片背景
  slide3.addShape(pres.shapes.RECTANGLE, { x: x, y: 1.4, w: 2.9, h: 3.8, fill: { color: colors.cardBg }, shadow: makeShadow() });
  
  // 顶部图标背景
  slide3.addShape(pres.shapes.OVAL, { x: x + 0.95, y: 1.6, w: 1, h: 1, fill: { color: colors.accent, transparency: 20 } });
  
  // 图标
  slide3.addText(card.icon, {
    x: x + 0.95, y: 1.7, w: 1, h: 0.8,
    fontSize: 32, align: "center", valign: "middle"
  });
  
  // 标题
  slide3.addText(card.title, {
    x: x, y: 2.7, w: 2.9, h: 0.5,
    fontSize: 20, fontFace: "Arial", color: colors.primary, bold: true, align: "center"
  });
  
  // 技术列表
  slide3.addText(
    card.items.map((item, idx) => ({
      text: "• " + item,
      options: { breakLine: idx < card.items.length - 1 }
    })),
    { x: x + 0.2, y: 3.3, w: 2.5, h: 1.7, fontSize: 13, fontFace: "Arial", color: colors.text }
  );
});

// ==================== 核心模块概览 ====================
let slide4 = pres.addSlide();
slide4.background = { color: colors.dark };

slide4.addText("四大核心模块", {
  x: 0.5, y: 0.3, w: 9, h: 0.8,
  fontSize: 36, fontFace: "Arial Black", color: colors.textLight, bold: true
});

// 四个模块卡片
const modules = [
  { num: "01", title: "仪表看板", desc: "管理员专用\n全局数据统计\n多维图表分析", color: colors.accent },
  { num: "02", title: "实验批次", desc: "变量梯度导入\n器件性能记录\n多维筛选查询", color: colors.secondary },
  { num: "03", title: "项目管理", desc: "项目任务看板\n进度追踪预警\n性能排行榜", color: colors.primary },
  { num: "04", title: "工作汇报", desc: "周期性汇报\n附件上传\n工作量统计", color: "0D9488" }
];

modules.forEach((mod, i) => {
  const x = 0.5 + i * 2.4;
  
  // 卡片背景
  slide4.addShape(pres.shapes.RECTANGLE, { x: x, y: 1.3, w: 2.2, h: 3.8, fill: { color: colors.cardBg }, shadow: makeShadow() });
  
  // 顶部色块
  slide4.addShape(pres.shapes.RECTANGLE, { x: x, y: 1.3, w: 2.2, h: 0.1, fill: { color: mod.color } });
  
  // 编号
  slide4.addText(mod.num, {
    x: x, y: 1.5, w: 2.2, h: 0.8,
    fontSize: 36, fontFace: "Arial Black", color: mod.color, align: "center"
  });
  
  // 标题
  slide4.addText(mod.title, {
    x: x, y: 2.3, w: 2.2, h: 0.5,
    fontSize: 18, fontFace: "Arial", color: colors.text, bold: true, align: "center"
  });
  
  // 描述
  slide4.addText(mod.desc, {
    x: x + 0.1, y: 2.9, w: 2.0, h: 2.0,
    fontSize: 12, fontFace: "Arial", color: colors.textMuted, align: "center", valign: "top"
  });
});

// ==================== 仪表看板功能 ====================
let slide5 = pres.addSlide();
slide5.background = { color: colors.light };

slide5.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 10, h: 0.15, fill: { color: colors.primary } });

slide5.addText("仪表看板", {
  x: 0.5, y: 0.4, w: 7, h: 0.8,
  fontSize: 36, fontFace: "Arial Black", color: colors.primary, bold: true
});

// 管理员标签
slide5.addShape(pres.shapes.RECTANGLE, { x: 8.0, y: 0.5, w: 1.5, h: 0.5, fill: { color: colors.danger } });
slide5.addText("管理员专用", {
  x: 8.0, y: 0.5, w: 1.5, h: 0.5,
  fontSize: 12, fontFace: "Arial", color: colors.textLight, align: "center", valign: "middle"
});

// 功能列表
const dashboardFeatures = [
  "实验批次与器件总量统计",
  "PCE 分布直方图",
  "变量水平性能对比柱状图",
  "最佳 PCE 时间趋势线图",
  "最佳器件 TOP 5 排行榜",
  "Voc vs PCE 散点相关性图",
  "失败器件标签统计",
  "器件结构统计"
];

// 左侧列表
slide5.addShape(pres.shapes.RECTANGLE, { x: 0.5, y: 1.3, w: 5.5, h: 4.0, fill: { color: colors.cardBg }, shadow: makeShadow() });

slide5.addText(
  dashboardFeatures.map((f, i) => ({
    text: "✓  " + f,
    options: { breakLine: i < dashboardFeatures.length - 1, color: i < 4 ? colors.success : colors.text }
  })),
  { x: 0.7, y: 1.5, w: 5.1, h: 3.6, fontSize: 15, fontFace: "Arial", valign: "top", paraSpaceAfter: 8 }
);

// 右侧图表示意
slide5.addShape(pres.shapes.RECTANGLE, { x: 6.2, y: 1.3, w: 3.3, h: 4.0, fill: { color: colors.primary }, shadow: makeShadow() });
slide5.addText("📊", {
  x: 6.2, y: 2.0, w: 3.3, h: 1.5,
  fontSize: 64, align: "center", valign: "middle"
});
slide5.addText("多维数据可视化", {
  x: 6.2, y: 3.5, w: 3.3, h: 0.5,
  fontSize: 14, fontFace: "Arial", color: colors.textLight, align: "center"
});
slide5.addText("PCE · Voc · Jsc · FF", {
  x: 6.2, y: 4.0, w: 3.3, h: 0.5,
  fontSize: 12, fontFace: "Arial", color: colors.accent, align: "center"
});

// ==================== 实验批次管理 ====================
let slide6 = pres.addSlide();
slide6.background = { color: colors.light };

slide6.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 10, h: 0.15, fill: { color: colors.secondary } });

slide6.addText("实验批次管理", {
  x: 0.5, y: 0.4, w: 9, h: 0.8,
  fontSize: 36, fontFace: "Arial Black", color: colors.primary, bold: true
});

// 核心功能卡片
const expFeatures = [
  { title: "变量梯度批量导入", desc: "从 Excel 复制带表头的表格，直接粘贴即可批量导入实验数据" },
  { title: "器件性能记录", desc: "Voc, Jsc, FF, PCE, Stabilized PCE, Rs, Rsh, 扫描方向等" },
  { title: "失败标签追踪", desc: "成膜不均匀、pinhole、短路、Voc 异常低、FF 异常低等" },
  { title: "多维筛选查询", desc: "关键词搜索、日期范围、操作者、器件结构等多维度过滤" }
];

expFeatures.forEach((f, i) => {
  const row = Math.floor(i / 2);
  const col = i % 2;
  const x = 0.5 + col * 4.6;
  const y = 1.3 + row * 2.0;
  
  slide6.addShape(pres.shapes.RECTANGLE, { x: x, y: y, w: 4.4, h: 1.8, fill: { color: colors.cardBg }, shadow: makeShadow() });
  slide6.addShape(pres.shapes.RECTANGLE, { x: x, y: y, w: 0.08, h: 1.8, fill: { color: colors.secondary } });
  
  slide6.addText(f.title, {
    x: x + 0.2, y: y + 0.15, w: 4.0, h: 0.5,
    fontSize: 16, fontFace: "Arial", color: colors.primary, bold: true
  });
  
  slide6.addText(f.desc, {
    x: x + 0.2, y: y + 0.7, w: 4.0, h: 1.0,
    fontSize: 13, fontFace: "Arial", color: colors.textMuted, valign: "top"
  });
});

// ==================== 项目管理功能 ====================
let slide7 = pres.addSlide();
slide7.background = { color: colors.light };

slide7.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 10, h: 0.15, fill: { color: colors.primary } });

slide7.addText("项目管理", {
  x: 0.5, y: 0.4, w: 9, h: 0.8,
  fontSize: 36, fontFace: "Arial Black", color: colors.primary, bold: true
});

// 左侧项目信息
slide7.addShape(pres.shapes.RECTANGLE, { x: 0.5, y: 1.3, w: 4.4, h: 3.9, fill: { color: colors.cardBg }, shadow: makeShadow() });
slide7.addShape(pres.shapes.RECTANGLE, { x: 0.5, y: 1.3, w: 4.4, h: 0.6, fill: { color: colors.primary } });
slide7.addText("项目信息管理", {
  x: 0.5, y: 1.3, w: 4.4, h: 0.6,
  fontSize: 16, fontFace: "Arial", color: colors.textLight, bold: true, align: "center", valign: "middle"
});

const projectInfo = [
  "创建/编辑项目基本信息",
  "设置项目负责人与成员",
  "配置项目起止日期",
  "关联实验批次与任务",
  "任务状态：待开始/进行中/已完成/有风险"
];
slide7.addText(
  projectInfo.map((p, i) => ({
    text: "• " + p,
    options: { breakLine: i < projectInfo.length - 1 }
  })),
  { x: 0.7, y: 2.0, w: 4.0, h: 3.0, fontSize: 14, fontFace: "Arial", color: colors.text, paraSpaceAfter: 10 }
);

// 右侧分析功能
slide7.addShape(pres.shapes.RECTANGLE, { x: 5.1, y: 1.3, w: 4.4, h: 3.9, fill: { color: colors.cardBg }, shadow: makeShadow() });
slide7.addShape(pres.shapes.RECTANGLE, { x: 5.1, y: 1.3, w: 4.4, h: 0.6, fill: { color: colors.accent } });
slide7.addText("数据分析看板", {
  x: 5.1, y: 1.3, w: 4.4, h: 0.6,
  fontSize: 16, fontFace: "Arial", color: colors.textLight, bold: true, align: "center", valign: "middle"
});

const projectAnalysis = [
  "项目进度看板",
  "逾期任务与本周到期预警",
  "最佳器件排行榜",
  "实验批次性能对比",
  "失败器件标签统计"
];
slide7.addText(
  projectAnalysis.map((p, i) => ({
    text: "📊 " + p,
    options: { breakLine: i < projectAnalysis.length - 1 }
  })),
  { x: 5.3, y: 2.0, w: 4.0, h: 3.0, fontSize: 14, fontFace: "Arial", color: colors.text, paraSpaceAfter: 10 }
);

// ==================== 工作汇报 ====================
let slide8 = pres.addSlide();
slide8.background = { color: colors.light };

slide8.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 10, h: 0.15, fill: { color: "0D9488" } });

slide8.addText("工作汇报", {
  x: 0.5, y: 0.4, w: 9, h: 0.8,
  fontSize: 36, fontFace: "Arial Black", color: colors.primary, bold: true
});

// 汇报内容卡片
slide8.addShape(pres.shapes.RECTANGLE, { x: 0.5, y: 1.3, w: 9, h: 1.5, fill: { color: colors.cardBg }, shadow: makeShadow() });
slide8.addShape(pres.shapes.RECTANGLE, { x: 0.5, y: 1.3, w: 0.08, h: 1.5, fill: { color: "0D9488" } });

slide8.addText("汇报内容", {
  x: 0.7, y: 1.4, w: 8.6, h: 0.4,
  fontSize: 16, fontFace: "Arial", color: colors.primary, bold: true
});

const reportContent = ["关联项目与任务", "本周工作内容", "数据分析与结论", "下周工作计划"];
reportContent.forEach((item, i) => {
  slide8.addShape(pres.shapes.RECTANGLE, { x: 0.7 + i * 2.2, y: 1.95, w: 2.0, h: 0.65, fill: { color: "0D9488", transparency: 15 } });
  slide8.addText(item, {
    x: 0.7 + i * 2.2, y: 1.95, w: 2.0, h: 0.65,
    fontSize: 12, fontFace: "Arial", color: colors.text, align: "center", valign: "middle"
  });
});

// 功能特性
const reportFeatures = [
  { icon: "📎", title: "附件上传", desc: "支持多文件上传" },
  { icon: "🔍", title: "多维筛选", desc: "按项目/人员筛选" },
  { icon: "📈", title: "工作量统计", desc: "汇报数据统计" },
  { icon: "🔒", title: "权限控制", desc: "管理员可管理全部" }
];

reportFeatures.forEach((f, i) => {
  const x = 0.5 + i * 2.35;
  
  slide8.addShape(pres.shapes.RECTANGLE, { x: x, y: 3.0, w: 2.2, h: 2.2, fill: { color: colors.cardBg }, shadow: makeShadow() });
  
  slide8.addText(f.icon, {
    x: x, y: 3.1, w: 2.2, h: 0.7,
    fontSize: 28, align: "center"
  });
  
  slide8.addText(f.title, {
    x: x, y: 3.85, w: 2.2, h: 0.4,
    fontSize: 14, fontFace: "Arial", color: colors.primary, bold: true, align: "center"
  });
  
  slide8.addText(f.desc, {
    x: x, y: 4.25, w: 2.2, h: 0.5,
    fontSize: 11, fontFace: "Arial", color: colors.textMuted, align: "center"
  });
});

// ==================== 用户权限体系 ====================
let slide9 = pres.addSlide();
slide9.background = { color: colors.light };

slide9.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 10, h: 0.15, fill: { color: colors.primary } });

slide9.addText("用户权限体系", {
  x: 0.5, y: 0.4, w: 9, h: 0.8,
  fontSize: 36, fontFace: "Arial Black", color: colors.primary, bold: true
});

// 权限表格
const permissionData = [
  [
    { text: "功能", options: { fill: { color: colors.primary }, color: colors.textLight, bold: true, align: "center" } },
    { text: "管理员", options: { fill: { color: colors.primary }, color: colors.textLight, bold: true, align: "center" } },
    { text: "普通用户", options: { fill: { color: colors.primary }, color: colors.textLight, bold: true, align: "center" } }
  ],
  [
    { text: "查看仪表看板", options: { align: "left" } },
    { text: "✓", options: { color: colors.success, align: "center", bold: true } },
    { text: "✗", options: { color: colors.danger, align: "center", bold: true } }
  ],
  [
    { text: "创建实验批次", options: { align: "left" } },
    { text: "✓", options: { color: colors.success, align: "center", bold: true } },
    { text: "✓", options: { color: colors.success, align: "center", bold: true } }
  ],
  [
    { text: "删除实验批次", options: { align: "left" } },
    { text: "✓ 全部", options: { color: colors.success, align: "center" } },
    { text: "✓ 仅自己的", options: { color: colors.warning, align: "center" } }
  ],
  [
    { text: "创建项目/任务", options: { align: "left" } },
    { text: "✓", options: { color: colors.success, align: "center", bold: true } },
    { text: "✓", options: { color: colors.success, align: "center", bold: true } }
  ],
  [
    { text: "删除项目/任务", options: { align: "left" } },
    { text: "✓", options: { color: colors.success, align: "center", bold: true } },
    { text: "✗", options: { color: colors.danger, align: "center", bold: true } }
  ],
  [
    { text: "用户管理", options: { align: "left" } },
    { text: "✓", options: { color: colors.success, align: "center", bold: true } },
    { text: "✗", options: { color: colors.danger, align: "center", bold: true } }
  ]
];

slide9.addTable(permissionData, {
  x: 1.0, y: 1.3, w: 8.0, h: 3.5,
  colW: [3.5, 2.25, 2.25],
  fontFace: "Arial",
  fontSize: 13,
  color: colors.text,
  border: { pt: 0.5, color: "E0E0E0" },
  rowH: 0.5,
  valign: "middle"
});

// 说明文字
slide9.addText("* 普通用户只能查看和编辑自己参与的项目，管理员可管理所有数据", {
  x: 1.0, y: 5.0, w: 8.0, h: 0.4,
  fontSize: 11, fontFace: "Arial", color: colors.textMuted, italic: true
});

// ==================== 快速开始 ====================
let slide10 = pres.addSlide();
slide10.background = { color: colors.dark };

// 装饰
slide10.addShape(pres.shapes.OVAL, { x: 7.5, y: -1, w: 4, h: 4, fill: { color: colors.secondary, transparency: 70 } });
slide10.addShape(pres.shapes.OVAL, { x: -1, y: 4, w: 3, h: 3, fill: { color: colors.accent, transparency: 60 } });

slide10.addText("快速开始", {
  x: 0.5, y: 0.4, w: 9, h: 0.8,
  fontSize: 36, fontFace: "Arial Black", color: colors.textLight, bold: true
});

// 步骤卡片
const steps = [
  { step: "1", title: "安装依赖", code: "npm install" },
  { step: "2", title: "启动服务", code: "npm start" },
  { step: "3", title: "访问系统", code: "http://localhost:5175" }
];

steps.forEach((s, i) => {
  const x = 0.5 + i * 3.1;
  
  slide10.addShape(pres.shapes.RECTANGLE, { x: x, y: 1.4, w: 2.9, h: 2.2, fill: { color: colors.cardBg }, shadow: makeShadow() });
  
  slide10.addShape(pres.shapes.OVAL, { x: x + 1.05, y: 1.6, w: 0.8, h: 0.8, fill: { color: colors.accent } });
  slide10.addText(s.step, {
    x: x + 1.05, y: 1.6, w: 0.8, h: 0.8,
    fontSize: 24, fontFace: "Arial Black", color: colors.textLight, align: "center", valign: "middle"
  });
  
  slide10.addText(s.title, {
    x: x, y: 2.5, w: 2.9, h: 0.4,
    fontSize: 14, fontFace: "Arial", color: colors.primary, bold: true, align: "center"
  });
  
  slide10.addShape(pres.shapes.RECTANGLE, { x: x + 0.2, y: 3.0, w: 2.5, h: 0.45, fill: { color: colors.dark } });
  slide10.addText(s.code, {
    x: x + 0.2, y: 3.0, w: 2.5, h: 0.45,
    fontSize: 11, fontFace: "Consolas", color: colors.accent, align: "center", valign: "middle"
  });
});

// 默认账号信息
slide10.addShape(pres.shapes.RECTANGLE, { x: 0.5, y: 3.9, w: 9, h: 1.3, fill: { color: colors.cardBg }, shadow: makeShadow() });
slide10.addShape(pres.shapes.RECTANGLE, { x: 0.5, y: 3.9, w: 0.1, h: 1.3, fill: { color: colors.accent } });

slide10.addText("默认管理员账号", {
  x: 0.8, y: 4.0, w: 8.5, h: 0.4,
  fontSize: 14, fontFace: "Arial", color: colors.primary, bold: true
});

slide10.addText("用户名: admin    |    密码: admin123", {
  x: 0.8, y: 4.5, w: 8.5, h: 0.4,
  fontSize: 16, fontFace: "Consolas", color: colors.text
});

// ==================== 结束页 ====================
let slide11 = pres.addSlide();
slide11.background = { color: colors.dark };

// 装饰圆形
slide11.addShape(pres.shapes.OVAL, { x: -2, y: -2, w: 5, h: 5, fill: { color: colors.secondary, transparency: 70 } });
slide11.addShape(pres.shapes.OVAL, { x: 7, y: 3, w: 5, h: 5, fill: { color: colors.accent, transparency: 60 } });
slide11.addShape(pres.shapes.OVAL, { x: 5, y: -1, w: 2, h: 2, fill: { color: colors.primary, transparency: 50 } });

slide11.addText("感谢使用", {
  x: 0.5, y: 2.0, w: 9, h: 1.2,
  fontSize: 52, fontFace: "Arial Black", color: colors.textLight, bold: true, align: "center"
});

slide11.addText("PSC Experiment Tracker", {
  x: 0.5, y: 3.3, w: 9, h: 0.6,
  fontSize: 24, fontFace: "Arial", color: colors.accent, align: "center"
});

slide11.addText("钙钛矿光伏实验数据管理系统", {
  x: 0.5, y: 4.0, w: 9, h: 0.5,
  fontSize: 16, fontFace: "Arial", color: colors.textLight, align: "center"
});

// 保存文件
pres.writeFile({ fileName: "PSC-Experiment-Tracker-介绍.pptx" })
  .then(() => console.log("PPT 创建成功: PSC-Experiment-Tracker-介绍.pptx"))
  .catch(err => console.error("创建失败:", err));
