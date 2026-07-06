// Places the keyboard just inside the monitor's projected left edge in the home camera view.
export const KEYBOARD_RIGHT_SHIFT = 0.35
const MOUSE_SEPARATION_SHIFT = 0.16

export const KEYBOARD_PLACEMENT = {
  position: [-0.72 + KEYBOARD_RIGHT_SHIFT, 0.628, 1.09],
  rotation: [0.12, 0, 0],
}

// Keep the mouse/pad clear of the keyboard so a narrow band of desktop remains visible.
export const MOUSE_PLACEMENT = {
  position: [1.56 + KEYBOARD_RIGHT_SHIFT / 2 + MOUSE_SEPARATION_SHIFT, 0.578, 1.06],
  rotation: [0, Math.PI - 0.1, 0],
}
