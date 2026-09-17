
import { User as DBUser } from "@shared/schema";

declare global {
    namespace Express {
        // Extend the User interface (used by Passport) with our DB User type
        interface User extends DBUser { }
    }
}
