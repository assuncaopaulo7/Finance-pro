const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const db = require('../db/database');

require('dotenv').config();
const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_fallback_key_finance_pro';

// Middleware to verify token
const verifyToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    if (!authHeader) return res.status(403).json({ error: 'Nenhum token fornecido' });

    const token = authHeader.split(' ')[1];
    jwt.verify(token, JWT_SECRET, (err, decoded) => {
        if (err) return res.status(401).json({ error: 'Token inválido ou expirado' });
        req.userId = decoded.userId;
        next();
    });
};

router.use(verifyToken);

// GET /api/goals
router.get('/', (req, res) => {
    db.all(`SELECT * FROM goals WHERE user_id = ? ORDER BY created_at DESC`, [req.userId], (err, rows) => {
        if (err) return res.status(500).json({ error: 'Erro ao buscar metas' });
        res.json(rows);
    });
});

// POST /api/goals (Create Goal)
router.post('/', (req, res) => {
    const { title, target_amount } = req.body;
    if (!title || !target_amount) return res.status(400).json({ error: 'Campos obrigatórios' });

    db.run(`INSERT INTO goals (user_id, title, target_amount) VALUES (?, ?, ?)`,
        [req.userId, title, parseFloat(target_amount)],
        function(err) {
            if (err) return res.status(500).json({ error: 'Erro ao criar meta' });
            res.status(201).json({ id: this.lastID, message: 'Meta criada' });
        }
    );
});

// PUT /api/goals/:id/add_funds (Add funds to a Goal)
router.put('/:id/add_funds', (req, res) => {
    const goalId = req.params.id;
    const { amount } = req.body;

    if (!amount || amount <= 0) return res.status(400).json({ error: 'Valor inválido' });

    db.run(`UPDATE goals SET current_amount = current_amount + ? WHERE id = ? AND user_id = ?`,
        [parseFloat(amount), goalId, req.userId],
        function(err) {
            if (err) return res.status(500).json({ error: 'Erro ao atualizar meta' });
            if (this.changes === 0) return res.status(404).json({ error: 'Meta não encontrada' });
            res.json({ message: 'Fundos adicionados' });
        }
    );
});

module.exports = router;
