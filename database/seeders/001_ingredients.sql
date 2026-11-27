-- Seed master data bahan makanan (aman dijalankan berulang: INSERT IGNORE
-- melewati bahan yang namanya sudah ada).
--   mysql -u root -p smart_recipe_db < database/seeders/001_ingredients.sql
USE smart_recipe_db;

INSERT IGNORE INTO ingredients (nama_bahan, kategori) VALUES
-- Protein hewani
('Telur Ayam','Protein'),('Dada Ayam Fillet','Protein'),('Paha Ayam','Protein'),
('Daging Sapi Giling','Protein'),('Daging Sapi Has','Protein'),('Sosis Sapi','Protein'),
('Ikan Kembung','Protein'),('Ikan Salmon','Protein'),('Ikan Tuna','Protein'),
('Udang','Protein'),('Cumi','Protein'),('Telur Puyuh','Protein'),('Bakso Sapi','Protein'),
-- Protein nabati
('Tahu','Protein'),('Tempe','Protein'),('Kacang Merah','Protein'),('Kacang Tanah','Protein'),
-- Sayuran
('Tomat Segar','Sayuran'),('Bawang Merah','Sayuran'),('Bawang Putih','Sayuran'),
('Bawang Bombay','Sayuran'),('Wortel','Sayuran'),('Kentang','Sayuran'),('Kol','Sayuran'),
('Brokoli','Sayuran'),('Bayam','Sayuran'),('Kangkung','Sayuran'),('Sawi Hijau','Sayuran'),
('Buncis','Sayuran'),('Jamur Kancing','Sayuran'),('Jagung Manis','Sayuran'),
('Timun','Sayuran'),('Terong','Sayuran'),('Labu Siam','Sayuran'),('Kembang Kol','Sayuran'),
('Paprika','Sayuran'),('Daun Bawang','Sayuran'),('Seledri','Sayuran'),('Tauge','Sayuran'),
('Cabai Merah','Sayuran'),('Cabai Rawit','Sayuran'),('Jahe','Sayuran'),('Kunyit','Sayuran'),
-- Karbohidrat
('Nasi Putih','Karbohidrat'),('Mie Instan','Karbohidrat'),('Roti Tawar','Karbohidrat'),
('Oat','Karbohidrat'),('Pasta Spaghetti','Karbohidrat'),('Bihun','Karbohidrat'),
('Tepung Terigu','Karbohidrat'),('Ubi Jalar','Karbohidrat'),('Singkong','Karbohidrat'),
-- Buah
('Pisang','Buah'),('Apel','Buah'),('Jeruk Nipis','Buah'),('Alpukat','Buah'),('Mangga','Buah'),
-- Produk susu
('Susu Segar','Produk Susu'),('Keju Cheddar','Produk Susu'),('Mentega','Produk Susu'),
('Yogurt Plain','Produk Susu'),
-- Bumbu dan bahan dapur
('Santan','Bumbu'),('Minyak Goreng','Bumbu'),('Garam','Bumbu'),('Gula Pasir','Bumbu'),
('Kecap Manis','Bumbu'),('Saus Tiram','Bumbu'),('Merica Bubuk','Bumbu'),('Kaldu Bubuk','Bumbu'),
('Daun Salam','Bumbu'),('Serai','Bumbu'),('Lengkuas','Bumbu');
