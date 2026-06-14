const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const app = express();
app.use(cors());
app.use(express.json());

const SECRET_KEY = 'myblogsecret123';

const db = mysql.createConnection({
    host: 'tramway.proxy.rlw.net',
    user: 'root',
    password: 'CYNCSZaubcHaVZyLJYMoZzGygvfqeStN',
    database: 'railw'
    port: 52151
});

db.connect(function(err) {
    if (err) {
        console.log('Database connection failed!', err);
    } else {
        console.log('Connected to MySQL database!');

        db.query(`CREATE TABLE IF NOT EXISTS users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(100),
            email VARCHAR(100) UNIQUE,
            password VARCHAR(255)
        )`);

        db.query(`CREATE TABLE IF NOT EXISTS posts (
            id INT AUTO_INCREMENT PRIMARY KEY,
            title VARCHAR(255),
            content TEXT,
            author VARCHAR(100),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )`);

        console.log('Tables ready!');
    }
});

app.post('/api/register', function(req, res) {
    let name = req.body.name;
    let email = req.body.email;
    let password = req.body.password;

    bcrypt.hash(password, 10, function(err, hashedPassword) {
        if (err) {
            res.json({ error: 'Error encrypting password' });
        } else {
            db.query(
                'INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
                [name, email, hashedPassword],
                function(err, results) {
                    if (err) {
                        res.json({ error: 'Email already exists!' });
                    } else {
                        res.json({ message: 'Registration successful!' });
                    }
                }
            );
        }
    });
});

app.post('/api/login', function(req, res) {
    let email = req.body.email;
    let password = req.body.password;

    db.query(
        'SELECT * FROM users WHERE email = ?',
        [email],
        function(err, results) {
            if (err || results.length === 0) {
                res.json({ error: 'Email not found!' });
            } else {
                bcrypt.compare(password, results[0].password, function(err, match) {
                    if (match) {
                        let token = jwt.sign(
                            { id: results[0].id, name: results[0].name, email: results[0].email },
                            SECRET_KEY,
                            { expiresIn: '1h' }
                        );
                        res.json({ message: 'Login successful!', token: token, name: results[0].name });
                    } else {
                        res.json({ error: 'Wrong password!' });
                    }
                });
            }
        }
    );
});


app.get('/api/posts', function(req, res) {
    db.query('SELECT * FROM posts ORDER BY created_at DESC', function(err, results) {
        if (err) {
            res.json({ error: 'Database error' });
        } else {
            res.json(results);
        }
    });
});

app.get('/api/posts/:id', function(req, res) {
    let id = req.params.id;
    db.query('SELECT * FROM posts WHERE id = ?', [id], function(err, results) {
        if (err) {
            res.json({ error: 'Database error' });
        } else {
            res.json(results[0]);
        }
    });
});

app.post('/api/posts', function(req, res) {
    let title = req.body.title;
    let content = req.body.content;
    let author = req.body.author;

    db.query(
        'INSERT INTO posts (title, content, author) VALUES (?, ?, ?)',
        [title, content, author],
        function(err, results) {
            if (err) {
                res.json({ error: 'Database error' });
            } else {
                res.json({ message: 'Post created successfully!', id: results.insertId });
            }
        }
    );
});

app.put('/api/posts/:id', function(req, res) {
    let id = req.params.id;
    let title = req.body.title;
    let content = req.body.content;

    db.query(
        'UPDATE posts SET title = ?, content = ? WHERE id = ?',
        [title, content, id],
        function(err, results) {
            if (err) {
                res.json({ error: 'Database error' });
            } else {
                res.json({ message: 'Post updated successfully!' });
            }
        }
    );
});

app.delete('/api/posts/:id', function(req, res) {
    let id = req.params.id;
    db.query('DELETE FROM posts WHERE id = ?', [id], function(err, results) {
        if (err) {
            res.json({ error: 'Database error' });
        } else {
            res.json({ message: 'Post deleted successfully!' });
        }
    });
});


app.listen(3000, function() {
    console.log('Server is running on port 3000');
});