import {Router} from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { z } from "zod";
import rateLimit from "express-rate-limit";
import { prisma } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: 10, //10 attempts per 15 minutes per IP
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests, please try again later.' }
});

const registerSchema = z.object({
    name: z.string().trim().min(2).max(60),
    email: z.string().trim().toLowerCase().email(),
    password: z.string().min(8).max(72),
});

const loginSchema = z.object({
    email: z.string().trim().toLowerCase().email(),
    password: z.string().min(1).max(72),
});

const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
};

const setSession = (res, ownerId) => {
    const token = jwt.sign({ sub: ownerId }, process.env.JWT_SECRET, { expiresIn: '7d', algorithm: 'HS256' });
    res.cookie('token', token, cookieOptions);
};

const validationError = (res, error) =>
  res.status(400).json({
    error: 'Validation failed',
    details: error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
  });

// A fake hash so login takes similar time whether or not the email exists
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12);

router.post('/register', authLimiter, async (req, res, next) => {
    try{
        const parsed = registerSchema.safeParse(req.body);
        if(!parsed.success) return validationError(res, parsed.error);

        const { name, email, password } = parsed.data;

        const exists = await prisma.owner.findUnique({
            where: { email }
        });

        if(exists) return res.status(409).json({
            error: 'Email already registered'
        });

        const hash = await bcrypt.hash(password, 12);
        const owner = await prisma.owner.create({
            data: { name, email, password: hash },
            select: {  id: true, name: true, email: true},
        });

        setSession(res, owner.id);;
        res.status(201).json({ owner });
    }catch(err){
        next(err);
    }
});

router.post('/login', authLimiter, async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) return validationError(res, parsed.error);
    const { email, password } = parsed.data;

    const owner = await prisma.owner.findUnique({ where: { email } });
    const ok = await bcrypt.compare(password, owner ? owner.password : DUMMY_HASH);
    if (!owner || !ok) return res.status(401).json({ error: 'Invalid email or password' });

    setSession(res, owner.id);
    res.json({ owner: { id: owner.id, name: owner.name, email: owner.email } });
  } catch (err) {
    next(err);
  }
});


router.post('/logout', (req, res) => {
  res.clearCookie('token', { ...cookieOptions, maxAge: undefined });
  res.json({ message: 'Logged out' });
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const owner = await prisma.owner.findUnique({
      where: { id: req.ownerId },
      select: { id: true, name: true, email: true },
    });
    if (!owner) return res.status(401).json({ error: 'Not authenticated' });
    res.json({ owner });
  } catch (err) {
    next(err);
  }
});

export default router;