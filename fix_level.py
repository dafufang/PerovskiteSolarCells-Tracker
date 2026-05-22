import sys
with open('c:/Users/dafuf/CodeBuddy/20260511152323/public/index.html', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. 添加 CSS 样式 - 在 .level-tab.active 样式后添加
old_css = "    .level-tab.active { border-color: var(--accent); background: rgba(88,166,255,0.1); color: var(--accent); }"

new_css = """    .level-tab.active { border-color: var(--accent); background: rgba(88,166,255,0.1); color: var(--accent); }
    .level-tab-wrapper {
      position: relative;
      display: inline-flex;
      align-items: center;
    }
    .level-tab-wrapper .level-delete-btn {
      display: none;
      position: absolute;
      top: -6px;
      right: -6px;
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: var(--red);
      color: white;
      border: none;
      cursor: pointer;
      font-size: 12px;
      line-height: 18px;
      text-align: center;
      padding: 0;
      z-index: 10;
      transition: all 0.15s;
    }
    .level-tab-wrapper .level-delete-btn:hover {
      background: #ff6b6b;
      transform: scale(1.1);
    }
    .level-tab-wrapper:hover .level-delete-btn {
      display: block;
    }"""

content = content.replace(old_css, new_css)

# 2. 修改 level tabs 生成代码 - 添加删除按钮
old_level_tabs = """const levelTabsHtml = (exp.levels || []).map((lv, li) => {
      const lvDevs = expDevices.filter(d => String(d.level) === String(lv));
      const lvValid = lvDevs.filter(d => d.pce_percent > 0);
      const lvBest = lvValid.length ? Math.max(...lvValid.map(d => d.pce_percent)) : 0;
      const lvAvg = lvValid.length ? (lvValid.reduce((s, d) => s + d.pce_percent, 0) / lvValid.length).toFixed(2) : '—';
      const lvColor = LEVEL_COLORS[li % LEVEL_COLORS.length];
      const isLvActive = (state.selectedLevel[exp.id] || exp.levels[0]) === lv;
      return `<button class="level-tab ${isLvActive ? 'active' : ''}"
        style="${isLvActive ? `border-color:${lvColor};color:${lvColor};` : ''}"
        onclick="event.stopPropagation();selectLevel('${exp.id}','${escAttr(lv)}')">
        ${escHtml(lv)}${exp.variableUnit ? escHtml(exp.variableUnit) : ''} <span style="font-family:'JetBrains Mono',monospace;font-size:11px;opacity:0.7">(${lvDevs.length})</span>
      </button>`;
    }).join('');"""

new_level_tabs = """const levelTabsHtml = (exp.levels || []).map((lv, li) => {
      const lvDevs = expDevices.filter(d => String(d.level) === String(lv));
      const lvValid = lvDevs.filter(d => d.pce_percent > 0);
      const lvBest = lvValid.length ? Math.max(...lvValid.map(d => d.pce_percent)) : 0;
      const lvAvg = lvValid.length ? (lvValid.reduce((s, d) => s + d.pce_percent, 0) / lvValid.length).toFixed(2) : '—';
      const lvColor = LEVEL_COLORS[li % LEVEL_COLORS.length];
      const isLvActive = (state.selectedLevel[exp.id] || exp.levels[0]) === lv;
      return `<div class="level-tab-wrapper">
        <button class="level-tab ${isLvActive ? 'active' : ''}"
          style="${isLvActive ? `border-color:${lvColor};color:${lvColor};` : ''}"
          onclick="event.stopPropagation();selectLevel('${exp.id}','${escAttr(lv)}')">
          ${escHtml(lv)}${exp.variableUnit ? escHtml(exp.variableUnit) : ''} <span style="font-family:'JetBrains Mono',monospace;font-size:11px;opacity:0.7">(${lvDevs.length})</span>
        </button>
        <button class="level-delete-btn" onclick="event.stopPropagation();deleteLevel('${exp.id}','${escAttr(lv)}')" title="删除该水平">×</button>
      </div>`;
    }).join('');"""

content = content.replace(old_level_tabs, new_level_tabs)

# 3. 在 submitAddLevel 函数后添加 deleteLevel 函数
old_add_level_end = """async function submitAddLevel(expId) {
  const level = document.getElementById('new-level-value').value.trim();
  if (!level) { toast('请填写变量水平值', 'error'); return; }
  const exp = state.experiments.find(e => e.id === expId);
  if (!exp) return;
  const newLevels = [...new Set([...(exp.levels || []), level])].sort((a, b) => {
    const na = parseFloat(a), nb = parseFloat(b);
    return isNaN(na) || isNaN(nb) ? a.localeCompare(b) : na - nb;
  });
  try {
    await fetchJson(`${API}/experiments/${expId}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ levels: newLevels }),
    });
    toast('变量水平已添加！');
    closeModal();
    loadAll();
  } catch (e) { toast('添加失败', 'error'); }
}"""

new_add_level_end = """async function submitAddLevel(expId) {
  const level = document.getElementById('new-level-value').value.trim();
  if (!level) { toast('请填写变量水平值', 'error'); return; }
  const exp = state.experiments.find(e => e.id === expId);
  if (!exp) return;
  const newLevels = [...new Set([...(exp.levels || []), level])].sort((a, b) => {
    const na = parseFloat(a), nb = parseFloat(b);
    return isNaN(na) || isNaN(nb) ? a.localeCompare(b) : na - nb;
  });
  try {
    await fetchJson(`${API}/experiments/${expId}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ levels: newLevels }),
    });
    toast('变量水平已添加！');
    closeModal();
    loadAll();
  } catch (e) { toast('添加失败', 'error'); }
}

async function deleteLevel(expId, level) {
  if (!confirm(`确认删除变量水平 "${level}" 吗？\\n注意：属于该水平的所有器件数据也将被删除！`)) return;
  const exp = state.experiments.find(e => e.id === expId);
  if (!exp) return;
  try {
    // 删除该水平下的所有器件
    const devicesToDelete = state.devices.filter(d => d.experimentId === expId && String(d.level) === String(level));
    for (const device of devicesToDelete) {
      await fetchJson(`${API}/devices/${device.id}`, { method: 'DELETE' });
    }
    // 更新实验的 levels 数组
    const newLevels = (exp.levels || []).filter(l => String(l) !== String(level));
    await fetchJson(`${API}/experiments/${expId}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ levels: newLevels }),
    });
    toast('变量水平已删除');
    loadAll();
  } catch (e) { toast('删除失败', 'error'); }
}"""

content = content.replace(old_add_level_end, new_add_level_end)

with open('c:/Users/dafuf/CodeBuddy/20260511152323/public/index.html', 'w', encoding='utf-8') as f:
    f.write(content)

print('文件修改成功！')
