#!/usr/bin/env bash
# Diagnostic replay, not a successful full migration certification.
set -euo pipefail
container="${1:?Disposable PostgreSQL container required}"
[[ "$container" =~ ^[a-f0-9]{12,64}$ ]]
journal="drizzle/migrations/meta/_journal.json"
workdir="$(mktemp -d)"
trap 'rm -rf "$workdir"' EXIT
bun -e '
const journal = await Bun.file(process.argv[1]).json();
if (journal.dialect !== "postgresql" || !Array.isArray(journal.entries) || !journal.entries.length) throw new Error("Invalid migration journal");
const seen = new Set();
for (const [index, entry] of journal.entries.entries()) {
  if (entry.idx !== index || !/^[0-9]{4}_[a-zA-Z0-9_]+$/.test(entry.tag) || seen.has(entry.tag)) throw new Error("Invalid journal entry");
  seen.add(entry.tag);
  const file = "drizzle/migrations/" + entry.tag + ".sql";
  if (!(await Bun.file(file).exists()) || !(await Bun.file(file).text()).trim()) throw new Error("Missing or empty " + file);
  console.log(file);
}
' "$journal" > "$workdir/files"
echo "Migration files checked: $(wc -l < "$workdir/files")"
# Roles already exist in the disposable cluster from the legacy test.
docker exec "$container" createdb -U postgres journal_candidate
applied=0
while IFS= read -r file; do
  if docker exec -i "$container" psql -X -1 -v ON_ERROR_STOP=1 -U postgres -d journal_candidate < "$file" > "$workdir/log" 2>&1; then
    applied=$((applied+1))
    echo "Applied: $file"
  else
    cat "$workdir/log"
    echo "FULL JOURNAL REPLAY BLOCKED after $applied migrations: $file"
    # This diagnostic asserts the known missing pre-journal baseline, not compatibility.
    if [[ "$file" == "drizzle/migrations/0001_lock_public_logs_behind_functions.sql" ]] &&
      grep -q 'relation "public.daily_briefings" does not exist' "$workdir/log"; then
      echo "DIAGNOSTIC: required pre-journal daily_briefings schema is absent"
      exit 0
    fi
    exit 1
  fi
done < "$workdir/files"
echo "Full journal replay completed: $applied migrations (empty baseline only)"
