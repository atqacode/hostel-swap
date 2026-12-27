
const express = require('express');
const cors = require('cors');
const pool = require('./db');
const bcrypt = require('bcrypt');

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.use((req, res, next) => {
    console.log('REQUEST RECEIVED:', req.method, req.url);
    next();
});

// Calculate the date two calendar months from today.
function getMinimumAvailabilityDate() {
    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth();
    const day = today.getDate();

    const targetMonth = month + 2;
    const lastDay = new Date(year, targetMonth + 1, 0).getDate();
    const result = new Date(
        year,
        targetMonth,
        Math.min(day, lastDay)
    );

    const y = result.getFullYear();
    const m = String(result.getMonth() + 1).padStart(2, '0');
    const d = String(result.getDate()).padStart(2, '0');

    return `${y}-${m}-${d}`;
}

function isValidDateFormat(value) {
    if (typeof value !== 'string') return false;

    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) return false;

    const date = new Date(
        Number(match[1]),
        Number(match[2]) - 1,
        Number(match[3])
    );

    return (
        date.getFullYear() === Number(match[1]) &&
        date.getMonth() === Number(match[2]) - 1 &&
        date.getDate() === Number(match[3])
    );
}

function isValidAvailabilityDate(value) {
    return (
        isValidDateFormat(value) &&
        value >= getMinimumAvailabilityDate()
    );
}

