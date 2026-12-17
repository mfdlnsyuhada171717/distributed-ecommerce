
CREATE TABLE customers (
    id INT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL
);

CREATE TABLE orders (
    id SERIAL PRIMARY KEY,
    customer_id INT NOT NULL,
    total NUMERIC(12,2) NOT NULL,
    status VARCHAR(30) DEFAULT 'PENDING'
);

CREATE TABLE products (
    id INT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    price NUMERIC(12,2) NOT NULL
);

CREATE TABLE inventory (
    product_id INT PRIMARY KEY,
    stock INT NOT NULL
);

INSERT INTO customers VALUES
(2, 'Deni', 'deni@email.com'),
(5, 'Eka', 'eka@email.com'),
(8, 'Fajar', 'fajar@email.com');

INSERT INTO products VALUES
(2, 'Monitor', 1500000),
(5, 'Headset', 350000);

INSERT INTO inventory VALUES
(2, 20),
(5, 40);
