import Phaser from 'phaser';

export interface VirtualTouchState {
  left: boolean;
  right: boolean;
  jump: boolean;
  throw: boolean;
  buddy: boolean;
  pause: boolean;
}

// Shared reactive touch state driven by the responsive HTML mobile arcade controls
export const virtualTouchState: VirtualTouchState = {
  left: false,
  right: false,
  jump: false,
  throw: false,
  buddy: false,
  pause: false,
};

export interface InputSnapshot {
  left: boolean;
  right: boolean;
  upJustPressed: boolean;
  jumpHeld: boolean;
  jumpJustPressed: boolean;
  throwJustPressed: boolean;
  buddyJustPressed: boolean;
  pauseJustPressed: boolean;
}

export function isDomModalOrControlFocused(): boolean {
  if (typeof document === 'undefined') return false;
  if (document.querySelector('dialog[open]')) return true;
  const active = document.activeElement;
  if (!active || active === document.body || active.id === 'game-root') return false;
  // Touch arcade pad buttons must never block Phaser input
  if (active.classList.contains('pad-btn')) return false;
  const tag = active.tagName;
  return tag === 'BUTTON' || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

export class InputManager {
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys: Record<string, Phaser.Input.Keyboard.Key> = {};
  private prevJump = false;
  private prevUp = false;
  private prevThrow = false;
  private prevBuddy = false;
  private prevPause = false;

  constructor(private scene: Phaser.Scene) {
    const kb = scene.input.keyboard;
    if (kb) {
      this.cursors = kb.createCursorKeys();
      this.keys = {
        A: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A, false),
        D: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D, false),
        W: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W, false),
        Z: kb.addKey(Phaser.Input.Keyboard.KeyCodes.Z, false),
        X: kb.addKey(Phaser.Input.Keyboard.KeyCodes.X, false),
        J: kb.addKey(Phaser.Input.Keyboard.KeyCodes.J, false),
        C: kb.addKey(Phaser.Input.Keyboard.KeyCodes.C, false),
        E: kb.addKey(Phaser.Input.Keyboard.KeyCodes.E, false),
        K: kb.addKey(Phaser.Input.Keyboard.KeyCodes.K, false),
        P: kb.addKey(Phaser.Input.Keyboard.KeyCodes.P, false),
        ESC: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC, false),
        SHIFT: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT, false),
      };
    }
  }

  private pollGamepad(): {
    left: boolean;
    right: boolean;
    jump: boolean;
    throwBtn: boolean;
    buddy: boolean;
    pause: boolean;
  } {
    const empty = { left: false, right: false, jump: false, throwBtn: false, buddy: false, pause: false };
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return empty;
    const pads = navigator.getGamepads();
    for (const pad of pads) {
      if (!pad || !pad.connected) continue;
      const axisX = pad.axes[0] ?? 0;
      return {
        left: axisX < -0.35 || Boolean(pad.buttons[14]?.pressed),
        right: axisX > 0.35 || Boolean(pad.buttons[15]?.pressed),
        jump: Boolean(pad.buttons[0]?.pressed || pad.buttons[12]?.pressed),
        throwBtn: Boolean(pad.buttons[2]?.pressed || pad.buttons[1]?.pressed),
        buddy: Boolean(pad.buttons[3]?.pressed || pad.buttons[5]?.pressed),
        pause: Boolean(pad.buttons[9]?.pressed),
      };
    }
    return empty;
  }

  poll(): InputSnapshot {
    if (isDomModalOrControlFocused()) {
      return {
        left: false,
        right: false,
        upJustPressed: false,
        jumpHeld: false,
        jumpJustPressed: false,
        throwJustPressed: false,
        buddyJustPressed: false,
        pauseJustPressed: false,
      };
    }

    const gp = this.pollGamepad();

    const left =
      Boolean(this.cursors?.left?.isDown) ||
      Boolean(this.keys.A?.isDown) ||
      gp.left ||
      virtualTouchState.left;

    const right =
      Boolean(this.cursors?.right?.isDown) ||
      Boolean(this.keys.D?.isDown) ||
      gp.right ||
      virtualTouchState.right;

    const upHeld =
      Boolean(this.cursors?.up?.isDown) ||
      Boolean(this.keys.W?.isDown) ||
      Boolean(this.keys.E?.isDown);

    const jumpHeld =
      Boolean(this.cursors?.up?.isDown) ||
      Boolean(this.cursors?.space?.isDown) ||
      Boolean(this.keys.W?.isDown) ||
      Boolean(this.keys.Z?.isDown) ||
      gp.jump ||
      virtualTouchState.jump;

    const throwHeld =
      Boolean(this.keys.X?.isDown) ||
      Boolean(this.keys.J?.isDown) ||
      Boolean(this.keys.SHIFT?.isDown) ||
      gp.throwBtn ||
      virtualTouchState.throw;

    const buddyHeld =
      Boolean(this.keys.C?.isDown) ||
      Boolean(this.keys.E?.isDown) ||
      Boolean(this.keys.K?.isDown) ||
      gp.buddy ||
      virtualTouchState.buddy;

    const pauseHeld =
      Boolean(this.keys.P?.isDown) ||
      gp.pause ||
      virtualTouchState.pause;

    const snapshot: InputSnapshot = {
      left,
      right,
      upJustPressed: upHeld && !this.prevUp,
      jumpHeld,
      jumpJustPressed: jumpHeld && !this.prevJump,
      throwJustPressed: throwHeld && !this.prevThrow,
      buddyJustPressed: buddyHeld && !this.prevBuddy,
      pauseJustPressed: pauseHeld && !this.prevPause,
    };

    this.prevUp = upHeld;
    this.prevJump = jumpHeld;
    this.prevThrow = throwHeld;
    this.prevBuddy = buddyHeld;
    this.prevPause = pauseHeld;

    // Suppress Phaser scene unused warning when referenced externally
    void this.scene;

    return snapshot;
  }
}