// Create the reports table without changing existing tables.
async function initializeDatabase() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS product_reports (
            report_id SERIAL PRIMARY KEY,
            product_id INTEGER NOT NULL,
            reporter_id INTEGER NOT NULL,
            reason VARCHAR(100) NOT NULL,
            details TEXT,
            status VARCHAR(20) NOT NULL DEFAULT 'pending',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            resolved_at TIMESTAMP,
            resolved_by INTEGER
        )
    `);
}

// BASIC ROUTES
app.get('/', (req, res) => {
    res.send('Hostel Swap Backend is Running!');
});

app.get('/db-test', async (req, res) => {
    try {
        const result = await pool.query('SELECT NOW()');

        res.json({
            message: 'Database connected successfully!',
            time: result.rows[0].now
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Database connection failed'
        });
    }
});

// CATEGORIES
app.get('/api/categories', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM categories ORDER BY category_id'
        );

        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Failed to fetch categories'
        });
    }
});

app.post('/api/categories', async (req, res) => {
    try {
        const { category_name, description } = req.body;

        if (!category_name?.trim()) {
            return res.status(400).json({
                message: 'Category name is required'
            });
        }

        const result = await pool.query(
            `INSERT INTO categories (category_name, description)
             VALUES ($1, $2) RETURNING *`,
            [category_name.trim(), description || null]
        );

        res.status(201).json({
            message: 'Category added successfully!',
            category: result.rows[0]
        });
    } catch (error) {
        console.error(error);

        res.status(error.code === '23505' ? 409 : 500).json({
            message: error.code === '23505'
                ? 'This category already exists'
                : 'Failed to add category'
        });
    }
});

app.put('/api/categories/:category_id', async (req, res) => {
    try {
        const { category_name, description } = req.body;

        if (!category_name?.trim()) {
            return res.status(400).json({
                message: 'Category name is required'
            });
        }

        const result = await pool.query(
            `UPDATE categories
             SET category_name = $1, description = $2
             WHERE category_id = $3
             RETURNING *`,
            [
                category_name.trim(),
                description || null,
                req.params.category_id
            ]
        );

        if (!result.rows.length) {
            return res.status(404).json({
                message: 'Category not found'
            });
        }

        res.json({
            message: 'Category updated successfully!',
            category: result.rows[0]
        });
    } catch (error) {
        console.error(error);

        res.status(error.code === '23505' ? 409 : 500).json({
            message: error.code === '23505'
                ? 'This category already exists'
                : 'Failed to update category'
        });
    }
});

app.delete('/api/categories/:category_id', async (req, res) => {
    try {
        const result = await pool.query(
            'DELETE FROM categories WHERE category_id = $1 RETURNING *',
            [req.params.category_id]
        );

        if (!result.rows.length) {
            return res.status(404).json({
                message: 'Category not found'
            });
        }

        res.json({
            message: 'Category deleted successfully!'
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: 'Cannot delete this category because it may be used by products.'
        });
    }
});

// STUDENT REGISTRATION
app.post('/api/register', async (req, res) => {
    try {
        const {
            full_name,
            email,
            password,
            phone,
            hostel_room
        } = req.body;

        if (!full_name?.trim() || !email?.trim() || !password) {
            return res.status(400).json({
                message: 'Name, email and password are required'
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                message: 'Password must contain at least 6 characters'
            });
        }

        if (!hostel_room?.trim()) {
            return res.status(400).json({
                message: 'Hostel room is required'
            });
        }

        const cleanEmail = email.trim().toLowerCase();

        const existing = await pool.query(
            'SELECT student_id FROM students WHERE email = $1',
            [cleanEmail]
        );

        if (existing.rows.length) {
            return res.status(409).json({
                message: 'Email is already registered'
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const result = await pool.query(
            `INSERT INTO students
             (full_name, email, password_hash, phone, hostel_room)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING student_id, full_name, email, phone,
                       hostel_room, role, is_verified, is_blocked`,
            [
                full_name.trim(),
                cleanEmail,
                hashedPassword,
                phone || null,
                hostel_room.trim()
            ]
        );

        res.status(201).json({
            message: 'Student registered successfully!',
            student: result.rows[0]
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Student registration failed'
        });
    }
});

// STUDENT LOGIN
app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: 'Email and password are required'
            });
        }

        const result = await pool.query(
            'SELECT * FROM students WHERE email = $1',
            [email.trim().toLowerCase()]
        );

        if (!result.rows.length) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }

        const student = result.rows[0];
        const matched = await bcrypt.compare(
            password,
            student.password_hash
        );

        if (!matched) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }

        if (student.is_blocked) {
            return res.status(403).json({
                message: 'Your account has been blocked'
            });
        }

        res.json({
            message: 'Login successful!',
            student: {
                student_id: student.student_id,
                full_name: student.full_name,
                email: student.email,
                phone: student.phone,
                hostel_room: student.hostel_room,
                role: student.role,
                is_verified: student.is_verified,
                is_blocked: student.is_blocked
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Login failed'
        });
    }
});

// SHARED PRODUCT QUERY
const productSelect = `
    SELECT products.*,
           categories.category_name,
           students.full_name AS seller_name
    FROM products
    LEFT JOIN categories
        ON products.category_id = categories.category_id
    LEFT JOIN students
        ON products.seller_id = students.student_id
