const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 8000;
const DB_FILE = path.join(__dirname, 'votes.json');

// Middleware
app.use(express.json());
app.use(cors({ 
    origin: 'https://imed-roan.vercel.app', 
    methods: ['GET', 'POST'], 
    credentials: true 
}));

// Initialize "database" if it doesn't exist
const initDB = () => {
    if (!fs.existsSync(DB_FILE)) {
        fs.writeFileSync(DB_FILE, JSON.stringify({ votes: [], count: 1152 }));
    }
};
initDB();

// API: Get current vote count
app.get('/api/vote-count', (req, res) => {
    try {
        const content = fs.readFileSync(DB_FILE, 'utf8');
        const db = JSON.parse(content || '{"votes":[], "count": 1152}');
        res.json({ count: db.count });
    } catch (e) {
        res.json({ count: 1152 });
    }
});

// API: Submit a vote
app.post('/api/vote', (req, res) => {
    try {
        const { name, email } = req.body;

        if (!name || !email || !email.includes('@')) {
            return res.status(400).json({ message: 'البيانات المدخلة غير صحيحة.' });
        }

        let db = { votes: [], count: 1152 };
        if (fs.existsSync(DB_FILE)) {
            const content = fs.readFileSync(DB_FILE, 'utf8');
            db = JSON.parse(content || '{"votes":[], "count": 1152}');
        }

        // Add new vote
        const newVote = { name, email, vote_date: new Date().toISOString() };
        if (!db.votes) db.votes = [];
        db.votes.push(newVote);
        db.count = (Number(db.count) || 1152) + 1;

        fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));

        res.json({ 
            message: 'شكراً لدعمكم! تم تسجيل صوتك بنجاح.',
            count: db.count 
        });
    } catch (e) {
        console.error('Vote Process Error:', e);
        res.status(500).json({ message: 'خطأ في السيرفر: ' + e.message });
    }
});

// Serve static files (optional, since frontend is on Vercel)
app.use(express.static(__dirname));

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
