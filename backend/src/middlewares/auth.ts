import type {RequestHandler} from "express";
import Jwt from "jsonwebtoken";

export type AuthContext =
    | {role:"user"; userId:string}
    | {role:"admin"; adminId:string};

declare global {
    namespace Express {
        interface Request {
            auth?: AuthContext;
        }
    }
}

function createAuthMiddleware(role: AuthContext["role"]): RequestHandler {
    return (req,res,next)=>{
        const token = req.get("authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];
        if (!token) {
            return res.status(401).json({
                message:"Bearer token is required"
            });
        }

        const userJwtSecret = process.env.JWT_SECRET_FOR_USERS;
        const adminJwtSecret = process.env.JWT_SECRET_FOR_ADMIN;
        if (!userJwtSecret || !adminJwtSecret || userJwtSecret === adminJwtSecret) {
            console.error("User and admin JWT secrets must be configured and distinct");
            return res.status(500).json({
                message:"Authentication is not configured correctly"
            });
        }

        const secret = role === "user" ? userJwtSecret : adminJwtSecret;
        try {
            const payload = Jwt.verify(token, secret);
            if (typeof payload === "string" || payload.role !== role) {
                return res.status(401).json({
                    message:"Invalid or expired token"
                });
            }

            if (role === "user") {
                if (typeof payload.userId !== "string") {
                    return res.status(401).json({
                        message:"Invalid or expired token"
                    });
                }

                req.auth = {role:"user", userId:payload.userId};
            } else {
                if (typeof payload.adminId !== "string") {
                    return res.status(401).json({
                        message:"Invalid or expired token"
                    });
                }

                req.auth = {role:"admin", adminId:payload.adminId};
            }

            return next();
        } catch (error) {
            if (error instanceof Jwt.JsonWebTokenError) {
                return res.status(401).json({
                    message:"Invalid or expired token"
                });
            }

            return next(error);
        }
    };
}

export const authenticateUser = createAuthMiddleware("user");
export const authenticateAdmin = createAuthMiddleware("admin");
