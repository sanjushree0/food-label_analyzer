const fs = require('fs');
const path = require('path');
const parser = require(path.join(__dirname, '..', 'node_modules', '@babel/parser'));
const file = path.join(__dirname, '..', 'src', 'screens', 'ResultScreen.js');
const code = fs.readFileSync(file, 'utf8');
try {
  parser.parse(code, { sourceType: 'module', plugins: ['jsx'] });
  console.log('PARSE_OK');
} catch (e) {
  console.error('PARSE_ERR');
  console.error(e.message);
  process.exit(2);
}
