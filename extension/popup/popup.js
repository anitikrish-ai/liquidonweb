const DEFAULT_CONFIG = {
  enabled: true,
  blur: 18,
  transparency: 62,
  tint: 'neutral',
  saturation: 175,
  highlights: 68,
  borders: 55,
  shadows: 48,
  cornerRadius: 16,
  animation: 'smooth',
  theme: 'auto',
  detectionMode: 'auto',
  lowPowerMode: false,
  excludedHosts: [],
  siteOverrides: {},
};

let config = { ...DEFAULT_CONFIG };
let activeHost = '';
let pickerActive = false;

const $ = (id) => document.getElementById(id);

function setFeedback(text) {
  const el = $('popup-feedback');
  if (el) el.textContent = text;
}

function syncUI() {
  $('toggle-enabled').checked = Boolean(config.enabled);
  $('ctrl-blur').value = String(config.blur);
  $('val-blur').textContent = `${config.blur}px`;
  $('ctrl-transparency').value = String(config.transparency);
  $('val-transparency').textContent = `${config.transparency}%`;
  $('ctrl-saturation').value = String(config.saturation);
  $('val-saturation').textContent = `${config.saturation}%`;
  $('ctrl-highlights').value = String(config.highlights);
  $('val-highlights').textContent = `${config.highlights}%`;
  $('ctrl-borders').value = String(config.borders);
  $('val-borders').textContent = `${config.borders}%`;
  $('ctrl-shadows').value = String(config.shadows);
  $('val-shadows').textContent = `${config.shadows}%`;
  $('ctrl-radius').value = String(config.cornerRadius);
  $('val-radius').textContent = `${config.cornerRadius}px`;
  $('ctrl-tint').value = config.tint;
  $('ctrl-animation').value = config.animation;

  document.querySelectorAll('[data-detection]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.detection === config.detectionMode);
  });
  document.querySelectorAll('[data-theme]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.theme === config.theme);
  });

  const excluded = activeHost && (config.excludedHosts || []).includes(activeHost);
  $('btn-exclude-site').textContent = excluded ? 'Include this website' : 'Exclude this website';
}

async function saveAndApplyCurrent() {
  await chrome.storage.local.set({ lgConfig: config });
  const res = await chrome.runtime.sendMessage({ type: 'APPLY_CURRENT_TAB', config });
  if (res?.skipped) {
    setFeedback('Restricted page');
  } else if (res?.excluded) {
    setFeedback('Site excluded');
  } else if (res?.ok) {
    setFeedback(`Applied (${res.applied || 0} surfaces)`);
  }
}

async function init() {
  const stored = await chrome.storage.local.get('lgConfig');
  config = { ...DEFAULT_CONFIG, ...(stored.lgConfig || {}) };

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.url) {
    try {
      activeHost = new URL(tab.url).hostname.toLowerCase();
      $('site-host').textContent = activeHost || 'Browser page';
    } catch {
      $('site-host').textContent = 'Browser page';
    }
  }

  syncUI();

  $('toggle-enabled').addEventListener('change', (e) => {
    config.enabled = e.target.checked;
    saveAndApplyCurrent();
  });

  $('btn-apply-current').addEventListener('click', () => {
    config.enabled = true;
    syncUI();
    saveAndApplyCurrent();
  });

  $('btn-apply-all').addEventListener('click', async () => {
    config.enabled = true;
    syncUI();
    const res = await chrome.runtime.sendMessage({ type: 'APPLY_ALL_TABS', config });
    setFeedback(`Updated ${res?.applied || 0} tabs (${res?.skipped || 0} skipped)`);
  });

  $('btn-restore').addEventListener('click', async () => {
    const res = await chrome.runtime.sendMessage({ type: 'RESTORE_CURRENT_TAB' });
    setFeedback(res?.ok ? 'Original restored' : 'Nothing to restore');
  });

  $('btn-picker').addEventListener('click', async () => {
    pickerActive = !pickerActive;
    config.detectionMode = 'manual';
    syncUI();
    const res = await chrome.runtime.sendMessage({
      type: 'TOGGLE_PICKER',
      active: pickerActive,
      config,
    });
    setFeedback(res?.ok ? (pickerActive ? 'Click page elements' : 'Picker off') : 'Restricted page');
  });

  document.querySelectorAll('[data-detection]').forEach((btn) => {
    btn.addEventListener('click', () => {
      config.detectionMode = btn.dataset.detection;
      syncUI();
      saveAndApplyCurrent();
    });
  });

  document.querySelectorAll('[data-theme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      config.theme = btn.dataset.theme;
      syncUI();
      saveAndApplyCurrent();
    });
  });

  const bindRange = (id, key, suffix) => {
    $(id).addEventListener('input', (e) => {
      config[key] = Number(e.target.value);
      $(id.replace('ctrl-', 'val-')).textContent = `${config[key]}${suffix}`;
      saveAndApplyCurrent();
    });
  };

  bindRange('ctrl-blur', 'blur', 'px');
  bindRange('ctrl-transparency', 'transparency', '%');
  bindRange('ctrl-saturation', 'saturation', '%');
  bindRange('ctrl-highlights', 'highlights', '%');
  bindRange('ctrl-borders', 'borders', '%');
  bindRange('ctrl-shadows', 'shadows', '%');
  bindRange('ctrl-radius', 'cornerRadius', 'px');

  $('ctrl-tint').addEventListener('change', (e) => {
    config.tint = e.target.value;
    saveAndApplyCurrent();
  });

  $('ctrl-animation').addEventListener('change', (e) => {
    config.animation = e.target.value;
    saveAndApplyCurrent();
  });

  $('btn-exclude-site').addEventListener('click', () => {
    if (!activeHost) return;
    const set = new Set(config.excludedHosts || []);
    if (set.has(activeHost)) set.delete(activeHost);
    else set.add(activeHost);
    config.excludedHosts = Array.from(set);
    syncUI();
    saveAndApplyCurrent();
  });
}

init();
