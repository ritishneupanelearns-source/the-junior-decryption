#!/usr/bin/env bash
# Activates the project-local Node v22.23.5 environment in the current shell
# without modifying the global nvm default or other projects.
# Usage: source scripts/local-env.sh

PROJECT_NODE_VERSION="22.23.5"

if [ -s "${HOME}/.nvm/nvm.sh" ]; then
  # shellcheck disable=SC1091
  . "${HOME}/.nvm/nvm.sh"
  nvm use "${PROJECT_NODE_VERSION}"
else
  echo "nvm not found; ensure Node ${PROJECT_NODE_VERSION} is active for this project." >&2
  return 1 2>/dev/null || exit 1
fi
