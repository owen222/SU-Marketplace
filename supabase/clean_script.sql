-- Delete seeded data added in the last 24 hours
DELETE FROM payment
WHERE order_id IN (
  SELECT id FROM "order" WHERE placed_at >= NOW() - INTERVAL '1 day'
);

DELETE FROM shipment
WHERE order_id IN (
  SELECT id FROM "order" WHERE placed_at >= NOW() - INTERVAL '1 day'
);

DELETE FROM order_item
WHERE order_id IN (
  SELECT id FROM "order" WHERE placed_at >= NOW() - INTERVAL '1 day'
);

DELETE FROM "order"
WHERE placed_at >= NOW() - INTERVAL '1 day';

DELETE FROM address
WHERE user_id IN (1, 2, 4)
  AND label IN ('Home', 'Campus', 'Dorm');

DELETE FROM product
WHERE title IN (
  'Algebra Made Simple', 'Chemistry Lab Kit', 'Watercolor Set', 'USB Hub 4-Port', 'Notebook A4',
  'Graphing Calculator', 'Mechanical Pencil Set', 'Laptop Stand', 'Study Lamp', 'Sticky Notes Pack',
  'Economics Workbook', 'Python Programming Guide', 'Arduino Sensor Kit', 'Desk Organizer', 'iPad Case',
  'Chemistry Notes', 'Physics Lab Manual', 'Whiteboard Markers', 'USB Drive 128GB', 'Statistical Software'
);

DELETE FROM category
WHERE name IN (
  'Books','Stationery','Gadgets','Clothing Accessories','Lab Instruments','Furniture Accessories',
  'Software Tools','Digital Devices','Art Materials','Misc Tools'
);