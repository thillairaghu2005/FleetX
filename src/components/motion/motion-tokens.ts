export const FX_EASE_ENTER = [0.22, 1, 0.36, 1] as const;
export const FX_EASE_MOVE = [0.25, 1, 0.5, 1] as const;
export const FX_EASE_PRESS = [0.25, 0.46, 0.45, 0.94] as const;

export const FX_DUR = {
  quick: 0.15,
  base: 0.25,
  slow: 0.6,
  button: 0.15,
  icon: 0.15,
  dropdown: 0.25,
  dropdownOpen: 0.25,
  dropdownClose: 0.15,
  modalOpen: 0.25,
  modalClose: 0.15,
  card: 0.25,
  toast: 0.25,
  number: 0.6,
  success: 0.6,
  reveal: 0.25,
} as const;

export const FX_SPRING_TACTILE = {
  type: "spring" as const,
  stiffness: 420,
  damping: 32,
  mass: 0.8,
};

export const FX_SPRING_SOFT = {
  type: "spring" as const,
  stiffness: 280,
  damping: 26,
  mass: 0.9,
};
