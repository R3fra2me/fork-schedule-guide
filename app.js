(() => {
  'use strict';

  // 1. Sticky header shadow + active nav link on scroll
  const header = document.querySelector('.site-header');
  const navLinks = Array.from(document.querySelectorAll('.site-nav a'));
  const sections = navLinks
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  function syncScrollState() {
    if (header) {
      header.classList.toggle('is-scrolled', window.scrollY > 8);
    }
    const scrollPos = window.scrollY + 120;
    let activeId = sections[0]?.id || '';
    for (const sec of sections) {
      if (sec.offsetTop <= scrollPos) {
        activeId = sec.id;
      }
    }
    for (const link of navLinks) {
      link.classList.toggle('is-active', link.getAttribute('href') === `#${activeId}`);
    }
  }

  window.addEventListener('scroll', syncScrollState, { passive: true });
  syncScrollState();

  // 2. Panorama inline zoom + fullscreen lightbox
  const panoramaViewport = document.getElementById('panorama-viewport');
  const fitBtn = document.getElementById('pano-fit');
  const zoomBtn = document.getElementById('pano-zoom');
  const fullscreenBtn = document.getElementById('pano-fullscreen');
  const lightbox = document.getElementById('panorama-lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxZoomIn = document.getElementById('lb-zoom-in');
  const lightboxZoomOut = document.getElementById('lb-zoom-out');
  const lightboxReset = document.getElementById('lb-reset');
  const lightboxClose = document.getElementById('lb-close');
  const lightboxScaleLabel = document.getElementById('lb-scale');

  let lbScale = 100;

  function setInlineZoom(zoomed) {
    if (!panoramaViewport) return;
    panoramaViewport.classList.toggle('is-zoomed', zoomed);
    if (fitBtn) fitBtn.setAttribute('aria-pressed', String(!zoomed));
    if (zoomBtn) zoomBtn.setAttribute('aria-pressed', String(zoomed));
  }

  function applyLightboxScale(nextScale) {
    lbScale = Math.max(80, Math.min(260, nextScale));
    if (lightboxImg) {
      lightboxImg.style.width = `${lbScale}%`;
    }
    if (lightboxScaleLabel) {
      lightboxScaleLabel.textContent = `${lbScale}%`;
    }
  }

  function openLightbox() {
    if (!lightbox || typeof lightbox.showModal !== 'function') return;
    applyLightboxScale(125);
    lightbox.showModal();
  }

  if (fitBtn) fitBtn.addEventListener('click', () => setInlineZoom(false));
  if (zoomBtn) zoomBtn.addEventListener('click', () => setInlineZoom(true));
  if (fullscreenBtn) fullscreenBtn.addEventListener('click', openLightbox);
  if (panoramaViewport) {
    panoramaViewport.addEventListener('click', () => {
      if (!panoramaViewport.classList.contains('is-zoomed')) {
        openLightbox();
      }
    });
  }

  if (lightboxZoomIn) lightboxZoomIn.addEventListener('click', () => applyLightboxScale(lbScale + 25));
  if (lightboxZoomOut) lightboxZoomOut.addEventListener('click', () => applyLightboxScale(lbScale - 25));
  if (lightboxReset) lightboxReset.addEventListener('click', () => applyLightboxScale(100));
  if (lightboxClose && lightbox) lightboxClose.addEventListener('click', () => lightbox.close());
  if (lightbox) {
    lightbox.addEventListener('click', (event) => {
      if (event.target === lightbox) lightbox.close();
    });
  }

  // 3. Interactive 7-gate explorer (Step 9.1 - 9.7)
  const gates = [
    {
      id: '9.1',
      title: '第 1 道门：集卡真的到了吗？（到达层级过滤）',
      limit: '仅放行第一层 1A / 1B / 1C',
      desc: '只有集卡已经触发本堆区电子围栏（15 分钟内有效，1A），或无围栏但满 5 分钟预估（1B），或非 BK 围栏满 10 分钟兜底（1C），新任务才放行。围栏还在隔壁堆区（2 层）或时间不够（3 层）的新任务一律拦在门外，等集卡真到了下一轮再发。',
      hRule: '已承诺 H 直接免检放行',
      code: 'ARRIVAL'
    },
    {
      id: '9.2',
      title: '第 2 道门：当前区手头活多不多？（源区任务量门控）',
      limit: '源区任务 > 3 单即停转',
      desc: '从最后一条硬承诺所在的共享堆区往后数，如果本区已经堆了超过 3 单活，就先专心把眼前干完，直接砍掉后面排给这台车的跨区转场段，防止司机看着远方新活分心或空跑。',
      hRule: '已承诺 H 所在段永远保留',
      code: 'TRANSFER_TASK_LIMIT'
    },
    {
      id: '9.3',
      title: '第 3 道门：单台车别同时看太多堆区（堆区数量门控）',
      limit: '单车最多保留 2 个共享堆区',
      desc: '沿着路线顺序，每台堆高机最多只看最早要去的 2 个共享堆区。第 3 个及更远的堆区新任务先留给下一轮，避免司机平板被一大堆跨区任务刷屏。',
      hRule: '已承诺 H 即使超出 2 区也不回撤',
      code: 'FORK_YARD_LIMIT'
    },
    {
      id: '9.4',
      title: '第 4 道门：两台车别挤到一起顶牛（跨车安全贝距）',
      limit: '同共享堆区跨车贝距 ≥ 10 贝',
      desc: '在同一个共享堆区里，两台不同堆高机的作业贝位如果挨得不到 10 贝，就会互相堵车道。此时先把所有 H 当作钉死不动的锚点，新任务按到达层级和紧急分从高到低挑选，离别人太近的先暂缓。',
      hRule: '已承诺 H 固定作安全锚点',
      code: 'BAY_SPACING'
    },
    {
      id: '9.5',
      title: '第 5 道门：单个贝位别一次塞太多（单贝任务量门控）',
      limit: '单区单贝上限 5 单（含 H）',
      desc: '同一个堆区的同一个贝位上，加上已经承诺的 H，最多只下发 5 单。超过 5 单的新任务留到下一轮，防止长单把单个贝位占死，让司机能及时响应新来的高优箱。',
      hRule: 'H 计入名额且永不剔除',
      code: 'BAY_GATE'
    },
    {
      id: '9.6',
      title: '第 6 道门：单车别跑太散（贝位个数与跨度门控）',
      limit: '全车 ≤ 2 个不同贝位，单区跨度 ≤ 15 贝',
      desc: '控制单台车本轮下发任务的物理集中度：整条下发路线最多覆盖 2 个不同贝位，且同一共享堆区内最大与最小贝号之差不超过 15 贝，减少无效来回折返。',
      hRule: 'H 占用的贝位先算进额度，只裁新任务',
      code: 'FORK_BAY_COUNT_LIMIT / FORK_BAY_SPAN_LIMIT'
    },
    {
      id: '9.7',
      title: '第 7 道门：给司机的小批别太长（单车总量门控）',
      limit: '单车下发总量 ≤ 10 单（含 H）',
      desc: '最后一道总阀门：一台堆高机最终下发列表 D 里的任务总数（含 H）最多 10 单，超出部分从路线末尾截断留到下一轮，确保车载终端永远清爽可执行。',
      hRule: '若 H 本身已满 10 单，本轮不再追加新任务',
      code: 'TOTAL_GATE'
    }
  ];

  const gateTabs = Array.from(document.querySelectorAll('.gate-tabs button'));
  const gateTitle = document.getElementById('gate-title');
  const gateLimit = document.getElementById('gate-limit');
  const gateDesc = document.getElementById('gate-desc');
  const gateH = document.getElementById('gate-h');
  const gateCode = document.getElementById('gate-code');

  function renderGate(index) {
    const gate = gates[index];
    if (!gate) return;
    gateTabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index));
    });
    if (gateTitle) gateTitle.textContent = gate.title;
    if (gateLimit) gateLimit.textContent = gate.limit;
    if (gateDesc) gateDesc.textContent = gate.desc;
    if (gateH) gateH.textContent = gate.hRule;
    if (gateCode) gateCode.textContent = gate.code;
  }

  gateTabs.forEach((tab, index) => {
    tab.addEventListener('click', () => renderGate(index));
  });
  renderGate(0);
})();
