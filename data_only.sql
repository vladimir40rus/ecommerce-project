--
-- PostgreSQL database dump
--

\restrict v9KBiDW5oO290p7mPqPEgbyyITuSDlCm8wCKfYSK1MTY6X3v3ub5pOzxdbys3cx

-- Dumped from database version 18.3
-- Dumped by pg_dump version 18.4 (Homebrew)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Data for Name: alembic_version; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.alembic_version (version_num) VALUES ('39b8580197f9');


--
-- Data for Name: categories; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.categories (id, name, parent_id, is_active) VALUES (1, 'Smartphone', NULL, true);
INSERT INTO public.categories (id, name, parent_id, is_active) VALUES (2, 'Xiaomi', 1, true);
INSERT INTO public.categories (id, name, parent_id, is_active) VALUES (4, 'Apple', 1, true);
INSERT INTO public.categories (id, name, parent_id, is_active) VALUES (3, 'Samsung', 1, true);


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.users (id, email, hashed_password, is_active, role) VALUES (1, 'seller@example.com', '$2b$12$0ZGBgXPCUnv7863ETS.1NuEa6OieaB3OhloH1fjtFTT.H81O43.WO', true, 'seller');
INSERT INTO public.users (id, email, hashed_password, is_active, role) VALUES (2, 'buyer@example.com', '$2b$12$rgnJ/graWmXZDPuu4K9FVeyaM8.AtL3/buMIkAZu49tGUQV4IMe6.', true, 'buyer');
INSERT INTO public.users (id, email, hashed_password, is_active, role) VALUES (3, 'seller2@example.com', '$2b$12$1oX32fwrA750GTwBUJURx.cMro/AR30PpwwbB1VvPro4zglUnkOnq', true, 'seller');
INSERT INTO public.users (id, email, hashed_password, is_active, role) VALUES (5, 'admin@example.com', '$2b$12$.a4.9Dm3.PY0NRf1GRLdC.e5OnuDQp/Ik4RHmVkcl8QYJYwervqQa', true, 'admin');
INSERT INTO public.users (id, email, hashed_password, is_active, role) VALUES (4, 'buyer1@example.com', '$2b$12$NWYKVBejvwrDMp/eOHHM2uvkS1XDArYNx34t8.6uQBWAgJlfm.dla', true, 'buyer');
INSERT INTO public.users (id, email, hashed_password, is_active, role) VALUES (6, 'seller3@example.com', '$2b$12$Rz.2GrH.Phzhz7OWrIjK5.BygWmbdiFPwAwGcF3gQYZ9jQQCX86Oa', true, 'seller');
INSERT INTO public.users (id, email, hashed_password, is_active, role) VALUES (7, 'seller4@example.com', '$2b$12$zXhPtgVM1QICYE6p8qWl.OnFbeiF3j1teyignRCQqQrjw1FVE/LV.', true, 'seller');
INSERT INTO public.users (id, email, hashed_password, is_active, role) VALUES (9, 'buyer2@example.com', '$2b$12$wRu3HuLilIXqCh9ro/UYkeGtknNv5LxJD3.eqOKYYtdRCACQwcxhG', true, 'buyer');


