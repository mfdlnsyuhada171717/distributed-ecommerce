
const API_URL = '';

// Format angka ke format Indonesia
function formatNumber(value) {
    return Number(value || 0).toLocaleString('id-ID');
}

// Format harga menjadi Rupiah
function formatCurrency(value) {
    return Number(value || 0).toLocaleString('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0
    });
}

// Mengambil data statistik dashboard
async function loadStats() {
    try {
        const response = await fetch(`${API_URL}/stats`);

        if (!response.ok) {
            throw new Error('Gagal mengambil statistik');
        }

        const result = await response.json();
        const stats = result.statistics;

        document.getElementById('totalCustomers').textContent =
            formatNumber(stats.customers);

        document.getElementById('totalProducts').textContent =
            formatNumber(stats.products);

        document.getElementById('totalStock').textContent =
            formatNumber(stats.stock);

    } catch (error) {
        console.error('Stats error:', error);
    }
}

// Mengambil status database shard
async function loadHealth() {
    const shardList = document.getElementById('shardList');

    try {
        const response = await fetch(`${API_URL}/health`);
        const result = await response.json();

        const shards = result.shards || [];
        const healthyCount = shards.filter(
            shard => shard.status === 'healthy'
        ).length;

        document.getElementById('activeShards').textContent =
            `${healthyCount}/${shards.length}`;

        document.getElementById('shardSummary').textContent =
            healthyCount === shards.length
                ? 'Semua database aktif'
                : 'Beberapa database bermasalah';

        if (shards.length === 0) {
            shardList.textContent = 'Tidak ada data shard.';
            return;
        }

        shardList.innerHTML = shards.map(shard => {
            const healthy = shard.status === 'healthy';

            return `
                <div class="shard-card">
                    <h3>${escapeHTML(shard.shard)}</h3>
                    <span class="shard-status ${healthy ? 'healthy' : 'unavailable'}">
                        <span class="status-dot"></span>
                        ${healthy ? 'Healthy' : 'Unavailable'}
                    </span>
                </div>
            `;
        }).join('');

    } catch (error) {
        console.error('Health error:', error);

        document.getElementById('activeShards').textContent = '0';

        shardList.innerHTML = `
            <div class="shard-card">
                <h3>Koneksi gagal</h3>
                <span class="shard-status unavailable">
                    Backend tidak dapat dihubungi
                </span>
            </div>
        `;
    }
}

// Mengambil seluruh data produk
async function loadProducts() {
    const table = document.getElementById('productTable');

    try {
        const response = await fetch(`${API_URL}/products`);

        if (!response.ok) {
            throw new Error('Gagal mengambil produk');
        }

        const result = await response.json();

        document.getElementById('productTotal').textContent =
            `${formatNumber(result.total)} Produk`;

        if (!result.data || result.data.length === 0) {
            table.innerHTML = `
                <tr><td colspan="4">Belum ada produk.</td></tr>
            `;
            return;
        }

        table.innerHTML = result.data.map(product => `
            <tr>
                <td>${escapeHTML(product.id)}</td>
                <td><strong>${escapeHTML(product.name)}</strong></td>
                <td>${formatCurrency(product.price)}</td>
                <td>
                    <span class="shard-tag">
                        ${escapeHTML(product.shard)}
                    </span>
                </td>
            </tr>
        `).join('');

    } catch (error) {
        console.error('Products error:', error);

        table.innerHTML = `
            <tr><td colspan="4">Gagal memuat data produk.</td></tr>
        `;
    }
}

// Mengambil seluruh data pelanggan
async function loadCustomers() {
    const table = document.getElementById('customerTable');

    try {
        const response = await fetch(`${API_URL}/customers`);

        if (!response.ok) {
            throw new Error('Gagal mengambil pelanggan');
        }

        const result = await response.json();

        document.getElementById('customerTotal').textContent =
            `${formatNumber(result.total)} Pelanggan`;

        if (!result.data || result.data.length === 0) {
            table.innerHTML = `
                <tr><td colspan="4">Belum ada pelanggan.</td></tr>
            `;
            return;
        }

        table.innerHTML = result.data.map(customer => `
            <tr>
                <td>${escapeHTML(customer.id)}</td>
                <td><strong>${escapeHTML(customer.name)}</strong></td>
                <td>${escapeHTML(customer.email)}</td>
                <td>
                    <span class="shard-tag">
                        ${escapeHTML(customer.shard)}
                    </span>
                </td>
            </tr>
        `).join('');

    } catch (error) {
        console.error('Customers error:', error);

        table.innerHTML = `
            <tr><td colspan="4">Gagal memuat data pelanggan.</td></tr>
        `;
    }
}

// Mencegah teks dari API diperlakukan sebagai HTML
function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[character]);
}

// Mengirim transaksi pesanan ke backend Saga
async function createOrder(event) {
    event.preventDefault();

    const customerId = Number(
        document.getElementById('customerId').value
    );

    const productId = Number(
        document.getElementById('productId').value
    );

    const quantity = Number(
        document.getElementById('quantity').value
    );

    const resultBox = document.getElementById('orderResult');
    const submitButton = event.currentTarget.querySelector(
        'button[type="submit"]'
    );

    resultBox.hidden = false;
    resultBox.className = 'order-result';
    resultBox.textContent = 'Memproses pesanan...';

    submitButton.disabled = true;
    submitButton.textContent = 'Memproses...';

    try {
        const response = await fetch(`${API_URL}/orders`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                customer_id: customerId,
                product_id: productId,
                quantity: quantity
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.message || 'Transaksi gagal'
            );
        }

        resultBox.className = 'order-result success';

        resultBox.textContent =
            `PESANAN BERHASIL\n\n` +
            `ID Pesanan: ${result.order_id}\n` +
            `Produk: ${result.product}\n` +
            `Jumlah: ${result.quantity}\n` +
            `Total: ${formatCurrency(result.total)}\n` +
            `Sisa Stok: ${result.remaining_stock}\n` +
            `Customer Shard: ${result.customer_shard}\n` +
            `Product Shard: ${result.product_shard}\n` +
            `Status: ${result.status}\n` +
            `Saga: ${result.saga}`;

        document.getElementById('orderForm').reset();

        // Perbarui statistik dan produk setelah transaksi
        await Promise.all([
            loadStats(),
            loadProducts()
        ]);

    } catch (error) {
        resultBox.className = 'order-result error';
        resultBox.textContent =
            `TRANSAKSI GAGAL\n\n${error.message}`;

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = 'Proses Pesanan →';
    }
}

// Refresh seluruh data dashboard
async function loadDashboard() {
    await Promise.all([
        loadStats(),
        loadHealth(),
        loadProducts(),
        loadCustomers()
    ]);
}

// Event listener form pesanan
document.getElementById('orderForm').addEventListener(
    'submit',
    createOrder
);

// Navigasi menu aktif
document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
        document.querySelectorAll('.nav-link').forEach(item => {
            item.classList.remove('active');
        });

        link.classList.add('active');
    });
});

// Jalankan ketika halaman selesai dimuat
document.addEventListener('DOMContentLoaded', loadDashboard);
