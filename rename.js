const fs = require('fs');
const path = require('path');

const replaceInFile = (filePath) => {
  let content = fs.readFileSync(filePath, 'utf8');
  let original = content;

  content = content.replace(/QuickShow/g, 'AllStar');
  content = content.replace(/MovieBook/g, 'AllStar');
  content = content.replace(/<span className='text-primary'>AllStar<\/span> · Organizer/g, 'AllStar · Organizer');
  content = content.replace(/<span className='text-primary'>AllStar<\/span> · Admin/g, 'AllStar · Admin');

  if (content !== original) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log('Updated:', filePath);
  }
};

const walkSync = (dir) => {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      walkSync(fullPath);
    } else if (fullPath.endsWith('.jsx') || fullPath.endsWith('.html')) {
      replaceInFile(fullPath);
    }
  }
};

walkSync(path.join(__dirname, 'client', 'src'));
replaceInFile(path.join(__dirname, 'client', 'index.html'));

