#!/bin/sh
set -eu

export PATH="$HOME/.blood/bin:$HOME/.local/llvm/bin:$PATH"
export BLOOD_CPU=generic

for cand in clang-19 clang-18 clang-17 clang-16 clang19 clang18 clang17 clang16 "$HOME/.local/llvm/bin/clang" clang; do
  if command -v "$cand" >/dev/null 2>&1 || [ -x "$cand" ]; then
    ver=$("$cand" --version 2>/dev/null | sed -n 's/.*clang version \([0-9]*\).*/\1/p' | head -n1 || echo 0)
    if [ -n "$ver" ] && [ "$ver" -ge 16 ] 2>/dev/null; then
      export BLOOD_CC="$(command -v "$cand" || echo "$cand")"
      break
    fi
  fi
done

echo "Using Blood: $(blood --version)"
echo "Using BLOOD_CC: ${BLOOD_CC:-auto}"

blood pkg lock --frozen || blood pkg lock
blood check
blood test --engine vm --skip-tag native
blood build fleetx.main -o fleetx
./fleetx export-site -o dist
