// All dates and times in the app are Bangladesh time. The server on Render runs on UTC,
// which is 6 hours behind, so without this "today" and "now" would be wrong and alerts late.
// Set TZ on Render to use another time zone.
process.env.TZ = process.env.TZ || 'Asia/Dhaka';