`;

// GET ALL PRODUCTS
app.get('/api/products', async (req, res) => {
    try {
        const result = await pool.query(
            `${productSelect}
             ORDER BY products.created_at DESC`
        );

        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Failed to fetch products'
        });
    }
});

// ADD PRODUCT - VERIFIED STUDENTS ONLY
app.post('/api/products', async (req, res) => {
    try {
        const {
            seller_id,
            category_id,
            product_name,
            description,
            price,
            availability_date,
            condition,
            image_url
        } = req.body;

        if (
            !seller_id ||
            !category_id ||
            !product_name?.trim() ||
            !Number.isFinite(Number(price)) ||
            Number(price) <= 0
        ) {
            return res.status(400).json({
                message: 'Seller, category, product name and a valid price are required'
            });
        }

        if (!isValidAvailabilityDate(availability_date)) {
            return res.status(400).json({
                message: `Availability date must be at least two months from today (${getMinimumAvailabilityDate()} or later).`
            });
        }

        const studentResult = await pool.query(
            `SELECT is_verified, is_blocked
             FROM students
             WHERE student_id = $1`,
            [seller_id]
        );

        if (!studentResult.rows.length) {
            return res.status(404).json({
                message: 'Student account not found'
            });
        }

        const student = studentResult.rows[0];

        if (student.is_blocked) {
            return res.status(403).json({
                message: 'Your account is blocked. You cannot post products.'
            });
        }

        if (student.is_verified !== true) {
            return res.status(403).json({
                message: 'Your account is not verified. You cannot post products yet.'
            });
        }

        const result = await pool.query(
            `INSERT INTO products
             (seller_id, category_id, product_name, description,
              price, availability_date, condition, image_url, status)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'available')
             RETURNING *`,
            [
                seller_id,
                category_id,
                product_name.trim(),
                description || null,
                Number(price),
                availability_date,
                condition || null,
                image_url || null
            ]
        );

        res.status(201).json({
            message: 'Product added successfully!',
            product: result.rows[0]
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Failed to add product'
        });
    }
});

// GET A STUDENT'S PRODUCTS
app.get('/api/my-products/:student_id', async (req, res) => {
    try {
        const result = await pool.query(
            `${productSelect}
             WHERE products.seller_id = $1
             ORDER BY products.created_at DESC`,
            [req.params.student_id]
        );

        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Failed to fetch your products'
        });
    }
});

// UPDATE PRODUCT
// An unchanged old availability date is allowed when editing.
app.put('/api/products/:product_id', async (req, res) => {
    try {
        const {
            product_name,
            description,
            price,
            category_id,
            availability_date,
            condition,
            image_url
        } = req.body;

        if (
            !product_name?.trim() ||
            !category_id ||
            !Number.isFinite(Number(price)) ||
            Number(price) <= 0
        ) {
            return res.status(400).json({
                message: 'Please provide valid product details'
            });
        }

        const existingResult = await pool.query(
            `SELECT availability_date, status
             FROM products
             WHERE product_id = $1`,
            [req.params.product_id]
        );

        if (!existingResult.rows.length) {
            return res.status(404).json({
                message: 'Product not found'
            });
        }

        const existingDate = existingResult.rows[0].availability_date
            ? new Date(existingResult.rows[0].availability_date)
                .toISOString()
                .slice(0, 10)
            : null;

        if (existingResult.rows[0].status === 'sold') {
            return res.status(400).json({
                message: 'Sold products cannot be edited.'
            });
        }

        const dateIsUnchanged =
            availability_date === existingDate;

        if (
            !dateIsUnchanged &&
            !isValidAvailabilityDate(availability_date)
        ) {
            return res.status(400).json({
                message: `A new availability date must be at least two months from today (${getMinimumAvailabilityDate()} or later).`
            });
        }

        const result = await pool.query(
            `UPDATE products
             SET product_name = $1,
                 description = $2,
                 price = $3,
                 category_id = $4,
                 availability_date = $5,
                 condition = $6,
                 image_url = $7
             WHERE product_id = $8
             RETURNING *`,
            [
                product_name.trim(),
                description || null,
                Number(price),
                category_id,
                availability_date,
                condition || null,
                image_url || null,
                req.params.product_id
            ]
        );

        res.json({
            message: 'Product updated successfully!',
            product: result.rows[0]
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Failed to update product'
        });
    }
});

// DELETE PRODUCT
app.delete('/api/products/:product_id', async (req, res) => {
    try {
        const result = await pool.query(
            'DELETE FROM products WHERE product_id = $1 RETURNING *',
            [req.params.product_id]
        );

        if (!result.rows.length) {
            return res.status(404).json({
                message: 'Product not found'
            });
        }

        res.json({
            message: 'Product deleted successfully!'
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Cannot delete this product because it may have saved items or requests linked to it.'
        });
    }
});

// SAVE PRODUCT
app.post('/api/saved-items', async (req, res) => {
    try {
        const { student_id, product_id } = req.body;

        if (!student_id || !product_id) {
            return res.status(400).json({
                message: 'Student ID and product ID are required'
            });
        }

        const result = await pool.query(
            `INSERT INTO saved_items (student_id, product_id)
             VALUES ($1, $2)
             ON CONFLICT (student_id, product_id) DO NOTHING
             RETURNING *`,
            [student_id, product_id]
        );

        res.status(201).json({
            message: result.rows.length
                ? 'Product saved successfully!'
                : 'Product is already saved',
            saved_item: result.rows[0] || null
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Failed to save product'
        });
    }
});

// GET SAVED PRODUCTS
app.get('/api/saved-items/:student_id', async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT saved_items.saved_id,
                    saved_items.saved_at,
                    products.*,
                    categories.category_name,
                    students.full_name AS seller_name
             FROM saved_items
             JOIN products
                ON saved_items.product_id = products.product_id
             LEFT JOIN categories
                ON products.category_id = categories.category_id
             LEFT JOIN students
                ON products.seller_id = students.student_id
             WHERE saved_items.student_id = $1
             ORDER BY saved_items.saved_at DESC`,
            [req.params.student_id]
        );

        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Failed to fetch saved products'
        });
    }
});

