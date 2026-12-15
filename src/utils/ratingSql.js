/**
 * Builds a SQL Server subquery that calculates a user's star score (0.0 - 5.0)
 * from Feedbacks:
 *   5 stars: +0.25, 4 stars: +0.15, 3 stars: +0.05,
 *   every 3 feedbacks with <= 2 stars: -0.20.
 */
const getRatingSubquery = (userIdCol) => `(
    SELECT CAST(
        CASE
            WHEN raw_score < 0 THEN 0
            WHEN raw_score > 5 THEN 5
            ELSE raw_score
        END AS FLOAT
    )
    FROM (
        SELECT
            ISNULL(SUM(CASE
                WHEN f.rating = 5 THEN 0.25
                WHEN f.rating = 4 THEN 0.15
                WHEN f.rating = 3 THEN 0.05
                ELSE 0.0
            END), 0) - (ISNULL(SUM(CASE WHEN f.rating <= 2 THEN 1 ELSE 0 END), 0) / 3) * 0.2 AS raw_score
        FROM Feedbacks f
        WHERE f.to_user_id = ${userIdCol}
    ) s
)`;

module.exports = { getRatingSubquery };
