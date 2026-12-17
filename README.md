# Distributed E-Commerce Application

Aplikasi web e-commerce berbasis database terdistribusi menggunakan Node.js, Express.js, PostgreSQL, dan Docker Compose.

Proyek ini dibuat untuk memenuhi tugas mata kuliah yang membahas implementasi database terdistribusi, horizontal fragmentation, scatter-gather query, cross-shard aggregation, Saga transaction, serta pengujian performa.

## Teknologi yang Digunakan

- Node.js
- Express.js
- PostgreSQL 17
- Docker dan Docker Compose
- HTML, CSS, dan JavaScript
- Autocannon untuk pengujian performa

## Arsitektur Sistem

Aplikasi menggunakan tiga database shard PostgreSQL yang berjalan dalam container Docker.

| Shard | Data Customer | Data Product |
|---|---|---|
| Shard 1 | ID 1, 4, 7 | ID 1, 4 |
| Shard 2 | ID 2, 5, 8 | ID 2, 5 |
| Shard 3 | ID 3, 6, 9 | ID 3, 6 |

Pembagian data menggunakan strategi horizontal fragmentation berdasarkan ID dengan operasi modulo.

```js
function getShard(id) {
    const index = (Number(id) - 1) % 3;
    return shards[index];
}
```

## Fitur Utama

1. Single-shard query untuk mengambil data dari shard tertentu.
2. Scatter-gather query untuk mengambil dan menggabungkan data dari beberapa shard.
3. Cross-shard aggregation untuk menghitung statistik dari seluruh shard.
4. Saga transaction untuk menangani transaksi yang melibatkan beberapa shard.
5. Monitoring kesehatan database melalui endpoint health check.
6. Pengujian kegagalan dan pemulihan node database.
7. Dashboard web untuk menampilkan data dan melakukan transaksi.

## Struktur Project

```text
distributed-ecommerce/
├── benchmark/
├── database/
│   ├── shard1/
│   ├── shard2/
│   └── shard3/
├── public/
│   ├── index.html
│   ├── style.css
│   └── app.js
├── src/
│   ├── config/
│   │   └── database.js
│   ├── routes/
│   ├── services/
│   └── server.js
├── docker-compose.yml
├── package.json
└── README.md
```

## Persyaratan Sistem

- Node.js dan npm
- Docker
- Docker Compose
- WSL Ubuntu atau Linux

## Cara Menjalankan Aplikasi

### 1. Clone repository

```bash
git clone https://github.com/mfdlnsyuhada171717/distributed-ecommerce.git
cd distributed-ecommerce
```

### 2. Instalasi dependency

```bash
npm install
```

### 3. Menjalankan database

```bash
docker compose up -d
```

Periksa status container:

```bash
docker compose ps
```

Pastikan ketiga container database berjalan dengan status sehat.

### 4. Menjalankan backend

```bash
SHARD_COUNT=3 node src/server.js
```

### 5. Membuka aplikasi

Buka browser dan akses:

http://localhost:3000

## API Endpoint

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/health` | Memeriksa kesehatan shard |
| GET | `/stats` | Mengambil statistik seluruh shard |
| GET | `/customers` | Scatter-gather data customer |
| GET | `/customers/:id` | Mengambil customer dari shard tertentu |
| GET | `/products` | Scatter-gather data produk |
| POST | `/orders` | Membuat transaksi menggunakan Saga |

## Pengujian Performa

Pengujian dilakukan menggunakan Autocannon dengan konfigurasi:

- Connections: 20
- Duration: 15 detik
- Konfigurasi database: 1 shard, 2 shard, dan 3 shard.

Contoh perintah benchmark:

```bash
npx autocannon -c 20 -d 15 http://localhost:3000/customers
```

Hasil pengujian disimpan dalam direktori `benchmark/`.

## Pengujian Distributed Database

Pengujian meliputi:

1. Pengujian single-shard query.
2. Pengujian scatter-gather query.
3. Pengujian cross-shard aggregation.
4. Pengujian transaksi berhasil dan transaksi gagal menggunakan Saga.
5. Pengujian node failure dengan menghentikan salah satu container.
6. Pengujian pemulihan node setelah container dijalankan kembali.
7. Perbandingan performa konfigurasi 1, 2, dan 3 shard.

## Konsep CAP dan PACELC

Aplikasi membahas kompromi antara ketersediaan data, konsistensi, dan latensi dalam sistem terdistribusi.

Scatter-gather membutuhkan koordinasi beberapa shard sehingga dapat meningkatkan latensi. Saga digunakan untuk mengelola transaksi lintas shard melalui mekanisme kompensasi ketika terjadi kegagalan.

## Repository

GitHub: https://github.com/mfdlnsyuhada171717/distributed-ecommerce

---

**Distributed E-Commerce Application**  
Developed as an academic project for distributed database implementation and performance evaluation.
