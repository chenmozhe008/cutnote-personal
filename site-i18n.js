// SPDX-License-Identifier: MPL-2.0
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

  function apply() {
    const btn = document.getElementById('langSwitch');
    if (btn) {
      btn.textContent = lang === 'en' ? '中文' : 'EN';
      btn.setAttribute('aria-label', lang === 'en' ? '切换到中文' : 'Switch to English');
      btn.title = lang === 'en' ? '切换到中文' : 'Switch to English';
      btn.onclick = () => window.setCutnoteLang(lang === 'en' ? 'zh' : 'en');
    }
    if (lang !== 'en') return;

    const q = (s, root = document) => root.querySelector(s);
    const qa = (s, root = document) => [...root.querySelectorAll(s)];
    const txt = (s, v) => { const el = q(s); if (el) el.textContent = v; };
    const html = (s, v) => { const el = q(s); if (el) el.innerHTML = v; };
    const attr = (s, k, v) => { const el = q(s); if (el) el.setAttribute(k, v); };

    document.title = 'CutNote · Video Review for the AI Era';
    attr('meta[name="description"]', 'content', 'CutNote video review and revision workflow. Annotate directly on frames, collect review notes, and compare versions side by side.');

    attr('header nav', 'aria-label', 'Primary navigation');
    const navLabels = ['Overview', 'Personal', 'Enterprise', 'Get Started'];
    qa('header nav a').forEach((a, i) => { if (navLabels[i]) a.textContent = navLabels[i]; });
    txt('.bar-actions .cta-ghost', 'Enterprise Beta');
    txt('.bar-actions .cta', 'Open App');

    html('.first h1', 'Video review for the AI era. <br>Built with CutNote.');
    txt('.first .lead', 'Circle what needs to change right on the frame—so both AI agents and human editors know exactly what you mean.');

    txt('#playRange', 'Play clip');
    txt('#playFull', 'Play full video');
    const vids = qa('.stage video');
    if (vids[0]) vids[0].setAttribute('aria-label', 'Returning Sails (Original)');
    if (vids[1]) vids[1].setAttribute('aria-label', 'Returning Sails (Revision)');
    attr('#preview img', 'alt', 'Returning Sails original, at 00:05.20');
    attr('#play', 'aria-label', 'Play');
    attr('#pos', 'aria-label', 'Video timeline');
    txt('#audioToggle', 'Sound on');
    const verBtns = qa('.versions button');
    if (verBtns[0]) verBtns[0].textContent = 'Original';
    if (verBtns[1]) verBtns[1].textContent = 'Revision';
    txt('.bayTitle b', 'Review Notes');
    txt('.bayTitle small', '5 notes');
    txt('.bayHint', 'Select a note to view its marks, or switch to Revision to compare.');

    txt('.foot span', 'Returning Sails · Annotated demo with pre-rendered revision.');
    const footLinks = qa('.foot a');
    if (footLinks[0]) footLinks[0].textContent = 'Open Personal';
    if (footLinks[1]) footLinks[1].textContent = 'Try Demo Project';

    attr('.scopeGuide', 'aria-label', 'Annotation scopes');
    const scopes = [
      ['Frame', 'Pause on any frame and mark exact edits with boxes, arrows, and text.'],
      ['Clip', 'Set in and out points to describe visual, audio, or pacing changes for a segment.'],
      ['Full film', 'Describe overall edits for the entire film, optionally marking a frame as reference.']
    ];
    qa('.scopeGuide article').forEach((art, i) => {
      if (!scopes[i]) return;
      const h = q('h3', art), p = q('p', art);
      if (h) h.textContent = scopes[i][0];
      if (p) p.textContent = scopes[i][1];
    });

    txt('#flow .eyebrow', 'Personal · Free, No Sign-in');
    html('#personalTitle', 'Mark it on the frame.<br>AI revises with precision.');
    txt('#flow .setup .intro', 'Review local videos right in your browser for free—no account needed. Want AI to apply your edits? Paste the prompt into your local Agent (Codex, Antigravity, WorkBuddy, Claude Code, etc.).');
    txt('#copySetup', 'Copy Agent Prompt');
    txt('#flow .actionline a', 'Open Personal');
    attr('#setupText', 'aria-label', 'Prompt to paste into your local Agent');
    txt('#flow .handoffNote', 'The prompt already includes the helper package URL—just paste it to your Agent, no manual download needed.');

    attr('.compareView > img', 'alt', 'Original frame marking the red mast flag, left ridge, and sunlit water');
    attr('.compareView .wipe img', 'alt', 'Revision frame: red flag removed, three birds added over the left ridge, warmer water reflections');
    attr('.compareView input', 'aria-label', 'Drag divider to compare original and revision');
    txt('.compareBay figcaption span', 'Drag the divider to compare the red flag, birds, and sunlit water.');
    txt('#wipeToggle', 'Show revision');

    txt('#agent h2', 'Let your Agent revise from your annotations.');
    const steps = [
      ['Say "Start review"', 'Your Agent opens the video in CutNote. Pause, click Annotate, mark the frame, write your note, and click Add note.'],
      ['Say "Review done"', 'Once it shows Synced, tell your Agent "Review done". It reads the timestamps, screenshots, and notes to apply your edits.']
    ];
    qa('.agentSteps li').forEach((li, i) => {
      if (!steps[i]) return;
      const b = q('b', li), p = q('p', li);
      if (b) b.textContent = steps[i][0];
      if (p) p.textContent = steps[i][1];
    });

    attr('.sequence', 'aria-label', 'Looping demo showing an Agent opening CutNote, receiving two annotated notes, and revising the video');
    txt('.chatPane .line.ready', 'Cut 1 of Returning Sails is ready.');
    attr('.chatThumb img', 'alt', 'First cut thumbnail');
    txt('.chatPane .line.user.begin', 'Start review');
    txt('.chatPane .line.user.finish', 'Review done');
    txt('.chatPane .line.working', 'Got 2 notes. Revising the video…');
    txt('.windowTitle span', 'Returning Sails · v1');
    txt('.windowTitle small', 'Synced');
    attr('.animatedFrame img', 'alt', 'Frame being annotated');
    txt('.writeNote b', 'Add note');
    txt('#toggleMotion', 'Pause demo');
    attr('#tourTime', 'aria-label', 'Demo progress');

    txt('#versionReview h3', 'Version History & Side-by-Side Comparison');
    txt('#versionReview p', 'Play the new cut directly, or add it as a new version in the same project to compare against earlier notes. Try listening to the same score cue—v2 is 8 dB softer.');
    txt('.revisionExample .row b', 'Returning Sails · Music Check');
    attr('.takes', 'aria-label', 'Compare music mix before and after');
    html('[data-take="0"]', '<span>v1</span>Original mix');
    html('[data-take="1"]', '<span>v2</span>Music −8 dB');
    txt('#takeHint', 'Pick a version to preview the same music cue.');

    txt('#trial', 'Enterprise · Beta Access');
    txt('#enterpriseTitle', 'Review together as a team. Approve with clarity.');
    txt('#team > .intro', 'Teammates comment on the same cut while leads consolidate final notes for editors. Sign in inside the same workbench to unlock cloud features—no separate app or migration needed.');
    txt('#requestTrial', 'Apply for Enterprise Beta');
    txt('.teamActions a[href="app/#login"]', 'Enterprise Sign In');

    html('#library h3', '<span>01</span>Shared Team Library');
    txt('#library > div:first-child > p', 'Drop project snapshots into a shared folder so teammates can find any cut and pick up right where you left off—with all versions and notes intact.');
    txt('#library > div:first-child > small', 'Opening a snapshot creates a local copy; share updates separately.');
    attr('.librarySample', 'aria-label', 'Shared library preview');
    txt('.librarySample .row b', 'Shared Library');
    txt('.librarySample .row small', 'Project Snapshot');
    txt('.librarySample .snapshot b', 'Returning Sails');
    txt('.librarySample .snapshot small', 'v2 · 5 notes');
    txt('.librarySample .snapshot > span', 'Video included');

    html('#internalReview h3', '<span>02</span>Internal Review');
    txt('#internalReview > div:first-child > p', 'Directors, producers, and editors comment on the same cut. Leads review against the frame, merge duplicates, and sign off for production.');
    txt('#internalReview .paper .row b', 'Returning Sails · v1');
    const quoteDivs = qa('#quotes > div');
    if (quoteDivs[0]) quoteDivs[0].innerHTML = '<b>Director</b>Music jumps too loud when it cuts to the close-up.';
    if (quoteDivs[1]) quoteDivs[1].innerHTML = '<b>Producer</b>Volume on the final wide shot feels just right.';
    txt('#decision b', 'Lead Sign-off');
    txt('#decision span', 'Lower close-up score by 8 dB; restore original volume on the wide shot.');

    html('#editing h3', '<span>03</span>NLE Timeline Handoff');
    txt('#editing > p', 'Bring approved review notes straight into your editing timeline so editors jump directly to every frame.');
    const nles = [
      ['CapCut / Jianying Pro', 'Overlay transparent annotation tracks above your footage and follow numbered boxes and arrows. Hide the track before export.', 'Download sample overlay (MOV)'],
      ['DaVinci Resolve', 'Import the OTIO timeline aligned to first-frame timecode and inspect every marker.', 'Download OTIO markers'],
      ['Final Cut Pro', 'Import FCPXML and click timeline markers to view each revision request.', 'Download FCPXML markers']
    ];
    qa('#editing .exports article').forEach((art, i) => {
      if (!nles[i]) return;
      const h = q('h4', art), p = q('p', art), a = q('a', art);
      if (h) h.textContent = nles[i][0];
      if (p) p.textContent = nles[i][1];
      if (a) a.textContent = nles[i][2];
    });
    txt('.markers summary', 'Try with Returning Sails');
    txt('.markers .timeline span', '25 fps · 5 notes');
    const dlClip = q('.markers .timeline a');
    if (dlClip) {
      dlClip.textContent = 'Download sample clip';
      dlClip.setAttribute('download', 'Returning-Sails.mp4');
    }
    attr('.markers .track', 'aria-label', '10-second sample timeline with five markers');
    const sampleMarks = [
      '<b>Frame · 00:05.20</b> Remove birds and adjust color per boxes & arrows',
      '<b>Clip · 00:01.32–00:03.32</b> Remove red flag, add birds, warm up reflections',
      '<b>Frame · 00:01.52</b> Remove the bright spot on this frame',
      '<b>Clip · 00:03.32–00:06.64</b> Lower score by 8 dB',
      '<b>Full film · 10 s</b> Shift lake water toward indigo blue'
    ];
    qa('.samplemarks span').forEach((sp, i) => { if (sampleMarks[i]) sp.innerHTML = sampleMarks[i]; });
    const markerPs = qa('.markers > p');
    if (markerPs[0]) markerPs[0].innerHTML = '<b>CapCut / Jianying Pro</b> Place the sample overlay track above Returning Sails starting at 00:00. Pause at 5.20 s to check box 1 (birds) and box 2 (sail).';
    if (markerPs[1]) markerPs[1].innerHTML = 'Need text notes on the timeline? <a href="downloads/sample.srt" download>Download note subtitles (SRT)</a> on a separate subtitle track aligned to start, and hide before export.';
    const markerSmalls = qa('.markers > small');
    if (markerSmalls[0]) markerSmalls[0].textContent = 'This overlay track is pre-rendered for Returning Sails. For your own cuts, export transparent PNG overlays from CutNote and align by timestamp.';
    if (markerSmalls[1]) markerSmalls[1].textContent = 'OTIO and FCPXML samples contain markers only, starting at 01:00:00:00. Use the same sample clip in your test project.';

    html('#clientReview h3', '<span>04</span>Client Review');
    txt('#clientReview > div:first-child > p', 'Choose the version to share, set expiry and visibility, and send a dedicated link. Clients annotate on mobile or desktop with zero installation.');
    attr('#clientReview .switch', 'aria-label', 'Preview review visibility');
    txt('#external', 'Client view');
    txt('#internal', 'Team view');
    txt('#context b', 'Clients only see the shared version');
    txt('#context p', 'Only their own comments and replies appear—internal team discussions stay private.');
    txt('#clientReview > div:first-child > small', 'Switching views previews visibility only; no invites are sent.');
    attr('#clientReview .mobile img', 'alt', 'Viewing sailboat frame and review notes on mobile');

    txt('#versions .eyebrow', 'Get Started');
    txt('#installTitle', 'CutNote makes video review effortless.');
    txt('#versions .intro', 'Use Personal free with no sign-in—videos stay on your machine. Need online client review and team sharing? Apply for Enterprise Beta and unlock in place.');
    const cards = qa('.editionGrid article');
    if (cards[0]) {
      q('h3', cards[0]).textContent = 'Personal';
      q('p', cards[0]).textContent = 'Free with no sign-in. Connect the local helper to see your own and Agent reviews together in Recent Reviews. Originals stay on your computer.';
      q('.cta', cards[0]).textContent = 'Open Personal';
    }
    if (cards[1]) {
      q('h3', cards[1]).textContent = 'Enterprise';
      q('#teamInstall', cards[1]).textContent = 'Enterprise is currently in beta. Once approved, sign in inside the same workbench to unlock online client review links, shared libraries, and team management.';
      const links = qa('.installActions a', cards[1]);
      if (links[0]) links[0].textContent = 'Apply for Enterprise Beta';
      if (links[1]) links[1].textContent = 'Enterprise Sign In';
    }

    txt('#contact h2', 'Contact Us');
    txt('#contact p', 'For partnerships, custom team workflows, or private deployment, reach out via GitHub Issues.');
    const contactBtn = q('#contact .cta');
    if (contactBtn) {
      contactBtn.textContent = 'Contact on GitHub';
      contactBtn.href = 'https://github.com/chenmozhe008/cutnote-personal/issues/new?title=CutNote%20Enterprise%20%2F%20Business%20Inquiry&body=Tell%20us%20about%20your%20team%20or%20inquiry%3A%0A%0A(Please%20do%20not%20include%20private%20credentials%20or%20unreleased%20footage.)';
    }

    txt('.feedback b', 'Feedback');
    const fbSpans = qa('.feedback > span');
    if (fbSpans[0]) fbSpans[0].textContent = 'CutNote is actively improving—report bugs or suggest features anytime on GitHub.';
    if (fbSpans[1]) {
      const links = qa('a', fbSpans[1]);
      if (links[0]) links[0].hidden = true; // hide Chinese Feishu form in English mode
      if (links[1]) {
        links[1].textContent = 'GitHub Issues';
        links[1].href = 'https://github.com/chenmozhe008/cutnote-personal/issues/new?title=CutNote%20Feedback&body=Browser%20%26%20OS%0A%0ASteps%20to%20reproduce%0A%0AExpected%20vs.%20Actual%20result%0A%0APlease%20do%20not%20include%20private%20information%20or%20unreleased%20project%20files.';
      }
    }

    const footerLinks = qa('footer a');
    if (footerLinks[0]) footerLinks[0].href = 'https://github.com/chenmozhe008/cutnote-personal/blob/main/README.en.md';
    if (footerLinks[1]) footerLinks[1].textContent = 'Back to top';
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', apply);
  } else {
    apply();
  }
})();
