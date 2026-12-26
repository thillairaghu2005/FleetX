export const FX_EASE_ENTER = [0.22, 1, 0.36, 1] as const;
export const FX_EASE_MOVE = [0.25, 1, 0.5, 1] as const;
export const FX_EASE_PRESS = [0.25, 0.46, 0.45, 0.94] as const;

export const FX_DUR = {
  button: 0.16,
  icon: 0.19,
  dropdown: 0.22,
  card: 0.24,
  toast: 0.26,
  number: 0.65,
  success: 0.52,
  reveal: 0.42,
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
