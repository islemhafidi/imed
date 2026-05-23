const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 8085;
const DB_FILE = path.join(__dirname, 'votes.json');

// Initialize "database" if it doesn't exist
if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify({ votes: [], count: 0 }));
} else {
    // Check if file is valid JSON
    try {
        const content = fs.readFileSync(DB_FILE, 'utf8');
        if (content) {
            JSON.parse(content);
        } else {
            fs.writeFileSync(DB_FILE, JSON.stringify({ votes: [], count: 0 }));
        }
    } catch (e) {
        console.error('Initial DB Load Error:', e);
        fs.writeFileSync(DB_FILE, JSON.stringify({ votes: [], count: 0 }));
    }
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
    // API Endpoint for voting
    if (req.url === '/api/vote' && req.method === 'POST') {
        let body = '';
        req.on('data', chunk => {
            body += chunk.toString();
        });
        req.on('error', (err) => {
            console.error('Request Error:', err);
            res.writeHead(400);
            res.end('Request Error');
        });
        req.on('end', async () => {
            try {
                if (!body) {
                    res.writeHead(400, { 'Content-Type': 'application/json' });
                    return res.end(JSON.stringify({ message: 'الرجاء إدخال البيانات.' }));
                }

                const data = JSON.parse(body);
                const name = data.name;
                const email = data.email;
                
                // Simple validation
                if (!name || !email || !email.includes('@')) {
                    res.writeHead(400, { 'Content-Type': 'application/json' });
                    return res.end(JSON.stringify({ message: 'البيانات المدخلة غير صحيحة.' }));
                }

                let db = { votes: [], count: 0 };
                try {
                    if (fs.existsSync(DB_FILE)) {
                        const fileContent = await fs.promises.readFile(DB_FILE, 'utf8');
                        if (fileContent) {
                            db = JSON.parse(fileContent);
                        }
                    }
                } catch (readError) {
                    console.error('Read DB Error:', readError);
                }
                
                // Add new vote
                const newVote = { name, email, vote_date: new Date().toISOString() };
                if (!db.votes) db.votes = [];
                db.votes.push(newVote);
                db.count = (Number(db.count) || 1152) + 1;
                
                await fs.promises.writeFile(DB_FILE, JSON.stringify(db, null, 2));

                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ 
                    message: 'شكراً لدعمكم! تم تسجيل صوتك بنجاح.',
                    count: db.count 
                }));
            } catch (e) {
                console.error('Vote Process Error:', e);
                res.writeHead(500, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ message: 'خطأ في السيرفر: ' + e.message }));
            }
        });
        return;
    }

    // Get current vote count
    if (req.url === '/api/vote-count' && req.method === 'GET') {
        try {
            let db = { votes: [], count: 1152 };
            if (fs.existsSync(DB_FILE)) {
                const content = await fs.promises.readFile(DB_FILE, 'utf8');
                if (content) db = JSON.parse(content);
            }
            res.writeHead(200, { 'Content-Type': 'application/json' });
            return res.end(JSON.stringify({ count: db.count }));
        } catch (e) {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            return res.end(JSON.stringify({ count: 1152 }));
        }
    }

    // Static file serving
    let filePath = '.' + req.url;
    if (filePath === './') {
        filePath = './index.html';
    }

    const extname = String(path.extname(filePath)).toLowerCase();
    const contentType = MIME_TYPES[extname] || 'application/octet-stream';

    try {
        const content = await fs.promises.readFile(filePath);
        res.writeHead(200, { 'Content-Type': contentType });
        res.end(content, 'utf-8');
    } catch (error) {
        if (error.code === 'ENOENT') {
            res.writeHead(404);
            res.end('File not found');
        } else {
            res.writeHead(500);
            res.end('Server error: ' + error.code);
        }
    }
});

server.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}/`);
});
