SELECT substr(created_at, 1, 7) AS month, adviser, COUNT(*) AS enquiries, SUM(sent) AS emailed FROM enquiries GROUP BY 1, 2 ORDER BY 1 DESC, 2;
SELECT substr(day, 1, 7) AS month, target AS button, source AS page, SUM(total) AS clicks FROM clicks GROUP BY 1, 2, 3 ORDER BY 1 DESC, 4 DESC;
