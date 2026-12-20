import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Express } from "express";
import session from "express-session";
import createMemoryStore from "memorystore";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { storage } from "./storage";
import { User } from "@shared/schema";

const scryptAsync = promisify(scrypt);
const MemoryStore = createMemoryStore(session);

import rateLimit from "express-rate-limit";

// Rate limiter for auth routes
const authLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 10, // Limit each IP to 10 login/register requests per hour
    message: "Too many login attempts, please try again later."
});

async function hashPassword(password: string) {
    const salt = randomBytes(16).toString("hex");
    const buf = (await scryptAsync(password, salt, 64)) as Buffer;
    return `${buf.toString("hex")}.${salt}`;
}

async function comparePasswords(supplied: string, stored: string) {
    const parts = stored.split(".");
    if (parts.length !== 2) return false;
    const [hashed, salt] = parts;
    const hashedBuf = Buffer.from(hashed, "hex");
    const suppliedBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
    return hashedBuf.length === suppliedBuf.length &&
        timingSafeEqual(hashedBuf, suppliedBuf);
}

export function setupAuth(app: Express) {
    const sessionSecret = process.env.SESSION_SECRET;
    if (!sessionSecret || sessionSecret.length < 32) {
        if (app.get("env") === "production") {
            throw new Error("SESSION_SECRET must be set to a string of at least 32 characters in production");
        }
        console.warn("WARNING: SESSION_SECRET is not set. Using an insecure development fallback secret.");
    }
    const sessionSettings: session.SessionOptions = {
        secret: sessionSecret || "churn-analyzer-dev-secret-change-me",
        resave: false,
        saveUninitialized: false,
        store: new MemoryStore({
            checkPeriod: 86400000,
        }),
        cookie: {
            secure: app.get("env") === "production",
            httpOnly: true, // Prevents client-side JS from reading the cookie
            sameSite: "lax", // Protects against CSRF
            maxAge: 24 * 60 * 60 * 1000 // 24 hours
        },
    };

    if (app.get("env") === "production") {
        app.set("trust proxy", 1);
    }

    app.use(session(sessionSettings));
    app.use(passport.initialize());
    app.use(passport.session());

    passport.use(
        new LocalStrategy(async (username, password, done) => {
            try {
                const user = await storage.getUserByUsername(username);
                if (!user || !(await comparePasswords(password, user.password))) {
                    return done(null, false);
                }
                return done(null, user);
            } catch (err) {
                return done(err);
            }
        }),
    );

    passport.serializeUser((user, done) => {
        const id = Number((user as any).id ?? (user as any)._id);
        if (!Number.isSafeInteger(id) || id <= 0) {
            return done(new Error("Invalid user ID"));
        }
        done(null, id);
    });

    passport.deserializeUser(async (id: string | number, done) => {
        try {
            const user = await storage.getUser(id);
            done(null, user);
        } catch (err) {
            done(err);
        }
    });

    app.post("/api/auth/register", authLimiter, async (req, res, next) => {
        try {
            const { username, password, firstName, lastName, email } = req.body;

            if (!username || typeof username !== "string" || username.length < 3) {
                return res.status(400).json({ message: "Username must be at least 3 characters" });
            }
            if (!password || typeof password !== "string" || password.length < 6) {
                return res.status(400).json({ message: "Password must be at least 6 characters" });
            }

            const existingUser = await storage.getUserByUsername(username);
            if (existingUser) {
                return res.status(400).send("Username already exists");
            }

            const hashedPassword = await hashPassword(password);
            const user = await storage.createUser({
                username,
                password: hashedPassword,
                firstName: firstName || "",
                lastName: lastName || "",
                email: email || "",
            } as any);

            req.login(user, (err) => {
                if (err) return next(err);
                const { password: _, ...safeUser } = user as any;
                res.status(201).json(safeUser);
            });
        } catch (err) {
            next(err);
        }
    });

    app.post("/api/auth/login", authLimiter, passport.authenticate("local"), (req, res) => {
        const { password: _, ...safeUser } = req.user as any;
        res.status(200).json(safeUser);
    });

    app.post("/api/auth/logout", (req, res, next) => {
        req.logout((err) => {
            if (err) return next(err);
            req.session.destroy((err) => {
                if (err) return next(err);
                res.clearCookie("connect.sid");
                res.sendStatus(200);
            });
        });
    });

    app.get("/api/auth/user", (req, res) => {
        if (!req.isAuthenticated()) return res.json(null);
        const { password: _, ...safeUser } = req.user as any;
        res.json(safeUser);
    });
}
