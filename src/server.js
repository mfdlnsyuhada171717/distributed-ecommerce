
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');

const {
    getShard,
    getActiveShards
} = require('./config/database');

const app = express();

app.use(cors());
app.use(express.json());

// Menghubungkan folder frontend ke Express
app.use(express.static(path.join(__dirname, '../public')));

// Single-shard query: mencari satu pelanggan
app.get('/customers/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id < 1) {
            return res.status(400).json({
                message: 'Customer ID tidak valid'
            });
        }

        const shard = getShard(id);

        const result = await shard.pool.query(
            'SELECT * FROM customers WHERE id = $1',
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Customer tidak ditemukan',
                shard: shard.name
            });
        }

        res.json({
            shard: shard.name,
            data: result.rows[0]
        });

    } catch (error) {
        res.status(500).json({
            message: 'Gagal mengambil data customer',
            error: error.message
        });
    }
});

// Scatter-gather: mengambil pelanggan dari semua shard aktif
app.get('/customers', async (req, res) => {
    try {
        const activeShards = getActiveShards();

        const results = await Promise.all(
            activeShards.map(async (shard) => {
                const result = await shard.pool.query(
                    'SELECT * FROM customers ORDER BY id'
                );

                return result.rows.map(row => ({
                    ...row,
                    shard: shard.name
                }));
            })
        );

        res.json({
            total: results.flat().length,
            shards_used: activeShards.length,
            data: results.flat().sort((a, b) => a.id - b.id)
        });

    } catch (error) {
        res.status(500).json({
            message: 'Gagal mengambil data customers',
            error: error.message
        });
    }
});

// Scatter-gather: mengambil produk dari semua shard aktif
app.get('/products', async (req, res) => {
    try {
        const activeShards = getActiveShards();

        const results = await Promise.all(
            activeShards.map(async (shard) => {
                const result = await shard.pool.query(
                    'SELECT * FROM products ORDER BY id'
                );

                return result.rows.map(row => ({
                    ...row,
                    shard: shard.name
                }));
            })
        );

        res.json({
            total: results.flat().length,
            shards_used: activeShards.length,
            data: results.flat().sort((a, b) => a.id - b.id)
        });

    } catch (error) {
        res.status(500).json({
            message: 'Gagal mengambil data products',
            error: error.message
        });
    }
});

// Cross-shard aggregation
app.get('/stats', async (req, res) => {
    try {
        const activeShards = getActiveShards();

        const results = await Promise.all(
            activeShards.map(async (shard) => {
                const result = await shard.pool.query(`
                    SELECT
                        (SELECT COUNT(*) FROM customers) AS total_customers,
                        (SELECT COUNT(*) FROM products) AS total_products,
                        (SELECT COALESCE(SUM(stock), 0) FROM inventory) AS total_stock
                `);

                return result.rows[0];
            })
        );

        const totals = results.reduce((acc, row) => ({
            customers: acc.customers + Number(row.total_customers),
            products: acc.products + Number(row.total_products),
            stock: acc.stock + Number(row.total_stock)
        }), {
            customers: 0,
            products: 0,
            stock: 0
        });

        res.json({
            shards_used: activeShards.length,
            statistics: totals
        });

    } catch (error) {
        res.status(500).json({
            message: 'Gagal menghitung statistik',
            error: error.message
        });
    }
});