// REMOVE SAVED PRODUCT
app.delete('/api/saved-items/:saved_id', async (req, res) => {
    try {
        const result = await pool.query(
            'DELETE FROM saved_items WHERE saved_id = $1 RETURNING *',
            [req.params.saved_id]
        );

        if (!result.rows.length) {
            return res.status(404).json({
                message: 'Saved item not found'
            });
        }

        res.json({
            message: 'Saved item removed successfully!'
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Failed to remove saved item'
        });
    }
});

// SEND PRODUCT REQUEST
app.post('/api/requests', async (req, res) => {
    let client;

    try {
        client = await pool.connect();

        const { product_id, buyer_id, message } = req.body;

        if (!product_id || !buyer_id) {
            return res.status(400).json({
                message: 'Product ID and buyer ID are required'
            });
        }

        await client.query('BEGIN');

        const productResult = await client.query(
            `SELECT seller_id, product_name, status
             FROM products
             WHERE product_id = $1
             FOR UPDATE`,
            [product_id]
        );

        if (!productResult.rows.length) {
            await client.query('ROLLBACK');

            return res.status(404).json({
                message: 'Product not found'
            });
        }

        const product = productResult.rows[0];

        if (Number(product.seller_id) === Number(buyer_id)) {
            await client.query('ROLLBACK');

            return res.status(400).json({
                message: 'You cannot request your own product'
            });
        }

        if (product.status && product.status !== 'available') {
            await client.query('ROLLBACK');

            return res.status(400).json({
                message: 'This product is no longer available'
            });
        }

        const buyerResult = await client.query(
            `SELECT full_name, is_blocked
             FROM students
             WHERE student_id = $1`,
            [buyer_id]
        );

        if (!buyerResult.rows.length) {
            await client.query('ROLLBACK');

            return res.status(404).json({
                message: 'Buyer not found'
            });
        }

        if (buyerResult.rows[0].is_blocked) {
            await client.query('ROLLBACK');

            return res.status(403).json({
                message: 'Your account is blocked'
            });
        }

        const existingRequest = await client.query(
            `SELECT request_id
             FROM requests
             WHERE product_id = $1
               AND buyer_id = $2
               AND status = 'pending'`,
            [product_id, buyer_id]
        );

        if (existingRequest.rows.length) {
            await client.query('ROLLBACK');

            return res.status(409).json({
                message: 'You already have a pending request for this product'
            });
        }

        const requestResult = await client.query(
            `INSERT INTO requests
             (product_id, buyer_id, seller_id, message)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [
                product_id,
                buyer_id,
                product.seller_id,
                message || null
            ]
        );

        await client.query(
            `INSERT INTO notifications (student_id, title, message)
             VALUES ($1, $2, $3)`,
            [
                product.seller_id,
                'New Product Request',
                `${buyerResult.rows[0].full_name} has requested ${product.product_name}.`
            ]
        );

        await client.query('COMMIT');

        res.status(201).json({
            message: 'Product request sent successfully!',
            request: requestResult.rows[0]
        });
    } catch (error) {
        console.error('PURCHASE REQUEST ERROR:', error);

        if (client) {
            try {
                await client.query('ROLLBACK');
            } catch (rollbackError) {
                console.error('ROLLBACK ERROR:', rollbackError);
            }
        }

        res.status(500).json({
            message: 'Failed to send product request',
            error: error.message
        });
    } finally {
        if (client) client.release();
    }
});

// GET STUDENT REQUESTS
app.get('/api/requests/:student_id', async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT requests.*,
                    products.product_name,
                    buyers.full_name AS buyer_name,
                    sellers.full_name AS seller_name
             FROM requests
             JOIN products
                ON requests.product_id = products.product_id
             JOIN students AS buyers
                ON requests.buyer_id = buyers.student_id
             JOIN students AS sellers
                ON requests.seller_id = sellers.student_id
             WHERE requests.buyer_id = $1
                OR requests.seller_id = $1
             ORDER BY requests.created_at DESC`,
            [req.params.student_id]
        );

        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Failed to fetch requests'
        });
    }
});

