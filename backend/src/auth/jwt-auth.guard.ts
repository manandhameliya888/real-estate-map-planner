import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
  createParamDecorator,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

export type JwtPayload = { sub: string; orgId: string; email: string; name: string };

export type AuthUser = { userId: string; orgId: string; email: string; name: string };

/** Requires `Authorization: Bearer <token>` and puts the caller on `req.user`. */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    const [type, token] = String(req.headers.authorization ?? '').split(' ');
    if (type !== 'Bearer' || !token) throw new UnauthorizedException('Login required');
    try {
      const p = await this.jwt.verifyAsync<JwtPayload>(token);
      req.user = { userId: p.sub, orgId: p.orgId, email: p.email, name: p.name } satisfies AuthUser;
      return true;
    } catch {
      throw new UnauthorizedException('Session expired, please log in again');
    }
  }
}

/** The logged-in user set by JwtAuthGuard. */
export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): AuthUser => ctx.switchToHttp().getRequest().user,
);