// Saga Pattern: transaksi pesanan lintas shard
app.post('/orders', async (req, res) => {
    const customerId = Number(req.body.customer_id);
    const productId = Number(req.body.product_id);
    const quantity = Number(req.body.quantity);

    if (
        !Number.isInteger(customerId) || customerId < 1 ||
        !Number.isInteger(productId) || productId < 1 ||
        !Number.isInteger(quantity) || quantity < 1
    ) {
        return res.status(400).json({
            message: 'customer_id, product_id, dan quantity harus berupa bilangan bulat positif'
        });
    }

    const customerShard = getShard(customerId);
    const productShard = getShard(productId);

    let orderId = null;
    let stockReserved = false;

    try {
        // Langkah 1: periksa produk dan harga di shard produk
        const productResult = await productShard.pool.query(
            'SELECT * FROM products WHERE id = $1',
            [productId]
        );

        if (productResult.rows.length === 0) {
            return res.status(404).json({
                message: 'Produk tidak ditemukan'
            });
        }

        const product = productResult.rows[0];
        const total = Number(product.price) * quantity;

        // Langkah 2: buat pesanan PENDING di shard pelanggan
        const orderResult = await customerShard.pool.query(
            `INSERT INTO orders (customer_id, total, status)
             VALUES ($1, $2, 'PENDING')
             RETURNING *`,
            [customerId, total]
        );

        orderId = orderResult.rows[0].id;

        // Langkah 3: kurangi stok secara atomik di shard produk
        const stockResult = await productShard.pool.query(
            `UPDATE inventory
             SET stock = stock - $1
             WHERE product_id = $2 AND stock >= $1
             RETURNING stock`,
            [quantity, productId]
        );

        if (stockResult.rows.length === 0) {
            // Kompensasi: batalkan pesanan karena stok tidak cukup
            await customerShard.pool.query(
                `UPDATE orders SET status = 'CANCELLED' WHERE id = $1`,
                [orderId]
            );

            return res.status(409).json({
                message: 'Stok produk tidak mencukupi',
                order_id: orderId,
                status: 'CANCELLED'
            });
        }

        stockReserved = true;

        // Langkah 4: konfirmasi pesanan
        await customerShard.pool.query(
            `UPDATE orders SET status = 'CONFIRMED' WHERE id = $1`,
            [orderId]
        );

        res.status(201).json({
            message: 'Pesanan berhasil dibuat',
            order_id: orderId,
            customer_shard: customerShard.name,
            product_shard: productShard.name,
            product: product.name,
            quantity,
            total,
            remaining_stock: stockResult.rows[0].stock,
            status: 'CONFIRMED',
            saga: 'SUCCESS'
        });

    } catch (error) {
        // Kompensasi jika stok sudah dikurangi tetapi proses berikutnya gagal
        if (stockReserved) {
            try {
                await productShard.pool.query(
                    `UPDATE inventory
                     SET stock = stock + $1
                     WHERE product_id = $2`,
                    [quantity, productId]
                );
            } catch (compensationError) {
                console.error(
                    'GAGAL mengembalikan stok:',
                    compensationError.message
                );
            }
        }

        // Batalkan pesanan yang masih tercatat
        if (orderId !== null) {
            try {
                await customerShard.pool.query(
                    `UPDATE orders SET status = 'CANCELLED' WHERE id = $1`,
                    [orderId]
                );
            } catch (compensationError) {
                console.error(
                    'GAGAL membatalkan pesanan:',
                    compensationError.message
                );
            }
        }

        console.error('Saga error:', error.message);

        res.status(503).json({
            message: 'Transaksi gagal atau salah satu shard tidak tersedia',
            order_id: orderId,
            status: orderId ? 'CANCELLED_OR_PENDING' : 'NOT_CREATED',
            saga: 'FAILED',
            error: error.message
        });
    }
});

// Health check
app.get('/health', async (req, res) => {
    const results = await Promise.all(
        getActiveShards().map(async (shard) => {
            try {
                await shard.pool.query('SELECT 1');

                return {
                    shard: shard.name,
                    status: 'healthy'
                };

            } catch (error) {
                return {
                    shard: shard.name,
                    status: 'unavailable'
                };
            }
        })
    );

    const allHealthy = results.every(
        item => item.status === 'healthy'
    );

    res.status(allHealthy ? 200 : 503).json({
        status: allHealthy ? 'healthy' : 'degraded',
        shards: results
    });
});

// Menjalankan server
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server berjalan di http://localhost:${PORT}`);
});
