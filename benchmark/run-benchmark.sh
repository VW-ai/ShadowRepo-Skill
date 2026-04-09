#!/bin/bash
# ShadowRepo-MCP Benchmark Runner
#
# Usage: ./run-benchmark.sh /path/to/target-repo [benchmark-name]
#
# Prerequisites:
#   1. cd /path/to/ShadowRepo-MCP && pnpm build
#   2. claude CLI available in PATH
#
set -euo pipefail

TARGET_REPO="${1:?Usage: ./run-benchmark.sh /path/to/target-repo [benchmark-name]}"
TARGET_REPO="$(cd "$TARGET_REPO" && pwd)"
BENCHMARK_NAME="${2:-$(basename "$TARGET_REPO")-$(date +%Y%m%d-%H%M%S)}"

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
SERVER_JS="$PROJECT_DIR/dist/server.js"
RESULTS_DIR="$SCRIPT_DIR/results/$BENCHMARK_NAME"
DB_PATH="$RESULTS_DIR/specs.db"

echo "=========================================="
echo "ShadowRepo-MCP Benchmark"
echo "=========================================="
echo "Target repo:  $TARGET_REPO"
echo "Benchmark:    $BENCHMARK_NAME"
echo "MCP server:   $SERVER_JS"
echo "Results dir:  $RESULTS_DIR"
echo ""

# Check prerequisites
if ! command -v claude &> /dev/null; then
  echo "ERROR: 'claude' CLI not found in PATH"
  exit 1
fi

if [ ! -f "$SERVER_JS" ]; then
  echo "Building MCP server..."
  cd "$PROJECT_DIR" && pnpm build
fi

# Prepare results directory
mkdir -p "$RESULTS_DIR"

# Backup existing CLAUDE.md if present
if [ -f "$TARGET_REPO/CLAUDE.md" ]; then
  cp "$TARGET_REPO/CLAUDE.md" "$TARGET_REPO/CLAUDE.md.bak"
  echo "Backed up existing CLAUDE.md -> CLAUDE.md.bak"
fi

# Inject distillation template
cp "$SCRIPT_DIR/CLAUDE.md.template" "$TARGET_REPO/CLAUDE.md"

# Write MCP config
MCP_CONFIG=$(mktemp /tmp/shadowrepo-benchmark-XXXXXXXXXXXX.json)
cat > "$MCP_CONFIG" <<EOF
{
  "mcpServers": {
    "shadowrepo": {
      "command": "node",
      "args": ["$SERVER_JS", "$TARGET_REPO", "$DB_PATH"]
    }
  }
}
EOF

PROMPT="Scan this repository and extract all semantic knowledge using the shadowrepo MCP tools. Follow the distillation process in CLAUDE.md. Work systematically feature by feature. After extraction, run a coverage check and fill gaps. Report final stats when done."

echo "Starting Claude Code with MCP server..."
echo "=========================================="

START_TIME=$(date +%s)

cd "$TARGET_REPO" && claude -p \
  --mcp-config "$MCP_CONFIG" \
  --permission-mode bypassPermissions \
  "$PROMPT" 2>&1 | tee "$RESULTS_DIR/claude-output.log"

END_TIME=$(date +%s)
ELAPSED=$((END_TIME - START_TIME))

# Cleanup
rm -f "$MCP_CONFIG"

# Restore CLAUDE.md
if [ -f "$TARGET_REPO/CLAUDE.md.bak" ]; then
  mv "$TARGET_REPO/CLAUDE.md.bak" "$TARGET_REPO/CLAUDE.md"
  echo "Restored original CLAUDE.md"
else
  rm -f "$TARGET_REPO/CLAUDE.md"
fi

# Extract stats from SQLite
echo ""
echo "=========================================="
echo "Benchmark complete in ${ELAPSED}s"
echo "=========================================="
echo ""

if [ -f "$DB_PATH" ]; then
  echo "--- Stats ---"
  echo "Specs:    $(sqlite3 "$DB_PATH" 'SELECT COUNT(*) FROM specs;' 2>/dev/null || echo 'N/A')"
  echo "Features: $(sqlite3 "$DB_PATH" 'SELECT COUNT(*) FROM features;' 2>/dev/null || echo 'N/A')"

  TOTAL_FILES=$(find "$TARGET_REPO/src" -name "*.ts" -not -path "*/node_modules/*" 2>/dev/null | wc -l | tr -d ' ')
  COVERED=$(sqlite3 "$DB_PATH" 'SELECT COUNT(DISTINCT file_path) FROM spec_files;' 2>/dev/null || echo '0')
  echo "Coverage: $COVERED / $TOTAL_FILES files"

  echo ""
  echo "Spec types:"
  sqlite3 "$DB_PATH" 'SELECT type, COUNT(*) FROM specs GROUP BY type ORDER BY COUNT(*) DESC;' 2>/dev/null || echo 'N/A'

  echo ""
  echo "Duration: ${ELAPSED}s"

  # Save summary
  cat > "$RESULTS_DIR/summary.json" <<SUMMARY
{
  "benchmark": "$BENCHMARK_NAME",
  "target": "$TARGET_REPO",
  "duration_seconds": $ELAPSED,
  "timestamp": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "total_source_files": $TOTAL_FILES,
  "covered_files": $COVERED,
  "specs": $(sqlite3 "$DB_PATH" 'SELECT COUNT(*) FROM specs;' 2>/dev/null || echo 0),
  "features": $(sqlite3 "$DB_PATH" 'SELECT COUNT(*) FROM features;' 2>/dev/null || echo 0)
}
SUMMARY

  echo "Summary saved to: $RESULTS_DIR/summary.json"
else
  echo "WARNING: Database not found at $DB_PATH"
fi

echo "Full results in: $RESULTS_DIR"
