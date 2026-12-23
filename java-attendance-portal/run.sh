#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "${SCRIPT_DIR}"

if ! command -v java >/dev/null 2>&1; then
  echo "[ERROR] Java 21 runtime (java) is not installed or not on PATH." >&2
  exit 1
fi

if ! command -v mvn >/dev/null 2>&1; then
  echo "[ERROR] Apache Maven (mvn) is not installed or not on PATH." >&2
  exit 1
fi

CONFIG_PATH="${1:-config/attendance.properties}"
QUERY="${2:-}"
PAGE="${3:-1}"
PAGE_SIZE="${4:-25}"

echo "==> Running JUnit 5 test suite..."
mvn -B test

echo "==> Packaging executable JAR..."
mvn -B -DskipTests package

echo "==> Executing Student Attendance Portal..."
if [[ -n "${QUERY}" ]]; then
  java -jar target/student-attendance-portal-1.0.0.jar "${CONFIG_PATH}" "${QUERY}" "${PAGE}" "${PAGE_SIZE}"
else
  java -jar target/student-attendance-portal-1.0.0.jar "${CONFIG_PATH}"
fi
