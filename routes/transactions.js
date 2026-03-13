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

    const token = authHeader.split(' ')[1]; // "Bearer TOKEN"
    
    jwt.verify(token, JWT_SECRET, (err, decoded) => {
        if (err) return res.status(401).json({ error: 'Token inválido ou expirado' });
        req.userId = decoded.userId;
        next();
    });
};

// Apply middleware to all routes in this file
router.use(verifyToken);

// GET /api/transactions (Fetch all transactions for the logged in user)
router.get('/', (req, res) => {
    db.all(`SELECT * FROM transactions WHERE user_id = ? ORDER BY date DESC, created_at DESC`, [req.userId], (err, rows) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ error: 'Erro ao buscar movimentações' });
        }
        res.json(rows);
    });
});

// POST /api/transactions (Add new transaction)
router.post('/', (req, res) => {
    const { type, description, amount, date } = req.body;
    
    if (!type || !description || !amount || !date) {
        return res.status(400).json({ error: 'Todos os campos são obrigatórios' });
    }

    db.run(`INSERT INTO transactions (user_id, type, description, amount, date) VALUES (?, ?, ?, ?, ?)`,
        [req.userId, type, description, parseFloat(amount), date],
        function(err) {
            if (err) {
                console.error(err);
                return res.status(500).json({ error: 'Erro ao salvar movimentação' });
            }
            res.status(201).json({ 
                id: this.lastID,
                message: 'Movimentação salva com sucesso'
            });
        }
    );
});

// DELETE /api/transactions/:id (Delete a transaction)
router.delete('/:id', (req, res) => {
    const transactionId = req.params.id;

    // Verify it belongs to the user
    db.run(`DELETE FROM transactions WHERE id = ? AND user_id = ?`, [transactionId, req.userId], function(err) {
        if (err) return res.status(500).json({ error: 'Erro ao deletar movimentação' });
        
        if (this.changes === 0) {
            return res.status(404).json({ error: 'Movimentação não encontrada ou você não tem permissão' });
        }
        
        res.json({ message: 'Movimentação deletada com sucesso' });
    });
});

module.exports = router;