// ACCEPT OR REJECT REQUEST
app.put('/api/requests/:request_id', async (req, res) => {
    let client;

    try {
        client = await pool.connect();

        const { status } = req.body;
        const { request_id } = req.params;

        if (!['accepted', 'rejected'].includes(status)) {
            return res.status(400).json({
                message: 'Invalid request status'
            });
        }

        await client.query('BEGIN');

        const requestResult = await client.query(
            `SELECT requests.request_id,
                    requests.product_id,
                    requests.buyer_id,
                    requests.seller_id,
                    requests.status,
                    products.product_name,
                    products.status AS product_status
             FROM requests
             JOIN products
                ON requests.product_id = products.product_id
             WHERE requests.request_id = $1
             FOR UPDATE OF requests, products`,
            [request_id]
        );

        if (!requestResult.rows.length) {
            await client.query('ROLLBACK');

            return res.status(404).json({
                message: 'Request not found'
            });
        }

        const request = requestResult.rows[0];

        if (request.status !== 'pending') {
            await client.query('ROLLBACK');

            return res.status(400).json({
                message: 'This request has already been processed'
            });
        }

        if (status === 'rejected') {
            const updated = await client.query(
                `UPDATE requests
                 SET status = 'rejected'
                 WHERE request_id = $1
                 RETURNING *`,
                [request_id]
            );

            await client.query(
                `INSERT INTO notifications (student_id, title, message)
                 VALUES ($1, $2, $3)`,
                [
                    request.buyer_id,
                    'Request rejected',
                    `Your request for ${request.product_name} has been rejected.`
                ]
            );

            await client.query('COMMIT');

            return res.json({
                message: 'Request rejected successfully!',
                request: updated.rows[0]
            });
        }

        if (
            request.product_status &&
            request.product_status !== 'available'
        ) {
            await client.query('ROLLBACK');

            return res.status(409).json({
                message: 'This product has already been sold or is unavailable.'
            });
        }

        const soldResult = await client.query(
            `UPDATE products
             SET status = 'sold'
             WHERE product_id = $1
               AND (status = 'available' OR status IS NULL)
             RETURNING product_id`,
            [request.product_id]
        );

        if (!soldResult.rows.length) {
            await client.query('ROLLBACK');

            return res.status(409).json({
                message: 'This product is no longer available.'
            });
        }

        const updated = await client.query(
            `UPDATE requests
             SET status = 'accepted'
             WHERE request_id = $1
             RETURNING *`,
            [request_id]
        );

        const otherRequests = await client.query(
            `UPDATE requests
             SET status = 'rejected'
             WHERE product_id = $1
               AND request_id <> $2
               AND status = 'pending'
             RETURNING buyer_id`,
            [request.product_id, request_id]
        );

        await client.query(
            `INSERT INTO notifications (student_id, title, message)
             VALUES ($1, $2, $3)`,
            [
                request.buyer_id,
                'Request accepted',
                `Your request for ${request.product_name} has been accepted.`
            ]
        );

        for (const otherRequest of otherRequests.rows) {
            await client.query(
                `INSERT INTO notifications (student_id, title, message)
                 VALUES ($1, $2, $3)`,
                [
                    otherRequest.buyer_id,
                    'Request rejected',
                    `Your request for ${request.product_name} was rejected because the product has been sold to another buyer.`
                ]
            );
        }

        await client.query('COMMIT');

        res.json({
            message: 'Request accepted successfully! Product marked as sold.',
            request: updated.rows[0],
            other_requests_rejected: otherRequests.rowCount
        });
    } catch (error) {
        console.error('REQUEST UPDATE ERROR:', error);

        if (client) {
            try {
                await client.query('ROLLBACK');
            } catch (rollbackError) {
                console.error('ROLLBACK ERROR:', rollbackError);
            }
        }

        res.status(500).json({
            message: 'Failed to update request',
            error: error.message
        });
    } finally {
        if (client) client.release();
    }
});

