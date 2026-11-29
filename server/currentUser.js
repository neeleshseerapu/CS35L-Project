import jwt from 'jsonwebtoken';

export default function currentUser(req, res, next) {
    const header = req.get('authorization') ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';

    try {
        const { username, verified } = jwt.verify(token, process.env.JWT_SECRET);
        if (!username) throw new Error('Token has no username');
        req.username = username;
        req.verified = verified != false;
    } catch {
        return res.status(401).json({ error: 'Please log in.' });
    }

    next();
}

export function requireVerified(req, res, next) {
    if (!req.verified) {
        return res.status(403).json({ error: 'Please verify your email first.', needsVerification: true });
    }
    next();
}