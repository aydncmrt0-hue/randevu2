-- Demo verisi: bir kuaför ve birkaç hizmet
INSERT INTO shops (slug, name, open_hour, close_hour)
VALUES ('demo-kuafor', 'Demo Kuaför', 9, 19)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO services (shop_id, name, duration_min, price_try)
SELECT s.id, v.name, v.duration_min, v.price_try
FROM shops s
CROSS JOIN (VALUES
  ('Saç kesimi', 30, 400),
  ('Sakal tıraşı', 20, 250),
  ('Saç kesimi + sakal', 50, 600)
) AS v(name, duration_min, price_try)
WHERE s.slug = 'demo-kuafor'
  AND NOT EXISTS (
    SELECT 1 FROM services x WHERE x.shop_id = s.id AND x.name = v.name
  );
