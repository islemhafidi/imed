const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 8090;
const DB_FILE = path.join(__dirname, 'votes.json');

// Initialize "database" if it doesn't exist
if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify({ votes: [], count: 0 }));
}

const MIME_TYPES = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.woff': 'application/font-woff',
    '.ttf': 'application/font-ttf'
};

const server = http.createServer(async (req, res) => {
    if (req.url === '/api/vote' && req.method === 'POST') {
        let body = '';
        req.on('data', chunk => { body += chunk.toString(); });
        req.on('end', async () => {
            try {
                const { name, email } = JSON.parse(body);
                let db = { votes: [], count: 0 };
                if (fs.existsSync(DB_FILE)) {
                    db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
                }
                db.votes.push({ name, email, date: new Date().toISOString() });
                db.count = (db.count || 0) + 1;
                fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ message: 'نجاح', count: db.count }));
            } catch (e) {
                res.writeHead(500);
                res.end('Error');
            }
        });
        return;
    }

    if (req.url === '/api/vote-count' && req.method === 'GET') {
        let db = { votes: [], count: 1152 };
        if (fs.existsSync(DB_FILE)) {
            db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ count: db.count }));
    }

    let filePath = '.' + req.url;
    if (filePath === './') filePath = './index.html';
    const extname = String(path.extname(filePath)).toLowerCase();
    const contentType = MIME_TYPES[extname] || 'application/octet-stream';
    try {
        const content = fs.readFileSync(filePath);
        res.writeHead(200, { 'Content-Type': contentType });
        res.end(content, 'utf-8');
    } catch (e) {
        res.writeHead(404);
        res.end('Not found');
    }
});

server.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}/`);
});