// NOTIFICATIONS
app.get('/api/notifications/:student_id', async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT *
             FROM notifications
             WHERE student_id = $1
             ORDER BY created_at DESC`,
            [req.params.student_id]
        );

        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Failed to fetch notifications'
        });
    }
});

app.put('/api/notifications/:notification_id/read', async (req, res) => {
    try {
        const result = await pool.query(
            `UPDATE notifications
             SET is_read = TRUE
             WHERE notification_id = $1
             RETURNING *`,
            [req.params.notification_id]
        );

        if (!result.rows.length) {
            return res.status(404).json({
                message: 'Notification not found'
            });
        }

        res.json({
            message: 'Notification marked as read!',
            notification: result.rows[0]
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Failed to update notification'
        });
    }
});

app.post('/api/notifications', async (req, res) => {
    try {
        const { student_id, title, message } = req.body;

        if (!student_id || !title || !message) {
            return res.status(400).json({
                message: 'Student ID, title and message are required'
            });
        }

        const result = await pool.query(
            `INSERT INTO notifications (student_id, title, message)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [student_id, title, message]
        );

        res.status(201).json({
            message: 'Notification created successfully!',
            notification: result.rows[0]
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Failed to create notification'
        });
    }
});

// STUDENT PROFILE
app.get('/api/students/:student_id', async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT student_id, full_name, email, phone,
                    hostel_room, role, is_verified, is_blocked
             FROM students
             WHERE student_id = $1`,
            [req.params.student_id]
        );

        if (!result.rows.length) {
            return res.status(404).json({
                message: 'Student not found'
            });
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Failed to fetch profile'
        });
    }
});

app.put('/api/students/:student_id', async (req, res) => {
    try {
        const { full_name, phone, hostel_room } = req.body;

        if (!full_name?.trim()) {
            return res.status(400).json({
                message: 'Full name is required'
            });
        }

        const result = await pool.query(
            `UPDATE students
             SET full_name = $1,
                 phone = $2,
                 hostel_room = $3
             WHERE student_id = $4
             RETURNING student_id, full_name, email, phone, hostel_room`,
            [
                full_name.trim(),
                phone || null,
                hostel_room || null,
                req.params.student_id
            ]
        );

        if (!result.rows.length) {
            return res.status(404).json({
                message: 'Student not found'
            });
        }

        res.json({
            message: 'Profile updated successfully!',
            student: result.rows[0]
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Failed to update profile'
        });
    }
});

// ADMIN: STUDENTS
app.get('/api/admin/students', async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT student_id, full_name, email, phone,
                    hostel_room, role, is_verified, is_blocked, created_at
             FROM students
             ORDER BY created_at DESC`
        );

        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Failed to fetch students'
        });
    }
});

