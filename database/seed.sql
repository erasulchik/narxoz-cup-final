INSERT INTO events (title, category, event_date, event_time, place, capacity, booked, image, description) VALUES
('New Year Party', 'social', '2026-12-29', '18:00', 'Main hall', 80, 0, 'img/hero.jpg', 'Festive dinner, hot tea, music and a gift draw under the New Year tree.'),
('Coffee and study night', 'study', '2026-12-10', '18:00', 'Main hall', 40, 22, 'img/dish-5.jpg', 'We stay open until 22:00 with free coffee refills for exam-week students.'),
('Winter soup festival', 'food', '2026-12-12', '12:30', 'Canteen hall', 60, 41, 'img/dish-2.jpg', 'Five soups from five kitchens, one small bowl of each for the price of one.'),
('Open mic and chai', 'music', '2026-12-15', '17:00', 'Stage corner', 50, 18, 'img/offer.jpeg', 'Sing, read or just listen. Hot tea is served to everyone in the room.'),
('Silent study hour', 'study', '2026-12-17', '14:00', 'Quiet room', 20, 9, 'img/combo-3.jpg', 'Phones away, tea on the table, one hour of focused work together.'),
('Graduate brunch', 'social', '2026-12-19', '11:00', 'Long table', 30, 26, 'img/about.jpg', 'A long table, a big breakfast and a chance to meet this year''s graduates.'),
('Manti making class', 'food', '2026-12-22', '15:00', 'Canteen kitchen', 16, 12, 'img/dish-3.jpg', 'Learn to fold manti with our cooks and take a hot portion home.'),
('Acoustic Thursday', 'music', '2027-01-14', '18:30', 'Stage corner', 50, 10, 'img/hero.jpg', 'Student guitarists play a short live set while you have dinner.'),
('New semester welcome lunch', 'social', '2027-01-25', '12:00', 'Canteen hall', 80, 35, 'img/plov.webp', 'Meet new classmates over a free welcome snack in the first week of classes.'),
('Plov masterclass', 'food', '2027-01-29', '15:00', 'Canteen kitchen', 12, 12, 'img/dish-1.jpg', 'Watch our chef cook plov in a big kazan and learn the secrets of the rice.'),
('Exam week tea break', 'study', '2027-01-08', '16:00', 'Main hall', 40, 5, 'img/dish-5.jpg', 'A short break with hot tea and baursaks between exam preparation.');

-- New Year additions
UPDATE events SET is_new_year = TRUE
WHERE title = 'New Year Party' AND event_date = '2026-12-29';

INSERT INTO events (title, category, event_date, event_time, place, capacity, booked, image, description, is_new_year) VALUES
('New Year cookie workshop', 'food', '2026-12-24', '15:00', 'Canteen kitchen', 20, 0, 'img/combo-3.jpg', 'Decorate gingerbread stars with icing and take home a box of cookies for the holidays.', TRUE),
('New Year acoustic concert', 'music', '2026-12-26', '13:00', 'Stage corner', 45, 0, 'img/hero.jpg', 'Join student musicians for an acoustic set of winter songs and a cup of tea.', TRUE),
('New Year wishes and baursaks', 'social', '2027-01-05', '12:00', 'Main hall', 36, 0, 'img/dish-19.webp', 'Share warm baursaks, write a wish for 2027 and add it to the campus wish tree.', TRUE);
