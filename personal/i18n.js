// SPDX-License-Identifier: MPL-2.0
// Bilingual runtime for /personal/ (shares cutnote_lang with homepage & /app/).
(() => {
  const KEY = 'cutnote_lang';
  function detect() {
    try {
      const q = new URLSearchParams(location.search).get('lang');
      if (q) {
        const n = /^zh/i.test(q) ? 'zh' : 'en';
        localStorage.setItem(KEY, n);
        return n;
      }
      const saved = localStorage.getItem(KEY);
      if (saved === 'zh' || saved === 'en') return saved;
    } catch {}
    const list = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || 'en'];
    for (const item of list) {
      if (!item) continue;
      return /^zh/i.test(item) ? 'zh' : 'en';
    }
    return 'en';
  }

  const lang = detect();
  window.cutnoteLang = lang;
  window.setCutnoteLang = (next) => {
    const target = next === 'zh' ? 'zh' : 'en';
    try { localStorage.setItem(KEY, target); } catch {}
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    location.href = url.href;
  };
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';

  const CJK = /[\u4e00-\u9fff]/;
  const EXACT = {
    'CutNote · 个人版': 'CutNote · Personal',
    '个人版': 'Personal',
    '使用说明': 'Guide',
    '意见反馈': 'Feedback',
    '分享与导出': 'Share & Export',
    '返回片库': 'Back to Library',
    '‹ 片库': '‹ Library',
    'CutNote 已升级为统一工作台（免登录本地审片 + 原地解锁团队协作）。': 'CutNote has upgraded to the unified workbench (free local review + optional team unlock).',
    '前往新版 CutNote': 'Open New CutNote',
    '开始审片': 'Start Reviewing',
    '标出要改的地方，自己修改，或交给 Agent。': 'Mark what needs to change—revise it yourself or hand it to an AI Agent.',
    '收到新版后，可以直接看，也可以和原片对比。': 'When a new cut arrives, play it directly or compare against earlier frames.',
    '选择本机视频': 'Choose Local Video',
    '支持拖入视频，原片留在本机。': 'Drop a video here—your footage stays local.',
    '在线使用': 'Ready online',
    '检查更新': 'Check Updates',
    '安装到桌面': 'Install App',
    '连接 Agent 助手': 'Connect Agent Helper',
    '最近审片': 'Recent Reviews',
    '搜索全部项目': 'Search all projects',
    '打开示例片《归帆》': 'Open Demo: Returning Sails',
    '10 秒 · 5 条意见，体验标注、回放与版本对比': '10 s · 5 notes — try annotations, playback, and version comparison',
    '关闭示例入口': 'Hide demo shortcut',
    '团队协作 · 申请企业内测': 'Team Collaboration · Enterprise Beta',
    'CutNote 个人版 · 2.1.0': 'CutNote Personal · 2.1.0',
    '选择版本': 'Select version',
    '＋ 添加新版': '+ Add Version',
    '重新选择原片': 'Relink Video',
    '画面标注': 'Frame annotations',
    '播放进度': 'Playback timeline',
    '播放': 'Play',
    '暂停': 'Pause',
    '设起点': 'Set In',
    '设终点': 'Set Out',
    '整片': 'Full Film',
    '标注': 'Annotate',
    '撤销': 'Undo',
    '标注工具': 'Annotation tools',
    '圈选': 'Circle',
    '方框': 'Box',
    '箭头': 'Arrow',
    '画笔': 'Pen',
    '文字': 'Text',
    '修改意见': 'Review Notes',
    '查看意见对应的画面': 'Jump to annotated frame',
    '重置位置': 'Reset position',
    '写下修改意见…': 'Write a review note…',
    '暂停后点「标注」': 'Pause, then click Annotate',
    '添加意见': 'Add Note',
    '关闭': 'Close',
    '取消': 'Cancel',
    '编辑意见': 'Edit Note',
    '保存修改': 'Save Changes',
    '画面文字': 'On-frame text',
    '例如，把这张帆改成米色': 'e.g., Change this sail to beige',
    '添加文字': 'Add Text',
    '个人版使用说明': 'Personal Edition Guide',
    '标注画面和片段': 'Annotating Frames & Clips',
    '交给 Agent 修改': 'Hand Off to an AI Agent',
    '标为通过': 'Approved',
    '已通过': 'Approved',
    '播放片段': 'Play clip',
    '编辑': 'Edit',
    '对比': 'Compare',
    '删除': 'Delete',
    '恢复': 'Restore',
    '原片': 'Original',
    '改稿': 'Revision',
    '已保存到本机': 'Saved locally',
    '归帆 · 示例片': 'Returning Sails · Demo',
    '归帆': 'Returning Sails',
    '第 1 版': 'v1',
    '第 2 版': 'v2'
  };
  const PATTERNS = [
    [/^第\s*(\d+)\s*版$/, 'v$1'],
    [/^共\s*(\d+)\s*条$/, '$1 notes'],
    [/^单帧\s*·?\s*(.+)$/, 'Frame · $1'],
    [/^片段\s*·?\s*(.+)$/, 'Clip · $1'],
    [/^整片\s*·?\s*(.+)$/, 'Full film · $1']
  ];

  function translateOne(raw) {
    if (!raw || !CJK.test(raw)) return raw;
    const lead = raw.match(/^\s*/)[0];
    const trail = raw.match(/\s*$/)[0];
    const core = raw.trim().replace(/\s+/g, ' ');
    if (EXACT[core]) return lead + EXACT[core] + trail;
    for (const [re, rep] of PATTERNS) {
      if (re.test(core)) return lead + core.replace(re, rep) + trail;
    }
    return raw;
  }

  function ensureSwitch() {
    const header = document.querySelector('header');
    if (!header || document.getElementById('langSwitchPersonal')) return;
    const b = document.createElement('button');
    b.id = 'langSwitchPersonal';
    b.type = 'button';
    b.textContent = lang === 'en' ? '中文' : 'EN';
    b.title = lang === 'en' ? '切换到中文' : 'Switch to English';
    b.onclick = () => window.setCutnoteLang(lang === 'en' ? 'zh' : 'en');
    const help = document.getElementById('help');
    if (help) header.insertBefore(b, help);
    else header.append(b);
  }

  const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  const OBS_OPTS = { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS };
  let scheduled = false;
  let obs = null;

  function apply() {
    if (obs) obs.disconnect();
    try {
      ensureSwitch();
      if (lang === 'en') {
        if (document.title && CJK.test(document.title)) {
          const nextTitle = translateOne(document.title);
          if (nextTitle !== document.title) document.title = nextTitle;
        }
        const w = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
        let n;
        while ((n = w.nextNode())) {
          if (n.nodeType === 1) {
            if (['SCRIPT', 'STYLE'].includes(n.tagName)) continue;
            for (const a of ATTRS) {
              const v = n.getAttribute(a);
              if (v && CJK.test(v)) {
                const next = translateOne(v);
                if (next !== v) n.setAttribute(a, next);
              }
            }
          } else if (n.nodeType === 3) {
            const p = n.parentElement;
            if (!p || ['SCRIPT', 'STYLE', 'TEXTAREA'].includes(p.tagName)) continue;
            const v = n.nodeValue;
            if (v && CJK.test(v)) {
              const next = translateOne(v);
              if (next !== v) n.nodeValue = next;
            }
          }
        }
      }
    } finally {
      if (obs && document.body) obs.observe(document.body, OBS_OPTS);
    }
  }

  function start() {
    if (!document.body) return;
    obs = new MutationObserver(() => {
      if (scheduled) return;
      scheduled = true;
      setTimeout(() => { scheduled = false; apply(); }, 30);
    });
    apply();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
