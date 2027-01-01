import '@fontsource/press-start-2p';
import Phaser from 'phaser';
import './styles/main.css';
import { soundEngine } from './audio/SoundEngine';
import { virtualTouchState, type VirtualTouchState } from './input/InputManager';
import { HD_VIEW_HEIGHT, HD_VIEW_WIDTH } from './levels/hdTransform';
import { SAMPLE_CUSTOM_LEVEL } from './levels/registry';
import { parseLevelJson } from './levels/schema';
import { BootScene } from './scenes/BootScene';
import { GameScene } from './scenes/GameScene';
import { HudScene } from './scenes/HudScene';
import { LevelClearScene } from './scenes/LevelClearScene';
import { RoadTripMapScene } from './scenes/RoadTripMapScene';
import { ServoShopScene } from './scenes/ServoShopScene';
import { TitleScene } from './scenes/TitleScene';
import { saveManager } from './state/SaveManager';

// Boot Phaser 3 in Native 1280x720 HD Widescreen (16-bit Sega Arcade Quality!)
const phaserConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-root',
  width: HD_VIEW_WIDTH,
  height: HD_VIEW_HEIGHT,
  backgroundColor: '#07111e',
  pixelArt: true,
  antialias: false,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 1540 },
      debug: false,
    },
  },
  scene: [
    BootScene,
    TitleScene,
    RoadTripMapScene,
    ServoShopScene,
    GameScene,
    HudScene,
    LevelClearScene,
  ],
};

new Phaser.Game(phaserConfig);

// --- Modern Web Guidance: Safari fallback for <dialog closedby="any"> ---
function attachDialogLightDismissFallback(): void {
  if ('closedBy' in HTMLDialogElement.prototype) return;

  const isOutside = (e: PointerEvent, dialog: HTMLDialogElement): boolean => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  for (const dialog of document.querySelectorAll<HTMLDialogElement>('dialog[closedby="any"]')) {
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => {
      pressedOutside = isOutside(e, dialog);
    });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && isOutside(e, dialog)) {
        dialog.close();
      }
    });
  }
}