--
-- Data for Name: products; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.products (id, name, description, price, image_url, stock, is_active, category_id, seller_id, rating, created_at, updated_at) VALUES (4, 'Test11', 'hello', 666666.00, '/media/products/817571b3-ef36-4b1b-beab-c06056c4eaa0.jpg', 66, false, 4, 1, 5, '2026-08-14 18:58:41.279892+03', '2026-09-27 21:47:30.849271+03');
INSERT INTO public.products (id, name, description, price, image_url, stock, is_active, category_id, seller_id, rating, created_at, updated_at) VALUES (8, 'iPhone 15', 'iPhone 15'', ''Флагман 6.1" OLED, чип A16 Bionic, двойная камера 48 МП и Dynamic Island', 75000.00, '/media/products/e96d0f4a-65d1-424c-9691-b3bc976e47ee.png', 12, true, 4, 1, 0, '2026-08-14 18:58:41.279892+03', '2026-11-06 18:56:33.95108+03');
INSERT INTO public.products (id, name, description, price, image_url, stock, is_active, category_id, seller_id, rating, created_at, updated_at) VALUES (11, 'iPhone 14', 'iPhone 14'', ''Флагман 6.1" OLED, чип A15 Bionic, двойная камера 12 МП', 65000.00, '/media/products/3a040ec9-f1fa-4345-acac-edd0cb238a30.png', 15, true, 4, 1, 0, '2026-08-14 18:58:41.279892+03', '2026-11-06 18:52:08.664316+03');
INSERT INTO public.products (id, name, description, price, image_url, stock, is_active, category_id, seller_id, rating, created_at, updated_at) VALUES (14, 'iPhone 13 Plus', 'Флагман 6.8" OLED, чип A15 Bionic, двойная камера 12 МП, батарея 3240 мАч', 60000.00, '/media/products/730d78c0-8a5d-4dd4-a38c-c1192cfd5414.png', 20, true, 4, 1, 0, '2026-08-14 18:58:41.279892+03', '2026-11-06 18:48:06.066396+03');
INSERT INTO public.products (id, name, description, price, image_url, stock, is_active, category_id, seller_id, rating, created_at, updated_at) VALUES (23, 'iPhone XS Max', 'iPhone XS Max'', ''Флагман с 6.5" Super Retina OLED, чипом A12 Bionic и двойной камерой 12 МП', 40000.00, '/media/products/7ff03ae9-e8d4-4317-8a04-baddd1eb757c.png', 8, true, 4, 1, 0, '2026-08-14 18:58:41.279892+03', '2026-11-06 19:10:27.22122+03');
INSERT INTO public.products (id, name, description, price, image_url, stock, is_active, category_id, seller_id, rating, created_at, updated_at) VALUES (6, 'iPhone 15 Pro Max', 'iPhone 15 Pro Max'', ''Флагман 6.7" Super Retina XDR, чип A17 Pro, тройная камера 48 МП, титановый корпус', 105000.00, '/media/products/053fc0fc-ff7b-4150-aecf-d9d08e0a7749.png', 2, true, 4, 1, 2, '2026-08-14 18:58:41.279892+03', '2026-11-27 19:38:38.321223+03');
INSERT INTO public.products (id, name, description, price, image_url, stock, is_active, category_id, seller_id, rating, created_at, updated_at) VALUES (16, 'iPhone 12 Pro Max', 'Флагман 6.1" OLED, чип A15 Bionic, двойная камера 12 МП, батарея 3240 мАч', 65000.00, '/media/products/cd663e36-7e49-4652-b143-11140940e6da.png', 3, true, 4, 1, 0, '2026-08-14 18:58:41.279892+03', '2026-11-06 18:43:35.586643+03');
INSERT INTO public.products (id, name, description, price, image_url, stock, is_active, category_id, seller_id, rating, created_at, updated_at) VALUES (18, 'iPhone 12 Mini', 'iPhone 12 Mini'', ''Компактный 5.4" Super Retina XDR, чип A14 Bionic и поддержка 5G', 45000.00, '/media/products/76d1f5ca-41ce-4ddd-87a6-03e5d648ec23.png', 12, true, 4, 1, 0, '2026-08-14 18:58:41.279892+03', '2026-11-06 18:38:34.522492+03');
INSERT INTO public.products (id, name, description, price, image_url, stock, is_active, category_id, seller_id, rating, created_at, updated_at) VALUES (5, 'Iphone 13', 'Флагман 6.1" OLED, чип A15 Bionic, двойная камера 12 МП, батарея 3240 мАч', 80000.00, '/media/products/620070a6-275c-4cff-bcbb-9029f5d6fa0f.png', 2, true, 4, 1, 3, '2026-08-14 18:58:41.279892+03', '2026-11-27 19:42:30.742887+03');
INSERT INTO public.products (id, name, description, price, image_url, stock, is_active, category_id, seller_id, rating, created_at, updated_at) VALUES (13, 'iPhone 13 Pro', 'Pro-grade camera and A15 Bionic chip', 70000.00, '/media/products/244883d5-3dce-45fd-9e57-c8fc970ee0ec.png', 4, true, 4, 1, 0, '2026-08-14 18:58:41.279892+03', '2026-11-06 18:50:02.094114+03');
INSERT INTO public.products (id, name, description, price, image_url, stock, is_active, category_id, seller_id, rating, created_at, updated_at) VALUES (7, 'iPhone 15 Pro', 'iPhone 15 Pro'', ''Флагман 6.1" Super Retina XDR, чип A17 Pro, тройная камера 48 МП', 95000.00, '/media/products/e69dd145-7e17-43f1-a05c-e31afc4f97d5.png', 8, true, 4, 1, 0, '2026-08-14 18:58:41.279892+03', '2026-11-06 18:58:41.132509+03');
INSERT INTO public.products (id, name, description, price, image_url, stock, is_active, category_id, seller_id, rating, created_at, updated_at) VALUES (9, 'iPhone 15 Plus', 'iPhone 15 Plus'', ''Большой экран 6.7" OLED, чип A16 Bionic, двойная камера 48 МП', 85000.00, '/media/products/e26b406a-4aa1-4ad7-bdbf-5439d177baf3.png', 10, true, 4, 1, 0, '2026-08-14 18:58:41.279892+03', '2026-11-06 19:01:09.307066+03');
INSERT INTO public.products (id, name, description, price, image_url, stock, is_active, category_id, seller_id, rating, created_at, updated_at) VALUES (21, 'iPhone 11 Pro', 'iPhone 11 Pro'', ''Флагман с 5.8" Super Retina XDR, чипом A13 Bionic и тройной камерой 12 МП', 55000.00, '/media/products/f8944eab-2b18-45a0-b2f6-f4e08ec32b6c.png', 5, true, 4, 1, 0, '2026-08-14 18:58:41.279892+03', '2026-11-06 19:06:54.491184+03');
INSERT INTO public.products (id, name, description, price, image_url, stock, is_active, category_id, seller_id, rating, created_at, updated_at) VALUES (30, 'Xiaomi 18 Pro Max', 'Флагманский смартфон с 6.9" AMOLED 2K дисплеем, Snapdragon 8 Elite Gen 5, камерой Leica 200 МП и батареей 6000 мАч', 129990.00, '/media/products/f88e808e-81c2-418b-aa4a-435e11c005cf.png', 8, true, 2, 6, 0, '2026-09-22 22:20:42.705401+03', '2026-11-06 19:16:40.286969+03');
INSERT INTO public.products (id, name, description, price, image_url, stock, is_active, category_id, seller_id, rating, created_at, updated_at) VALUES (36, 'Xiaomi 17', 'Компактный флагман с 6.36" AMOLED 120Hz, Snapdragon 8 Elite, камерой Leica 50 МП и зарядкой 90 Вт', 79990.00, '/media/products/e0c6ee92-2082-4844-b221-9becdee398ae.png', 18, true, 2, 6, 0, '2026-09-22 22:20:42.705401+03', '2026-11-06 19:21:23.198499+03');
INSERT INTO public.products (id, name, description, price, image_url, stock, is_active, category_id, seller_id, rating, created_at, updated_at) VALUES (33, 'Xiaomi 17 Ultra', 'Камерофон с 1" сенсором Leica, 6.73" LTPO AMOLED, Snapdragon 8 Elite, 16 ГБ RAM и поддержкой 120 Вт зарядки', 119990.00, '/media/products/7244e404-a091-4c95-bd65-f5067ad213a9.png', 6, true, 2, 6, 0, '2026-09-22 22:20:42.705401+03', '2026-11-06 19:19:46.870045+03');
INSERT INTO public.products (id, name, description, price, image_url, stock, is_active, category_id, seller_id, rating, created_at, updated_at) VALUES (35, 'Xiaomi 17 Pro', 'Флагман с 6.73" LTPO AMOLED, Snapdragon 8 Elite, тройной камерой Leica 50 МП и 120 Вт зарядкой', 94990.00, '/media/products/f05bcdac-05f1-4724-baf6-cddec44652fe.png', 14, true, 2, 6, 0, '2026-09-22 22:20:42.705401+03', '2026-11-06 19:22:15.623997+03');
INSERT INTO public.products (id, name, description, price, image_url, stock, is_active, category_id, seller_id, rating, created_at, updated_at) VALUES (12, 'iPhone 14 Plus', 'iPhone 14 Plus'', ''Большой экран 6.7" OLED, чип A15 Bionic, двойная камера 12 МП', 75000.00, '/media/products/fe4d5fb6-16f4-477b-968f-1c4053234ec9.png', 7, true, 4, 1, 0, '2026-08-14 18:58:41.279892+03', '2026-11-06 19:05:32.543528+03');
INSERT INTO public.products (id, name, description, price, image_url, stock, is_active, category_id, seller_id, rating, created_at, updated_at) VALUES (17, 'iPhone 12', 'iPhone 12'', ''6.1" Super Retina XDR, чип A14 Bionic, поддержка 5G и двойная камера 12 МП', 50000.00, '/media/products/c48ec9af-b0f4-4a0b-8f47-5541aa86fe91.png', 18, true, 4, 1, 0, '2026-08-14 18:58:41.279892+03', '2026-11-06 18:38:16.202516+03');
INSERT INTO public.products (id, name, description, price, image_url, stock, is_active, category_id, seller_id, rating, created_at, updated_at) VALUES (19, 'iPhone 11 Pro Max', 'Флагман с 6.5" Super Retina XDR, чипом A13 Bionic и тройной камерой 12 МП', 40000.00, '/media/products/2a99cba5-4aeb-48bc-a30d-ccb27625b332.png', 25, true, 4, 1, 0, '2026-08-14 18:58:41.279892+03', '2026-11-06 18:09:47.942102+03');
INSERT INTO public.products (id, name, description, price, image_url, stock, is_active, category_id, seller_id, rating, created_at, updated_at) VALUES (20, 'iPhone 11', 'iPhone 11'', ''6.1" Liquid Retina HD, чип A13 Bionic, двойная камера 12 МП и отличная автономность', 45000.00, '/media/products/56b509fe-4ed3-4ffe-be67-cbdf315d32dd.png', 15, true, 4, 1, 0, '2026-08-14 18:58:41.279892+03', '2026-11-06 18:38:54.883987+03');
INSERT INTO public.products (id, name, description, price, image_url, stock, is_active, category_id, seller_id, rating, created_at, updated_at) VALUES (10, 'iPhone 14 Pro', 'iPhone 14 Pro'', ''Флагман 6.1" LTPO XDR, чип A16 Bionic, тройная камера 48 МП, Always-On', 80000.00, '/media/products/c20353d2-fac5-46ef-b528-d98f2e779ff9.png', 6, true, 4, 1, 0, '2026-08-14 18:58:41.279892+03', '2026-11-06 18:54:48.915467+03');
INSERT INTO public.products (id, name, description, price, image_url, stock, is_active, category_id, seller_id, rating, created_at, updated_at) VALUES (34, 'Xiaomi 17 Pro Max', 'Флагман с 6.9" AMOLED, Snapdragon 8 Elite, квадрокамерой Leica 200 МП и батареей 5800 мАч', 114990.00, '/media/products/59034100-cf65-407f-ab00-c5abdec2b85c.png', 10, true, 2, 6, 0, '2026-09-22 22:20:42.705401+03', '2026-11-06 19:19:57.323129+03');
INSERT INTO public.products (id, name, description, price, image_url, stock, is_active, category_id, seller_id, rating, created_at, updated_at) VALUES (32, 'Xiaomi 18', 'Премиальный смартфон с 6.36" AMOLED 120Hz, Snapdragon 8 Elite Gen 5, камерой Leica 50 МП и зарядкой 90 Вт', 89990.00, '/media/products/2e6ef2e1-5083-419c-9752-d1764d4f0459.png', 15, true, 2, 6, 0, '2026-09-22 22:20:42.705401+03', '2026-11-06 19:17:42.228997+03');
INSERT INTO public.products (id, name, description, price, image_url, stock, is_active, category_id, seller_id, rating, created_at, updated_at) VALUES (39, 'Samsung Galaxy Z Fold 8', 'Складной флагман с 7.6" Dynamic AMOLED 2X, Snapdragon 8 Elite Gen 5, камерой 200 МП и S Pen', 199990.00, '/media/products/3d10d561-ba63-48c2-bae8-e4d6f9f89e86.png', 4, true, 3, 7, 0, '2026-09-29 21:44:36.143342+03', '2026-11-06 19:36:33.370023+03');
INSERT INTO public.products (id, name, description, price, image_url, stock, is_active, category_id, seller_id, rating, created_at, updated_at) VALUES (38, 'Samsung Galaxy S26+', '6.7" Dynamic AMOLED 2X, Snapdragon 8 Elite, тройная камера 50 МП и 45 Вт зарядка', 99990.00, '/media/products/0a4706e5-cdd7-4393-a180-e3d609eb2a29.png', 11, true, 3, 7, 0, '2026-09-29 21:44:36.143342+03', '2026-12-09 18:26:44.815756+03');
INSERT INTO public.products (id, name, description, price, image_url, stock, is_active, category_id, seller_id, rating, created_at, updated_at) VALUES (40, 'Samsung Galaxy Z Flip 8', 'Складной флагман с 6.7" Dynamic AMOLED 2X, Snapdragon 8 Elite Gen 5, камерой 50 МП', 109990.00, NULL, 8, true, 3, 7, 0, '2026-09-29 21:44:36.143342+03', NULL);
INSERT INTO public.products (id, name, description, price, image_url, stock, is_active, category_id, seller_id, rating, created_at, updated_at) VALUES (25, 'iPhone 8 Plus', '5.5" Retina HD, чип A11 Bionic, двойная камера 12 МП и поддержка беспроводной зарядки', 30000.00, '/media/products/dbcc45c6-2ae4-457c-9d02-e0412dfa3198.png', 15, true, 4, 1, 0, '2026-08-14 18:58:41.279892+03', '2026-11-06 18:30:04.582983+03');
INSERT INTO public.products (id, name, description, price, image_url, stock, is_active, category_id, seller_id, rating, created_at, updated_at) VALUES (15, 'iPhone 18 Pro', ' Флагман с 6.9" LTPO Super Retina XDR, чипом A20 Pro, квадрокамерой 200 МП, титановым корпусом и батареей 5500 мАч', 155000.00, '/media/products/9696529a-5058-42fd-abd9-38a5c13a2d64.png', 8, true, 4, 1, 0, '2026-08-14 18:58:41.279892+03', '2026-11-06 19:04:33.517913+03');
INSERT INTO public.products (id, name, description, price, image_url, stock, is_active, category_id, seller_id, rating, created_at, updated_at) VALUES (24, 'iPhone XS', 'iPhone XS'', ''Флагман с 5.8" Super Retina OLED, чипом A12 Bionic и двойной камерой 12 МП', 38000.00, '/media/products/a3a29c76-24c8-452a-8037-b3ca52b2b131.png', 10, true, 4, 1, 0, '2026-08-14 18:58:41.279892+03', '2026-11-06 19:09:14.431283+03');
INSERT INTO public.products (id, name, description, price, image_url, stock, is_active, category_id, seller_id, rating, created_at, updated_at) VALUES (31, 'Xiaomi 18 Pro', 'Флагман с 6.73" AMOLED 2K 120Hz, Snapdragon 8 Elite Gen 5, тройной камерой Leica 50 МП и быстрой зарядкой 120 Вт', 109990.00, '/media/products/3886bf17-bea4-4033-821e-6ccb7432d467.png', 12, true, 2, 6, 0, '2026-09-22 22:20:42.705401+03', '2026-11-06 19:15:22.85654+03');
INSERT INTO public.products (id, name, description, price, image_url, stock, is_active, category_id, seller_id, rating, created_at, updated_at) VALUES (22, 'iPhone XR', 'iPhone XR'', ''6.1" Liquid Retina HD, чип A12 Bionic, камера 12 МП и яркий дизайн в разных цветах', 35000.00, '/media/products/88b75017-8321-4fe6-8f98-06295976b680.png', 20, true, 4, 1, 0, '2026-08-14 18:58:41.279892+03', '2026-11-06 19:08:14.719488+03');
INSERT INTO public.products (id, name, description, price, image_url, stock, is_active, category_id, seller_id, rating, created_at, updated_at) VALUES (37, 'Samsung Galaxy S26 Ultra', 'Флагман с 6.8" Dynamic AMOLED 2X, Snapdragon 8 Elite, камерой 200 МП и S Pen', 139990.00, '/media/products/f5c3408a-5e9c-4533-9960-17cf950de59d.png', 8, true, 3, 7, 0, '2026-09-29 21:44:36.143342+03', '2026-11-06 19:34:40.186684+03');


