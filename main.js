import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import routes from './routes/index.js';

const app = express();
const PORT = process.env.PORT || 3001;

// Configure multer for file uploads (memory storage)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 20 * 1024 * 1024 // 20MB max file size
  }
});

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Apply multer middleware for broker registration file uploads
// This must be applied BEFORE the routes so req.files is populated
app.post('/hcgi/api/broker/register', upload.fields([
  { name: 'businessLicense', maxCount: 1 },
  { name: 'identityDocument', maxCount: 1 },
  { name: 'companyRegistration', maxCount: 1 },
  { name: 'bankStatement', maxCount: 1 }
]), (req, res, next) => {
  // Pass control to the broker route handler
  next();
});

// Routes
app.use(routes());

app.listen(PORT, () => {
  console.log(`API server running on port ${PORT}`);
});
