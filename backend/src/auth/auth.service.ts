import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { JwtService } from '@nestjs/jwt';
import { Model } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';
import { USER_MODEL, UserRecord } from './user.schema';
import { JwtPayload } from './jwt-auth.guard';
import { ProjectsService } from '../projects/projects.service';

export type PublicUser = { id: string; email: string; name: string; orgId: string; plan: string };

function toPublic(u: UserRecord): PublicUser {
  return { id: u._id, email: u.email, name: u.name, orgId: u.orgId, plan: u.plan };
}

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(USER_MODEL) private readonly users: Model<UserRecord>,
    private readonly jwt: JwtService,
    private readonly projects: ProjectsService,
  ) {}

  async signup(input: { name: string; email: string; password: string }) {
    const email = input.email.trim().toLowerCase();
    if (await this.users.exists({ email })) {
      throw new ConflictException('An account with this email already exists');
    }
    const created = await this.users.create({
      _id: uuid(),
      email,
      name: input.name.trim(),
      passwordHash: await bcrypt.hash(input.password, 10),
      orgId: uuid(),
      plan: 'free',
    });
    const user = created.toObject() as UserRecord;
    // Give every new account a ready-made plan to explore
    await this.projects.createSample(user.orgId, user._id);
    return this.session(user);
  }

  async login(input: { email: string; password: string }) {
    const user = await this.users
      .findOne({ email: input.email.trim().toLowerCase() })
      .lean<UserRecord>();
    // Same message for unknown email and wrong password, so emails can't be probed
    if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
      throw new UnauthorizedException('Incorrect email or password');
    }
    return this.session(user);
  }

  async me(userId: string): Promise<PublicUser> {
    const user = await this.users.findById(userId).lean<UserRecord>();
    if (!user) throw new UnauthorizedException('Account not found');
    return toPublic(user);
  }

  private async session(user: UserRecord) {
    const payload: JwtPayload = {
      sub: user._id,
      orgId: user.orgId,
      email: user.email,
      name: user.name,
    };
    return { token: await this.jwt.signAsync(payload), user: toPublic(user) };
  }
}
