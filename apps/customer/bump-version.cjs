// Bump app version: 1.0.0 -> 1.0.1 ... 1.0.99 -> 1.1.0
// Usage: node bump-version.cjs            (bump)
//        node bump-version.cjs 1.0.0      (set exact version)
const fs = require("fs");
const path = require("path");

const pkgPath = path.join(__dirname, "package.json");
const lockPath = path.join(__dirname, "package-lock.json");

function nextVersion(current) {
  const [major, minor, patch] = current.split(".").map((n) => parseInt(n, 10) || 0);
  if (patch + 1 >= 100) return `${major}.${minor + 1}.0`;
  return `${major}.${minor}.${patch + 1}`;
}

function replaceVersion(file, updater) {
  if (!fs.existsSync(file)) return;
  const raw = fs.readFileSync(file, "utf8");
  const json = JSON.parse(raw);
  updater(json);
  const indent = raw.match(/^\{\n(\s+)/)?.[1] ?? "  ";
  fs.writeFileSync(file, JSON.stringify(json, null, indent) + "\n");
}

const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
const arg = process.argv[2];
if (arg && !/^\d+\.\d+\.\d+$/.test(arg)) {
  console.error(`Invalid version: ${arg}`);
  process.exit(1);
}
const version = arg || nextVersion(pkg.version);

replaceVersion(pkgPath, (j) => {
  j.version = version;
});
replaceVersion(lockPath, (j) => {
  j.version = version;
  if (j.packages && j.packages[""]) j.packages[""].version = version;
});

console.log(`${pkg.version} -> ${version}`);
