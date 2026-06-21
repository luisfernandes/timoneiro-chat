# Timoneiro Chat — common developer commands.
# Run `make help` to see all available targets.

# Use bash with strict flags for recipe execution.
SHELL := bash
.SHELLFLAGS := -eu -o pipefail -c
.DEFAULT_GOAL := help

# Prefer npm; override with `make PKG=pnpm ...` or `make PKG=yarn ...`.
PKG ?= npm

.PHONY: help install dev build start lint format format-check typecheck check clean env

help: ## Show this help.
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) \
		| sort \
		| awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-14s\033[0m %s\n", $$1, $$2}'

install: ## Install dependencies.
	$(PKG) install

env: ## Create a local .env from the example if it does not exist.
	@if [ ! -f .env ]; then cp .env.example .env && echo "Created .env from .env.example — add your ANTHROPIC_API_KEY."; else echo ".env already exists."; fi

dev: ## Run the development server (http://localhost:3000).
	$(PKG) run dev

build: ## Create an optimized production build.
	$(PKG) run build

start: ## Start the production server (requires `make build` first).
	$(PKG) run start

lint: ## Lint the codebase with ESLint.
	$(PKG) run lint

format: ## Format all source files with Prettier.
	$(PKG) run format

format-check: ## Verify formatting without writing changes.
	$(PKG) run format:check

typecheck: ## Type-check the project without emitting output.
	$(PKG) run typecheck

check: lint typecheck format-check ## Run all static checks (lint + types + formatting).

clean: ## Remove build artifacts and caches.
	rm -rf .next out node_modules/.cache *.tsbuildinfo
