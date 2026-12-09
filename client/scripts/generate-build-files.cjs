const fs = require('fs');
const path = require('path');

fs.writeFileSync(
  path.join(__dirname, '..', 'src', 'buildInfo.json'),
  JSON.stringify({ buildTime: new Date().toISOString() }) + '\n',
);