function wireToolbarAndDialogs(): void {
  attachDialogLightDismissFallback();

  const initialSave = saveManager.getData();
  const gameRoot = document.getElementById('game-root');
  const crtFrame = document.getElementById('crt-frame');
  const btnMute = document.getElementById('btn-mute') as HTMLButtonElement | null;
  const btnCrt = document.getElementById('btn-crt') as HTMLButtonElement | null;
  const btnTouchToggle = document.getElementById('btn-touch-toggle') as HTMLButtonElement | null;
  const btnCustomLevel = document.getElementById('btn-custom-level');
  const btnControls = document.getElementById('btn-controls');

  // Clicking or tapping the game canvas moves DOM focus off toolbar buttons so Enter/Space drive the game
  gameRoot?.addEventListener('pointerdown', () => {
    gameRoot.focus({ preventScroll: true });
  });

  const customDialog = document.getElementById('custom-level-dialog') as HTMLDialogElement | null;
  const controlsDialog = document.getElementById('controls-dialog') as HTMLDialogElement | null;

  const syncToolbarUi = (): void => {
    const settings = saveManager.getData().settings;
    if (btnMute) {
      btnMute.textContent = settings.muted ? 'Sound: OFF' : 'Sound: ON';
      btnMute.setAttribute('aria-pressed', String(!settings.muted));
    }
    if (btnCrt && crtFrame) {
      btnCrt.textContent = settings.crtEnabled ? 'CRT: ON' : 'CRT: OFF';
      btnCrt.setAttribute('aria-pressed', String(settings.crtEnabled));
      crtFrame.classList.toggle('is-crt', settings.crtEnabled);
    }
    if (btnTouchToggle) {
      btnTouchToggle.setAttribute('aria-pressed', String(settings.forceTouchControls));
      document.body.classList.toggle('force-touch', settings.forceTouchControls);
    }
  };

  soundEngine.setSettings(
    initialSave.settings.muted,
    initialSave.settings.musicVolume,
    initialSave.settings.sfxVolume,
  );
  syncToolbarUi();

  btnMute?.addEventListener('click', (e) => {
    soundEngine.unlock();
    const cur = saveManager.getData().settings.muted;
    saveManager.updateSettings({ muted: !cur });
    soundEngine.setSettings(!cur);
    syncToolbarUi();
    if (e.detail > 0) gameRoot?.focus({ preventScroll: true });
  });

  btnCrt?.addEventListener('click', (e) => {
    const cur = saveManager.getData().settings.crtEnabled;
    saveManager.updateSettings({ crtEnabled: !cur });
    syncToolbarUi();
    if (e.detail > 0) gameRoot?.focus({ preventScroll: true });
  });

  btnTouchToggle?.addEventListener('click', (e) => {
    const cur = saveManager.getData().settings.forceTouchControls;
    saveManager.updateSettings({ forceTouchControls: !cur });
    syncToolbarUi();
    if (e.detail > 0) gameRoot?.focus({ preventScroll: true });
  });

  // Reset dialog.returnValue on close per Modern Web Guidance
  for (const dlg of [customDialog, controlsDialog]) {
    dlg?.addEventListener('close', () => {
      dlg.returnValue = '';
    });
  }

  // Controls modal
  const openControls = () => controlsDialog?.showModal();
  btnControls?.addEventListener('click', openControls);
  window.addEventListener('wonder-mate:open-controls', openControls);

  // Custom Level JSON Loader modal
  const textarea = document.getElementById('textarea-level-json') as HTMLTextAreaElement | null;
  const feedback = document.getElementById('custom-level-feedback');
  const savedList = document.getElementById('saved-custom-list');
  const fileInput = document.getElementById('input-level-file') as HTMLInputElement | null;

  const setFeedback = (msg: string, isError = false): void => {
    if (!feedback) return;
    feedback.textContent = msg;
    feedback.classList.toggle('is-error', isError);
  };

  const renderSavedCustomList = (): void => {
    if (!savedList) return;
    savedList.innerHTML = '';
    const customLevels = saveManager.loadCustomLevels();
    if (customLevels.length === 0) {
      const li = document.createElement('li');
      li.className = 'saved-custom-item';
      li.textContent = 'No custom levels saved yet. Load the Perth Level 7 template above to try one!';
      savedList.appendChild(li);
      return;
    }

    for (const lvl of customLevels) {
      const li = document.createElement('li');
      li.className = 'saved-custom-item';

      const info = document.createElement('span');
      info.textContent = `#${lvl.order} ${lvl.name} (${lvl.region})`;

      const actions = document.createElement('div');
      actions.className = 'saved-custom-actions';

      const playBtn = document.createElement('button');
      playBtn.type = 'button';
      playBtn.className = 'tool-btn tool-btn--gold';
      playBtn.textContent = 'Play';
      playBtn.addEventListener('click', () => {
        customDialog?.close();
        window.dispatchEvent(
          new CustomEvent('wonder-mate:custom-levels-updated', {
            detail: { levelId: lvl.id, playNow: true },
          }),
        );
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'tool-btn';
      delBtn.textContent = 'Remove';
      delBtn.addEventListener('click', () => {
        saveManager.deleteCustomLevel(lvl.id);
        renderSavedCustomList();
        window.dispatchEvent(new CustomEvent('wonder-mate:custom-levels-updated', { detail: {} }));
      });

      actions.append(playBtn, delBtn);
      li.append(info, actions);
      savedList.appendChild(li);
    }
  };

  const openCustomLoader = () => {
    setFeedback('');
    renderSavedCustomList();
    customDialog?.showModal();
  };

  btnCustomLevel?.addEventListener('click', openCustomLoader);
  window.addEventListener('wonder-mate:open-custom-loader', openCustomLoader);

  document.getElementById('btn-load-perth')?.addEventListener('click', () => {
    if (!textarea) return;
    textarea.value = JSON.stringify(SAMPLE_CUSTOM_LEVEL, null, 2);
    setFeedback('Loaded Perth & Rottnest (Level 7 Template)! Click Validate & Play Now to try it.');
  });

  document.getElementById('btn-download-template')?.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(SAMPLE_CUSTOM_LEVEL, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'wonder-mate-level-07-perth.json';
    a.click();
    URL.revokeObjectURL(url);
    setFeedback('Downloaded wonder-mate-level-07-perth.json template!');
  });

  fileInput?.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    if (!file || !textarea) return;
    const text = await file.text();
    textarea.value = text;
    setFeedback(`Loaded file "${file.name}". Ready to validate!`);
  });

  const handleValidateAndCommit = (playNow: boolean): void => {
    if (!textarea || !textarea.value.trim()) {
      setFeedback('Paste level JSON or load the Perth template first.', true);
      return;
    }
    const parsed = parseLevelJson(textarea.value);
    if (!parsed.ok) {
      setFeedback(`Validation failed: ${parsed.errors.slice(0, 3).join(' | ')}`, true);
      return;
    }
    saveManager.saveCustomLevel(parsed.level);
    renderSavedCustomList();
    setFeedback(`Ripper! "${parsed.level.name}" validated and added to the Australia Map.`);

    window.dispatchEvent(
      new CustomEvent('wonder-mate:custom-levels-updated', {
        detail: { levelId: parsed.level.id, playNow },
      }),
    );

    if (playNow) {
      customDialog?.close();
    }
  };

  document
    .getElementById('btn-validate-save')
    ?.addEventListener('click', () => handleValidateAndCommit(false));
  document
    .getElementById('btn-validate-play')
    ?.addEventListener('click', () => handleValidateAndCommit(true));

  // Wire multi-touch mobile arcade buttons cleanly
  const touchButtons = document.querySelectorAll<HTMLButtonElement>('[data-touch]');
  for (const btn of touchButtons) {
    const key = btn.dataset.touch as keyof VirtualTouchState;
    const setPressed = (active: boolean) => {
      virtualTouchState[key] = active;
      btn.classList.toggle('is-active', active);
      if (active) soundEngine.unlock();
    };

    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      btn.setPointerCapture(e.pointerId);
      setPressed(true);
    });
    btn.addEventListener('pointerup', () => {
      setPressed(false);
      btn.blur();
      gameRoot?.focus({ preventScroll: true });
    });
    btn.addEventListener('pointercancel', () => setPressed(false));
    btn.addEventListener('lostpointercapture', () => setPressed(false));
  }
}

wireToolbarAndDialogs();