--
-- Data for Name: cart_items; Type: TABLE DATA; Schema: public; Owner: postgres
--



--
-- Data for Name: orders; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.orders (id, user_id, status, total_amount, created_at, updated_at) VALUES (1, 2, 'pending', 110000.00, '2026-08-27 23:05:27.809292+03', '2026-08-27 23:05:27.809292+03');
INSERT INTO public.orders (id, user_id, status, total_amount, created_at, updated_at) VALUES (2, 4, 'cancelled', 80000.00, '2026-09-12 23:41:37.060503+03', '2026-09-12 23:42:29.555791+03');
INSERT INTO public.orders (id, user_id, status, total_amount, created_at, updated_at) VALUES (4, 4, 'cancelled', 105000.00, '2026-09-13 00:00:16.740503+03', '2026-09-13 00:32:26.460039+03');
INSERT INTO public.orders (id, user_id, status, total_amount, created_at, updated_at) VALUES (5, 4, 'delivered', 80000.00, '2026-09-15 08:14:53.802221+03', '2026-09-15 08:31:37.274078+03');
INSERT INTO public.orders (id, user_id, status, total_amount, created_at, updated_at) VALUES (6, 4, 'cancelled', 105000.00, '2026-09-15 08:33:47.702833+03', '2026-09-15 08:33:57.651936+03');
INSERT INTO public.orders (id, user_id, status, total_amount, created_at, updated_at) VALUES (7, 4, 'delivered', 105000.00, '2026-09-15 14:48:49.939103+03', '2026-09-15 14:50:13.005067+03');
INSERT INTO public.orders (id, user_id, status, total_amount, created_at, updated_at) VALUES (8, 4, 'delivered', 105000.00, '2026-09-15 15:34:09.299245+03', '2026-09-15 15:34:58.097826+03');
INSERT INTO public.orders (id, user_id, status, total_amount, created_at, updated_at) VALUES (9, 4, 'delivered', 105000.00, '2026-11-20 19:05:31.216369+03', '2026-11-20 19:07:12.321871+03');
INSERT INTO public.orders (id, user_id, status, total_amount, created_at, updated_at) VALUES (11, 4, 'cancelled', 99990.00, '2026-11-22 20:26:00.813614+03', '2026-11-22 20:26:24.342754+03');
INSERT INTO public.orders (id, user_id, status, total_amount, created_at, updated_at) VALUES (10, 4, 'delivered', 80000.00, '2026-11-20 20:03:23.071153+03', '2026-11-27 18:54:46.923225+03');
INSERT INTO public.orders (id, user_id, status, total_amount, created_at, updated_at) VALUES (12, 9, 'delivered', 80000.00, '2026-11-27 19:41:53.969253+03', '2026-11-27 19:42:12.578354+03');
INSERT INTO public.orders (id, user_id, status, total_amount, created_at, updated_at) VALUES (13, 9, 'delivered', 99990.00, '2026-12-09 18:26:44.815756+03', '2026-12-09 18:27:29.779195+03');