app.put('/api/admin/students/:student_id/verify', async (req, res) => {
    try {
        const result = await pool.query(
            `UPDATE students
             SET is_verified = TRUE
             WHERE student_id = $1
             RETURNING student_id, full_name, email, is_verified`,
            [req.params.student_id]
        );

        if (!result.rows.length) {
            return res.status(404).json({
                message: 'Student not found'
            });
        }

        res.json({
            message: 'Student verified successfully!',
            student: result.rows[0]
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Failed to verify student'
        });
    }
});

app.put('/api/admin/students/:student_id/block', async (req, res) => {
    try {
        const result = await pool.query(
            `UPDATE students
             SET is_blocked = TRUE
             WHERE student_id = $1
             RETURNING student_id, full_name, email, is_blocked`,
            [req.params.student_id]
        );

        if (!result.rows.length) {
            return res.status(404).json({
                message: 'Student not found'
            });
        }

        res.json({
            message: 'Student blocked successfully!',
            student: result.rows[0]
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Failed to block student'
        });
    }
});

app.put('/api/admin/students/:student_id/unblock', async (req, res) => {
    try {
        const result = await pool.query(
            `UPDATE students
             SET is_blocked = FALSE
             WHERE student_id = $1
             RETURNING student_id, full_name, email, is_blocked`,
            [req.params.student_id]
        );

        if (!result.rows.length) {
            return res.status(404).json({
                message: 'Student not found'
            });
        }

        res.json({
            message: 'Student unblocked successfully!',
            student: result.rows[0]
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Failed to unblock student'
        });
    }
});

// ADMIN: PRODUCT MANAGEMENT
app.get('/api/admin/products', async (req, res) => {
    try {
        const result = await pool.query(
            `${productSelect}
             ORDER BY products.created_at DESC`
        );

        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Failed to fetch admin products'
        });
    }
});

app.delete('/api/admin/products/:product_id', async (req, res) => {
    try {
        const result = await pool.query(
            `DELETE FROM products
             WHERE product_id = $1
             RETURNING product_id, product_name`,
            [req.params.product_id]
        );

        if (!result.rows.length) {
            return res.status(404).json({
                message: 'Product not found'
            });
        }

        res.json({
            message: 'Product removed successfully!',
            product: result.rows[0]
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Cannot remove this product because it may have linked saved items or requests.'
        });
    }
});

