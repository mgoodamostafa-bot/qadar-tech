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
    let needsImport = false;

    // doc(db, "collection",
    content = content.replace(/doc\(\s*db\s*,\s*"([a-zA-Z0-9_]+)"\s*,/g, (m, p1) => {
        needsImport = true;
        return `doc(db, buildCollectionPath("${p1}"),`;
    });

    // collection(db, "collection")
    content = content.replace(/collection\(\s*db\s*,\s*"([a-zA-Z0-9_]+)"\s*\)/g, (m, p1) => {
        needsImport = true;
        return `collection(db, buildCollectionPath("${p1}"))`;
    });

    if (needsImport && !content.includes('buildCollectionPath')) {
        // Calculate relative path to config/trialConfig
        const relativeToSrc = path.relative(path.dirname(filePath), path.join(__dirname, 'src', 'config', 'trialConfig'));
        const importPath = relativeToSrc.replace(/\\/g, '/');
        // Prepend import
        content = `import { buildCollectionPath } from "${importPath}";\n` + content;
    }

    if (original !== content) {
        fs.writeFileSync(filePath, content, 'utf8');
        console.log('Fixed ' + filePath);
    }
}

processDir(path.join(__dirname, 'src', 'hooks'));
processFile(path.join(__dirname, 'src', 'services', 'auditService.ts'));
