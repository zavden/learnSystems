import { Vim } from '@replit/codemirror-vim';

let installed = false;
let shadowText = '';

function normalize(value) {
  return typeof value === 'string' ? value : String(value ?? '');
}

async function writeToSystem(text) {
  shadowText = normalize(text);
  try {
    await navigator.clipboard.writeText(shadowText);
  } catch { /* clipboard API may be unavailable */ }
}

async function readFromSystem() {
  try {
    const text = normalize(await navigator.clipboard.readText());
    shadowText = text;
    return text;
  } catch {
    return shadowText;
  }
}

/**
 * Patch Vim's RegisterController so that every yank/delete/change
 * syncs to the system clipboard via the `+` register.
 */
export function installClipboardBridge() {
  if (installed) return;
  if (typeof Vim.getRegisterController !== 'function') return;

  const controller = Vim.getRegisterController();
  if (!controller?.pushText || !controller?.getRegister) return;

  const origPushText = controller.pushText.bind(controller);
  const origGetRegister = controller.getRegister.bind(controller);
  const origUnnamedSet = controller.unnamedRegister?.setText?.bind(controller.unnamedRegister);

  if (typeof origUnnamedSet === 'function') {
    controller.unnamedRegister.setText = function (text, linewise, blockwise) {
      origUnnamedSet(text, linewise, blockwise);

      const normalized = normalize(text);
      shadowText = normalized;

      const plusReg = origGetRegister('+');
      if (plusReg && plusReg !== this && typeof plusReg.setText === 'function') {
        plusReg.setText(normalized, Boolean(linewise), Boolean(blockwise));
      }

      void writeToSystem(normalized);
    };
  }

  controller.pushText = function (registerName, operator, text, linewise, blockwise) {
    const result = origPushText(registerName, operator, text, linewise, blockwise);
    if (registerName !== '_') {
      void writeToSystem(normalize(text));
    }
    return result;
  };

  controller.getRegister = function (name) {
    if (!this.isValidRegister(name)) {
      return origGetRegister('+');
    }
    return origGetRegister(name);
  };

  installed = true;
}

/**
 * Sync system clipboard into Vim's `+` and unnamed registers.
 * Call this on editor focus to pick up external clipboard changes.
 */
export async function syncClipboardToVim() {
  if (typeof Vim.getRegisterController !== 'function') return;
  const controller = Vim.getRegisterController();
  if (!controller) return;

  const text = await readFromSystem();

  const plusReg = controller.getRegister('+');
  if (plusReg?.setText) plusReg.setText(text, false, false);
  if (controller.unnamedRegister?.setText) {
    controller.unnamedRegister.setText(text, false, false);
  }
}