--
-- Data for Name: order_items; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.order_items (id, order_id, product_id, quantity, unit_price, total_price) VALUES (1, 1, 4, 1, 110000.00, 110000.00);
INSERT INTO public.order_items (id, order_id, product_id, quantity, unit_price, total_price) VALUES (2, 2, 5, 1, 80000.00, 80000.00);
INSERT INTO public.order_items (id, order_id, product_id, quantity, unit_price, total_price) VALUES (4, 4, 6, 1, 105000.00, 105000.00);
INSERT INTO public.order_items (id, order_id, product_id, quantity, unit_price, total_price) VALUES (5, 5, 5, 1, 80000.00, 80000.00);
INSERT INTO public.order_items (id, order_id, product_id, quantity, unit_price, total_price) VALUES (6, 6, 6, 1, 105000.00, 105000.00);
INSERT INTO public.order_items (id, order_id, product_id, quantity, unit_price, total_price) VALUES (7, 7, 6, 1, 105000.00, 105000.00);
INSERT INTO public.order_items (id, order_id, product_id, quantity, unit_price, total_price) VALUES (8, 8, 6, 1, 105000.00, 105000.00);
INSERT INTO public.order_items (id, order_id, product_id, quantity, unit_price, total_price) VALUES (9, 9, 6, 1, 105000.00, 105000.00);
INSERT INTO public.order_items (id, order_id, product_id, quantity, unit_price, total_price) VALUES (10, 10, 5, 1, 80000.00, 80000.00);
INSERT INTO public.order_items (id, order_id, product_id, quantity, unit_price, total_price) VALUES (11, 11, 38, 1, 99990.00, 99990.00);
INSERT INTO public.order_items (id, order_id, product_id, quantity, unit_price, total_price) VALUES (12, 12, 5, 1, 80000.00, 80000.00);
INSERT INTO public.order_items (id, order_id, product_id, quantity, unit_price, total_price) VALUES (13, 13, 38, 1, 99990.00, 99990.00);


