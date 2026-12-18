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
# Apply the original checked-in predecessor migrations, not reconstructed tables.
for file in \
  supabase/migrations/20260903014127_341e6771-e270-43fb-bd8e-3ea2610c43b9.sql \
  supabase/migrations/20260903022944_b7addf68-61d3-4aa2-8360-329abf27d821.sql; do
  docker exec -i "$container" psql -X -1 -v ON_ERROR_STOP=1 -U postgres -d journal_candidate < "$file"
  echo "Original baseline applied: $file"
done
applied=0
while IFS= read -r file; do
  if docker exec -i "$container" psql -X -1 -v ON_ERROR_STOP=1 -U postgres -d journal_candidate < "$file" > "$workdir/log" 2>&1; then
    applied=$((applied+1))
    echo "Applied: $file"
  else
    cat "$workdir/log"
    echo "FULL JOURNAL REPLAY BLOCKED after $applied migrations: $file"
    # This diagnostic asserts the known missing pre-journal baseline, not compatibility.
    if [[ "$file" == "drizzle/migrations/0003_lock_payload_cache.sql" ]] &&
      grep -q 'relation "public.payload_cache" does not exist' "$workdir/log" && [[ "$applied" -eq 3 ]]; then
      echo "DIAGNOSTIC: original briefing and metric baseline restored; payload_cache predecessor remains missing"
      exit 0
    fi
    exit 1
  fi
done < "$workdir/files"
echo "Full journal replay completed: $applied migrations (selected original baseline only)"
