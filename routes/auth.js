const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../db/database');

// Environment Variables Configuration
require('dotenv').config();
const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_fallback_key_finance_pro';

// POST /api/auth/register
router.post('/register', async (req, res) => {
    const { username, email, password } = req.body;
    
    if (!username || !email || !password) {
        return res.status(400).json({ error: 'Todos os campos são obrigatórios' });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        
        db.run(`INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)`, 
            [username, email, hashedPassword], 
            function(err) {
                if (err) {
                    if (err.message.includes('UNIQUE constraint failed')) {
                        return res.status(400).json({ error: 'Usuário ou e-mail já existe' });
                    }
                    return res.status(500).json({ error: 'Erro ao registrar usuário' });
                }
                
                // Return success without the token so the user has to login
                res.status(201).json({ message: 'Usuário registrado com sucesso', userId: this.lastID });
            }
        );
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

// POST /api/auth/login
router.post('/login', (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: 'E-mail e senha são obrigatórios' });
    }

    db.get(`SELECT * FROM users WHERE email = ?`, [email], async (err, user) => {
        if (err) return res.status(500).json({ error: 'Erro no servidor' });
        
        if (!user) {
            return res.status(401).json({ error: 'Credenciais inválidas' });
        }

        const match = await bcrypt.compare(password, user.password_hash);
        
        if (!match) {
            return res.status(401).json({ error: 'Credenciais inválidas' });
        }

        // Generate JWT Token
        const token = jwt.sign({ userId: user.id, username: user.username }, JWT_SECRET, { expiresIn: '24h' });
        
        res.json({
            message: 'Login realizado com sucesso',
            token,
            user: { id: user.id, username: user.username, email: user.email, profile_picture: user.profile_picture, location: user.location, monthly_spending_limit: user.monthly_spending_limit }
        });
    });
});

// PUT /api/auth/profile (Update Profile)
router.put('/profile', (req, res) => {
    const authHeader = req.headers['authorization'];
    if (!authHeader) return res.status(403).json({ error: 'Nenhum token fornecido' });

    const token = authHeader.split(' ')[1];
    const { username, profile_picture, location, monthly_spending_limit } = req.body;

    jwt.verify(token, JWT_SECRET, (err, decoded) => {
        if (err) {
            console.error('JWT Verification Error:', err);
            return res.status(401).json({ error: 'Token inválido ou expirado' });
        }
        
        const userId = decoded.userId;

        // Check image size as a precaution (Base64 is ~33% larger than binary)
        if (profile_picture && profile_picture.length > 15 * 1024 * 1024) {
            return res.status(413).json({ error: 'A imagem é muito grande (máximo 15MB)' });
        }

        db.run(`UPDATE users SET username = ?, profile_picture = ?, location = ?, monthly_spending_limit = ? WHERE id = ?`,
            [username, profile_picture, location, monthly_spending_limit, userId],
            function(err) {
                if (err) {
                    console.error('Database Update Error:', err);
                    return res.status(500).json({ error: 'Erro ao atualizar perfil' });
                }
                res.json({ message: 'Perfil atualizado com sucesso' });
            }
        );
    });
});

// DELETE /api/auth/reset-data (Wipe all user data)
router.delete('/reset-data', (req, res) => {
    const authHeader = req.headers['authorization'];
    if (!authHeader) return res.status(403).json({ error: 'Nenhum token fornecido' });

    const token = authHeader.split(' ')[1];

    jwt.verify(token, JWT_SECRET, (err, decoded) => {
        if (err) return res.status(401).json({ error: 'Token inválido ou expirado' });
        
        const userId = decoded.userId;

        db.serialize(() => {
            db.run("BEGIN TRANSACTION");
            
            db.run(`DELETE FROM transactions WHERE user_id = ?`, [userId], (err) => {
                if (err) {
                    db.run("ROLLBACK");
                    return res.status(500).json({ error: 'Erro ao apagar transações' });
                }

                db.run(`DELETE FROM goals WHERE user_id = ?`, [userId], (err) => {
                    if (err) {
                        db.run("ROLLBACK");
                        return res.status(500).json({ error: 'Erro ao apagar metas' });
                    }

                    db.run("COMMIT");
                    res.json({ message: 'Todos os dados foram apagados com sucesso' });
                });
            });
        });
    });
});

module.exports = router;
