-- =============================================
-- File dùng để soi nhanh toàn bộ dữ liệu CoworkDB trong SSMS
-- Bấm F5 (Execute) để xem Users, Jobs (kèm ảnh), Messages và Doanh thu
-- =============================================
USE CoworkDB;
GO

-- 1. Xem danh sách người dùng
SELECT
    id,
    full_name,
    email,
    phone,
    cccd,
    address,
    created_at
FROM Users
ORDER BY id DESC;
GO

-- 2. Xem danh sách công việc và đường dẫn ảnh đính kèm
SELECT
    j.id,
    j.title,
    j.status,
    j.reward,
    j.job_type,
    j.time_option,
    j.location,
    j.images AS image_paths,
    u.full_name AS poster_name,
    w.full_name AS worker_name,
    j.hidden_by_poster,
    j.created_at
FROM Jobs j
INNER JOIN Users u ON j.user_id = u.id
LEFT JOIN Users w ON j.worker_id = w.id
ORDER BY j.id DESC;
GO

-- 3. Xem riêng các bài đăng có ảnh
SELECT
    j.id,
    j.title,
    u.full_name AS poster_name,
    j.images,
    j.created_at
FROM Jobs j
INNER JOIN Users u ON j.user_id = u.id
WHERE j.images IS NOT NULL AND LTRIM(RTRIM(j.images)) <> ''
ORDER BY j.id DESC;
GO

-- 4. Xem lịch sử tin nhắn giữa các user
SELECT
    m.id,
    m.job_id,
    s.full_name AS sender_name,
    r.full_name AS receiver_name,
    m.content,
    m.created_at
FROM Messages m
INNER JOIN Users s ON m.sender_id = s.id
INNER JOIN Users r ON m.receiver_id = r.id
ORDER BY m.id DESC;
GO

-- 5. Thống kê số việc hoàn thành & doanh thu theo từng người dùng
SELECT
    u.id,
    u.full_name,
    u.email,
    COUNT(CASE WHEN j.status = 'done' THEN 1 END) AS jobs_done,
    ISNULL(SUM(CASE WHEN j.status = 'done' THEN j.reward ELSE 0 END), 0) AS total_revenue
FROM Users u
LEFT JOIN Jobs j ON j.worker_id = u.id
GROUP BY u.id, u.full_name, u.email
ORDER BY total_revenue DESC, u.id ASC;
GO
