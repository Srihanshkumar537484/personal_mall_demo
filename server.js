// ज़रूरी पैकेजेज को इम्पोर्ट करें
const express = require('express');
const path = require('path');
const sqlite3 = require('sqlite3').verbose(); // SQLite3 लाइब्रेरी
const app = express();
const port = 3000;

// डेटाबेस फ़ाइल का पाथ
const DB_FILE = path.join(__dirname, 'data', 'personalmall.sqlite');

// ==========================================
// 1. SQLite3 से कनेक्ट करें और टेबल बनाएँ
// ==========================================

const db = new sqlite3.Database(DB_FILE, (err) => {
    if (err) {
        console.error('❌ SQLite3 डेटाबेस कनेक्ट करने में त्रुटि:', err.message);
    } else {
        console.log('✅ SQLite3 डेटाबेस से सफलतापूर्वक कनेक्ट हो गया');

        // Products टेबल बनाएँ (अगर मौजूद नहीं है)
        db.run(`
            CREATE TABLE IF NOT EXISTS products (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                price INTEGER NOT NULL,
                description TEXT,
                image TEXT
            )
        `, (err) => {
            if (err) {
                console.error('❌ Products टेबल बनाने में त्रुटि:', err.message);
            } else {
                console.log('✅ Products टेबल चेक/बन गई');
            }
        });
    }
});


// ==========================================
// 2. एक्सप्रेस को कॉन्फ़िगर करें
// ==========================================

// 'views' फोल्डर को EJS टेम्पलेट के लिए सेट करें
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// 'public' फोल्डर को स्टैटिक फ़ाइलों (HTML, CSS, JS) के लिए सेट करें
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// ==========================================
// 3. फ्रंटएंड राउट्स
// ==========================================

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// A. API: सभी प्रोडक्ट्स का डेटा (होमपेज के लिए)
app.get('/api/products', (req, res) => {
    db.all("SELECT * FROM products ORDER BY id DESC", [], (err, rows) => {
        if (err) {
            res.status(500).json({ message: 'उत्पादों को लाने में विफल रहा' });
            return;
        }
        res.json(rows);
    });
});

// B. प्रोडक्ट विवरण पेज (नया)
app.get('/product/:id', (req, res) => {
    const productId = req.params.id;

    db.get("SELECT * FROM products WHERE id = ?", [productId], (err, product) => {
        if (err || !product) {
            res.status(404).render('404'); // यदि 404.ejs फ़ाइल है, अन्यथा .send
            return;
        }
        res.render('product_detail', { product: product });
    });
});


// ==========================================
// 4. एडमिन पैनल राउट्स (CRUD)
// ==========================================

// A. एडमिन लॉगिन पेज
app.get('/admin/login', (req, res) => {
    res.render('admin_login');
});

// B. लॉगिन हैंडल करना
app.post('/admin/login', (req, res) => {
    const { username, password } = req.body;
    if (username === 'client' && password === '12345') {
        res.redirect('/admin/dashboard');
    } else {
        res.send('Incorrect credentials. <a href="/admin/login">Try Again</a>');
    }
});

// C. एडमिन डैशबोर्ड
app.get('/admin/dashboard', (req, res) => {
    db.get("SELECT COUNT(*) AS count FROM products", (err, row) => {
        const productCount = row ? row.count : 0;
        res.send(`
            <h1>एडमिन डैशबोर्ड</h1>
            <h2>नमस्ते, क्लाइंट!</h2>
            <p>वर्तमान प्रोडक्ट्स की संख्या: <strong>${productCount}</strong></p>
            <hr>
            <p><strong><a href="/admin/add-product">नया प्रोडक्ट जोड़ें</a></strong></p>
            <p>
                <a href="/admin/view-products">सभी प्रोडक्ट्स देखें</a> |
                <a href="/">वेबसाइट देखें</a>
            </p>
        `);
    });
});

// D. नया प्रोडक्ट जोड़ने का फॉर्म दिखाना
app.get('/admin/add-product', (req, res) => {
    res.render('add_product');
});

// E. नया प्रोडक्ट डेटा संभालना (CREATE)
app.post('/admin/add-product', (req, res) => {
    const { name, price, description, image } = req.body;
    
    const stmt = db.prepare("INSERT INTO products (name, price, description, image) VALUES (?, ?, ?, ?)");
    stmt.run(name, parseInt(price), description, image, function(err) {
        if (err) {
            console.error("❌ प्रोडक्ट को सेव करने में त्रुटि:", err.message);
            res.status(500).send('प्रोडक्ट को डेटाबेस में सेव करने में विफल रहा।');
            return;
        }
        console.log("✅ नया प्रोडक्ट सफलतापूर्वक SQLite3 में जोड़ा गया");
        res.redirect('/admin/dashboard');
    });
    stmt.finalize();
});


// F. सभी प्रोडक्ट्स को देखना (READ)
app.get('/admin/view-products', (req, res) => {
    db.all("SELECT id, name, price, description, image FROM products ORDER BY id DESC", [], (err, products) => {
        if (err) {
            res.status(500).send('उत्पादों को लोड करने में विफल रहा।');
            return;
        }
        res.render('view_products', { products: products });
    });
});

// G. प्रोडक्ट डिलीट करना (DELETE)
app.post('/admin/delete-product/:id', (req, res) => {
    const productId = req.params.id;
    
    db.run(`DELETE FROM products WHERE id = ?`, productId, function(err) {
        if (err) {
            console.error(`प्रोडक्ट ID ${productId} को हटाने में त्रुटि:, err.message`);
            res.status(500).send('प्रोडक्ट हटाने में विफल रहा।');
            return;
        }
        console.log(`✅ प्रोडक्ट ID ${productId} सफलतापूर्वक हटाया गया`);
        res.redirect('/admin/view-products');
    });
});


// H. प्रोडक्ट एडिटिंग फॉर्म दिखाना (UPDATE - GET)
app.get('/admin/edit-product/:id', (req, res) => {
    const productId = req.params.id;

    db.get("SELECT * FROM products WHERE id = ?", [productId], (err, product) => {
        if (err || !product) {
            res.status(404).send('प्रोडक्ट नहीं मिला या त्रुटि हुई।');
            return;
        }
        res.render('edit_product', { product: product });
    });
});

// I. प्रोडक्ट अपडेट हैंडल करना (UPDATE - POST)
app.post('/admin/edit-product/:id', (req, res) => {
    const { id, name, price, description, image } = req.body;
    
    db.run(`
        UPDATE products 
        SET name = ?, price = ?, description = ?, image = ?
        WHERE id = ?
    `, [name, parseInt(price), description, image, id], function(err) {
        if (err) {
            console.error("❌ प्रोडक्ट अपडेट करने में त्रुटि:", err.message);
            res.status(500).send('प्रोडक्ट अपडेट करने में विफल रहा।');
            return;
        }
        console.log(`✅ प्रोडक्ट ID ${id} सफलतापूर्वक अपडेट किया गया`);
        res.redirect('/admin/view-products'); 
    });
});


// ==========================================
// 5. सर्वर शुरू करें
// ==========================================

app.listen(port, () => {
    console.log(`Server चल रहा है http://localhost:${port}`);
    console.log(`एडमिन लॉगिन: http://localhost:${port}/admin/login`);
});