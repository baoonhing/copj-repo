-- @name: getUserStats
SELECT
  COUNT(*) AS jobsDone,
  ISNULL(SUM(reward), 0) AS totalEarned
FROM Jobs
WHERE worker_id = @userId AND status = 'done';

-- @name: findUserByEmail
SELECT * FROM Users WHERE email = @email;

-- @name: findUserByPhone
SELECT * FROM Users WHERE phone = @phone;

-- @name: findUserById
SELECT * FROM Users WHERE id = @id;

-- @name: updateAuthProfile
UPDATE Users
SET full_name = @full_name, phone = @phone, cccd = @cccd, address = @address
WHERE id = @id;

-- @name: insertUser
INSERT INTO Users (full_name, email, password, phone, cccd, address)
OUTPUT INSERTED.*
VALUES (@full_name, @email, @password, @phone, @cccd, @address);

-- @name: getTopTaskers
SELECT TOP 10
  u.id,
  u.full_name,
  u.cccd,
  COUNT(CASE WHEN j.status = 'done' THEN 1 END) AS jobsDone
FROM Users u
LEFT JOIN Jobs j ON j.worker_id = u.id
GROUP BY u.id, u.full_name, u.cccd, u.created_at
ORDER BY jobsDone DESC, u.created_at DESC;

-- @name: checkDuplicateEmail
SELECT id FROM Users WHERE email = @email AND id <> @id;

-- @name: updateUserProfile
UPDATE Users
SET full_name = @full_name, email = @email, phone = @phone, address = @address, cccd = @cccd
WHERE id = @id;
