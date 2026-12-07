#!/usr/bin/env bash
# Run only against the MySQL service container created for this CI job.
set -euo pipefail

if [[ "${GITHUB_ACTIONS:-}" != true || "${DB_NAME:-}" != altivelor_ci || ! "${1:-}" =~ ^[0-9a-f]{64}$ ]]; then
  echo "Recovery rehearsal requires the disposable CI MySQL service." >&2
  exit 1
fi

docker exec -i "$1" bash -se <<'MYSQL_SERVICE'
set -euo pipefail
test "$MYSQL_DATABASE" = altivelor_ci
export MYSQL_PWD="$MYSQL_ROOT_PASSWORD"
mysql --user=root <<'SQL'
CREATE DATABASE altivelor_restore;
CREATE TABLE altivelor_ci.recovery_probe (id INT PRIMARY KEY, payload VARBINARY(16) NOT NULL);
INSERT INTO altivelor_ci.recovery_probe VALUES (1, UNHEX('A17E000102FF'));
SQL

mysqldump --user=root --single-transaction --no-tablespaces --set-gtid-purged=OFF altivelor_ci |
  mysql --user=root altivelor_restore

payload="$(mysql --user=root --batch --skip-column-names altivelor_restore -e 'SELECT HEX(payload) FROM recovery_probe WHERE id = 1')"
test "$payload" = A17E000102FF
schema_counts="$(mysql --user=root --batch --skip-column-names -e "
  SELECT COUNT(*) FROM information_schema.tables
  WHERE table_schema IN ('altivelor_ci', 'altivelor_restore')
  GROUP BY table_schema ORDER BY table_schema")"
readarray -t counts <<< "$schema_counts"
test "${#counts[@]}" -eq 2
test "${counts[0]}" -gt 1
test "${counts[0]}" -eq "${counts[1]}"
echo 'MySQL backup restored into an isolated schema with matching table counts and intact binary data.'
MYSQL_SERVICE
