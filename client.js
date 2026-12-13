// 极简主题 — 浏览器半边（client bundle）。
//
// 结构：1) 一段 <style> 管外观；2) 可配置项存 localStorage，改动即时生效；
//       3) 设置里独立一页「极简主题」，深浅两套分别调，另有五套预设配色。
// 调色板通过客户端主题服务 overrideTokens 叠加（深浅各一套），线条色/宽度用
// 内联 CSS 变量；所有副作用都在 apply(ctx) 里由 ctx.effect 登记，卸载即撤销。
window.__ModuleLoader__.load({
  id: 'dsh-rexs-skin',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const STYLE_ID = 'dsh-rexs-skin:css'
    const BODY_ATTR = 'data-dsh-rexs-skin'
    const STORE_KEY = 'dsh-rexs-skin:settings:v3'

    /** 五套预设配色（深浅各一套） */
    const PRESETS = [
      {
        id: 'mono', name: '灰白',
        light: { sidebarBg: '#F9F9F9', mainBg: '#FFFFFF', line: '#2F81F7', bubbleBg: '#F5F5F5', inputBg: '#F5F5F5' },
        dark: { sidebarBg: '#0B0D12', mainBg: '#0A0A0A', line: '#2F81F7', bubbleBg: '#141414', inputBg: '#1E1E1E' },
      },
      {
        id: 'ocean', name: '冷蓝',
        light: { sidebarBg: '#EEF3FA', mainBg: '#FFFFFF', line: '#1F6FEB', bubbleBg: '#F2F6FC', inputBg: '#F2F6FC' },
        dark: { sidebarBg: '#0A1220', mainBg: '#0D1624', line: '#4C8DFF', bubbleBg: '#131E2E', inputBg: '#16202F' },
      },
      {
        id: 'sand', name: '暖砂',
        light: { sidebarBg: '#F8F3EA', mainBg: '#FFFDF9', line: '#C2762B', bubbleBg: '#F7F1E7', inputBg: '#F7F1E7' },
        dark: { sidebarBg: '#14100B', mainBg: '#191510', line: '#E0A458', bubbleBg: '#211B14', inputBg: '#241E16' },
      },
      {
        id: 'forest', name: '墨绿',
        light: { sidebarBg: '#EFF4F0', mainBg: '#FBFDFB', line: '#2E7D4F', bubbleBg: '#F1F6F2', inputBg: '#F1F6F2' },
        dark: { sidebarBg: '#0B1310', mainBg: '#0E1712', line: '#3FB37A', bubbleBg: '#14201A', inputBg: '#17241D' },
      },
      {
        id: 'violet', name: '紫夜',
        light: { sidebarBg: '#F3F1F9', mainBg: '#FDFCFF', line: '#7C4DFF', bubbleBg: '#F4F1FB', inputBg: '#F4F1FB' },
        dark: { sidebarBg: '#0F0D16', mainBg: '#13101B', line: '#A57CFF', bubbleBg: '#1B1726', inputBg: '#1F1A2B' },
      },
    ]

    function defaults() {
      return {
        light: { ...PRESETS[0].light },
        dark: { ...PRESETS[0].dark },
        preset: { light: 'mono', dark: 'mono' },
        linePos: 'left',
      }
    }

    /** 竖线位置：左边 / 上边 / 底部 / 关闭（关闭后只保留输入框那条）。 */
    const LINE_POS = ['left', 'top', 'bottom', 'off']

    let themeRef = null
    let tokensDispose = null
    const inlineVars = ['--rex-l-line', '--rex-d-line']

    function okHex(v) { return /^#[0-9a-fA-F]{6}$/.test(String(v || '').trim()) }
    function hexOr(v, fb) { return okHex(v) ? String(v).trim() : fb }

    function loadSettings() {
      const base = defaults()
      try {
        const raw = localStorage.getItem(STORE_KEY)
        if (!raw) return base
        const p = JSON.parse(raw)
        for (const mode of ['light', 'dark']) {
          const got = p?.[mode]
          if (got && typeof got === 'object') {
            for (const k of Object.keys(base[mode])) {
              if (got[k] !== undefined && got[k] !== null) base[mode][k] = got[k]
            }
          }
          if (p?.preset?.[mode] !== undefined) base.preset[mode] = p.preset[mode]
        }
        if (LINE_POS.includes(p?.linePos)) base.linePos = p.linePos
      } catch { /* 用默认 */ }
      return base
    }
    function saveSettings(s) { try { localStorage.setItem(STORE_KEY, JSON.stringify(s)) } catch { /* 忽略 */ } }

    function applySettings(s) {
      const de = document.documentElement
      const set = (k, v) => { try { de.style.setProperty(k, v) } catch { /* 忽略 */ } }
      set('--rex-l-line', hexOr(s.light.line, PRESETS[0].light.line))
      set('--rex-d-line', hexOr(s.dark.line, PRESETS[0].dark.line))
      const pos = LINE_POS.includes(s.linePos) ? s.linePos : 'left'
      if (document.body) document.body.setAttribute('data-dsh-rexs-line', pos)
      try {
        if (themeRef && typeof themeRef.overrideTokens === 'function') {
          tokensDispose = themeRef.overrideTokens('dsh-rexs-skin', {
            '--dsw-alias-bg-base': { light: hexOr(s.light.mainBg, PRESETS[0].light.mainBg), dark: hexOr(s.dark.mainBg, PRESETS[0].dark.mainBg) },
            '--dsw-specific-sidebar-fill': { light: hexOr(s.light.sidebarBg, PRESETS[0].light.sidebarBg), dark: hexOr(s.dark.sidebarBg, PRESETS[0].dark.sidebarBg) },
            '--dsw-specific-input-major': { light: hexOr(s.light.inputBg, PRESETS[0].light.inputBg), dark: hexOr(s.dark.inputBg, PRESETS[0].dark.inputBg) },
            '--dsw-specific-bubble': { light: hexOr(s.light.bubbleBg, PRESETS[0].light.bubbleBg), dark: hexOr(s.dark.bubbleBg, PRESETS[0].dark.bubbleBg) },
            '--dsw-alias-bg-layer-1': { light: '#ffffff', dark: '#16181D' },
            '--dsw-alias-bg-layer-2': { light: '#ffffff', dark: '#1C1E23' },
            '--dsw-alias-bg-layer-3': { light: '#f6f7f9', dark: '#22252B' },
            '--dsw-alias-bg-overlay': { light: '#ffffff', dark: '#16181D' },
          })
        }
      } catch { /* 主题服务不可用时退回样式兜底 */ }
    }

    function clearApplied() {
      const de = document.documentElement
      for (const k of inlineVars) { try { de.style.removeProperty(k) } catch { /* 忽略 */ } }
      try { if (tokensDispose) tokensDispose() } catch { /* 忽略 */ }
      tokensDispose = null
      if (document.body) document.body.removeAttribute('data-dsh-rexs-line')
    }

    const CSS = `
/* 极简主题：只改外观，不动功能与数据。可配置项由设置页写 CSS 变量 / 主题令牌驱动。
   深浅两套映射：浅色取 --rex-l-*，深色取 --rex-d-*。 */

body[data-dsh-rexs-skin] {
  --rex-divider: rgba(0, 0, 0, 0.10);
  --dsw-menu-backdrop-filter: none !important;
  --dsw-mask-blur: none !important;
  --rex-line: var(--rex-l-line, #2F81F7);
  --rex-line-w: 2px;
}
body[data-dsh-rexs-skin][data-ds-dark-theme] {
  --rex-divider: rgba(255, 255, 255, 0.10);
  --rex-line: var(--rex-d-line, #2F81F7);
  --rex-line-w: 2px;
}

/* 画布 / 左侧栏：同一个色 */
body[data-dsh-rexs-skin],
body[data-dsh-rexs-skin] #root {
  background: var(--dsw-specific-sidebar-fill) !important;
}
body[data-dsh-rexs-skin] [class*="_sidebarCol"] {
  background: var(--dsw-specific-sidebar-fill) !important;
  border-right: none !important;
}
/* 正文栏铺满整列（无卡片、无外边距），左侧一条 1px 分隔线 */
body[data-dsh-rexs-skin] [class*="_centerCol"] {
  background: var(--dsw-alias-bg-base) !important;
  border: 0 !important;
  border-left: 1px solid var(--rex-divider) !important;
  border-radius: 0 !important;
  margin: 0 !important;
  overflow: hidden !important;
}
/* 右边栏跟随正文栏底色 */
body[data-dsh-rexs-skin] [class*="_rightbarCol"] {
  background: var(--dsw-alias-bg-base) !important;
}

/* 左侧栏当前选中的会话行：宿主默认高亮底色，直角，竖条（内阴影画，不占布局） */
body[data-dsh-rexs-skin] [class*="_sessionRow"][class*="_selected"],
body[data-dsh-rexs-skin] [class*="_sidebarCol"] [role="treeitem"][aria-selected="true"] {
  background-color: var(--dsw-alias-interactive-bg-hover) !important;
  color: var(--dsw-alias-label-primary) !important;
  border-radius: 0 !important;
  box-shadow: inset var(--rex-line-w) 0 0 0 var(--rex-line) !important;
  overflow: visible !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
}
body[data-dsh-rexs-skin][data-dsh-rexs-line="top"] [class*="_sessionRow"][class*="_selected"],
body[data-dsh-rexs-skin][data-dsh-rexs-line="top"] [class*="_sidebarCol"] [role="treeitem"][aria-selected="true"] {
  box-shadow: inset 0 var(--rex-line-w) 0 0 var(--rex-line) !important;
}
body[data-dsh-rexs-skin][data-dsh-rexs-line="bottom"] [class*="_sessionRow"][class*="_selected"],
body[data-dsh-rexs-skin][data-dsh-rexs-line="bottom"] [class*="_sidebarCol"] [role="treeitem"][aria-selected="true"] {
  box-shadow: inset 0 calc(-1 * var(--rex-line-w)) 0 0 var(--rex-line) !important;
}
/* 关闭竖线：会话行不画竖条 */
body[data-dsh-rexs-skin][data-dsh-rexs-line="off"] [class*="_sessionRow"][class*="_selected"],
body[data-dsh-rexs-skin][data-dsh-rexs-line="off"] [class*="_sidebarCol"] [role="treeitem"][aria-selected="true"] {
  box-shadow: none !important;
}

/* 正文栏标题行：高度沿用宿主默认，只去掉下划线 */
body[data-dsh-rexs-skin] [class*="_centerCol"] header,
body[data-dsh-rexs-skin] [class*="_centerCol"] header[data-window-drag] {
  border-bottom: 0 !important;
}

/* 输入框上方遮字带跟着正文栏底色走 */
body[data-dsh-rexs-skin] [data-composer-seat] {
  background: linear-gradient(180deg, transparent 0px, var(--dsw-alias-bg-base) 36px) !important;
}

/* 输入框：直角、无边框、竖线位置可配、底色走 --dsw-specific-input-major */
body[data-dsh-rexs-skin] [data-composer-seat] [class*="_card"] {
  background: var(--dsw-specific-input-major) !important;
  border-radius: 0 !important;
  border: 0 !important;
  box-shadow: none !important;
}
body[data-dsh-rexs-skin][data-dsh-rexs-line="left"] [data-composer-seat] [class*="_card"] {
  border-left: var(--rex-line-w) solid var(--rex-line) !important;
}
body[data-dsh-rexs-skin][data-dsh-rexs-line="top"] [data-composer-seat] [class*="_card"] {
  border-top: var(--rex-line-w) solid var(--rex-line) !important;
}
body[data-dsh-rexs-skin][data-dsh-rexs-line="bottom"] [data-composer-seat] [class*="_card"],
body[data-dsh-rexs-skin][data-dsh-rexs-line="off"] [data-composer-seat] [class*="_card"] {
  border-bottom: var(--rex-line-w) solid var(--rex-line) !important;
}
/* 输入框发送按钮：底色跟随主题强调色（= 竖线颜色），悬停稍亮一点 */
body[data-dsh-rexs-skin] [data-composer-seat] [class*="_primary"] {
  background: var(--rex-line) !important;
  color: #ffffff !important;
}
body[data-dsh-rexs-skin] [data-composer-seat] [class*="_primary"]:hover:not(:disabled) {
  background: color-mix(in srgb, var(--rex-line) 86%, #ffffff) !important;
}
/* 输入框的「+」按钮：去掉底色，只留图标 */
body[data-dsh-rexs-skin] [data-composer-seat] [class*="_add"] {
  background: transparent !important;
}
body[data-dsh-rexs-skin] [data-composer-seat] [class*="_add"]:hover:not(:disabled) {
  background: transparent !important;
  color: var(--dsw-alias-label-primary) !important;
}

/* 消息气泡：直角、底色走 --dsw-specific-bubble、竖线位置可配 */
body[data-dsh-rexs-skin] [data-conversation-content] [data-message-bubble],
body[data-dsh-rexs-skin] [data-conversation-content] [class*="_bubble"]:not([class*="_bubbleWidth"]) {
  background: var(--dsw-specific-bubble) !important;
  border-radius: 0 !important;
  border: 0 !important;
}
/* 气泡靠右，所以设置里选「左」时竖线画在气泡右边（与设置文字对调） */
body[data-dsh-rexs-skin][data-dsh-rexs-line="left"] [data-conversation-content] [data-message-bubble],
body[data-dsh-rexs-skin][data-dsh-rexs-line="left"] [data-conversation-content] [class*="_bubble"]:not([class*="_bubbleWidth"]) {
  border-right: var(--rex-line-w) solid var(--rex-line) !important;
}
body[data-dsh-rexs-skin][data-dsh-rexs-line="top"] [data-conversation-content] [data-message-bubble],
body[data-dsh-rexs-skin][data-dsh-rexs-line="top"] [data-conversation-content] [class*="_bubble"]:not([class*="_bubbleWidth"]) {
  border-top: var(--rex-line-w) solid var(--rex-line) !important;
}
body[data-dsh-rexs-skin][data-dsh-rexs-line="bottom"] [data-conversation-content] [data-message-bubble],
body[data-dsh-rexs-skin][data-dsh-rexs-line="bottom"] [data-conversation-content] [class*="_bubble"]:not([class*="_bubbleWidth"]) {
  border-bottom: var(--rex-line-w) solid var(--rex-line) !important;
}
/* 提问回答气泡的竖线单独配色（#D29922），位置与尺寸跟随上面 */
body[data-dsh-rexs-skin][data-dsh-rexs-line="left"] [data-conversation-content] [data-question-reply] [data-message-bubble],
body[data-dsh-rexs-skin][data-dsh-rexs-line="left"] [data-conversation-content] [data-question-reply] [class*="_bubble"]:not([class*="_bubbleWidth"]) {
  border-right-color: #D29922 !important;
}
body[data-dsh-rexs-skin][data-dsh-rexs-line="top"] [data-conversation-content] [data-question-reply] [data-message-bubble],
body[data-dsh-rexs-skin][data-dsh-rexs-line="top"] [data-conversation-content] [data-question-reply] [class*="_bubble"]:not([class*="_bubbleWidth"]) {
  border-top-color: #D29922 !important;
}
body[data-dsh-rexs-skin][data-dsh-rexs-line="bottom"] [data-conversation-content] [data-question-reply] [data-message-bubble],
body[data-dsh-rexs-skin][data-dsh-rexs-line="bottom"] [data-conversation-content] [data-question-reply] [class*="_bubble"]:not([class*="_bubbleWidth"]) {
  border-bottom-color: #D29922 !important;
}
/* 关闭竖线：消息气泡不画线（输入框那条保留） */
body[data-dsh-rexs-skin][data-dsh-rexs-line="off"] [data-conversation-content] [data-message-bubble],
body[data-dsh-rexs-skin][data-dsh-rexs-line="off"] [data-conversation-content] [class*="_bubble"]:not([class*="_bubbleWidth"]) {
  border: 0 !important;
}
/* 提问回答气泡外层（bubbleWidth）只是限宽容器，不让气泡规则落到它上面 */
body[data-dsh-rexs-skin] [data-conversation-content] [class*="_bubbleWidth"] {
  border: 0 !important;
  border-left: 0 !important;
  border-right: 0 !important;
  background: transparent !important;
  border-radius: 0 !important;
}

/* 用户消息：靠右（宿主默认），去掉操作行里的复制图标（保留时间） */
body[data-dsh-rexs-skin] [data-conversation-content] [class*="_userRow"] {
  align-items: flex-end !important;
}
body[data-dsh-rexs-skin] [data-conversation-content] [class*="_userStack"] {
  align-items: flex-end !important;
}
body[data-dsh-rexs-skin] [data-conversation-content] [class*="_attachmentRow"] {
  justify-content: flex-end !important;
}
body[data-dsh-rexs-skin] [data-conversation-content] [class*="_userRow"] [class*="_actions"] button[class*="_action"]:first-of-type {
  display: none !important;
}
/* 提问回答气泡：靠右，去掉复制图标 */
body[data-dsh-rexs-skin] [data-conversation-content] [data-question-reply] {
  align-items: flex-end !important;
}
body[data-dsh-rexs-skin] [data-conversation-content] [data-question-reply] [class*="_actions"] button[class*="_action"]:first-of-type {
  display: none !important;
}

/* 过程行：同一组连成一整块、直角；深色 #1E1E1E / 浅色 #FAFAFA */
body[data-dsh-rexs-skin][data-ds-dark-theme] [data-conversation-content] :is([data-variant="think"], [data-tool], [data-variant="others"]) {
  background: #1E1E1E !important;
  border-radius: 0 !important;
  padding: 0 12px !important;
}
body[data-dsh-rexs-skin][data-ds-dark-theme] [data-conversation-content] :is([data-variant="think"], [data-tool], [data-variant="others"]) [data-disclosure-header] {
  background: #1E1E1E !important;
}
body[data-dsh-rexs-skin][data-ds-dark-theme] [data-conversation-content] [data-step-process-content] {
  background: #1E1E1E !important;
  border-radius: 0 !important;
}
body[data-dsh-rexs-skin][data-ds-dark-theme] [data-conversation-content] [data-step-process-content] > * {
  margin-top: 0 !important;
}
body[data-dsh-rexs-skin]:not([data-ds-dark-theme]) [data-conversation-content] :is([data-variant="think"], [data-tool], [data-variant="others"]) {
  background: #FAFAFA !important;
  border-radius: 0 !important;
  padding: 0 12px !important;
}
body[data-dsh-rexs-skin]:not([data-ds-dark-theme]) [data-conversation-content] :is([data-variant="think"], [data-tool], [data-variant="others"]) [data-disclosure-header] {
  background: #FAFAFA !important;
}
body[data-dsh-rexs-skin]:not([data-ds-dark-theme]) [data-conversation-content] [data-step-process-content] {
  background: #FAFAFA !important;
  border-radius: 0 !important;
}
body[data-dsh-rexs-skin]:not([data-ds-dark-theme]) [data-conversation-content] [data-step-process-content] > * {
  margin-top: 0 !important;
}

/* 展开内容里的代码 / 终端 / 差异 / 读取块：圆角改直角 */
body[data-dsh-rexs-skin] [data-conversation-content] pre,
body[data-dsh-rexs-skin] [data-conversation-content] [class*="_codeBlock"],
body[data-dsh-rexs-skin] [data-conversation-content] [class*="_ioCard"],
body[data-dsh-rexs-skin] [data-conversation-content] [class*="_diffBody"],
body[data-dsh-rexs-skin] [data-conversation-content] [class*="_readBody"],
body[data-dsh-rexs-skin] [data-conversation-content] [class*="_terminalBody"],
body[data-dsh-rexs-skin] [data-conversation-content] [class*="_codeBody"],
body[data-dsh-rexs-skin] [data-conversation-content] [class*="_webBody"],
body[data-dsh-rexs-skin] [data-conversation-content] [class*="_searchBody"],
body[data-dsh-rexs-skin] [data-conversation-content] [class*="_block"] {
  border-radius: 0 !important;
  --dsl-code-block-border-radius: 0 !important;
  --dsl-terminal-radius: 0 !important;
}

/* 去柔光，只留发丝描边 */
body[data-dsh-rexs-skin] * {
  --dsw-elevation-panel: var(--dsw-elevation-stroke);
  --dsw-elevation-prominent: var(--dsw-elevation-stroke);
  --dsw-elevation-soft: var(--dsw-elevation-stroke);
}

/* 全部直角（含宿主控件、按钮、菜单、头像、开关） */
body[data-dsh-rexs-skin] *,
body[data-dsh-rexs-skin] *::before,
body[data-dsh-rexs-skin] *::after {
  border-radius: 0 !important;
}
/* 例外：只有「运行中」的转圈恢复默认圆形（圆点保持直角） */
body[data-dsh-rexs-skin] [class*="_spinner"],
body[data-dsh-rexs-skin] [class*="_spinner"] *,
body[data-dsh-rexs-skin] [class*="_spinner"]::before,
body[data-dsh-rexs-skin] [class*="_spinner"]::after,
body[data-dsh-rexs-skin] [class*="_spinner"] *::before,
body[data-dsh-rexs-skin] [class*="_spinner"] *::after {
  border-radius: 50% !important;
  corner-shape: round !important;
}

/* ===== 设置页 ===== */
.rexPage { display: flex; flex-direction: column; max-width: 780px; }
.rexTitle { margin: 0 0 4px; font-size: 20px; font-weight: 600; line-height: 28px; color: var(--dsw-alias-label-primary); }
.rexDesc { margin: 0 0 8px; font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-secondary); }
.rexItem { padding: 14px 0; border-top: 0.5px solid var(--dsw-alias-border-l2); }
.rexItemHead { font-size: 14px; font-weight: 500; color: var(--dsw-alias-label-primary); margin-bottom: 8px; }
.rexModeRow { display: flex; align-items: flex-start; gap: 12px; margin: 6px 0; }
.rexModeLabel { flex: none; width: 32px; padding-top: 5px; font-size: 13px; color: var(--dsw-alias-label-secondary); }
.rexFooter { padding-top: 14px; border-top: 0.5px solid var(--dsw-alias-border-l2); }
.rexReset { height: 28px; padding: 0 12px; border: 0.5px solid var(--dsw-alias-border-l2); background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer; font: inherit; font-size: 13px; }
.rexPresets { display: flex; flex-wrap: wrap; gap: 8px; }
.rexPreset { display: flex; align-items: center; gap: 8px; padding: 4px 10px 4px 4px; border: 0.5px solid var(--dsw-alias-border-l2); background: transparent; cursor: pointer; font: inherit; font-size: 13px; color: var(--dsw-alias-label-primary); }
.rexPreset[data-sel] { border-color: var(--dsw-alias-brand-primary); }
.rexPresetSwatch { position: relative; display: block; width: 34px; height: 22px; border: 0.5px solid var(--dsw-alias-border-l3); }
.rexPresetBar { position: absolute; top: 0; bottom: 0; left: 0; width: 3px; }
.rexSeg { display: flex; gap: 0; }
.rexSegBtn { height: 28px; padding: 0 14px; border: 0.5px solid var(--dsw-alias-border-l2); background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 13px; cursor: pointer; }
.rexSegBtn + .rexSegBtn { border-left: 0; }
.rexSegBtn[data-sel] { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
`

    function installStyle() {
      if (!document.head || !document.body) return null
      const old = document.getElementById(STYLE_ID)
      if (old) old.remove()
      const tag = document.createElement('style')
      tag.id = STYLE_ID
      tag.textContent = CSS
      document.head.appendChild(tag)
      document.body.setAttribute(BODY_ATTR, '')
      return tag
    }

    function RexSettings() {
      const [s, setS] = React.useState(() => loadSettings())
      const commit = (next) => { setS(next); saveSettings(next); applySettings(next) }
      const usePreset = (mode, preset) => {
        const next = { ...s, [mode]: { ...preset[mode] }, preset: { ...s.preset, [mode]: preset.id } }
        commit(next)
      }
      const useLinePos = (pos) => commit({ ...s, linePos: pos })

      const POS_LABEL = { left: '左边', top: '上边', bottom: '底部', off: '关闭' }

      const presetRow = (mode, label) => h('div', { className: 'rexModeRow', key: 'p' + mode },
        h('span', { className: 'rexModeLabel' }, label),
        h('div', { className: 'rexPresets' }, PRESETS.map(p => h('button', {
          key: p.id, type: 'button', className: 'rexPreset',
          'data-sel': s.preset[mode] === p.id ? '' : undefined,
          'aria-label': label + '预设：' + p.name,
          onClick: () => usePreset(mode, p),
        },
        h('span', { className: 'rexPresetSwatch', style: { background: p[mode].mainBg, borderColor: p[mode].sidebarBg } },
          h('span', { className: 'rexPresetBar', style: { background: p[mode].line } })),
        h('span', null, p.name)))),
      )

      return h('div', { className: 'rexPage' },
        h('h2', { className: 'rexTitle' }, '极简主题'),
        h('p', { className: 'rexDesc' }, '选一套预设配色，深浅两套分别设置。'),
        h('div', { className: 'rexItem' },
          h('div', { className: 'rexItemHead' }, '预设配色'),
          presetRow('light', '浅色'),
          presetRow('dark', '深色'),
        ),
        h('div', { className: 'rexItem' },
          h('div', { className: 'rexItemHead' }, '竖线位置'),
          h('div', { className: 'rexSeg' }, LINE_POS.map(pos => h('button', {
            key: pos, type: 'button', className: 'rexSegBtn',
            'data-sel': s.linePos === pos ? '' : undefined,
            'aria-pressed': String(s.linePos === pos),
            onClick: () => useLinePos(pos),
          }, POS_LABEL[pos]))),
        ),
        h('div', { className: 'rexFooter' },
          h('button', { type: 'button', className: 'rexReset', onClick: () => commit(defaults()) }, '恢复默认')),
      )
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        ctx.effect(() => {
          let tag = installStyle()
          const onReady = () => { if (!tag) tag = installStyle() }
          if (!tag) document.addEventListener('DOMContentLoaded', onReady, { once: true })

          // 主题服务可能晚于本插件就绪：先落内联变量，服务出现后再补一次令牌覆盖。
          let tries = 0
          let retryTimer = 0
          const sync = () => {
            const theme = ctx.get('theme')
            if (theme && typeof theme.overrideTokens === 'function') {
              themeRef = theme
              applySettings(loadSettings())
              return true
            }
            themeRef = null
            return false
          }
          const boot = () => {
            applySettings(loadSettings())
            if (sync()) return
            const tick = () => {
              if (sync() || tries >= 40) return
              tries += 1
              retryTimer = window.setTimeout(tick, 150)
            }
            retryTimer = window.setTimeout(tick, 150)
          }
          boot()

          return () => {
            document.removeEventListener('DOMContentLoaded', onReady)
            if (retryTimer) window.clearTimeout(retryTimer)
            if (tag) tag.remove()
            if (document.body) document.body.removeAttribute(BODY_ATTR)
            clearApplied()
            themeRef = null
          }
        })

        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: 'dsh-rexs-skin',
          order: 16,
          label: '极简主题',
        }, RexSettings))
      },
    }
  },
})
