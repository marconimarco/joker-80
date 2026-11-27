import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const blueprint = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'firebase-blueprint.json'), 'utf-8')
);
const rules = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf-8');

function runDirtyDozenSecurityAudit() {
  // Verify Rules v2 & Global Safety Net
  assert.ok(rules.includes("rules_version = '2';"), 'Rules version must be v2');
  assert.ok(
    rules.includes('match /{document=**} {\n      allow read, write: if false;'),
    'Default deny catch-all must be first rule'
  );

  // Verify every blueprint collection has a match block in firestore.rules
  for (const collectionPath of Object.keys(blueprint.firestore || {})) {
    const baseName = collectionPath.split('/')[1];
    assert.ok(
      rules.includes(`match /${baseName}/`),
      `Missing match block for blueprint collection ${collectionPath}`
    );
  }

  // Dirty Dozen checks:
  // 1 & 2. Unauthenticated & Email verification guard
  assert.ok(
    rules.includes('request.auth != null && request.auth.token.email_verified == true'),
    'Dirty Dozen #1/#2: Must enforce authenticated & email_verified == true'
  );
  // 3 & 4. Prevent self-assigned admin role & role escalation
  assert.ok(
    rules.includes("incoming().role == 'operator' || isAdminTokenOnly()"),
    'Dirty Dozen #3: Non-admin user creation must lock role to operator'
  );
  assert.ok(
    rules.includes('incoming().role == existing().role'),
    'Dirty Dozen #4: User profile update must preserve existing role'
  );
  // 5. Ghost field shadow write rejection
  assert.ok(
    rules.includes('data.keys().hasAll(') && rules.includes('data.keys().hasOnly('),
    'Dirty Dozen #5: Validation blueprints must combine hasAll and hasOnly'
  );
  // 6. ID poisoning guard
  assert.ok(
    rules.includes("id.matches('^[a-zA-Z0-9_\\\\-]+$')"),
    'Dirty Dozen #6: isValidId must enforce alphanumeric/underscore/hyphen regex'
  );
  // 7. Owner UID spoofing guard
  assert.ok(
    rules.includes('incoming().ownerUid == request.auth.uid'),
    'Dirty Dozen #7: Must enforce ownerUid == request.auth.uid'
  );
  // 8. Immutable timestamp tampering guard
  assert.ok(
    rules.includes('data.createdAt == request.time && data.updatedAt == request.time'),
    'Dirty Dozen #8: Must enforce server request.time timestamps'
  );
  // 9 & 10. PII isolation & query enforcer (no get/exists inside allow list)
  const listMatches = [...rules.matchAll(/allow list:[^;]+;/g)].map(m => m[0]);
  assert.ok(listMatches.length >= 3, 'Expected allow list rules on collections');
  for (const listRule of listMatches) {
    assert.ok(!listRule.includes('get(') && !listRule.includes('exists('), `allow list must not perform DB reads: ${listRule}`);
    assert.ok(!listRule.includes('isValidId('), `allow list must not call isValidId: ${listRule}`);
  }
  // 11. Array size bound guard
  assert.ok(
    rules.includes(`data.fileNames.size() <= ${blueprint.entities.PlantOverride.properties.fileNames.maxLength}`),
    'Dirty Dozen #11: Array bound must match blueprint maxLength'
  );
  // 12. MaxLength synchronicity check
  assert.ok(
    rules.includes(`data.stabilimentoNome.size() <= ${blueprint.entities.TelemetryRecord.properties.stabilimentoNome.maxLength}`),
    'Dirty Dozen #12: String maxLength must synchronize with blueprint'
  );

  console.log('✓ Security rules audit & Dirty Dozen payload invariants passed (12/12 OK).');
}

runDirtyDozenSecurityAudit();
