const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.join(__dirname, '../');
const OUTPUT_JSON = path.join(ROOT_DIR, 'site-map.json');

const IGNORE_DIRS = ['.git', 'node_modules', '.github', 'scripts', 'assets/css', 'assets/js'];

function walkDir(dir, fileList = []) {
    const files = fs.readdirSync(dir);

    files.forEach(file => {
        const filePath = path.join(dir, file);
        const relativePath = path.relative(ROOT_DIR, filePath).replace(/\\/g, '/');

        if (IGNORE_DIRS.some(ignored => relativePath.startsWith(ignored))) return;

        const stat = fs.statSync(filePath);

        if (stat.isDirectory()) {
            walkDir(filePath, fileList);
        } else if (file.endsWith('.html') || file.endsWith('.pdf')) {
            fileList.push({ absolutePath: filePath, relativePath });
        }
    });

    return fileList;
}

function resolveUrl(sourcePath, href) {
    if (!href) return null;

    let cleanHref = href.split('#')[0].split('?')[0].trim();
    if (!cleanHref) return null;

    if (
        cleanHref.startsWith('mailto:') ||
        cleanHref.startsWith('tel:') ||
        cleanHref.startsWith('javascript:')
    ) return null;

    if (cleanHref.startsWith('http://') || cleanHref.startsWith('https://')) {
        if (!cleanHref.includes('grielbakansambu-glitch.github.io/G-riel')) return null;

        try {
            const urlObj = new URL(cleanHref);
            cleanHref = urlObj.pathname.replace(/^\/G-riel\/?/, '');
        } catch {
            return null;
        }
    }

    if (cleanHref.startsWith('/')) {
        cleanHref = cleanHref.replace(/^\/G-riel\/?/, '').replace(/^\//, '');
    }

    let resolved = '';

    if (href.startsWith('/') || (
        cleanHref === href &&
        !href.startsWith('./') &&
        !href.startsWith('../')
    )) {
        resolved = cleanHref;
    } else {
        const sourceDir = path.dirname(sourcePath);
        resolved = path.join(sourceDir, cleanHref).replace(/\\/g, '/');
    }

    const segments = resolved.split('/');
    const stack = [];

    for (const seg of segments) {
        if (seg === '..') stack.pop();
        else if (seg && seg !== '.') stack.push(seg);
    }

    resolved = stack.join('/');

    if (resolved && !path.extname(resolved)) {
        resolved = resolved.endsWith('/')
            ? resolved + 'index.html'
            : resolved + '/index.html';
    }

    if (!resolved) resolved = 'index.html';

    return resolved;
}

function classifyNode(relativePath) {
    if (relativePath === 'index.html' || relativePath === '') return 'root';
    if (relativePath.startsWith('labs/')) return 'lab';
    if (relativePath.startsWith('assets/PDF/')) return 'project';

    if (['projects.html', 'notes.html', 'homelab.html', 'roadmap.html'].includes(relativePath)) {
        return 'project';
    }

    return 'page';
}

function findFirstElement(node, tagName) {
    if (node.tagName === tagName) return node;

    for (const child of node.childNodes || []) {
        const result = findFirstElement(child, tagName);
        if (result) return result;
    }

    return null;
}

function collectElements(node, tagName, results = []) {
    if (node.tagName === tagName) results.push(node);

    for (const child of node.childNodes || []) {
        collectElements(child, tagName, results);
    }

    return results;
}

function getTextContent(node) {
    if (node.nodeName === '#text') return node.value || '';

    return (node.childNodes || [])
        .map(getTextContent)
        .join('');
}

async function generateMap() {
    const { parse } = await import('parse5');

    console.log('🌱 [V3 - parse5] Analyse structurelle et topologique de G-RIEL...');

    const files = walkDir(ROOT_DIR);
    const nodesMap = new Map();
    const rawLinks = [];

    for (const file of files) {
        const rel = file.relativePath;
        let title = path.basename(rel, path.extname(rel));
        let document = null;

        if (file.absolutePath.endsWith('.html')) {
            const content = fs.readFileSync(file.absolutePath, 'utf-8');
            document = parse(content);

            const titleNode = findFirstElement(document, 'title');

            if (titleNode) {
                const titleTag = getTextContent(titleNode);

                if (titleTag) {
                    title = titleTag.trim().replace(/\s*—.*$/, '');
                }
            }
        }

        const type = file.absolutePath.endsWith('.pdf') ? 'pdf' : 'html';
        const group = classifyNode(rel);

        nodesMap.set(rel, {
            id: rel,
            title,
            group,
            url: rel,
            path: rel,
            type,
            isOrphan: false
        });

        if (type === 'html' && document) {
            const anchors = collectElements(document, 'a');

            for (const anchor of anchors) {
                const href = anchor.attrs?.find(attr => attr.name === 'href')?.value;

                if (href !== undefined) {
                    const targetPath = resolveUrl(rel, href);

                    if (targetPath) {
                        rawLinks.push({ source: rel, target: targetPath });
                    }
                }
            }
        }
    }

    const validLinks = [];
    const incomingLinksCount = new Map();

    nodesMap.forEach((_, key) => incomingLinksCount.set(key, 0));

    rawLinks.forEach(link => {
        if (nodesMap.has(link.source) && nodesMap.has(link.target)) {
            if (link.source !== link.target) {
                validLinks.push({ source: link.source, target: link.target });

                const currentCount = incomingLinksCount.get(link.target) || 0;
                incomingLinksCount.set(link.target, currentCount + 1);
            }
        }
    });

    nodesMap.forEach((node, key) => {
        if (node.type === 'pdf') {
            const incoming = incomingLinksCount.get(key) || 0;

            if (incoming === 0) {
                nodesMap.delete(key);
                incomingLinksCount.delete(key);
            }
        }
    });

    nodesMap.forEach((node, key) => {
        if (key === 'index.html') {
            node.isOrphan = false;
            return;
        }

        const incoming = incomingLinksCount.get(key) || 0;

        if (incoming === 0) {
            node.isOrphan = true;
            console.log(`⚠️ [Orphelin détecté] : "${key}" possède 0 lien entrant.`);
        }
    });

    const orphanCount = Array.from(nodesMap.values()).filter(node => node.isOrphan).length;

    const outputData = {
        generatedAt: new Date().toISOString(),
        stats: {
            totalNodes: nodesMap.size,
            totalLinks: validLinks.length,
            totalOrphans: orphanCount
        },
        nodes: Array.from(nodesMap.values()),
        links: validLinks
    };

    fs.writeFileSync(OUTPUT_JSON, JSON.stringify(outputData, null, 2), 'utf-8');

    console.log(`✅ [V3 - parse5] ${nodesMap.size} nœuds, ${validLinks.length} relations et ${orphanCount} orphelin(s).`);
}

generateMap().catch(error => {
    console.error('❌ Erreur de génération :', error);
    process.exitCode = 1;
});