--
-- Data for Name: reviews; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.reviews (id, user_id, product_id, comment, comment_date, grade, is_active) VALUES (10, 4, 5, 'хороший телефон', '2026-11-27 19:23:25.147327', 5, true);
INSERT INTO public.reviews (id, user_id, product_id, comment, comment_date, grade, is_active) VALUES (11, 4, 6, 'плохой телефон', '2026-11-27 19:38:38.313829', 2, true);
INSERT INTO public.reviews (id, user_id, product_id, comment, comment_date, grade, is_active) VALUES (12, 9, 5, 'ужас', '2026-11-27 19:42:30.736986', 1, true);


--
-- Name: cart_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.cart_items_id_seq', 18, true);


--
-- Name: categories_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.categories_id_seq', 4, true);


--
-- Name: order_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.order_items_id_seq', 13, true);


--
-- Name: orders_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.orders_id_seq', 13, true);


--
-- Name: products_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.products_id_seq', 40, true);


--
-- Name: reviews_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.reviews_id_seq', 12, true);


--
-- Name: users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.users_id_seq', 9, true);


--
-- PostgreSQL database dump complete
--

\unrestrict v9KBiDW5oO290p7mPqPEgbyyITuSDlCm8wCKfYSK1MTY6X3v3ub5pOzxdbys3cx

