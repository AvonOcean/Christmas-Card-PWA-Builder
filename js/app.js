/**
 * Christmas Card Studio — Main Application Controller
 * iPad-first Progressive Web App for creating, previewing, and emailing
 * animated storybook Christmas cards.
 */
(function () {
  const THEMES = [
    {
      id: 'tree',
      name: 'Christmas Tree',
      desc: 'Candlelit parlor & glowing star topper',
      image: './assets/themes/tree.jpg'
    },
    {
      id: 'santa',
      name: 'Santa Claus',
      desc: 'Starry rooftop delivery by lantern light',
      image: './assets/themes/santa.jpg'
    },
    {
      id: 'reindeer',
      name: 'Reindeer',
      desc: 'Gentle friends in a snowy pine clearing',
      image: './assets/themes/reindeer.jpg'
    },
    {
      id: 'puppies',
      name: 'Puppies',
      desc: 'Festive puppies curled up by the hearth',
      image: './assets/themes/puppies.jpg'
    },
    {
      id: 'cats',
      name: 'Cats',
      desc: 'Cozy kittens watching the winter snowfall',
      image: './assets/themes/cats.jpg'
    },
    {
      id: 'snowman',
      name: 'Snowman',
      desc: 'Glowing lantern & cheerful red cardinals',
      image: './assets/themes/snowman.jpg'
    },
    {
      id: 'fireplace',
      name: 'Cozy Fireplace',
      desc: 'Crackling hearth, stockings & hot cocoa',
      image: './assets/themes/fireplace.jpg'
    },
    {
      id: 'village',
      name: 'Winter Village',
      desc: 'Snowy cottages & starry village square',
      image: './assets/themes/village.jpg'
    }
  ];

  const state = {
    themeId: 'tree',
    to: '',
    from: '',
    message: '',
    recipientEmail: '',
    emailSubject: '',
    isRecipientMode: false,
    envelopeOpened: false,
    envelopeOpening: false
  };

  // DOM References
  const views = {
    home: document.getElementById('view-home'),
    themes: document.getElementById('view-themes'),
    personalize: document.getElementById('view-personalize'),
    ready: document.getElementById('view-ready'),
    viewer: document.getElementById('view-viewer'),
    send: document.getElementById('view-send')
  };

  const els = {
    canvas: document.getElementById('holiday-canvas'),
    btnStartCreate: document.getElementById('btn-start-create'),
    themesGrid: document.getElementById('themes-grid'),

    // Personalize
    personalizeThemeImg: document.getElementById('personalize-theme-img'),
    personalizeThemeName: document.getElementById('personalize-theme-name'),
    inputTo: document.getElementById('input-to'),
    inputFrom: document.getElementById('input-from'),
    inputMessage: document.getElementById('input-message'),
    charCount: document.getElementById('char-count'),
    inspirationChips: document.getElementById('inspiration-chips'),
    personalizeError: document.getElementById('personalize-error'),
    btnDoneWriting: document.getElementById('btn-done-writing'),

    // Ready
    readyThemeImg: document.getElementById('ready-theme-img'),
    readyTitle: document.getElementById('ready-title'),
    readyExcerpt: document.getElementById('ready-excerpt'),
    readyFrom: document.getElementById('ready-from'),
    btnPreviewRecipient: document.getElementById('btn-preview-recipient'),

    // Viewer
    previewBanner: document.getElementById('preview-banner'),
    btnReplayEnvelope: document.getElementById('btn-replay-envelope'),
    btnMusicToggle: document.getElementById('btn-music-toggle'),
    musicIcon: document.getElementById('music-icon'),
    musicLabel: document.getElementById('music-label'),
    envelopeStage: document.getElementById('envelope-stage'),
    envelopeRecipientTitle: document.getElementById('envelope-recipient-title'),
    envelopeBtn: document.getElementById('envelope-btn'),
    envelopePeekImg: document.getElementById('envelope-peek-img'),
    envelopeLabelTo: document.getElementById('envelope-label-to'),
    envelopeLabelFrom: document.getElementById('envelope-label-from'),
    envelopeMusicBanner: document.getElementById('envelope-music-banner'),
    btnBannerMusicYes: document.getElementById('btn-banner-music-yes'),
    cardStage: document.getElementById('card-stage'),
    cardinalCanvas: document.getElementById('cardinal-canvas'),
    viewerCardImg: document.getElementById('viewer-card-img'),
    viewerSalutation: document.getElementById('viewer-salutation'),
    viewerMessage: document.getElementById('viewer-message'),
    viewerSignature: document.getElementById('viewer-signature'),
    previewFooterBar: document.getElementById('preview-footer-bar'),
    btnProceedToSend: document.getElementById('btn-proceed-to-send'),
    recipientFooterBar: document.getElementById('recipient-footer-bar'),
    btnCreateOwn: document.getElementById('btn-create-own'),

    // Send
    sendThumbImg: document.getElementById('send-thumb-img'),
    sendStripTitle: document.getElementById('send-strip-title'),
    sendStripTheme: document.getElementById('send-strip-theme'),
    sendForm: document.getElementById('send-form'),
    inputEmail: document.getElementById('input-email'),
    inputSubject: document.getElementById('input-subject'),
    sendError: document.getElementById('send-error'),
    localHostWarning: document.getElementById('local-host-warning'),
    sentConfirmation: document.getElementById('sent-confirmation'),
    sentStatusText: document.getElementById('sent-status-text'),
    btnNativeShare: document.getElementById('btn-native-share'),
    btnCopyLink: document.getElementById('btn-copy-link'),
    btnCreateAnother: document.getElementById('btn-create-another'),

    toast: document.getElementById('toast')
  };

  let atmosphere = null;
  let cardinalScene = null;
  let toastTimer = null;
  let bannerFadeTimer = null;
  let bannerHideTimer = null;

  /* --------------------------------------------------------------------------
     Utilities: UTF-8 Safe Base64URL Card Codec
     -------------------------------------------------------------------------- */
  function encodeCardData(card) {
    const compact = {
      t: card.themeId,
      to: card.to || '',
      fr: card.from || '',
      m: card.message || ''
    };
    const json = JSON.stringify(compact);
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decodeCardData(encoded) {
    try {
      let b64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
      while (b64.length % 4) b64 += '=';
      const binary = atob(b64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const json = new TextDecoder().decode(bytes);
      const parsed = JSON.parse(json);
      if (!parsed || typeof parsed !== 'object') return null;

      const validTheme = THEMES.some((th) => th.id === parsed.t) ? parsed.t : 'tree';
      return {
        themeId: validTheme,
        to: typeof parsed.to === 'string' ? parsed.to.slice(0, 60) : '',
        from: typeof parsed.fr === 'string' ? parsed.fr.slice(0, 60) : '',
        message: typeof parsed.m === 'string' ? parsed.m.slice(0, 500) : ''
      };
    } catch (_err) {
      return null;
    }
  }

  function getCardFromUrl() {
    const params = new URLSearchParams(window.location.search);
    let token = params.get('c') || params.get('card');
    if (!token && window.location.hash) {
      const hashMatch = window.location.hash.match(/(?:c|card)=([^&]+)/);
      if (hashMatch) token = decodeURIComponent(hashMatch[1]);
    }
    if (!token) return null;
    return decodeCardData(token);
  }

  function buildShareableUrl() {
    const token = encodeCardData(state);
    const base = window.location.origin && window.location.origin !== 'null'
      ? `${window.location.origin}${window.location.pathname}`
      : window.location.href.split('?')[0].split('#')[0];
    return `${base}?c=${token}`;
  }

  function getThemeById(id) {
    return THEMES.find((t) => t.id === id) || THEMES[0];
  }

  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      els.toast.hidden = true;
    }, 2800);
  }

  /* --------------------------------------------------------------------------
     View Navigation
     -------------------------------------------------------------------------- */
  function showView(viewKey) {
    Object.entries(views).forEach(([key, el]) => {
      const active = key === viewKey;
      el.hidden = !active;
      el.classList.toggle('active', active);
    });

    const isViewer = viewKey === 'viewer';
    document.body.classList.toggle('viewer-active', isViewer);

    if (atmosphere) {
      atmosphere.setIntensity(isViewer ? 'festive' : 'gentle');
    }

    if (!isViewer) {
      hideEnvelopeMusicBanner('immediate');
      if (cardinalScene) cardinalScene.stop();
      if (window.HolidayMusicBox && window.HolidayMusicBox.isPlaying) {
        window.HolidayMusicBox.stop();
      }
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* --------------------------------------------------------------------------
     Render Themes Grid
     -------------------------------------------------------------------------- */
  function renderThemesGrid() {
    els.themesGrid.innerHTML = '';
    THEMES.forEach((theme) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'theme-tile';
      btn.setAttribute('role', 'listitem');
      btn.dataset.themeId = theme.id;
      if (state.themeId === theme.id) {
        btn.classList.add('selected');
      }

      btn.innerHTML = `
        <div class="theme-thumb-wrap">
          <img src="${theme.image}" alt="${theme.name}" loading="lazy" />
        </div>
        <div class="theme-tile-info">
          <span class="theme-tile-title">${theme.name}</span>
          <span class="theme-tile-desc">${theme.desc}</span>
        </div>
      `;

      btn.addEventListener('click', () => {
        state.themeId = theme.id;
        updateSelectedThemeHighlight();
        openPersonalizeView();
      });

      els.themesGrid.appendChild(btn);
    });
  }

  function updateSelectedThemeHighlight() {
    els.themesGrid.querySelectorAll('.theme-tile').forEach((tile) => {
      tile.classList.toggle('selected', tile.dataset.themeId === state.themeId);
    });
  }

  /* --------------------------------------------------------------------------
     Personalize Screen
     -------------------------------------------------------------------------- */
  function openPersonalizeView() {
    const theme = getThemeById(state.themeId);
    els.personalizeThemeImg.src = theme.image;
    els.personalizeThemeImg.alt = theme.name;
    els.personalizeThemeName.textContent = theme.name;

    els.inputTo.value = state.to;
    els.inputFrom.value = state.from;
    els.inputMessage.value = state.message;
    updateCharCount();
    els.personalizeError.hidden = true;

    showView('personalize');
  }

  function updateCharCount() {
    const len = els.inputMessage.value.length;
    els.charCount.textContent = `${len} / 450`;
  }

  function handleDoneWriting() {
    const msg = els.inputMessage.value.trim();
    if (!msg) {
      els.personalizeError.textContent = 'Please write a personal Christmas message before continuing.';
      els.personalizeError.hidden = false;
      els.inputMessage.focus();
      return;
    }

    state.to = els.inputTo.value.trim();
    state.from = els.inputFrom.value.trim();
    state.message = msg;
    els.personalizeError.hidden = true;

    openReadyView();
  }

  /* --------------------------------------------------------------------------
     Ready / Summary View
     -------------------------------------------------------------------------- */
  function openReadyView() {
    const theme = getThemeById(state.themeId);
    els.readyThemeImg.src = theme.image;
    els.readyTitle.textContent = state.to ? `Merry Christmas, ${state.to}!` : 'Merry Christmas!';

    const excerpt = state.message.length > 140
      ? `${state.message.slice(0, 137)}…`
      : state.message;
    els.readyExcerpt.textContent = `“${excerpt}”`;
    els.readyFrom.textContent = state.from ? `— ${state.from}` : '';

    showView('ready');
  }

  /* --------------------------------------------------------------------------
     Envelope "Turn Music On" Banner
     Visible for 3 seconds, then slowly fades out over 3 seconds and stays gone
     -------------------------------------------------------------------------- */
  function hideEnvelopeMusicBanner(mode = 'slow') {
    window.clearTimeout(bannerFadeTimer);
    window.clearTimeout(bannerHideTimer);
    bannerFadeTimer = null;
    bannerHideTimer = null;

    if (!els.envelopeMusicBanner) return;
    if (mode === 'immediate') {
      els.envelopeMusicBanner.hidden = true;
      els.envelopeMusicBanner.classList.remove('fading-out', 'fading-fast');
    } else if (!els.envelopeMusicBanner.hidden) {
      const fadeClass = mode === 'fast' ? 'fading-fast' : 'fading-out';
      const fadeDurationMs = mode === 'fast' ? 480 : 3050;
      els.envelopeMusicBanner.classList.remove('fading-out', 'fading-fast');
      els.envelopeMusicBanner.classList.add(fadeClass);
      bannerHideTimer = window.setTimeout(() => {
        els.envelopeMusicBanner.hidden = true;
      }, fadeDurationMs);
    }
  }

  function showEnvelopeMusicBanner() {
    if (!els.envelopeMusicBanner) return;
    hideEnvelopeMusicBanner('immediate');

    // If music is already on, no need to prompt again
    if (window.HolidayMusicBox && window.HolidayMusicBox.isPlaying) return;

    els.envelopeMusicBanner.classList.remove('fading-out', 'fading-fast');
    els.envelopeMusicBanner.hidden = false;

    // Force browser style flush so opacity starts cleanly at 1 before scheduling fade
    void els.envelopeMusicBanner.offsetWidth;

    // Stay actively visible for 3 seconds, then slowly disappear over 3 seconds
    bannerFadeTimer = window.setTimeout(() => {
      hideEnvelopeMusicBanner('slow');
    }, 3000);
  }

  /* --------------------------------------------------------------------------
     Recipient & Preview Viewer (Envelope -> Animated Card)
     -------------------------------------------------------------------------- */
  function openViewer(isRecipientMode) {
    state.isRecipientMode = Boolean(isRecipientMode);
    state.envelopeOpened = false;
    state.envelopeOpening = false;
    if (cardinalScene) cardinalScene.stop();

    const theme = getThemeById(state.themeId);

    // Toggle preview vs live recipient chrome
    els.previewBanner.hidden = state.isRecipientMode;
    els.previewFooterBar.hidden = state.isRecipientMode;
    els.recipientFooterBar.hidden = !state.isRecipientMode;
    els.btnReplayEnvelope.hidden = true;

    // Populate envelope details
    els.envelopeRecipientTitle.textContent = state.to ? `For ${state.to}` : 'A Christmas Card for You';
    els.envelopeLabelTo.textContent = state.to ? `For ${state.to}` : 'Merry Christmas';
    els.envelopeLabelFrom.textContent = state.from ? `From ${state.from}` : '';
    els.envelopePeekImg.src = theme.image;

    // Populate revealed card details
    els.viewerCardImg.src = theme.image;
    els.viewerCardImg.alt = `${theme.name} Christmas illustration`;
    els.viewerSalutation.textContent = state.to ? `Merry Christmas, ${state.to}` : 'Merry Christmas';
    els.viewerMessage.textContent = state.message || 'Wishing you a joyful, peaceful, and magical Christmas season!';
    els.viewerSignature.textContent = state.from ? `Warmly, ${state.from}` : '';
    els.viewerSignature.hidden = !state.from;

    // Reset envelope to sealed state
    els.envelopeBtn.classList.remove('opening');
    els.envelopeStage.hidden = false;
    els.cardStage.hidden = true;

    showView('viewer');
    showEnvelopeMusicBanner();
  }

  function triggerEnvelopeOpen() {
    if (state.envelopeOpening || state.envelopeOpened) return;
    state.envelopeOpening = true;
    hideEnvelopeMusicBanner('immediate');

    els.envelopeBtn.classList.add('opening');

    // Subtle festive sparkle chime on open
    if (window.HolidayMusicBox) {
      window.HolidayMusicBox.playEnvelopeSparkle();
    }

    window.setTimeout(() => {
      state.envelopeOpening = false;
      state.envelopeOpened = true;
      els.envelopeStage.hidden = true;
      els.cardStage.hidden = false;
      els.btnReplayEnvelope.hidden = false;

      // Start the animated male & female cardinal scene inside the card image
      if (cardinalScene) {
        cardinalScene.start();
      }
    }, 950);
  }

  function replayEnvelope() {
    state.envelopeOpened = false;
    state.envelopeOpening = false;
    if (cardinalScene) cardinalScene.stop();
    els.envelopeBtn.classList.remove('opening');
    els.cardStage.hidden = true;
    els.envelopeStage.hidden = false;
    els.btnReplayEnvelope.hidden = true;
    showEnvelopeMusicBanner();
  }

  /* --------------------------------------------------------------------------
     Send by Email View
     -------------------------------------------------------------------------- */
  function openSendView() {
    const theme = getThemeById(state.themeId);
    els.sendThumbImg.src = theme.image;
    els.sendStripTitle.textContent = state.to ? `For ${state.to}` : 'Merry Christmas Card';
    els.sendStripTheme.textContent = `${theme.name} Theme`;

    const defaultSubject = state.to
      ? `Merry Christmas, ${state.to}! A special Christmas card for you`
      : 'Merry Christmas! A special animated Christmas card for you';

    els.inputEmail.value = state.recipientEmail;
    els.inputSubject.value = state.emailSubject || defaultSubject;
    els.sendError.hidden = true;
    els.sentConfirmation.hidden = true;

    const isLocal = window.location.protocol === 'file:'
      || window.location.hostname === 'localhost'
      || window.location.hostname === '127.0.0.1';
    els.localHostWarning.hidden = !isLocal;

    els.btnNativeShare.hidden = typeof navigator.share !== 'function';

    showView('send');
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  function buildEmailBody(shareUrl) {
    const greeting = state.to ? `Merry Christmas, ${state.to}!` : 'Merry Christmas!';
    const signoff = state.from ? `Warmest holiday wishes,\n${state.from}` : 'Warmest holiday wishes!';
    return [
      greeting,
      '',
      'I created a special animated Christmas card just for you. Tap the link below to open your festive envelope and view it:',
      '',
      shareUrl,
      '',
      signoff
    ].join('\n');
  }

  function handleSendSubmit(event) {
    event.preventDefault();
    const email = els.inputEmail.value.trim();
    const subject = els.inputSubject.value.trim() || 'Merry Christmas! A special card for you';

    if (!isValidEmail(email)) {
      els.sendError.textContent = 'Please enter a valid email address (for example, name@example.com).';
      els.sendError.hidden = false;
      els.inputEmail.focus();
      return;
    }

    state.recipientEmail = email;
    state.emailSubject = subject;
    els.sendError.hidden = true;

    const shareUrl = buildShareableUrl();
    const body = buildEmailBody(shareUrl);
    const mailtoHref = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

    // Open iPad Mail app via clean anchor navigation
    const a = document.createElement('a');
    a.href = mailtoHref;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    // Reveal confirmation + alternative share tools
    els.sentStatusText.textContent = `Your iPad Mail app has been prepared for ${email}. Just tap Send in Mail to deliver your animated card!`;
    els.sentConfirmation.hidden = false;
    els.sentConfirmation.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  async function handleCopyLink() {
    const shareUrl = buildShareableUrl();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const temp = document.createElement('textarea');
        temp.value = shareUrl;
        temp.setAttribute('readonly', '');
        temp.style.position = 'fixed';
        temp.style.opacity = '0';
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
      }
      showToast('Card link copied! Ready to paste anywhere.');
    } catch (_err) {
      showToast('Could not copy automatically — please try Share.');
    }
  }

  async function handleNativeShare() {
    if (typeof navigator.share !== 'function') return;
    const shareUrl = buildShareableUrl();
    const title = state.to ? `Merry Christmas, ${state.to}!` : 'A Christmas Card for You';
    try {
      await navigator.share({
        title,
        text: 'I created a special animated Christmas card for you — tap to open!',
        url: shareUrl
      });
    } catch (_err) {
      // User dismissed share sheet; no error needed
    }
  }

  function resetForNewCard() {
    state.themeId = 'tree';
    state.to = '';
    state.from = '';
    state.message = '';
    state.recipientEmail = '';
    state.emailSubject = '';
    state.isRecipientMode = false;

    // Clear any ?c= parameter from the address bar cleanly
    if (window.location.search || window.location.hash) {
      try {
        window.history.replaceState({}, document.title, window.location.pathname);
      } catch (_err) {
        // Ignore on file:// origins
      }
    }

    updateSelectedThemeHighlight();
    showView('themes');
  }

  /* --------------------------------------------------------------------------
     Music Toggle Sync
     -------------------------------------------------------------------------- */
  function syncMusicButton(playing) {
    els.btnMusicToggle.setAttribute('aria-pressed', playing ? 'true' : 'false');
    els.musicIcon.textContent = playing ? '♫' : '♪';
    els.musicLabel.textContent = playing ? 'Music On' : 'Music Off';
  }

  /* --------------------------------------------------------------------------
     Wire Events & Initialize
     -------------------------------------------------------------------------- */
  function bindEvents() {
    els.btnStartCreate.addEventListener('click', () => {
      showView('themes');
    });

    // Declarative navigation actions
    document.querySelectorAll('[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.action;
        if (action === 'go-home') showView('home');
        else if (action === 'go-themes') showView('themes');
        else if (action === 'go-personalize') openPersonalizeView();
        else if (action === 'go-preview') openViewer(false);
        else if (action === 'go-send') openSendView();
      });
    });

    // Personalize inputs
    els.inputMessage.addEventListener('input', () => {
      updateCharCount();
      if (!els.personalizeError.hidden && els.inputMessage.value.trim()) {
        els.personalizeError.hidden = true;
      }
    });

    els.inspirationChips.addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      els.inputMessage.value = chip.dataset.preset || '';
      updateCharCount();
      els.personalizeError.hidden = true;
      els.inputMessage.focus();
    });

    els.btnDoneWriting.addEventListener('click', handleDoneWriting);

    // Ready -> Preview
    els.btnPreviewRecipient.addEventListener('click', () => openViewer(false));

    // Viewer controls
    els.envelopeBtn.addEventListener('click', triggerEnvelopeOpen);
    els.btnBannerMusicYes.addEventListener('click', (e) => {
      e.stopPropagation();
      if (window.HolidayMusicBox) {
        window.HolidayMusicBox.start();
      }
      hideEnvelopeMusicBanner('fast');
    });
    els.btnReplayEnvelope.addEventListener('click', replayEnvelope);
    els.btnProceedToSend.addEventListener('click', openSendView);
    els.btnCreateOwn.addEventListener('click', () => {
      resetForNewCard();
      showView('home');
    });

    els.btnMusicToggle.addEventListener('click', () => {
      if (window.HolidayMusicBox) {
        window.HolidayMusicBox.toggle();
      }
    });

    if (window.HolidayMusicBox) {
      window.HolidayMusicBox.onChange(syncMusicButton);
    }

    // Send form & share helpers
    els.sendForm.addEventListener('submit', handleSendSubmit);
    els.btnCopyLink.addEventListener('click', handleCopyLink);
    els.btnNativeShare.addEventListener('click', handleNativeShare);
    els.btnCreateAnother.addEventListener('click', resetForNewCard);
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  function init() {
    // Start festive falling snow & moving stars animation
    if (window.HolidayAtmosphere && els.canvas) {
      atmosphere = new window.HolidayAtmosphere(els.canvas);
      atmosphere.start();
    }

    if (window.CardinalCardScene && els.cardinalCanvas) {
      cardinalScene = new window.CardinalCardScene(els.cardinalCanvas);
    }

    renderThemesGrid();
    bindEvents();
    registerServiceWorker();

    // Check if opened via a shared recipient link (?c=...)
    const sharedCard = getCardFromUrl();
    if (sharedCard) {
      state.themeId = sharedCard.themeId;
      state.to = sharedCard.to;
      state.from = sharedCard.from;
      state.message = sharedCard.message;
      openViewer(true);
    } else {
      showView('home');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
