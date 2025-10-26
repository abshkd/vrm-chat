import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const animationsDir = path.join(__dirname, 'public', 'animations');
const manifestPath = path.join(__dirname, 'public', 'animations', 'manifest.json');

// Read all .fbx files
const files = fs.readdirSync(animationsDir)
    .filter(file => file.endsWith('.fbx'));

// Write manifest
fs.writeFileSync(manifestPath, JSON.stringify({ files }, null, 2));

console.log(`Generated manifest with ${files.length} animations:`, files);
