-- =============================================================
-- CLEANUP SCRIPT TO REMOVE DUMMY DATA
-- ONLY REMOVES SEED DATA ADDED BY THE PREVIOUS SEED SCRIPT (IF RUN WITHIN THE LAST 24 HOURS)
-- =============================================================

-- Delete payments related to seeded orders
DELETE FROM payment
WHERE order_id IN (
  SELECT o.id FROM "order" o
  WHERE o.user_id IN (1, 2, 4)
    AND o.placed_at >= NOW() - INTERVAL '1 day'
);

-- Delete shipments related to seeded orders
DELETE FROM shipment
WHERE order_id IN (
  SELECT o.id FROM "order" o
  WHERE o.user_id IN (1, 2, 4)
    AND o.placed_at >= NOW() - INTERVAL '1 day'
);

-- Delete seeded orders
DELETE FROM "order"
WHERE user_id IN (1, 2, 4)
  AND placed_at >= NOW() - INTERVAL '1 day';

-- Delete cart items linked to seeded carts
DELETE FROM cart_item
WHERE cart_id IN (
  SELECT c.id FROM cart c
  WHERE c.user_id IN (1, 2, 4)
    AND c.created_at >= NOW() - INTERVAL '1 day'
);

-- Delete seeded carts
DELETE FROM cart
WHERE user_id IN (1, 2, 4)
  AND created_at >= NOW() - INTERVAL '1 day';

-- Delete seeded addresses
DELETE FROM address
WHERE user_id IN (1, 2, 4)
  AND label IN ('Home', 'Campus', 'Dorm');

-- Delete dummy products inserted (exclude your originals by title)
DELETE FROM product
WHERE title IN (
  'Calculus Made Easy',
  'Physics for Scientists',
  'Organic Chemistry Notes',
  'Laptop HP Pavilion',
  'Scientific Calculator',
  'Introduction to Programming',
  'Arduino Starter Kit',
  'Sketchbook Set',
  'Desk Lamp',
  'Used Office Chair',
  'Math Notes - Year 2',
  'Second-hand iPad',
  'Circuit Board Kit',
  'Economics Essentials',
  'Stylus Pen',
  'Data Structures Notes',
  'Microscope',
  'Whiteboard Set',
  'USB Flash Drive 64GB',
  'Statistical Analysis Software License'
);

-- Delete dummy categories inserted (exclude 'Book' and 'Stationery')
DELETE FROM category
WHERE name IN (
  'Electronics',
  'Notes',
  'Software',
  'Lab Equipment',
  'Art Supplies',
  'Furniture',
  'Clothing',
  'Miscellaneous',
  'Accessories',
  'Digital Tools'
);