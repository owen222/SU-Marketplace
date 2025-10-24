-- Additional Categories
INSERT INTO category (name, parent_id)
SELECT name, NULL FROM (
  VALUES
    ('Books'),
    ('Stationery'),
    ('Gadgets'),
    ('Clothing Accessories'),
    ('Lab Instruments'),
    ('Furniture Accessories'),
    ('Software Tools'),
    ('Digital Devices'),
    ('Art Materials'),
    ('Misc Tools')
) AS new_categories(name)
WHERE NOT EXISTS (
  SELECT 1 FROM category c WHERE c.name = new_categories.name
);

-- Additional Products
INSERT INTO product (title, description, price, stock, image_url, created_at)
SELECT title, description, price, stock, image_url, NOW()
FROM (
  VALUES
    ('Algebra Made Simple', 'Comprehensive guide to algebra', 20.00, 5, 'https://placehold.co/300x300?text=Algebra'),
    ('Chemistry Lab Kit', 'Basic kit for chemistry experiments', 50.00, 3, 'https://placehold.co/300x300?text=ChemKit'),
    ('Watercolor Set', 'Art watercolor set with brushes', 15.00, 10, 'https://placehold.co/300x300?text=Watercolor'),
    ('USB Hub 4-Port', 'Convenient USB hub for devices', 12.00, 6, 'https://placehold.co/300x300?text=USBHub'),
    ('Notebook A4', '100-page ruled notebook', 3.00, 20, 'https://placehold.co/300x300?text=Notebook'),
    ('Graphing Calculator', 'Advanced graphing calculator', 35.00, 4, 'https://placehold.co/300x300?text=GraphCalc'),
    ('Mechanical Pencil Set', 'Set of 5 pencils', 7.00, 15, 'https://placehold.co/300x300?text=Pencils'),
    ('Laptop Stand', 'Adjustable laptop stand', 25.00, 5, 'https://placehold.co/300x300?text=LaptopStand'),
    ('Study Lamp', 'LED lamp for desk', 18.00, 6, 'https://placehold.co/300x300?text=StudyLamp'),
    ('Sticky Notes Pack', 'Pack of sticky notes', 5.00, 25, 'https://placehold.co/300x300?text=StickyNotes'),
    ('Economics Workbook', 'Workbook with exercises', 20.00, 8, 'https://placehold.co/300x300?text=EconWB'),
    ('Python Programming Guide', 'Beginner Python guide', 22.00, 7, 'https://placehold.co/300x300?text=Python'),
    ('Arduino Sensor Kit', 'Electronics kit for sensors', 40.00, 3, 'https://placehold.co/300x300?text=ArduinoSensors'),
    ('Desk Organizer', 'Keep your desk tidy', 12.00, 10, 'https://placehold.co/300x300?text=Organizer'),
    ('iPad Case', 'Protective case for iPad', 15.00, 5, 'https://placehold.co/300x300?text=iPadCase'),
    ('Chemistry Notes', 'Concise notes for chemistry', 10.00, 12, 'https://placehold.co/300x300?text=ChemNotes'),
    ('Physics Lab Manual', 'Manual for physics experiments', 18.00, 6, 'https://placehold.co/300x300?text=PhysicsManual'),
    ('Whiteboard Markers', 'Set of 4 markers', 5.00, 15, 'https://placehold.co/300x300?text=Markers'),
    ('USB Drive 128GB', 'Storage drive', 20.00, 8, 'https://placehold.co/300x300?text=USB128'),
    ('Statistical Software', 'Student edition license', 35.00, 5, 'https://placehold.co/300x300?text=StatsSoftware')
) AS new_products(title, description, price, stock, image_url)
WHERE NOT EXISTS (
  SELECT 1 FROM product p WHERE p.title = new_products.title
);

-- Additional Addresses
INSERT INTO address (user_id, label, line1, city, state, postal_code, is_default)
SELECT * FROM (VALUES
  ('3111ffaf-1d69-476d-bbd5-41b9f9ca70f2'::UUID, 'Home', '12 Student Ave', 'Springfield', 'CA', '90001', TRUE),
  ('47a232d4-edc7-4d1b-a050-7a6d49ef5bfe'::UUID, 'Campus', '45 College St', 'Riverside', 'CA', '92507', TRUE),
  ('56e20c56-c742-4ce2-8ae3-391713cabd78'::UUID, 'Dorm', '23 University Rd', 'Irvine', 'CA', '92612', TRUE)
) AS new_addr(user_id, label, line1, city, state, postal_code, is_default)
WHERE NOT EXISTS (
  SELECT 1 FROM address a 
  WHERE a.user_id = new_addr.user_id  -- No need to cast here, as it's already UUID
  AND a.label = new_addr.label
);

-- Additional Orders (15 orders randomly distributed among users)
DO $$
DECLARE
  user_ids UUID[] := ARRAY[
    '3111ffaf-1d69-476d-bbd5-41b9f9ca70f2'::UUID,
    '47a232d4-edc7-4d1b-a050-7a6d49ef5bfe'::UUID,
    '56e20c56-c742-4ce2-8ae3-391713cabd78'::UUID
  ];
  i INT;
  order_user UUID;
  order_addr INT;
  product_ids INT[];
  prod_id INT;
  order_id INT;
BEGIN
  FOR i IN 1..15 LOOP
    order_user := user_ids[ceil(random()*array_length(user_ids,1))];
    SELECT id INTO order_addr FROM address WHERE user_id = order_user LIMIT 1;

    -- Insert order if not exists (simplified check)
    INSERT INTO "order"(user_id, placed_at, status, total_amount, address_id)
    SELECT order_user, NOW(), 'pending', 0, order_addr
    WHERE NOT EXISTS (
      SELECT 1 FROM "order" o WHERE o.user_id = order_user AND o.placed_at >= NOW() - INTERVAL '1 day'
    )
    RETURNING id INTO order_id;

    IF order_id IS NOT NULL THEN
      -- Pick 1-3 random products for order
      SELECT array_agg(id) INTO product_ids FROM (
        SELECT id FROM product ORDER BY RANDOM() LIMIT (1 + floor(random()*3)::int)
      ) t;

      FOREACH prod_id IN ARRAY product_ids LOOP
        INSERT INTO order_item(order_id, product_id, qty, unit_price)
        SELECT order_id, prod_id, 1, (SELECT price FROM product WHERE id=prod_id);
      END LOOP;

      -- Update total_amount
      UPDATE "order"
      SET total_amount = (SELECT COALESCE(SUM(qty*unit_price),0) FROM order_item)
      WHERE id = order_id;

      -- Create shipment
      INSERT INTO shipment(order_id, carrier, tracking_no, status, created_at)
      VALUES(order_id, 'FedEx', CONCAT('TRACK', order_id), 'in transit', NOW());

      -- Create payment
      INSERT INTO payment(order_id, amount, status, paid_at)
      VALUES(order_id, (SELECT total_amount FROM "order" WHERE id=order_id), 'paid', NOW());
    END IF;
  END LOOP;
END$$;