import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from './roles.decorator';
import { UserRole } from '../users/enums/userRole';
import { UsersService } from '../users/users.service';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly usersService: UsersService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const supabaseUser = request.user;

    // SupabaseAuthGuard runs first — if no user is attached, bail
    if (!supabaseUser) return true;

    // Always resolve the DB user so controllers can access req.dbUser freely
    let dbUser = await this.usersService.findBySupabaseId(supabaseUser.id);

    if (!dbUser) {
      // Fallback: link an existing DB user that was created before Supabase auth
      // (e.g. manually seeded accounts that share the same email)
      const email: string | undefined = supabaseUser.email;
      if (email) {
        const byEmail = await this.usersService.findOptionalByEmail(email);
        if (byEmail) {
          dbUser = await this.usersService.linkSupabaseId(byEmail.id, supabaseUser.id);
        }
      }
    }

    if (!dbUser) {
      throw new ForbiddenException('User not found in database');
    }
    request.dbUser = dbUser;

    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // No role restriction on this route — any authenticated user may proceed
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    if (!requiredRoles.includes(dbUser.role)) {
      throw new ForbiddenException('Insufficient permissions');
    }

    return true;
  }
}
