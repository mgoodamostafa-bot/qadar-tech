const fs = require('fs');
const path = require('path');

function processDir(dir) {
    const files = fs.readdirSync(dir);
    for (let f of files) {
        const fullPath = path.join(dir, f);
        if (fs.statSync(fullPath).isDirectory()) {
            processDir(fullPath);
        } else if (f.endsWith('.ts') || f.endsWith('.tsx')) {
            processFile(fullPath);
        }
    }
}

function processFile(filePath) {
    // Skip trialConfig to avoid circular imports or messing it up
    if (filePath.includes('trialConfig.ts') || filePath.includes('firestoreService.ts') || filePath.includes('AppContext.tsx')) return;

    let content = fs.readFileSync(filePath, 'utf8');
    let original = content;

    // Check if it has buildCollectionPath being used but missing the import
    if (content.includes('buildCollectionPath') && !content.includes('import { buildCollectionPath }')) {
        // Calculate relative path to config/trialConfig
        const relativeToSrc = path.relative(path.dirname(filePath), path.join(__dirname, 'src', 'config', 'trialConfig'));
        let importPath = relativeToSrc.replace(/\\/g, '/');
        if (!importPath.startsWith('.')) importPath = './' + importPath;
        // Prepend import
        content = `import { buildCollectionPath } from "${importPath}";\n` + content;
        
        fs.writeFileSync(filePath, content, 'utf8');
        console.log('Added import to ' + filePath);
    }
}

processDir(path.join(__dirname, 'src', 'hooks'));
processFile(path.join(__dirname, 'src', 'services', 'auditService.ts'));
