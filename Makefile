.PHONY: default dev build start lint stress install clean

# Default: start dev server
.DEFAULT_GOAL := dev

dev:
	@PORT=25762 npm run dev

build:
	@npm run build

start:
	@PORT=25762 npm run start

lint:
	@npm run lint

stress:
	@node stress_test.js

install:
	@npm install

clean:
	@rm -rf .next tsconfig.tsbuildinfo /tmp/stress_test_log.txt /tmp/stress_screenshots /tmp/stress_test_stdout.log
	@echo "Cleaned build artifacts and stress test logs."
