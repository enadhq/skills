import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { posix } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const tracked = new Set(execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' })
  .split('\0').filter(Boolean));

// Store denylisted names as SHA-256 digests so this public check does not publish the names.
const codenameDigests = new Set(`
2MUEMQYirDAyi-s7pmI8GjHseXLfHOjMyr-xUY8QnSg
5fKwIeRxCn8RURPOQI8Qu6IFnTZKeCXU99FJgGv3CQY
5pLU_zDylk_vOpDNg9m1LyBE8WSrYJaHCUmZpdjQRVA
9DPFwpNdJcviv449I2rpcqX_uEVxiUW373B1QdGrd20
9wcNV7vlSW4pJJQh6RVy9GrEwrYpU7fqBG-jcHueayo
GPZbC3PKtHxcM00Zhe5aqPSU8ERkys0kn8b0rJFeVmE
GzN157TchkwPg3RuWkwKnxJmkVzUEiPJUR593pL1TiU
H45hOiiAdOC7ISjX61T-Y0wn6-jGdodikyHMEEp5xu8
NsqLh1ImtrZhVaq9nPzVbThRISJCDmSFJv4bc6zj6Ac
S4gj7Z5cI5KrSnkZE7uM5BlW6jLjCLdg7vuXU2dG3TM
W0wrC2ohzcqRg0JLIcaJ8BNBYLvtI0lutTHdYCw0Otw
WJ2ZTDZwsugJ73Q4YifPALHRQuy06af8R7e1BLLMn-s
WlEQ6-FUSzHm1CB6QZvB3rFIc1-JrphP8KKrgJtR8d8
c55y8tsWMCs9WIkwgzZNlCvSJyeTizFr4q5sWhKzQvw
dSEV9FQn4wwjBgPXj6G_Vgv-qcw3jpVN_R9XFUDdwYQ
hQyo4Ow_IQa2ojDNNqhs8WOzsAXdK2yU6vr2BMvfA6g
jP3m79_E7Vqx9qy70bpJvzGTL4TQpMCQ60HH0VHosYA
otfNWrpGEf1kbbcVk9I-DZdYskqCzHWaKuD27yyOFyQ
peoDuuJCam_mFwHtxldtDmSR6Zj52zyzjOlXwRUWznQ
rhk9tAHw5Bcl61WXlsTQirvq8tfF3CTFjQnqmwX2_kc
tJXIX9jnpdlxjBB4Mzsi1TinyL1Sy3Eu1j4tqeGXKoc
zMEtGbMWvzJGRgYtb-r9hOXWQEZ86nLiW0NJ1HVfckQ
`.trim().split('\n'));

const publicCopyChecks = [
  ['en or em dash', /[\u2013\u2014]/u],
  ['local path', /(?:^|[\s"'`(=])(?:\/(?:Users|home|private|var|tmp|Volumes|root|etc)\/|~\/|[a-z]:\\|file:\/\/)/imu],
  ['environment file or variable', /(?:^|[\s"'`/\\])\x2eenv(?=[\s"'`./\\]|$)|\b(?:process|import[.]meta)[.]env\b|\$\{?[A-Z][A-Z_0-9]+\}?/mu],
  ['credential pattern', /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,}|sk-(?:proj-)?[A-Za-z0-9_-]{20,}|AKIA[A-Z0-9]{16}|Bearer\s+[A-Za-z0-9._~+/-]{16,})\b|-{5}BEGIN (?:[A-Z]+ )?PRIVATE KEY-{5}|\b[A-Z_]*(?:TOKEN|SECRET|PASSWORD|API_KEY|DATABASE_URL)["']?\s*[:=]\s*["']?[^\s"'`\\]+/u],
];

function readTracked(file) {
  const path = `${root}${file}`;
  assert.ok(lstatSync(path).isFile(), `Expected a regular file at ${file}`);
  const bytes = readFileSync(path);
  assert.ok(!bytes.includes(0), `Expected a text file at ${file}`);
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

function hasCodename(text) {
  const hasDigest = (word) => codenameDigests.has(createHash('sha256').update(word).digest('base64url'));
  const words = text.toLowerCase().match(/[a-z0-9]+(?:-[a-z0-9]+)*/gu) ?? [];
  return words.some((word) => word.split('-').some((part, index, parts) =>
    hasDigest(part) || (index + 1 < parts.length && hasDigest(`${part}-${parts[index + 1]}`))));
}

test('skills use matching directory names and valid frontmatter', () => {
  const entries = readdirSync(`${root}skills`, { withFileTypes: true });
  assert.ok(entries.length > 0, 'Expected at least one skill');

  for (const entry of entries) {
    const slug = entry.name;
    assert.ok(entry.isDirectory(), `Expected a skill directory at skills/${slug}`);
    assert.match(slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/u);
    assert.ok(slug.length <= 64, `Skill name is too long: ${slug}`);

    const file = `skills/${slug}/SKILL.md`;
    assert.ok(tracked.has(file), `${file} must be tracked`);
    const markdown = readTracked(file).replaceAll('\r\n', '\n');
    // This repo uses two YAML fields in a fixed order and a JSON-quoted YAML string.
    const frontmatter = /^---\nname: ([a-z0-9-]+)\ndescription: ("[^\n]*")\n---\n/u.exec(markdown);
    assert.ok(frontmatter, `Expected name and a quoted description in ${file}`);
    assert.equal(frontmatter[1], slug, `${file} name must match its directory`);
    const description = JSON.parse(frontmatter[2]).trim();
    assert.ok(description.length > 0 && description.length <= 1024, `Invalid description length in ${file}`);
    assert.ok(markdown.slice(frontmatter[0].length).trim(), `${file} needs instructions`);
    assert.ok(markdown.split('\n').length <= 400, `${file} exceeds 400 lines`);
  }
});

test('relative Markdown links point to tracked files inside their bundle', () => {
  for (const file of tracked) {
    if (!file.endsWith('.md')) continue;
    const bundle = /^(skills\/[^/]+)\//u.exec(file)?.[1];
    for (const [, href] of readTracked(file).matchAll(/\]\(([^\s)]+)(?:\s+"[^"]*")?\)/gu)) {
      if (/^(?:https?:\/\/|mailto:|#)/iu.test(href)) continue;
      const path = decodeURIComponent(href.split(/[?#]/u, 1)[0]);
      assert.ok(path && !posix.isAbsolute(path) && !path.includes('\\'), `Invalid local link in ${file}`);
      const target = posix.normalize(posix.join(posix.dirname(file), path));
      assert.ok(!bundle || target.startsWith(`${bundle}/`), `Link leaves the skill bundle in ${file}`);
      assert.ok(tracked.has(target), `Untracked link target in ${file}`);
    }
  }
});

test('tracked paths and text follow public copy rules', () => {
  for (const file of tracked) {
    const content = `${file}\n${readTracked(file)}`;
    for (const [label, pattern] of publicCopyChecks) {
      assert.ok(!pattern.test(content), `Found ${label} in ${file}`);
    }
    assert.ok(!hasCodename(content), `Found an internal codename in ${file}`);
  }
});
