import 'dotenv/config'; // must stay the first import
import app from './app.js';

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET is missing or too short');
  process.exit(1);
}

const port = process.env.PORT || 4000;
app.listen(port, '0.0.0.0', () => console.log(`API running on http://localhost:${port}`));
