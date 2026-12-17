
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
(1, 'Andi', 'andi@email.com'),
(4, 'Budi', 'budi@email.com'),
(7, 'Citra', 'citra@email.com');

INSERT INTO products VALUES
(1, 'Keyboard', 250000),
(4, 'Mouse', 100000);

INSERT INTO inventory VALUES
(1, 50),
(4, 30);
