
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
(3, 'Gilang', 'gilang@email.com'),
(6, 'Hana', 'hana@email.com'),
(9, 'Indra', 'indra@email.com');

INSERT INTO products VALUES
(3, 'Laptop Stand', 200000),
(6, 'Webcam', 450000);

INSERT INTO inventory VALUES
(3, 15),
(6, 25);
