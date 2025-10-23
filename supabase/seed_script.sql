-- =============================================================
-- SEED SCRIPT
-- Inserts dummy categories, products, carts, orders, shipments, and payments
-- =============================================================

-- Sync sequences to avoid duplicate key errors
SELECT setval('category_id_seq', COALESCE((SELECT MAX(id) FROM category), 1));
SELECT setval('product_id_seq', COALESCE((SELECT MAX(id) FROM product), 1));

-- Insert categories if they don't already exist
INSERT INTO category (name, parent_id)
SELECT name, NULL FROM (
  VALUES
    ('Electronics'),
    ('Notes'),
    ('Software'),
    ('Lab Equipment'),
    ('Art Supplies'),
    ('Furniture'),
    ('Clothing'),
    ('Miscellaneous'),
    ('Accessories'),
    ('Digital Tools')
) AS new_categories(name)
WHERE NOT EXISTS (
  SELECT 1 FROM category c WHERE c.name = new_categories.name
);

-- Insert products if they don't already exist
INSERT INTO product (title, description, price, stock, image_url, created_at)
SELECT title, description, price, stock, image_url, NOW()
FROM (
  VALUES
    ('Calculus Made Easy', 'Used textbook in good condition, covers differential and integral calculus.', 25.00, 5, 'https://placehold.co/300x300?text=Calculus+Book'),
    ('Physics for Scientists', 'Comprehensive physics textbook, slightly worn edges.', 30.00, 3, 'https://placehold.co/300x300?text=Physics+Book'),
    ('Organic Chemistry Notes', 'Handwritten notes with key exam summaries.', 10.00, 10, 'https://placehold.co/300x300?text=Chemistry+Notes'),
    ('Laptop HP Pavilion', 'Used laptop, 8GB RAM, 256GB SSD, perfect for study use.', 250.00, 2, 'https://placehold.co/300x300?text=HP+Laptop'),
    ('Scientific Calculator', 'Casio FX-991EX, barely used, excellent condition.', 20.00, 4, 'https://placehold.co/300x300?text=Calculator'),
    ('Introduction to Programming', 'Textbook for beginner programmers.', 22.00, 6, 'https://placehold.co/300x300?text=Programming+Book'),
    ('Arduino Starter Kit', 'Electronics kit for student projects.', 45.00, 3, 'https://placehold.co/300x300?text=Arduino'),
    ('Sketchbook Set', 'Art sketchbook and pencils, ideal for design students.', 15.00, 7, 'https://placehold.co/300x300?text=Sketchbook'),
    ('Desk Lamp', 'Small LED lamp, perfect for study desks.', 12.00, 5, 'https://placehold.co/300x300?text=Lamp'),
    ('Used Office Chair', 'Comfortable chair, minor wear, adjustable height.', 40.00, 2, 'https://placehold.co/300x300?text=Chair'),
    ('Math Notes - Year 2', 'Typed notes covering calculus and algebra.', 8.00, 8, 'https://placehold.co/300x300?text=Math+Notes'),
    ('Second-hand iPad', 'iPad for note-taking and study use, good battery life.', 180.00, 1, 'https://placehold.co/300x300?text=iPad'),
    ('Circuit Board Kit', 'For electrical engineering students, includes components.', 28.00, 5, 'https://placehold.co/300x300?text=Circuit+Kit'),
    ('Economics Essentials', 'Macroeconomics textbook with minimal markings.', 25.00, 4, 'https://placehold.co/300x300?text=Economics'),
    ('Stylus Pen', 'Digital stylus compatible with tablets.', 15.00, 6, 'https://placehold.co/300x300?text=Stylus'),
    ('Data Structures Notes', 'Concise handwritten notes for CS students.', 9.00, 10, 'https://placehold.co/300x300?text=CS+Notes'),
    ('Microscope', 'Basic optical microscope for biology studies.', 75.00, 1, 'https://placehold.co/300x300?text=Microscope'),
    ('Whiteboard Set', 'Portable whiteboard with markers and eraser.', 18.00, 3, 'https://placehold.co/300x300?text=Whiteboard'),
    ('USB Flash Drive 64GB', 'Brand new USB for storing assignments and notes.', 12.00, 12, 'https://placehold.co/300x300?text=USB'),
    ('Statistical Analysis Software License', 'Student edition license for analysis tools.', 35.00, 5, 'https://placehold.co/300x300?text=Software')
) AS new_products(title, description, price, stock, image_url)
WHERE NOT EXISTS (
  SELECT 1 FROM product p WHERE p.title = new_products.title
);

-- Insert addresses for users if they don't exist
INSERT INTO address (user_id, label, line1, city, state, postal_code, is_default)
SELECT * FROM (VALUES
  (1, 'Home', '12 Student Ave', 'Springfield', 'CA', '90001', TRUE),
  (2, 'Campus', '45 College St', 'Riverside', 'CA', '92507', TRUE),
  (4, 'Dorm', '23 University Rd', 'Irvine', 'CA', '92612', TRUE)
) AS new_addr(user_id, label, line1, city, state, postal_code, is_default)
WHERE NOT EXISTS (
  SELECT 1 FROM address a WHERE a.user_id = new_addr.user_id AND a.label = new_addr.label
);

-- Create carts for users if not existing
INSERT INTO cart (user_id, created_at)
SELECT u.id, NOW()
FROM (VALUES (1), (2), (4)) AS u(id)
WHERE NOT EXISTS (SELECT 1 FROM cart c WHERE c.user_id = u.id);

-- Add 2 random products to each user’s cart if no cart items exist
INSERT INTO cart_item (cart_id, product_id, qty, unit_price)
SELECT c.id, p.id, 1, p.price
FROM cart c
JOIN LATERAL (
  SELECT id, price FROM product ORDER BY RANDOM() LIMIT 2
) p ON TRUE
WHERE c.user_id IN (1, 2, 4)
  AND NOT EXISTS (
    SELECT 1 FROM cart_item ci WHERE ci.cart_id = c.id
  );

-- Create orders for users if not existing
INSERT INTO "order" (user_id, placed_at, status, total_amount, address_id)
SELECT a.user_id, NOW(), 'pending', 100.00, a.id
FROM address a
WHERE a.user_id IN (1, 2, 4)
  AND NOT EXISTS (
    SELECT 1 FROM "order" o WHERE o.user_id = a.user_id
  );

-- Create shipments for orders if not existing
INSERT INTO shipment (order_id, carrier, tracking_no, status, created_at)
SELECT o.id, 'UPS', CONCAT('TRACK', o.id), 'in transit', NOW()
FROM "order" o
WHERE NOT EXISTS (
  SELECT 1 FROM shipment s WHERE s.order_id = o.id
);

-- Create payments for orders if not existing
INSERT INTO payment (order_id, amount, status, paid_at)
SELECT o.id, 100.00, 'paid', NOW()
FROM "order" o
WHERE NOT EXISTS (
  SELECT 1 FROM payment p WHERE p.order_id = o.id
);