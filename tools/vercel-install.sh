#!/bin/sh
set -eu

mkdir -p "$HOME/.local/bin"

clang_major() {
  "$1" --version 2>/dev/null | sed -n 's/.*clang version \([0-9]*\).*/\1/p' | head -n1
}

find_clang16() {
  for cand in clang-19 clang-18 clang-17 clang-16 clang19 clang18 clang17 clang16 clang "$HOME/.local/llvm/bin/clang"; do
    if command -v "$cand" >/dev/null 2>&1 || [ -x "$cand" ]; then
      ver=$(clang_major "$cand" || echo 0)
      if [ -n "$ver" ] && [ "$ver" -ge 16 ] 2>/dev/null; then
        echo "$cand"
        return 0
      fi
    fi
  done
  return 1
}

if ! find_clang16 >/dev/null 2>&1; then
  if command -v dnf >/dev/null 2>&1; then
    dnf install -y clang18 lld || dnf install -y clang17 lld || dnf install -y clang16 lld || dnf install -y clang lld || true
  elif command -v apt-get >/dev/null 2>&1; then
    apt-get update && apt-get install -y clang lld || true
  fi
fi

if ! find_clang16 >/dev/null 2>&1; then
  echo "Installing portable LLVM 18.1.8 to $HOME/.local/llvm ..."
  mkdir -p "$HOME/.local/llvm"
  curl -fsSL "https://github.com/llvm/llvm-project/releases/download/llvmorg-18.1.8/clang+llvm-18.1.8-x86_64-linux-gnu-ubuntu-18.04.tar.xz" -o /tmp/llvm18.tar.xz
  tar -xJf /tmp/llvm18.tar.xz --strip-components=1 -C "$HOME/.local/llvm"
  rm -f /tmp/llvm18.tar.xz
fi

if [ ! -x "$HOME/.blood/bin/blood" ]; then
  curl -fsSL https://blood-lang.org/install.sh | sh
fi

export PATH="$HOME/.blood/bin:$HOME/.local/llvm/bin:$PATH"
blood --version
