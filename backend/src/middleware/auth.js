import jwt from 'jsonwebtoken';

export function requireAuth(req, res, next){
    const token = req.cookies?.token;
    if(!token) return res.status(401).json({ message: 'Unauthorized' });

    try{
        const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
        req.ownerId = payload.sub;
        next();
    }catch{
        res.status(401).json({ message: 'Invalid or expired session' });
    }
}