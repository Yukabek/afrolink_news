import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { SignOptions } from "jsonwebtoken";
import { HttpError } from "../errors/httpError";
import type { UserRepository } from "../repositories/interfaces";
import type { PublicUser, Role, User } from "../types/domain";

export interface SignupInput {
  name: string;
  email: string;
  password: string;
  role: Role;
}

export interface LoginInput {
  email: string;
  password: string;
}

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly jwtSecret: string,
    private readonly jwtExpiresIn: string
  ) {}

  async signup(input: SignupInput): Promise<{ user: PublicUser; token: string }> {
    const email = input.email.toLowerCase();
    const existing = await this.users.findByEmail(email);

    if (existing) {
      throw new HttpError(409, "Email is already registered", ["Duplicate email address"]);
    }

    const passwordHash = await bcrypt.hash(input.password, 12);
    const user = await this.users.create({
      name: input.name.trim(),
      email,
      passwordHash,
      role: input.role
    });

    return {
      user: publicUser(user),
      token: this.signToken(user)
    };
  }

  async login(input: LoginInput): Promise<{ user: PublicUser; token: string }> {
    const user = await this.users.findByEmail(input.email.toLowerCase());

    if (!user) {
      throw new HttpError(401, "Invalid email or password", ["Invalid credentials"]);
    }

    const valid = await bcrypt.compare(input.password, user.passwordHash);
    if (!valid) {
      throw new HttpError(401, "Invalid email or password", ["Invalid credentials"]);
    }

    return {
      user: publicUser(user),
      token: this.signToken(user)
    };
  }

  private signToken(user: User): string {
    const options: SignOptions = {
      subject: user.id,
      expiresIn: this.jwtExpiresIn as SignOptions["expiresIn"]
    };

    return jwt.sign({ role: user.role }, this.jwtSecret, options);
  }
}

export function publicUser(user: User): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role
  };
}
