const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const publicDir = path.join(__dirname, '..', 'public');
const outFile = path.join(__dirname, '..', 'src', 'publicAssets.json');

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(d => {
    const full = path.join(dir, d.name);
    return d.isDirectory() ? walk(full) : [full];
  });
}

const assets = walk(publicDir)
  .map(file => path.relative(publicDir, file).split(path.sep).join('/'))
  .filter(rel => rel !== 'index.html')
  .sort()
  .map(rel => ({
    url: '/' + rel,
    revision: crypto.createHash('md5').update(fs.readFileSync(path.join(publicDir, rel))).digest('hex'),
  }));

fs.writeFileSync(outFile, JSON.stringify(assets, null, 2) + '\n');

fs.writeFileSync(
  path.join(__dirname, '..', 'src', 'buildInfo.json'),
  JSON.stringify({ buildTime: new Date().toISOString() }) + '\n',
);
