INSERT INTO customers (name, email) VALUES
    ('Alice Johnson', 'alice@example.com'),
    ('Bob Smith', 'bob.smith@example.com'),
    ('Carol White', 'carol.w@example.com');

INSERT INTO products (name, price, stock, category) VALUES
    ('Laptop Pro', 1299.99, 15, 'Electronics'),
    ('Wireless Mouse', 29.99, 100, 'Electronics'),
    ('USB-C Hub', 49.99, 50, 'Accessories'),
    ('Mechanical Keyboard', 89.99, 30, 'Electronics'),
    ('Monitor Stand', 39.99, 45, 'Accessories');

INSERT INTO orders (customer_id, total, status) VALUES
    (1, 1379.97, 'completed'),
    (2, 89.99, 'shipped'),
    (3, 79.98, 'pending');

INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES
    (1, 1, 1, 1299.99),
    (1, 2, 1, 29.99),
    (1, 3, 1, 49.99),
    (2, 4, 1, 89.99),
    (3, 2, 1, 29.99),
    (3, 3, 1, 49.99);
