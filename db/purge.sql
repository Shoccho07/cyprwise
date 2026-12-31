-- The privacy page promises that enquiries are erased after 12 months.
DELETE FROM enquiries WHERE created_at < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-12 months');