// STUDENT: REPORT A PRODUCT
app.post('/api/reports', async (req, res) => {
    try {
        const {
            product_id,
            reporter_id,
            reason,
            details
        } = req.body;

        const allowedReasons = [
            'Inappropriate content',
            'Fake or misleading listing',
            'Incorrect price',
            'Prohibited item',
            'Other'
        ];

        if (!product_id || !reporter_id || !reason) {
            return res.status(400).json({
                message: 'Product, student and report reason are required'
            });
        }

        if (!allowedReasons.includes(reason)) {
            return res.status(400).json({
                message: 'Please select a valid report reason'
            });
        }

        const productResult = await pool.query(
            `SELECT product_id, seller_id, product_name
             FROM products
             WHERE product_id = $1`,
            [product_id]
        );

        if (!productResult.rows.length) {
            return res.status(404).json({
                message: 'Product not found'
            });
        }

        if (
            Number(productResult.rows[0].seller_id) ===
            Number(reporter_id)
        ) {
            return res.status(400).json({
                message: 'You cannot report your own product'
            });
        }

        const studentResult = await pool.query(
            `SELECT student_id, is_blocked
             FROM students
             WHERE student_id = $1`,
            [reporter_id]
        );

        if (!studentResult.rows.length) {
            return res.status(404).json({
                message: 'Student not found'
            });
        }

        if (studentResult.rows[0].is_blocked) {
            return res.status(403).json({
                message: 'Blocked accounts cannot submit reports'
            });
        }

        const duplicate = await pool.query(
            `SELECT report_id
             FROM product_reports
             WHERE product_id = $1
               AND reporter_id = $2
               AND status = 'pending'`,
            [product_id, reporter_id]
        );

        if (duplicate.rows.length) {
            return res.status(409).json({
                message: 'You already have a pending report for this product'
            });
        }

        const result = await pool.query(
            `INSERT INTO product_reports
             (product_id, reporter_id, reason, details)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [
                product_id,
                reporter_id,
                reason,
                details?.trim() || null
            ]
        );

        res.status(201).json({
            message: 'Your report has been submitted to the admin.',
            report: result.rows[0]
        });
    } catch (error) {
        console.error('REPORT SUBMISSION ERROR:', error);
        res.status(500).json({
            message: 'Failed to submit report'
        });
    }
});

// ADMIN: VIEW ALL REPORTS
app.get('/api/admin/reports', async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                r.report_id,
                r.product_id,
                r.reporter_id,
                r.reason,
                r.details,
                r.status,
                r.created_at,
                r.resolved_at,
                r.resolved_by,
                p.product_name,
                p.price,
                reporter.full_name AS reporter_name,
                reporter.email AS reporter_email,
                seller.full_name AS seller_name
             FROM product_reports r
             LEFT JOIN products p
                ON r.product_id = p.product_id
             LEFT JOIN students reporter
                ON r.reporter_id = reporter.student_id
             LEFT JOIN students seller
                ON p.seller_id = seller.student_id
             ORDER BY
                CASE WHEN r.status = 'pending' THEN 0 ELSE 1 END,
                r.created_at DESC`
        );

        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Failed to fetch reports'
        });
    }
});

// ADMIN: RESOLVE A REPORT
app.put('/api/admin/reports/:report_id/resolve', async (req, res) => {
    try {
        const { admin_id } = req.body || {};

        const result = await pool.query(
            `UPDATE product_reports
             SET status = 'resolved',
                 resolved_at = CURRENT_TIMESTAMP,
                 resolved_by = $2
             WHERE report_id = $1
               AND status = 'pending'
             RETURNING *`,
            [req.params.report_id, admin_id || null]
        );

        if (!result.rows.length) {
            return res.status(404).json({
                message: 'Pending report not found. It may already be resolved.'
            });
        }

        res.json({
            message: 'Report marked as resolved!',
            report: result.rows[0]
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Failed to resolve report'
        });
    }
});

// ADMIN STATISTICS
app.get('/api/admin/stats', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                (SELECT COUNT(*) FROM students) AS total_students,
                (SELECT COUNT(*) FROM products) AS total_products,
                (SELECT COUNT(*) FROM products
                    WHERE status = 'available' OR status IS NULL)
                    AS available_products,
                (SELECT COUNT(*) FROM products
                    WHERE status = 'sold') AS sold_products,
                (SELECT COUNT(*) FROM requests
                    WHERE status = 'pending') AS pending_requests,
                (SELECT COUNT(*) FROM categories) AS total_categories,
                (SELECT COUNT(*) FROM product_reports
                    WHERE status = 'pending') AS pending_reports,
                (SELECT COUNT(*) FROM product_reports
                    WHERE status = 'resolved') AS resolved_reports
        `);

        res.json({
            message: 'Admin statistics fetched successfully!',
            statistics: result.rows[0]
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Failed to fetch admin statistics'
        });
    }
});

// START SERVER AFTER DATABASE INITIALIZATION
initializeDatabase()
    .then(() => {
        app.listen(PORT, () => {
            console.log(`Server running on http://localhost:${PORT}`);
            console.log('Product reports table is ready.');
        });
    })
    .catch(error => {
        console.error('Database initialization failed:', error);
        process.exit(1);
    });
