# Database Backup and Restore

This runbook covers the nightly production database backup and restore drill for **Kho Nhà**.

## Backup architecture

The [.github/workflows/backup.yml](../.github/workflows/backup.yml) workflow runs at 03:00 UTC daily and can also be started manually.

Each run creates three SQL dumps:

1. `roles.sql` contains database roles.
2. `schema.sql` contains database objects and schema definitions.
3. `data.sql` contains row data, including `auth` schema data, from the production database.

The dumps are packaged as `backup.tar.gz`, encrypted with `age`, and uploaded to Cloudflare R2. Only the encrypted archive leaves the GitHub Actions runner. Plaintext SQL and tar files are overwritten and securely removed after encryption.

The workflow keeps 30 daily archives. On the first day of each month, it also copies the encrypted archive to the monthly prefix. It retains 12 monthly archives.

```text
backups/daily/homestock-backup-YYYYMMDD-HHMMSS.tar.gz.age
backups/monthly/homestock-backup-YYYYMMDD-HHMMSS.tar.gz.age
```

This is a database backup. Binary item images in Supabase Storage are not backed up in v1.0. This follows the accepted [ADR 0036](adr/0036-backup-scope.md) shortcut: item photos can be retaken, so their loss is accepted until that scope is revisited.

## GitHub Actions secrets

Configure these repository or environment secrets before enabling the workflow:

| Secret | Purpose |
|---|---|
| `SUPABASE_DB_URL` | Direct Postgres connection URL for the database being dumped. Use the production database URL with least necessary access. |
| `AGE_PUBLIC_KEY` | Recipient public key used to encrypt the archive. It may be stored in GitHub Actions, but the private key must not. |
| `R2_BUCKET_NAME` | Cloudflare R2 bucket name. |
| `CF_ACCOUNT_ID` | Cloudflare account ID used to build the R2 S3 endpoint. |
| `AWS_ACCESS_KEY_ID` | R2 API token access key used by the AWS CLI. |
| `AWS_SECRET_ACCESS_KEY` | R2 API token secret used by the AWS CLI. |

Create an age recipient key outside the runner:

```bash
age-keygen -o key.txt
age-keygen -y key.txt
```

Store only the public recipient output in `AGE_PUBLIC_KEY`. Store `key.txt` as a private, access-controlled offline recovery key. Never commit it or add it to a GitHub Actions secret.

Create a scoped Cloudflare R2 API token with read/write access only to the backup bucket. Rotate both R2 and Supabase credentials if a workflow log or secret is exposed.

## Restore preparation

Restores must use an isolated database, not a live production database, unless the operator has explicitly authorized a disaster recovery replacement.

The restore environment requires:

- `psql`
- `age`
- The age private key
- A writable, isolated restore database
- A direct Postgres connection URL in `RESTORE_DB_URL`

## Disaster recovery and restore drill

### 1. Download the encrypted archive

Download the intended archive from R2, for example:

```bash
aws s3 cp \
  "s3://${R2_BUCKET_NAME}/backups/daily/homestock-backup-YYYYMMDD-HHMMSS.tar.gz.age" \
  ./homestock-backup-YYYYMMDD-HHMMSS.tar.gz.age \
  --endpoint-url "https://${CF_ACCOUNT_ID}.r2.cloudflarestorage.com"
```

Configure `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` in the restore shell only as environment variables or through a secure local credential provider.

### 2. Decrypt the archive

```bash
age -d -i key.txt -o backup.tar.gz homestock-backup-*.tar.gz.age
```

Verify the decrypted package and keep the private key outside the repository.

### 3. Extract the SQL dumps

```bash
tar -tzf backup.tar.gz
tar -xzf backup.tar.gz roles.sql schema.sql data.sql
```

Confirm that all three files are present before restoring:

```bash
test -s roles.sql
test -s schema.sql
test -s data.sql
```

### 4. Restore in order

Restore roles first, then schema, then data:

```bash
psql "$RESTORE_DB_URL" -f roles.sql
psql "$RESTORE_DB_URL" -f schema.sql
psql "$RESTORE_DB_URL" -f data.sql
```

For a full replacement restore, stop application traffic and reset/verify the target database according to the Supabase project procedure before restoring. Never restore directly into a database containing the live application until data loss is accepted and a rollback plan is ready.

### 5. Verify the restore

At minimum:

- Confirm the database accepts application connections.
- Confirm representative household and account records exist.
- Confirm row counts for core tables are consistent with the archived data.
- Sign in with a test account and verify an existing session or OTP flow.
- Verify foreign-key integrity.
- Verify stock and shopping records are readable.
- Confirm item photos are absent or known to be unrecoverable from v1.0 backups.
- Run the project's migrations/status checks appropriate for the restore target.
- Compare known row counts from the source before or after the restore drill.

Do not use the restore drill to test against live production credentials or user data.

## Quarterly restore drill

Run the restore drill once in M5 and then at least quarterly.

Before the drill:

- Select the latest daily or monthly encrypted archive.
- Confirm the age private key is available and the restore database is isolated.
- Record a source snapshot or expected row counts.
- Confirm no application traffic will be sent to the restore target.

After the drill:

- Decrypt and extract the archive successfully.
- Restore `roles.sql`, `schema.sql`, and `data.sql` in order.
- Confirm authentication and core table foreign keys.
- Confirm the expected row counts and representative records.
- Record the result, duration, operator, archive name, defects, and follow-up actions in the drill log below.
- Remove plaintext dumps and decrypted packages from the restore workstation after verification.

## Quarterly restore drill log

| Date | Operator | Archive | Restore target | Result | Login and account verification | Core row counts | Issues and follow-up |
|---|---|---|---|---|---|---|---|
| YYYY-MM-DD | Name or alias | `homestock-backup-YYYYMMDD-HHMMSS.tar.gz.age` | Isolated local or staging database | Pass or fail | Pass or fail | Pass or fail | Notes and ticket |
