-- @name: listConversations
WITH Ranked AS (
  SELECT
    m.id,
    m.sender_id,
    m.receiver_id,
    m.job_id,
    m.content,
    m.created_at,
    CASE WHEN m.sender_id = @userId THEN m.receiver_id ELSE m.sender_id END AS peer_id,
    ROW_NUMBER() OVER (
      PARTITION BY CASE WHEN m.sender_id = @userId THEN m.receiver_id ELSE m.sender_id END
      ORDER BY m.created_at DESC, m.id DESC
    ) AS rn
  FROM Messages m
  WHERE m.sender_id = @userId OR m.receiver_id = @userId
)
SELECT
  r.id,
  r.peer_id,
  r.job_id,
  r.content AS last_message,
  r.created_at,
  r.sender_id,
  u.full_name AS peer_name,
  u.cccd AS peer_cccd,
  j.title AS job_title
FROM Ranked r
INNER JOIN Users u ON u.id = r.peer_id
LEFT JOIN Jobs j ON j.id = r.job_id
WHERE r.rn = 1
ORDER BY r.created_at DESC, r.id DESC;

-- @name: getThreadAll
SELECT
  m.id,
  m.sender_id,
  m.receiver_id,
  m.job_id,
  m.content,
  m.created_at,
  s.full_name AS sender_name,
  r.full_name AS receiver_name
FROM Messages m
INNER JOIN Users s ON s.id = m.sender_id
INNER JOIN Users r ON r.id = m.receiver_id
WHERE (m.sender_id = @userId AND m.receiver_id = @peerId)
   OR (m.sender_id = @peerId AND m.receiver_id = @userId)
ORDER BY m.created_at ASC, m.id ASC;

-- @name: getThreadByJob
SELECT
  m.id,
  m.sender_id,
  m.receiver_id,
  m.job_id,
  m.content,
  m.created_at,
  s.full_name AS sender_name,
  r.full_name AS receiver_name
FROM Messages m
INNER JOIN Users s ON s.id = m.sender_id
INNER JOIN Users r ON r.id = m.receiver_id
WHERE ((m.sender_id = @userId AND m.receiver_id = @peerId)
    OR (m.sender_id = @peerId AND m.receiver_id = @userId))
  AND (m.job_id = @jobId OR m.job_id IS NULL)
ORDER BY m.created_at ASC, m.id ASC;

-- @name: getPeerInfo
SELECT id, full_name, cccd FROM Users WHERE id = @peerId;

-- @name: insertMessage
INSERT INTO Messages (sender_id, receiver_id, job_id, content)
OUTPUT INSERTED.*
VALUES (@sender_id, @receiver_id, @job_id, @content);
