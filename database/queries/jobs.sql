-- @name: getJobById
SELECT
  j.*,
  u.full_name AS poster_name,
  u.phone AS poster_phone,
  u.cccd AS poster_cccd,
  (SELECT COUNT(*) FROM Jobs j2 WHERE j2.worker_id = u.id AND j2.status = 'done') AS poster_jobs_done,
  w.full_name AS worker_name,
  w.phone AS worker_phone
FROM Jobs j
INNER JOIN Users u ON j.user_id = u.id
LEFT JOIN Users w ON j.worker_id = w.id
WHERE j.id = @id;

-- @name: listVisibleJobs
SELECT
  j.*,
  u.full_name AS poster_name,
  u.phone AS poster_phone,
  u.cccd AS poster_cccd,
  (SELECT COUNT(*) FROM Jobs j2 WHERE j2.worker_id = u.id AND j2.status = 'done') AS poster_jobs_done,
  w.full_name AS worker_name,
  w.phone AS worker_phone
FROM Jobs j
INNER JOIN Users u ON j.user_id = u.id
LEFT JOIN Users w ON j.worker_id = w.id
WHERE ISNULL(j.hidden_by_poster, 0) = 0
ORDER BY j.created_at DESC, j.id DESC;

-- @name: getCompletedJobsByWorker
SELECT id, title, reward, job_type, created_at
FROM Jobs
WHERE worker_id = @userId AND status = 'done'
ORDER BY created_at DESC, id DESC;

-- @name: createJob
INSERT INTO Jobs (
  user_id, title, location, reward, job_type, time_option,
  description, status, experience, images, hidden_by_poster
)
OUTPUT INSERTED.id
VALUES (
  @user_id, @title, @location, @reward, @job_type, @time_option,
  @description, 'pending', @experience, @images, 0
);

-- @name: updateJob
UPDATE Jobs
SET title = @title,
    location = @location,
    reward = @reward,
    job_type = @job_type,
    time_option = @time_option,
    description = @description,
    images = @images
WHERE id = @id;

-- @name: acceptJob
UPDATE Jobs
SET status = 'accepted', worker_id = @workerId
WHERE id = @id AND status = 'pending' AND user_id <> @workerId AND ISNULL(hidden_by_poster, 0) = 0;

-- @name: startJob
UPDATE Jobs
SET status = 'doing'
WHERE id = @id AND status = 'accepted' AND worker_id = @workerId;

-- @name: completeJob
UPDATE Jobs
SET status = 'done'
WHERE id = @id AND status IN ('accepted', 'doing') AND (worker_id = @actorId OR user_id = @actorId);

-- @name: cancelJob
UPDATE Jobs
SET status = 'pending', worker_id = NULL
WHERE id = @id AND status IN ('accepted', 'doing') AND worker_id = @workerId;

-- @name: negotiateJobReward
UPDATE Jobs SET reward = @reward WHERE id = @id;

-- @name: hideJobAny
UPDATE Jobs SET hidden_by_poster = 1 WHERE id = @id;

-- @name: hideJobByPoster
UPDATE Jobs SET hidden_by_poster = 1 WHERE id = @id AND user_id = @userId;
