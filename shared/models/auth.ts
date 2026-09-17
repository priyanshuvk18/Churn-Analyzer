// Session storage interface for Express sessions
export interface ISession {
  sid: string;
  sess: Record<string, any>;
  expire: Date;
}

// User storage interface
export interface IUser {
  id?: number;
  _id?: number;
  username: string;
  password: string;
  email?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  profileImageUrl?: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}

// Type exports for backward compatibility
export type InsertUser = {
  username: string;
  password: string;
  email?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  profileImageUrl?: string | null;
};
export type User = IUser;
